# Inorganic Lab pack — `jeeino-pack/1`

The Inorganic Lab has NO built-in question generator. Every question comes from a pack you import (made by an AI or by hand).

ZIP: `manifest.json` (`{"schema":"jeeino-pack/1","name":"…","total_questions":N}`), `questions.json`, `assets/`.
Question: `{"n":1,"ch":"p-Block Elements","tp":"Group 15 hydrides","ty":"mcq|multi|num|rec","q":"text","o":["…"],"a":2,"img":"assets/q1.png","imgs":["assets/q1b.png"],"o_img":[],"sum":"","why":"","der":"","hook":"","rel":"","exc":"","trap":"","eimg":["assets/e1.png"],"df":"e|m|h","tags":[],"av":true,"src":""}`
- `a`: mcq → option number 1-4; multi → `[1,3]`; num → number; rec → answer text.
- `img`/`imgs`: figures, graphs, tables or structures shown WITH the question; `eimg`: figures shown in the explanation; `o_img`: option drawings.
- Alternative single file: `{"name":"…","questions":[…],"assets":{"q1.png":"data:image/png;base64,…"}}`.
Import audits every question (missing images, bad answers, duplicates, count vs manifest), never overwrites, marks everything UNVERIFIED, and stores figures permanently (included in backups). The AI instructions are in the app (Inorganic Lab → Import → “AI instructions”). Sample: `tools/sample/Inorganic_sample_pack.zip`.
Word (.docx) files are not parsed — a ZIP/JSON pack is the “document with figures” format.
