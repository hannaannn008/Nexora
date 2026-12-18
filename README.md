# Nexora JEE

Nexora is the source of truth for JEE mock-test data, question-level results, chapter analytics, and the three daily memory-recall sessions.

## Three-app system

- **Nexora** owns mock tests, answer/result records, chapter analytics, and recall-session completion.
- **Hold Fast** owns the timetable, missions, focus sessions, app restrictions, and enforcement policy.
- **JARVIS** is the AI Sentinel: it observes permitted device-usage signals, coordinates the other two apps, detects sustained distraction using permitted app-usage signals, gives brief interventions, and reports accountability. It is not a JEE doubt-solving tutor.

The apps remain separate Android applications. No shared database is permitted.

## Source migration

This repository was created separately from the original Colab-built Nexora project. Run the [Colab migration notebook](https://colab.research.google.com/github/hannaannn008/Nexora/blob/main/tools/colab_import_nexora.ipynb) and upload the latest `Nexora-Sentinel-Bridge-source-final.zip`. It clones this repository, filters secrets/caches/build outputs, and pushes the complete source. See [GITHUB_MIGRATION.md](GITHUB_MIGRATION.md) for the exact process.

## Integration contract

See [docs/THREE_APP_INTEGRATION.md](docs/THREE_APP_INTEGRATION.md) for ownership, minimal payloads, permissions, versioning, and verification gates.

## Build

The original project uses the build scripts and Colab workflow included in the source archive. After migration, use the repository's documented build workflow; do not commit signed APKs, signing keys, API keys, or local credentials.

## Current status

- Repository initialized with the architecture contract and Colab source-import notebook.
- The final source archive includes the signature-permission recall publisher, user-confirmed real-PYQ aggregate performance sharing, strict payload validation, PYQ provenance filtering, tests, and Android CI build script.
- JARVIS PR #11 implements the matching receivers and Sentinel AI integration; exact-head CI passed. Hold Fast PR #2 adds the live focus-status publisher and its Android build passed.
- Same-certificate release signing and physical device interoperability tests remain.
- Full Nexora source import is still a one-time owner-authorized Colab push; the connected GitHub integration cannot push the 20 MB mixed text/binary ZIP directly.
