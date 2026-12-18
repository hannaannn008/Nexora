#!/bin/bash
# One-shot APK builder for Google Colab (Ubuntu). Output: /content/output/Nexora-JEE.apk
set -e
cd "$(dirname "$0")"; ROOT=$(pwd)
export DEBIAN_FRONTEND=noninteractive
echo "== 1/6 Java 17"; apt-get update -qq; apt-get install -y -qq openjdk-17-jdk-headless unzip zip wget >/dev/null
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64; export PATH=$JAVA_HOME/bin:$PATH; java -version 2>&1 | head -1
echo "== 2/6 Node"; if ! node -v 2>/dev/null | grep -Eq '^v(18|20|22)\.'; then curl -fsSL https://deb.nodesource.com/setup_20.x | bash - >/dev/null; apt-get install -y -qq nodejs >/dev/null; fi; node -v
echo "== 3/6 Android SDK"; export ANDROID_HOME=/content/android-sdk; mkdir -p $ANDROID_HOME/cmdline-tools
if [ ! -d $ANDROID_HOME/cmdline-tools/latest ]; then cd $ANDROID_HOME/cmdline-tools; wget -q https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -O t.zip; unzip -oq t.zip; mv cmdline-tools latest; rm t.zip; cd "$ROOT"; fi
SM=$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager
yes | $SM --sdk_root=$ANDROID_HOME --licenses >/dev/null 2>&1 || true
$SM --sdk_root=$ANDROID_HOME "platform-tools" "platforms;android-34" "build-tools;34.0.0" >/dev/null
echo "== 4/6 npm + Android project"; npm install --no-audit --no-fund --silent
rm -rf android; npx cap add android
MANIFEST=android/app/src/main/AndroidManifest.xml
for P in POST_NOTIFICATIONS VIBRATE RECEIVE_BOOT_COMPLETED SCHEDULE_EXACT_ALARM WAKE_LOCK; do grep -q "android.permission.$P" $MANIFEST || sed -i "s#<application#<uses-permission android:name=\"android.permission.$P\" />\n    <application#" $MANIFEST; done
echo "== 4b/6 Morning Awakening native module (alarm service, vibration, ringtone, boot restore)"
PKGDIR=android/app/src/main/java/com/jeememory/recall
[ -d "$PKGDIR" ] || { echo "ERROR: $PKGDIR missing (appId changed?)"; exit 1; }
mkdir -p android/app/src/main/res/raw
cp native/android/java/*.java "$PKGDIR"/
cp native/android/res/raw/loud.mp3 android/app/src/main/res/raw/loud.mp3
python3 native/android/patch_manifest.py "$MANIFEST"
grep -q MwAlarmService "$MANIFEST" && grep -q USE_FULL_SCREEN_INTENT "$MANIFEST" || { echo "ERROR: manifest patch failed"; exit 1; }
echo "== 5/6 icons"; python3 make_icons.py
echo "== 6/6 Gradle build (first run downloads Gradle, ~3-6 min)"; npx cap sync android
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
cd android; ./gradlew assembleDebug --no-daemon -q
cd "$ROOT"; mkdir -p /content/output; cp android/app/build/outputs/apk/debug/app-debug.apk /content/output/Nexora-JEE.apk
echo "DONE ->"; ls -la /content/output
