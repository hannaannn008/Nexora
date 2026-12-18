# Nexora v5 (work in progress) — status

## PART 1 — 7-section After-Exam Analysis screen: BUILT (checkpoint delivery)
Files: www/js/analysis-ui.js, www/js/analysis-ui2.js, www/styles/analysis.css (old screen kept as mtaLegacy() in mock-analysis.js and used as automatic fallback).
- Sections 01–07 with subsections; every old tab (Overview, Time, Chapters, Questions, Insights, What-if, Compare) is kept inside the matching subsection.
- Evidence labels (measured / calculated / inferred / estimated / confirmed), sample sizes and "How was this calculated?" panels.
- Real content now: 01 Summary, 02 Performance (all subsections), 03 Time (all subsections incl. Decision Replay with filters), 04 Mistakes (classification with "confirm cause", root causes, repeats, negative marks, answer changes, unattempted, vault, correction), 05 What-if + evidence cards, 06 History (attempts, cross-paper, trajectory/accuracy charts, chapter improvement, stability), 07 priorities preview + targeted practice buttons.
- Report export (HTML + JSON) from the header; contains no API keys or settings.
- "Planned" cards (honest placeholders, no invented numbers) remain for engines in later parts: opportunity loss, Strategy Lab engines B/D/E/F/H/I, retention decay, recommendation lifecycle, mission tasks/schedule/checklist.
VERIFIED: tests/t20_analysis_nav.py — all 59 subsections open without errors and without horizontal overflow at 320, 390 and 768 px (Chromium, fixture data).
NOT YET VERIFIED: control-level tests (filters, confirm-cause, replay filters, export download/privacy, exclude-interrupted toggle, legacy deep links), all themes, real phone.

## PART 6 — Intelligence Lab + global search + home dashboard: BUILT (delivered as nexora-jee-v5-part6.zip)
Files: www/js/p6-engines.js (engines), www/js/p6-ui.js (screens + router hooks), www/styles/p6.css. Loaded after legacy-misc.js. No existing file's logic was changed (index.html only gets 1 stylesheet + 2 script tags).
- Knowledge dependency graph: 56 syllabus chapters, 111 prerequisite links, every link carries a visible reason and is labelled "Inferred". Chapter status = mock accuracy 65% + recall 35% (needs >=3 scored answers; foundation priorities need >=6). Weak-chapter -> weak-prerequisite leads, tap-through SVG neighbourhood, practice button.
- Exam Readiness: 7 components (unseen accuracy, syllabus completion, retention, chapter coverage, speed, negative-marking control, mock consistency), weighted geometric mean (not a plain average), needs >=4 components, shows the limiting factor, per-subject view, "How was this calculated?" on everything.
- Digital Twin: per-subject statistical profile from timed full/part mocks only (needs >=2) + seeded 2,000-run bootstrap of 4 strategies (baseline, 4-min cap, 3-min cap, no sub-20s answers) with median and 10-90 range, labelled Estimated and "within noise" when differences are small.
- Adaptive Mock Generator: assembles a derived test from questions ALREADY in your papers (no new/AI questions), via the app's own mtMkRetest. Controls: size, weak/balanced/strength focus, subject mix, unseen/mixed/familiar, MCQ/numerical, target skill (time limit). Stores provenance on the retest entry (e.adaptive). Source papers/attempts untouched.
- Global search + quick actions (also Ctrl+K): chapters, questions, flashcards/formulas, mistakes, mocks, reports, recommendations; local predefined questions ("why am I losing marks in Physics?", recurring mistakes, which chapters improved, weakest chapters, where does time go).
- "What should I study now?": single local recommendation by time available (resume exam > due recall > pending retest > weakest high-impact chapter > timed mock).
- Home dashboard card (inserted under the countdown in every theme): top task, recall due, retests, days to exam, recent progress, alerts, quick launch.
- Entry points: More hub, Stats hub button, home card, search.
VERIFIED (headless Chromium, tests/t22_part6.py + t23_part6_real.py): all 7 new screens + home/More/Stats render with no errors and no horizontal overflow at 320/390/768 px on test data AND on the bundled real backup; graph has no cycles and every chapter name matches the syllabus; search + all 5 predefined questions return results; generator creates a loadable retest; readiness/twin produce numbers; existing t14/t15 unaffected.
NOT VERIFIED: real Android device, all 5 themes visually (checked Neural Arena only), Part 1 untested items listed above, and the Part 6 modules on a profile with >=5 mocks.
IMPORTANT: Parts 2, 3 and 4 (opportunity-loss/priority engine, mastery matrix, error recurrence; Strategy Lab + Next Exam Mission; Exam-mode pause UI) were NOT present in the zip provided and are NOT built. Part 6 computes what it needs directly from your data and does not depend on them.

## PART 5 — NTA import: Shift Difficulty & Marks-to-Percentile Research: BUILT (nexora-jee-v5-part6b.zip)
Files: www/js/p6-prompt.js (exact prompt text taken from the specification), www/js/p6b-engines.js, www/js/p6b-ui.js. Shown in Exam Arena -> Import tab (card) and Intelligence Lab -> Shift percentile.
- "Copy Shift Analysis Prompt" button with success/failure message + selectable fallback text; known placeholders (year, session, date, shift, paper, max marks, scheme) are filled from the shift profile, unknown ones stay in [BRACKETS].
- Local shift profile per exact paper (stored in S.ic.shift, included in backup): year, session, date, shift, max marks, scheme, subject distribution, confirmed flag, difficulty evidence (overall + per subject, source type, notes), sources (official / published / your verified / coaching / AI) with URL, date, confidence, last-verified date, and marks->percentile points.
- Manual entry ("marks, percentile[, low, high]") and "paste AI output": parsed, shown for review, stored ONLY as "unofficial AI estimate" after you tick a confirmation. Rows that break monotonic order or have impossible values are rejected.
- Estimator: marks percentage = raw/max*100 (always labelled "not a percentile"); percentile by linear interpolation inside the stored curve of THAT shift only; no extrapolation beyond 5% of max (end value held with a warning, otherwise "Percentile estimate unavailable / insufficient data"); several sources combined by fixed visible trust weights, range spans all sources and is widened when they disagree by >2 points; default uncertainty allowances per source type are shown as the app's own; "Built from official data" only if all contributing sources are official, otherwise "UNOFFICIAL ESTIMATE"; difficulty is never used to produce a percentile; no AIR.
VERIFIED (tests/t24_part5_extras.py): prompt text identical to spec; parser on table/arrow/comma formats; exact/interpolated/held/unavailable cases; disagreement widening; official vs unofficial labelling; copy button message + clipboard; manual and AI import flows incl. review gate; screens at 320/390 px; no page errors.
NOT VERIFIED: copy button inside the Android WebView/APK (clipboard permissions can differ), real percentile accuracy (depends entirely on data you supply).

## PART 6 EXTRAS — BUILT (same zip)
Hub: Intelligence Lab. Detectors (hidden weaknesses, familiarity bias + learning transfer, exam fatigue, anomalies to inspect); Study allocator + session tracker + study ROI; Question DNA (auto fields with provenance, user-only tags, empirical difficulty only after 5+ attempts); Personal notes (chapters, formulas, questions, mistakes; searchable; also in the chapter screen); Progress milestones (dates persist); Pre-submission checklist from your own recurring mistake categories.
Not built (spec items still open): revision calendar, error cluster map, exam-strategy memory, concept-transfer analysis beyond the recall-vs-unseen comparison, custom-test-builder template/filters upgrade, Question Vault improvements.

## Done earlier and tested
- Backup restore fix (file picker no extension filter); backup bundled at www/data/seed_backup.json (+ "Load bundled backup" button).
- Scroll hardening; schema v3 + pre-upgrade snapshot; intelligence core (js/ic-*.js); exam-mode pause (written, pause tests still to run).

## Still to do after Part 1
2. Settings toggles for pause/strict/exclude-interrupted + Interrupted label in history lists.
3. Opportunity-loss + priority engine; Strategy Lab engines; historical engine; Next Exam Mission + lifecycle + adaptive scheduling.
4. Shift profile + "Copy Shift Analysis Prompt" + marks-to-percentile.
5. Futuristic modules, global search, command palette, home dashboard, notes, milestones, exam-day mode.
6. Pause tests, full control audit, real-device testing. Final stage: futuristic theme pass.

## STAGE 1 — Audit + tolerant JSON import: DONE (nexora-jee-stage1.zip)
- New www/js/json-repair.js (NXJSON). Wired into the question/flashcard importer, organic importer, and mock JSON import. Fixes raw line breaks/tabs inside strings (the "Bad control character" error), code fences, text around the JSON, curly-quote delimiters, trailing commas, BOM. Valid JSON is parsed untouched. Preview shows "Auto-repaired: ...". Real syntax errors now show line, column and a snippet.
- Tests: tests/t30_json_repair_import.py, tests/t31_smoke_nav.py (+ node unit cases). No page errors, no sideways overflow at 320/390/768 px on 7 screens.
- AUDIT: Parts 2, 3 and 4 engines are not in this zip. Exam-mode pause code exists in older notes but its tests were never run.

## STAGE 1B — PART 2: opportunity loss, priority ranking, drill-down, recurrence: BUILT (nexora-jee-stage1b.zip)
Files: www/js/p2-engines.js (IC.opp), www/js/p2-ui.js (wraps anMist/anMiss), small patch in analysis-ui.js (Summary opportunity card). Tests: tests/t32_part2.py.
- Opportunity loss (04·G): every missed/unattempted question counted once (repeat > classified cause > unattempted logic); theoretical vs plausibly recoverable (range from the chapter's own accuracy, Wilson band) vs validated (later attempts only). Chapters with < 3 attempted questions are "not estimated".
- Priority ranking (07·A): (gain x recurrence x confidence x urgency x prerequisite boost) / assumed hours; recency-weighted accuracy; target accuracy selectable (default 75%); P1-P4 + "needs diagnostic test"; tap a chapter for drill-down.
- Chapter drill-down: KPIs, matrix state, per-paper timeline, topics, recurrence, next action.
- Mark recovery (07·B) per paper; recurrence tracking (04·C) by chapter, cause and topic.
- The existing chapter mastery matrix (02·H) already existed in Part 1 and was kept.
VERIFIED on the real bundled backup: theoretical split adds up to 178 = 300-122; no duplicate questions; all 5 screens + drill-down render, no page errors, no overflow at 320/390/768 px.
NOT VERIFIED: real phone; other themes; profiles with 5+ mocks; hours per chapter are assumed defaults (not measured).

## STAGE 1C — PART 3: Strategy Laboratory + Next Exam Mission: BUILT (nexora-jee-stage1c.zip)
Files: www/js/p3-engines.js (IC.strat, IC.mission), www/js/p3-ui.js (wraps anStrat/anMiss). Tests: tests/t33_part3.py.
- 05 Strategy Lab: B subject order (descriptive; refuses to recommend without 3+ attempts and 2+ orders), C three-pass plan, D question-selection optimizer, E time allocation, F negative-marking risk (break-even), G review time (needs 6+ answer changes), H strategy comparison, I effectiveness tracker.
- Strategy memory: adopt a strategy on a paper -> judged on later attempts (needs 2+ for a verdict); ineffective ones are remembered and not re-suggested without a retest.
- 07 Next Exam Mission: create/rebuild (old archived to missionHist), tasks from P1/P2/P3 priorities, open mistakes, adopted strategies, checklist; scheduled within daily minutes; adaptive replan of overdue tasks; done/undo; effectiveness per targeted chapter from later attempts. Screens C daily, E schedule, F recall, G checklist, H last mission, I next strategy.
VERIFIED on real backup: optimizer picks all have positive expected value and fit the time budget; mission lifecycle (generate, done, replan, archive, evaluate) works; all 17 Strategy/Mission subsections render, no "Planned" cards left in 05 and 07, no page errors, no overflow at 320/390/768.
NOT VERIFIED: real phone; 5+ mock profiles; adaptive scheduling over real elapsed days; Practise/Open-recall buttons inside the APK. Model outputs are estimates (constant accuracy assumed).

## STAGE 2 — PART 4 audit + last Planned cards: DONE (nexora-jee-stage2.zip)
- Exam Mode pause AUDITED with a real browser run (tests/t34_pause.py, 24/24 pass): warning dialog, Continue Exam, Pause Anyway, navigation blocked while paused, clock frozen (5 min pause cost 0 s of exam time), pause count/time recorded, "this would be pause 2" warning, strict mode refuses pause, practice mode pauses immediately, interrupted label in report header, pauses in Decision Replay, "exclude interrupted" filter.
- BUG FIXED: after reloading the app during a pause, Resume did nothing (a transient guard flag X.pausing was persisted). mock-exam.js now clears it on continue and before every save.
- NEW 06·J Recommendation effectiveness (Generated > Accepted > In progress > Tested > verdict) for missions and strategies.
- NEW 06·G Retention decay tracker + personalised revision windows from all repeat answers (838 attempts -> 230 usable pairs on the bundled data). tests/t35_decay.py.
- No "Planned" cards remain in any analysis section (scanned all sections).
NOT VERIFIED: real phone; pause when the OS kills the app mid-pause; other themes.


## STAGE 3 - Universal Command Search, Marks Leak, Black Box, Parallel Universe, Time Machine: BUILT (nexora-jee-stage3.zip)
Files: www/js/s3-engines.js, www/js/s3-ui.js, www/styles/s3.css; tests t40/t41; per-module reports in reports/. See reports/STATUS_AFTER_STAGE_3.txt.

## STAGE 3.5 - Back navigation + Question panel: BUILT (nexora-jee-stage3-5.zip)
Files: www/js/nav-back.js, www/js/qp-ui.js, www/styles/qp.css; tests t42/t43/t44; reports MODULE_6/7, STATUS_AFTER_STAGE_3_5.txt; NEXORA_MASTER_PLAN.txt is the single master file.

## MODULE 14 - Command Centre home (D1-D3): BUILT. See reports/MODULE_14_COMMAND_CENTRE.txt

## MODULE 16 — PYQ provenance + JARVIS recall-status bridge (source changes; build pending)
- Arena import preview now requires an explicit classification: real JEE PYQ or custom/coaching/model test.
- Classification persists with imported paper metadata. Legacy imported papers can be classified from Arena → Chapters; unknown papers remain excluded until classified.
- Chapter Intelligence now aggregates only full-length, non-interrupted real-PYQ mocks by default. Custom and unclassified papers remain accessible in their own Arena reports and are not mixed into the PYQ dataset. Built-in bundled papers are treated as real PYQs.
- Added a small Android Capacitor plugin `NexoraStatus` that publishes only local-date completion flags for the three fixed recall slots to the JARVIS package. It does not transmit questions, answers, marks or mock history.
- Added Node tests for classification/filtering and daily-slot counting; all Nexora JS files pass `node --check`.
- NOT VERIFIED: Android Java compilation/APK build, real Android broadcast delivery, JARVIS receiver/authentication, UI interaction tests and physical Lenovo tablet operation. These require the Android build environment and device.
