# Mock-exam package (JEE EXAM ARENA) — `jeemock-package/1`

A ZIP containing:

| file | required | content |
|---|---|---|
| `manifest.json` | yes | `{"schema":"jeemock-package/1","name":"JEE Main 2025 – 22 Jan Shift 1","exam":"JEE Main","year":2025,"date":"2025-01-22","shift":"Shift 1","duration":180,"total_questions":75,"subjects":{"Physics":25,"Chemistry":25,"Mathematics":25},"marks":{"mcq":[4,-1],"num":[4,-1]}}` |
| `questions.json` | yes | array of questions (below) |
| `answer_key.json` | yes | `{"1":{"a":4,"verified":true,"source":"official key"}, "21":{"a":34,"verified":true}}` — mcq: option number 1-4, multi: `[1,3]`, num: the number. **Omit** an answer you do not have: the question is imported but excluded from scoring and flagged. |
| `assets/` | yes (for image questions) | one PNG/WEBP/JPG per question (and figures) |
| `*.pdf` | optional | original paper, stored permanently |

Question object: `{"n":1,"s":"Mathematics","ch":"Sequences and Series","tp":"Geometric progression","ty":"mcq|num|multi","qi":"assets/q01.webp","fig":["assets/q01_fig.png"],"pg":1,"conf":0.97,"diff":"e|m|h","sol":"…","q":"text alternative","o":["…"]}`.
`qi` (image of the whole question incl. options) is the most faithful way to keep equations, matrices, figures, circuits and structures exactly as printed. Text questions (`q`, `o`) are supported too.

Marks are taken from `manifest.marks` (never hard-coded). Import validates: required fields, numbering, subject counts vs manifest, answer formats, every referenced image, duplicates (SHA-256 content fingerprint), low confidence (<0.8) and unverified answers — and shows an audit with manual correction before anything is saved. A single `.jeemock.json` (images as data URLs) is also accepted.

Make a package with `tools/make_mock_package.py paper.pdf meta.json out.jeemock.json --zip` (crops each question from the PDF, records page + confidence, checks the question count). Sample: `tools/sample/JEE_Main_2025_22Jan_Shift1_sample_package.zip`.
