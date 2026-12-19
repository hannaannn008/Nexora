#!/usr/bin/env bash
# GitHub Actions Android build; Colab users should continue using build_apk.sh.
# Set NEXORA_BUILD_VARIANT=release to create a release APK with the shared owner key.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

: "${ANDROID_HOME:?ANDROID_HOME must be provided by android-actions/setup-android}"
: "${JAVA_HOME:?JAVA_HOME must be provided by actions/setup-java}"

java -version
node --version
npm install --no-audit --no-fund --silent

SDKMANAGER="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
if [[ ! -x "$SDKMANAGER" ]]; then
  SDKMANAGER="$(command -v sdkmanager || true)"
fi
if [[ -z "$SDKMANAGER" || ! -x "$SDKMANAGER" ]]; then
  echo "sdkmanager not found under ANDROID_HOME" >&2
  exit 1
fi
yes | "$SDKMANAGER" --licenses >/dev/null 2>&1 || true
"$SDKMANAGER" "platform-tools" "platforms;android-34" "build-tools;34.0.0" >/dev/null

rm -rf android
npx cap add android
MANIFEST="android/app/src/main/AndroidManifest.xml"
PKGDIR="android/app/src/main/java/com/jeememory/recall"
test -d "$PKGDIR" || { echo "Expected Capacitor app package not found: $PKGDIR" >&2; exit 1; }
mkdir -p android/app/src/main/res/raw
cp native/android/java/*.java "$PKGDIR"/
cp native/android/res/raw/loud.mp3 android/app/src/main/res/raw/loud.mp3
python3 native/android/patch_manifest.py "$MANIFEST"
python3 make_icons.py
npx cap sync android
printf 'sdk.dir=%s\n' "$ANDROID_HOME" > android/local.properties

BUILD_VARIANT="${NEXORA_BUILD_VARIANT:-debug}"
if [[ "$BUILD_VARIANT" == "release" ]]; then
  : "${ANDROID_KEYSTORE_PATH:?ANDROID_KEYSTORE_PATH is required for release builds}"
  : "${ANDROID_KEYSTORE_PASSWORD:?ANDROID_KEYSTORE_PASSWORD is required for release builds}"
  : "${ANDROID_KEY_ALIAS:?ANDROID_KEY_ALIAS is required for release builds}"
  : "${ANDROID_KEY_PASSWORD:?ANDROID_KEY_PASSWORD is required for release builds}"
  cat >> android/app/build.gradle <<'GRADLE'

android {
    signingConfigs {
        release {
            storeFile file(System.getenv('ANDROID_KEYSTORE_PATH'))
            storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
            keyAlias System.getenv('ANDROID_KEY_ALIAS')
            keyPassword System.getenv('ANDROID_KEY_PASSWORD')
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
        }
    }
}
GRADLE
fi

cd android
chmod +x ./gradlew
if [[ "$BUILD_VARIANT" == "release" ]]; then
  GRADLE_TASK="assembleRelease"
else
  GRADLE_TASK="assembleDebug"
fi

# Maven Central can temporarily return HTTP 429 during hosted CI builds.
for attempt in 1 2 3; do
  if ./gradlew "$GRADLE_TASK" --no-daemon --stacktrace; then
    exit 0
  fi
  if [[ "$attempt" -lt 3 ]]; then
    echo "Gradle build failed on attempt $attempt; retrying after transient repository failures."
    sleep $((attempt * 20))
  fi
done
echo "Gradle build failed after three attempts." >&2
exit 1
