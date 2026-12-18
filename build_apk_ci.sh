#!/usr/bin/env bash
# GitHub Actions Android debug build; Colab users should continue using build_apk.sh.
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

cd android
chmod +x ./gradlew
./gradlew assembleDebug --no-daemon --stacktrace
