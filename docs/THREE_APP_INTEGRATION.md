# Three-app integration contract

Status: contract and ownership definition. This document is not proof of a completed device integration.

## 1. Authority boundaries

| App | Authoritative data | May expose | Must not do |
|---|---|---|---|
| Hold Fast | Timetable, day type, missions, focus sessions, app restrictions, Sentinel enforcement | A bounded read-only study-context snapshot; visible intervention prompt | Give JARVIS control over enforcement or expose database handles |
| Nexora | Mock papers, question-level attempts, marks, chapter analytics, recall history | Daily recall-slot completion; optional user-approved aggregate performance summary | Send question text, selected answers, personal notes, or full mock records to JARVIS |
| JARVIS | Its own local Sentinel state, intervention history, user-approved preferences | Read-only coordination and user-visible prompts | Become the owner of schedules, mock data, or app restrictions; execute arbitrary model-generated commands |

No shared database, unrestricted IPC, or silent writes between apps.

## 2. Nexora -> JARVIS: daily recall status

The working Nexora source publisher currently sends an explicit broadcast to package `com.nexora.jarvis` using action:

`com.jeememory.recall.action.RECALL_STATUS`

Version 1 payload is deliberately small:

```json
{
  "schema_version": 1,
  "local_date": "YYYY-MM-DD",
  "completed_count": 0,
  "morning": false,
  "afternoon": false,
  "night": false
}
```

Rules:
- The date is the device's local calendar date at publication.
- Each slot is a distinct completion flag, not a session counter.
- `completed_count` must equal the number of true slot flags.
- Duplicate broadcasts are idempotent; newer valid state replaces older state for the same date.
- Reject malformed dates, unknown schema versions, count/flag mismatches, oversized payloads, and stale dates outside a small configured acceptance window.
- Never transmit recall questions, answers, accuracy, notes, or full session history.

## 3. Authentication requirement

An explicit package-targeted broadcast alone is not authentication. The sender must not be trusted merely because an extra says `source_package=com.jeememory.jeememory`.

Production receiver design:
1. JARVIS declares a custom permission with `android:protectionLevel="signature"`.
2. The Nexora publisher requests that permission when sending.
3. Both release APKs must be signed with the same owner-controlled signing certificate.
4. JARVIS receiver is non-exported where practical; if cross-app delivery requires an exported receiver, it must require the signature permission.
5. Validate action, schema, bounds, local date and consistency before persistence.
6. Keep a visible connection/permission status and a manual sync fallback.

Do not weaken authentication to make differently signed debug APKs communicate. Debug builds can use an explicitly separate test-only mechanism that is disabled in release.

## 4. Hold Fast -> JARVIS

Hold Fast is authoritative. JARVIS requests a read-only snapshot through the existing versioned activity-result bridge:
- current focus active/title/detail/kind;
- day type and bounded timetable windows;
- up to 15 open mission summaries;
- aggregate focus sessions/minutes and mission progress.

JARVIS may reason over this snapshot locally or with an explicitly configured AI provider. It must not write back missions, schedules, or enforcement policy.

A JARVIS intervention is a user-visible prompt only. Hold Fast remains responsible for deciding and enforcing restrictions.

## 5. JARVIS -> Hold Fast / Nexora

- JARVIS may ask Hold Fast to display its visible intervention prompt.
- JARVIS may open Nexora when the user taps a notification/action or explicitly requests it.
- JARVIS must not silently launch activities in the background, force-stop apps, or bypass Android permission boundaries.
- Neither app should accept unrestricted command strings from JARVIS.

## 6. One-time user-confirmed Nexora performance summary

Arena → Chapters exposes a manual share action. The user must confirm before each share. The payload contains only:
- count of eligible full-length, timed, uninterrupted real-PYQ attempts;
- latest score/max and latest attempt timestamp;
- average score percentage over up to the latest three eligible attempts;
- subject-level marks/accuracy aggregates;
- up to three sufficiently evidenced weakest chapter summaries.

Custom, unclassified, part, practice, retest and interrupted attempts are excluded. No question text, options, answers, raw attempt logs, notes or memory content leave Nexora. JARVIS stores the summary locally and may include it in prompts sent to the user's configured AI backend when they chat. The user can clear it in JARVIS. Never infer or fabricate an NTA percentile from mock marks.

## 7. Sentinel operating policy

JARVIS is a study-enforcement companion, not a JEE tutor.

Priority order:
1. Read Hold Fast focus/enforcement state.
2. Observe only user-authorised Android usage signals (for example Usage Access).
3. Detect configured distraction-app usage or prolonged inactivity during a scheduled study window.
4. Check whether the relevant Nexora recall slot is already complete.
5. Deliver a concise, context-aware notification/intervention and a one-tap route back to the active task or Nexora.
6. Record the intervention outcome locally without collecting private message content or keystrokes.

YouTube cannot be classified as entertainment or education from package usage alone. Use a user-configured allow/limit policy; do not claim content-level detection.

Android background execution is permission- and OS-controlled. No covert microphone, keylogging, notification-content scraping, or guaranteed hidden 24/7 enforcement.

## 8. Release acceptance gates

- Same-certificate release signing verified for Nexora and JARVIS.
- JARVIS signature-protected receiver installed and tested.
- Nexora sends all three daily slot states correctly; duplicate and invalid payload tests pass.
- Hold Fast study-context PR CI passes and its bridge works with installed JARVIS.
- JARVIS does not mutate Hold Fast or Nexora records.
- Android 13 Lenovo tablet tests cover process death, reboot, date rollover, notification permission, Usage Access, and app updates.
- All three apps display a clear connection state and graceful fallback.
