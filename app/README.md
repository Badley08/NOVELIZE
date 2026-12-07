# Novelize

Application Vue 3 avec Vite et Capacitor. Le dossier `android/` est la seule
plateforme native configurée.

## Développement web

```sh
npm install
npm run dev
```

## Android

```sh
npm run build
npx cap sync android
npx cap open android
```

Identifiant Android : `com.karlitodev.novelize`.

## Organisation

- `src/components/` : composants partagés
- `src/views/` : écrans accessibles par navigation
- `src/router/` : routes Vue
- `src/data/` : données de démonstration
- `capacitor.config.js` : configuration Capacitor
- `android/` : projet natif Android généré par Capacitor
