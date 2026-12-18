# Colab to GitHub migration

The original Nexora project was developed and packaged through Google Colab. Its complete source archive is imported into `hannaannn008/Nexora` with the committed notebook at `tools/colab_import_nexora.ipynb`.

1. Open the [Nexora import notebook in Colab](https://colab.research.google.com/github/hannaannn008/Nexora/blob/main/tools/colab_import_nexora.ipynb).
2. Upload `Nexora-Sentinel-Bridge-source-final.zip` when the notebook asks for the source archive.
3. Enter a GitHub token privately when prompted. It needs Contents read/write and Actions read/write access to `hannaannn008/Nexora`; do not paste it into a notebook cell, chat or commit it.
4. Review the printed file list, then run the commit/push cell.
5. Confirm the repository contains `www/`, `native/`, `tests/`, `build_apk.sh`, `build_apk_ci.sh`, and `.github/workflows/ci.yml`.
6. Check Actions. The workflow runs JavaScript tests and builds an Android debug APK using the GitHub-hosted Android SDK.

The import clones the existing repository and preserves its commit history. It excludes `.git`, caches, generated build outputs, local environment files, keystores, APKs and AABs. It preserves application source, seed data, sample content and build scripts.

## Release signing

Do not commit signing keys or passwords. Nexora and JARVIS need to be signed with the same owner-controlled release certificate for the signature-protected broadcasts to work. Debug APKs from separate repositories are not expected to pass that signature check.
