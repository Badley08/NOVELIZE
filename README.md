# NoveLize

[![Android build](https://img.shields.io/github/actions/workflow/status/Badley08/NOVELIZE/android-release.yml?branch=main&label=Android%20build)](https://github.com/Badley08/NOVELIZE/actions/workflows/android-release.yml)
[![Version](https://img.shields.io/badge/version-v2.2.0-blue)](https://github.com/Badley08/NOVELIZE/releases)
[![License: GPL-2.0-only](https://img.shields.io/badge/license-GPL--2.0--only-blue)](LICENSE)

Bibliothèque et lecteur de livres pour Android, construits avec Vue 3, Vite et Capacitor. Les livres et les repères de lecture restent stockés localement.

## Développement

```sh
cd app
npm ci
npm run dev
```

Pour préparer les fichiers Android : `npm run build`, puis `npx cap sync android`.

## APK Android

Le workflow manuel **Android Release** construit un APK signé et le publie comme artefact GitHub Actions. Il utilise des secrets de signature GitHub Actions ; ne commitez jamais un keystore ni ses mots de passe.

## Licence

NoveLize est distribué sous licence [GNU GPL version 2 uniquement](LICENSE).
