# Colab to GitHub migration

The original Nexora project was developed and packaged through Google Colab. Its complete source archive is imported into this repository with `tools/colab_import_nexora.ipynb`.

1. Open the notebook in Colab.
2. Upload the latest `Nexora-Sentinel-Bridge-source-final.zip` archive.
3. Enter a GitHub token privately when prompted. It needs Contents read/write, Actions read/write, and Workflows read/write access to `hannaannn008/Nexora`; do not paste it into a notebook cell or commit it.
4. Review the printed file list, then run the commit/push cell.
5. Confirm the repository contains `www/`, `native/`, `tests/`, `build_apk.sh`, and `.github/workflows/ci.yml`.
6. Check Actions. The workflow runs JavaScript validation and builds an Android debug APK using the GitHub-hosted Android SDK and `build_apk_ci.sh`.

The import excludes `.git`, caches, generated build outputs, local environment files, keystores, APKs and AABs. It preserves application source, seed data, sample content and build scripts.

## Release signing

Do not commit signing keys or passwords. Nexora and JARVIS need to be signed with the same owner-controlled release certificate for the signature-protected recall broadcast to work. Debug APKs from separate repositories are not expected to pass that signature check.
