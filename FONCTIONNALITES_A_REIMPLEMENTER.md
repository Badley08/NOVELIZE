# Fonctionnalités à réimplémenter dans NoveLize (Vue.js 3 + Tailwind CSS Liquid Glass)

Ce document recense toutes les fonctionnalités présentes avant le rebase/refonte (commits `6fbed17` et `origin/v2.0`) qui doivent être réimplémentées ou complétées dans la nouvelle architecture Vue.js (`app/`), y compris les options supprimées dans les **Paramètres** et la refonte **UI/UX Liquid Glass**.

> Cochez `[x]` chaque élément une fois implémenté et vérifié.

---

## 1. Paramètres supprimés ou incomplets (`SettingsView.vue` & `preferences.js`)

- [x] **Langue de l'interface (`appLanguage` : `fr` / `en`)**
  - Ajouter le sélecteur de langue dans les paramètres (ex. `SettingsAppearance.vue` ou nouvelle section dédiée) et traduire dynamiquement toute l'interface (bibliothèque, lecteur, paramètres, toasts, dialogues).
- [ ] **Sélection des profils de voix TTS (`selectedVoicePack`)**
  - Réintégrer le choix des voix optimisées (ex. 4 profils : `FEMALE_1`, `FEMALE_2`, `MALE_1`, `MALE_2` + `NARRATOR`) dans `SettingsAudio.vue`.
  - Ajouter les contrôles de **vitesse de lecture**, **tonalité (pitch)** et un bouton de pré-écoute.
- [x] **Volume d'ambiance (`ambientVolume`) & Gestionnaire de sons Pixabay**
  - Connecter le slider `ambientVolume` (déjà présent dans `preferences.js` mais inutilisé) à un canal audio dédié aux boucles d'ambiance.
  - Réintégrer la carte d'état des sons (`X / 50 détectés`), le bouton de rechargement et l'indication du dossier/pack SFX.
- [x] **Séparation des réglages d'animations**
  - Dissocier "Animations de l'interface" (`preferences.animations` dans `SettingsAppearance.vue`) et "Animations de changement de page" (ex. `preferences.pageTurnAnimations` dans `SettingsAudio.vue` ou `SettingsReading.vue`).
- [ ] **Mises à jour automatiques (GitHub Releases)**
  - Ajouter la section de vérification des mises à jour sur `Badley08/NOVELIZE` dans `SettingsAbout.vue` (affichage version actuelle, détection nouvelle release, notes de version, téléchargement/installation APK sur Android).
- [ ] **Notes de version in-app (`ReleaseNotes`)**
  - Ajouter un écran/modale "Notes de version" accessible depuis `SettingsAbout.vue` + affichage automatique au premier lancement après mise à jour (`lastSeenVersion`).
- [ ] **Contact & Rapport de crash développeur**
  - Ajouter le bouton WhatsApp développeur (`+1 (829) 469-7265`) dans `SettingsAbout.vue` et un mécanisme de journalisation d'erreurs / partage de logs (`CrashHandler`).

---

## 2. Écran de lancement & Assistant de premier lancement (`Splash` & `Wizard`)

- [x] **Écran Splash animé**
  - Réimplémenter l'animation d'entrée (logo, ondes sonores pulsantes, particules orbitales) avec respect de `prefers-reduced-motion`.
  - Gérer la demande de permissions Android nécessaires (accès stockage/audio, exemption d'optimisation batterie pour lecture en arrière-plan).
- [x] **Assistant de premier lancement (4 étapes)**
  - Remplacer ou compléter `ProductTour.vue` (`driver.js`) par un véritable wizard interactif en 4 étapes (`isWizardCompleted`) :
    1. Choix de la langue (`fr` / `en`)
    2. Apparence (thème + taille de police)
    3. Voix de narration
    4. Conseils d'utilisation optimale (mode hors-ligne, casque, écran éteint).

---

## 3. Lecteur (`ReaderView.vue`) & Narration Audio

- [ ] **Détection multilingue des locuteurs & Multi-voix**
  - Détecter les dialogues et le genre des locuteurs par regex multilingue (FR, EN, JP, KR) lors du parsing ou de la lecture.
  - Afficher le badge du locuteur au-dessus des répliques et appliquer le style italique sur les dialogues.
  - Moduler la voix (ou changer de voix native) selon le rôle (`NARRATOR`, `HERO`, `MALE_1`, `MALE_2`, `FEMALE_1`, `FEMALE_2`, `SUPPORTING`).
- [x] **Contrôles avancés du lecteur audio (`ReaderFooter.vue` / `ReaderHeader.vue`)**
  - Sélecteur rapide de vitesse de lecture (`0.75x`, `1.0x`, `1.25x`, `1.5x`, `2.0x`).
  - **Sleep Timer** (minuteur d'arrêt automatique : 15 min, 30 min, 45 min, 60 min, fin de chapitre).
  - Boutons **Phrase précédente / Phrase suivante** en plus de Play/Pause.
- [ ] **Lecture en arrière-plan & Contrôles écran verrouillé (Android / Capacitor)**
  - Utiliser un plugin Capacitor natif (`@capacitor-community/text-to-speech` + service `MediaSession` / `@capawesome/capacitor-media-session` ou pont natif Media3) pour éviter que le WebView ne coupe la narration écran éteint.
- [ ] **Reprise intelligente ("Smart Resume")**
  - Suivi de position précis jusqu'au mot (`wordIndex`, `lastSpokenWordIndex`).
  - Surbrillance synchronisée (karaoké) de la phrase/mot en cours de lecture + auto-scroll centré.
  - Marqueur d'arrêt manuel (`manualStopWordIndex`) et bouton flottant **"Revenir là où je me suis arrêté"** lorsque l'utilisateur scrolle loin de la position active.
- [ ] **Menu contextuel sur sélection / appui long**
  - Marquer comme point d'arrêt manuel.
  - **Traduction hors-ligne** (dictionnaire bidirectionnel FR ⇄ EN avec détection automatique de langue et modale de résultat).
  - **Surligner** et **Souligner** avec affichage visuel persistant dans le texte.
- [ ] **Catalogue complet des 50 SFX & Boucles d'ambiance**
  - Étendre `sfx.js` (actuellement 18 SFX) vers le catalogue complet des 50 SFX + ambiances continues, avec cooldown anti-répétition (ex. 8 paragraphes).

---

## 4. Bibliothèque (`LibraryView.vue`) & Gestion des livres

- [ ] **Remplacement manuel de la couverture**
  - Permettre à l'utilisateur de choisir une image personnalisée pour la couverture d'un livre depuis la carte `BookCard.vue`.
- [ ] **Thème dynamique basé sur la couverture (`dominantColorHex`)**
  - Extraire la couleur dominante de la couverture importée pour adapter l'accentuation du thème `dynamic` dans le lecteur.
- [ ] **Livre de démonstration intégré**
  - Inclure un roman de démonstration prêt à lire au premier lancement si la bibliothèque est vide.
- [ ] **Modale de confirmation de suppression**
  - Remplacer `window.confirm(...)` dans `useLibrarySection.js` par une modale Liquid Glass intégrée à l'application.

---

## 5. Refonte UI/UX : Liquid Glass (Vue 3 + Tailwind CSS v4)

- [x] **Installation et configuration de Tailwind CSS v4**
  - Installer `tailwindcss` et `@tailwindcss/vite`, enregistrer le plugin dans `app/vite.config.js`, et importer `@import "tailwindcss";` dans `app/src/style.css` avec les tokens `@theme`.
- [x] **Système de design Liquid Glass (Glassmorphism 2.0)**
  - Créer un composant/composable réutilisable (ex. `LiquidGlassCard.vue` / `LiquidGlassBar.vue`) combinant :
    - Transparence et flou matériel (`backdrop-blur-xl bg-white/10 border border-white/20`).
    - Filtre SVG global (`<feTurbulence>` + `<feGaussianBlur>` + `<feDisplacementMap>`) appliqué via `backdrop-filter: url(#liquid-glass-refraction)` sur Chromium/WebView moderne, avec fallback propre sur Safari/Firefox.
    - Reflets spéculaires internes (`inset` shadow + bordure supérieure lumineuse dégradée) simulant la courbure du verre.
  - Appliquer le style Liquid Glass de manière cohérente à la barre latérale (`AppSidebar.vue`), navigation mobile (`MobileBottomNav.vue`), cartes de livres (`BookCard.vue`), barres du lecteur (`ReaderHeader.vue`, `ReaderFooter.vue`), modales (`ReaderQuizDialog.vue`) et panneaux de réglages (`SettingsView.vue`).
- [ ] **Bibliothèques recommandées pour accélérer le développement**
  - **UI / Composants** : `SolaraUI` (composants Vue 3 Liquid Glass) ou `radix-vue` / `shadcn-vue` stylés avec Tailwind Liquid Glass + `@lucide/vue` (déjà installé) + `gsap` (déjà installé).
  - **Lecture de fichiers (déjà installées, à optimiser)** : `pdfjs-dist` (PDF), `epubjs` (EPUB), `mammoth` (DOCX), `jszip` (CBZ).
  - **Natif Android (Capacitor)** : `@capacitor-community/text-to-speech`, `@capacitor/filesystem` (pour gros fichiers/couvertures), plugin MediaSession pour lecture en arrière-plan.
