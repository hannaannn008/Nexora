# NEXORA 49-Day Exam Command Centre — implementation notes
New files: js/exam-command-engine.js, exam-command-notifications.js, exam-command-ui.js, styles/exam-command.css, tests/t53_exam_command.py (67 checks).
Edited (minimal): index.html (load order), storage.js (EXTRA.examCommand), app.js (XCUI.boot), notifications.js (old reminders now cancel ONLY ids 101-106/199 — previously it cancelled every pending notification), backup.js (merge), build_apk.sh (SCHEDULE_EXACT_ALARM, WAKE_LOCK).
Data: S.examCommand (calendar, dailyModes, generatedSchedules, sessionRecords, chapterProgress, examHistory, settings, notificationState). Included in backup/restore/merge, validated on load.
Notification ids: 1,000,000 + dayIndex*100 + code (1=5AM, 2=5:20, 3=exam over, 10+slot=session end). Reserved range 1M-2M.
## Known limits (honest)
1. Stock Capacitor Android action buttons launch the activity; they cannot run fully headless. The handler records the answer, then calls App.minimizeApp() so the app flashes and returns to background. True headless handling needs a custom native BroadcastReceiver (not included: cannot be compiled/tested here).
2. NOT tested on a real device/APK (no Android SDK in this environment). Browser tests use a mocked LocalNotifications plugin. Test on the installed APK: Settings -> Exam Command diagnostics -> Test 5 AM prompt / Test session prompt.
3. Android 12+: allow "Alarms & reminders" (exact alarms); Android 13+: allow notifications; set battery to Unrestricted. Scheduled != delivered; diagnostics shows pending vs in-shade.
4. Your stated totals (10h35 holiday / 5h35 school) do not match your listed blocks: they sum to 12h25 and 6h05. The app uses the exact blocks.
