NEXORA — JEE MEMORY ENGINE (v4; formerly JEE Memory Recall / Neural Arena)
Build: upload this folder to Colab and run colab_build_apk.ipynb as before.
Data: same IndexedDB ("jmr"), automatic migration. Back up before uninstalling: More > Backup & restore.
New: JEE EXAM ARENA (nav "Arena"), Inorganic Lab (Train / More / Home), optional AI (Arena > Settings).
Docs: PACKAGE_SCHEMA.md, INORGANIC_PACK_SCHEMA.md, TEST_REPORT.md. Tools: tools/make_mock_package.py (+ samples). Tests: tests/.

v4: NEW theme "Nexora Quantum" (default for fresh installs; existing users keep their theme - switch in Settings > Theme or tap the ONLINE chip on Home).
App id is UNCHANGED (com.jeememory.recall) so installing the new APK over the old one keeps all data. Only the name/logo changed.
Logo source: brand/build_logo.py (regenerates brand/*.png + www/img/nexora_logo.webp). Launcher icons: python3 make_icons.py (done by build_apk.sh).
Theme performance rules are documented at the top of www/styles/nexus.css.

v5: NEW theme "Nexora Aether" (styles/aether.css + theme-engine.js) - liquid-glass holo UI, animated "Nexi" companion whose mood follows your study habit,
chatbot-style coach with streaming text + quick-reply chips, tap ripples & micro-animations. Default for fresh installs; existing users switch in Settings > Theme or tap the 🔮 chip on Home.
Accessibility: glass fills are ~90% opaque (text >= 7:1), Reduce-animations setting disables all Aether motion. Same perf rules as Quantum (transform/opacity only, no backdrop-filter).
