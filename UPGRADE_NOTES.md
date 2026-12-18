# Nexora v4 — what changed

**Rename / brand** — app is now **Nexora — JEE Memory Engine** (Android label "Nexora JEE"). New logo (neon brain + orbit ring + chrome JEE).
`appId` is intentionally unchanged (`com.jeememory.recall`): install over the old APK and all data stays. To rename again: edit `APP` in `www/js/legacy-misc.js` and `appName` in `capacitor.config.json`.

**New theme: Nexora Quantum** (`www/styles/nexus.css`, default for fresh installs; existing users keep their theme).
Neon + 3D neumorphic cards/keys/inputs, tactile press-down buttons, floating dock nav, holo-ring countdown, aurora + perspective-grid background.
Lag-free by construction: only transform/opacity animate; no blur/backdrop-filter; depth is static shadows. "Light" FX / reduce-motion / off all strip the animated layers.

**Smoothness (all themes)**
- Pink / Racer / Sketch used `background-attachment: fixed` (repaints on every scroll frame) -> moved to a fixed composited layer. Looks identical (pixel-diffed).
- Hover glow no longer sticks after taps on touch screens; `touch-action: manipulation`; no overscroll bounce.
- Storage migration no longer re-runs on every screen render; images decode off the main thread; countdown tick pauses when app is hidden.

**Measured (4x CPU throttle, headless Chromium, 2.6 s scroll)**: Sketch 18 -> 0 dropped frames, Racer 4 -> 0, new theme 0. Re-run: `python3 tests/perf_scroll.py <index.html> label nexus neural ...`

**Tests**: existing t1–t13 pass (t9's "auto-submitted: False" line is identical on the original build). New: t14 (new-theme screens), t15 (320px/tablet/motion modes), perf_scroll.py, visdiff.py.
**Not verified**: a real Android device / APK build (no Android SDK or network in the build sandbox). Build with `colab_build_apk.ipynb` as before and check on-device.
