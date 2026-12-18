#!/usr/bin/env python3
"""Adds the Morning Awakening permissions, service and receivers to the generated AndroidManifest.xml (idempotent)."""
import sys, re
p = sys.argv[1]
t = open(p, encoding="utf8").read()
perms = ["POST_NOTIFICATIONS", "VIBRATE", "RECEIVE_BOOT_COMPLETED", "SCHEDULE_EXACT_ALARM", "WAKE_LOCK",
         "USE_FULL_SCREEN_INTENT", "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_MEDIA_PLAYBACK"]
add = ""
for x in perms:
    if "android.permission.%s" % x not in t:
        add += '    <uses-permission android:name="android.permission.%s" />\n' % x
# The Nexora -> JARVIS status broadcast is protected by a signature permission
# declared by JARVIS. It is granted only when both release APKs share a signer.
bridge_permission = '    <uses-permission android:name="com.nexora.jarvis.permission.RECEIVE_NEXORA_STATUS" />\n'
if "com.nexora.jarvis.permission.RECEIVE_NEXORA_STATUS" not in t:
    add += bridge_permission
if add:
    t = t.replace("<application", add + "    <application", 1)
if "MwAlarmService" not in t:
    comp = '''
        <service android:name=".MwAlarmService" android:exported="false" android:foregroundServiceType="mediaPlayback" />
        <receiver android:name=".MwAlarmReceiver" android:exported="false" />
        <receiver android:name=".MwBootReceiver" android:exported="true" android:directBootAware="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />
            </intent-filter>
        </receiver>
'''
    t = t.replace("</application>", comp + "    </application>", 1)
open(p, "w", encoding="utf8").write(t)
print("manifest patched:", p)
