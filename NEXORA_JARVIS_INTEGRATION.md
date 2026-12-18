# Nexora ↔ Hold Fast ↔ JARVIS integration contract (v1)

## Product and data ownership

- **Nexora** owns mock records, question-level attempts, marks, chapter analytics and the three daily recall slots.
- **Hold Fast** owns timetable, missions, focus sessions, app restrictions and all enforcement decisions.
- **JARVIS** is the Sentinel and coordinator. It consumes bounded status summaries, detects sustained use of known social/entertainment app packages, gives brief interventions and motivates from verified aggregate progress. It is not a JEE doubt-solving tutor.
- The three apps remain separate. No shared database, unrestricted IPC, model-generated device commands or writes into another app's data store.

## Nexora source classification

Imported papers must be explicitly classified before publishing:
- `real_pyq`: an actual previous-year JEE Main/Advanced paper. Included in combined PYQ chapter analytics.
- `custom`: coaching/model/user-created test. Kept in Arena and individual reports, excluded from combined real-PYQ chapter analytics.
- `unclassified`: legacy imports whose origin is not known. Excluded until explicitly classified.

Built-in bundled NTA papers are treated as real PYQs. Older imported papers can be reclassified from Arena → Chapters → Classify imported mock papers. The chapter engine uses full-length timed, non-interrupted mocks by default; part tests and interrupted attempts are not silently mixed into that comparison.

## Nexora → JARVIS daily recall status

The Capacitor `NexoraStatus` plugin publishes on Nexora startup and after each completed recall session:

- action: `com.jeememory.recall.action.RECALL_STATUS`
- target package: `com.nexora.jarvis`
- schema version: `1`
- extras: `local_date` (`yyyy-MM-dd`), `completed_count` (0..3), `morning`, `afternoon`, `night`.
- required permission: `com.nexora.jarvis.permission.RECEIVE_NEXORA_STATUS` (signature-level permission declared by JARVIS).

The three flags are derived from distinct `S.ses` records for the local date and fixed `morning`, `afternoon`, `night` slots. Repeating a slot does not count as a second daily session. The native plugin rejects invalid/stale dates and inconsistent count/flag combinations. JARVIS validates the schema/date/count and merges same-day flags monotonically so delayed broadcasts cannot undo completed sessions or overwrite a newer day.

Nexora and JARVIS release APKs must be signed with the same owner-controlled certificate. An ordinary explicit broadcast is not trusted; the receiver is protected by the signature permission. No question text, answers, marks, memory data or mock history is sent.

## Hold Fast → JARVIS live focus status

Hold Fast publishes a bounded status pulse using action `com.nexora.jarvis.action.HOLDFAST_STATUS`, targeted to `com.nexora.jarvis` and protected by the same signature permission. The payload contains only schema version, active/inactive state, a short title/detail/kind and timestamp.

Hold Fast sends a pulse after state changes and at a throttled interval while its normal focus monitor runs. JARVIS rejects unknown schemas, invalid focus kinds and stale/future timestamps. This allows JARVIS to distinguish an active focus session from a break, vacation or bypass without taking control of enforcement.

Hold Fast remains authoritative. JARVIS must never write schedules, missions, focus sessions, blocklists or enforcement preferences.

## Sentinel behaviour

1. Use Hold Fast's latest authenticated focus state as the authority for whether a study window is active.
2. Use Android Usage Access only after the user enables it. Observe foreground package transitions locally; do not collect message text, screen contents or keystrokes.
3. Intervene only after a known social/entertainment app package remains foregrounded for at least 20 seconds. One nudge is issued per continuous visit; use a cooldown.
4. YouTube and browsers remain `UNKNOWN` by default because package-level usage cannot identify whether the content is educational. A future setting may let the user choose a policy; never claim content-level classification.
5. If fewer than three recall slots are complete, offer a user-tapped action to open Nexora. Do not force-launch an app in the background.
6. When all three distinct slots are complete, suppress recall-completion prompts until the next local day.
7. Android background execution and notifications remain subject to OS permissions, Doze and battery settings. The Sentinel must clearly show when permissions or a fresh Hold Fast signal are missing.

## User-confirmed Nexora performance summary

From Arena → Chapters, the user can explicitly choose **Share verified PYQ summary with JARVIS**. A confirmation explains that the aggregate is stored locally by JARVIS and may be included in prompts sent to the user's configured AI backend. The user can clear the stored summary from JARVIS. Nothing is shared automatically.

Only full-length, timed, uninterrupted attempts explicitly classified as real PYQs are eligible. The bounded payload contains the number of eligible mocks, latest score/max and timestamp, average score percentage over up to the latest three eligible mocks, subject-level marks/accuracy aggregates, and up to three sufficiently evidenced weakest chapters. Custom, unclassified, part, retest, practice and interrupted attempts are excluded. No question text, options, answers, raw attempt logs, notes or memory content leave Nexora. Percentiles must never be inferred from this payload or presented as NTA results.

## Release acceptance

- Same-certificate release signing verified for all three apps.
- Nexora recall broadcast and Hold Fast live status broadcast received by JARVIS.
- Duplicate, stale, malformed and out-of-order payload tests pass.
- Hold Fast PR and JARVIS PR CI pass at exact latest heads.
- Lenovo Tab M8 Android 13 test covers focus/break transitions, process restart, date rollover, Usage Access and notification permissions.
- All three apps remain usable independently if another app is absent.
