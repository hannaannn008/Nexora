# Nexora JEE

Nexora is the source of truth for JEE mock-test data, question-level results, chapter analytics, and the three daily memory-recall sessions.

## Three-app system

- **Nexora** owns mock tests, answer/result records, chapter analytics, and recall-session completion.
- **Hold Fast** owns the timetable, missions, focus sessions, app restrictions, and enforcement policy.
- **JARVIS** is the AI Sentinel: it observes permitted device-usage signals, coordinates the other two apps, detects distraction/inactivity, gives brief interventions, and reports accountability. It is not a JEE doubt-solving tutor.

The apps remain separate Android applications. No shared database is permitted.

## Source migration

This repository was created separately from the original Colab-built Nexora project. Use the Colab migration notebook in `tools/colab_import_nexora.ipynb` to import the complete source archive into this repository. The notebook keeps credentials out of notebook output and excludes generated build folders, local secrets, and keystores.

## Integration contract

See [docs/THREE_APP_INTEGRATION.md](docs/THREE_APP_INTEGRATION.md) for ownership, minimal payloads, permissions, versioning, and verification gates.

## Build

The original project uses the build scripts and Colab workflow included in the source archive. After migration, use the repository's documented build workflow; do not commit signed APKs, signing keys, API keys, or local credentials.

## Current status

- Repository initialized.
- Three-app ownership contract added.
- Colab source-import notebook is committed; the full source archive still needs to be pushed by running it once.
- Nexora-to-JARVIS status publisher exists in the working source copy, but the receiver and signed-app interoperability test are not yet complete.
- No end-to-end three-app test is claimed yet.
