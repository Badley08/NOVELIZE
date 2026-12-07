# Erreurs & Bugs à corriger dans NoveLize (Vue.js)

Ce document recense les erreurs, régressions, bugs de logique, problèmes de rendu CSS/mobile et dettes techniques détectés dans `app/src/`.

> Cochez `[x]` chaque élément une fois corrigé et testé.

---

## 1. Typographie & Polices personnalisées (Critique)

- [x] **Appliquer les variables CSS de lecture dans `applyPreferences()` (`app/src/services/preferences.js`)**
  - Actuellement, `applyPreferences()` ne met à jour que `dataset.theme`, `dataset.motion` et `--accent`. Les variables `--reader-font-size`, `--reader-line-height` et `--reader-font-family` restent figées sur les valeurs par défaut de `app/src/styles/tokens.css` (`19px`, `1.65`, `Georgia, ...`).
  - Résultat : changer la taille, l'interligne ou la police dans `SettingsReading.vue` ou `ReaderHeader.vue` n'a **aucun effet** sur les livres PDF, DOCX, TXT et MD (seul EPUB fonctionne via styles inline dans l'iframe).
- [x] **Mapper les polices personnalisées dans `ReaderStage.vue` et les charger au démarrage (`useCustomFonts.js`)**
  - `ReaderStage.vue` ne mappe que `system`, `dyslexic` et `literary` : toute police importée (`NovelizeUserFont*`) retombe sur `font-literary` pour les livres non-EPUB.
  - `useCustomFonts.js` ne charge les `FontFace` depuis IndexedDB qu'au montage de `SettingsReading.vue`. Si l'utilisateur ouvre directement `ReaderView.vue` après un rechargement, ses polices personnalisées ne sont pas enregistrées dans `document.fonts`.
- [x] **Ajouter `customFonts: []` dans `defaultPreferences` (`app/src/services/preferences.js`)**
  - `useCustomFonts.js` et `useEpubReader.js` lisent/écrivent `preferences.customFonts`, mais la clé est absente de `defaultPreferences`.

---

## 2. Composants Vue & Cycle de vie du Lecteur

- [x] **Déclarer l'événement `'epub-host-ready'` et gérer le changement de livre (`app/src/components/ReaderStage.vue`)**
  - `defineEmits(['capture-selection', 'highlight', 'bookmark', 'scroll'])` omet `'epub-host-ready'`, provoquant un avertissement Vue à l'exécution lors de `emit('epub-host-ready', epubHost.value)`.
  - `emit('epub-host-ready', ...)` n'est appelé que dans `onMounted` : si l'utilisateur navigue d'un livre non-EPUB vers un livre EPUB sans démonter `ReaderView.vue`, l'hôte EPUB n'est pas réinitialisé.
- [x] **Corriger la race condition au chargement direct de `/reader/:id` (`app/src/composables/useReaderDocument.js` & `app/src/services/library.js`)**
  - `useReaderDocument.js` lit le livre directement depuis IndexedDB (`getBook`), mais `saveProgress()` appelle `updateBook()` dans `library.js`, qui cherche dans `library.books`. Si `App.vue` n'a pas encore terminé `loadLibrary()`, `updateBook()` lève l'erreur `'Ce livre ne se trouve plus dans la bibliothèque.'`.
- [x] **Supprimer les imports inutilisés**
  - `ArrowRight` dans `app/src/components/ReaderHeader.vue`
  - `CircleHelp` dans `app/src/views/settings/SettingsQuiz.vue`

---

## 3. Surlignages, Signets & EPUB

- [x] **Afficher réellement les surlignages (`book.highlights`) dans le lecteur (`useReaderMarks.js` & `ReaderStage.vue`)**
  - `useReaderMarks.js` sauvegarde `book.highlights` dans IndexedDB, mais ces surlignages ne sont jamais lus, rendus dans le texte ni listés dans l'interface.
- [ ] **Supporter la sélection de texte et les signets CFI dans les EPUB (`useReaderMarks.js` & `useEpubReader.js`)**
  - `window.getSelection()` ne capture pas les sélections à l'intérieur de l'iframe `epubjs` (les boutons Surligner/Signet restent inactifs ou incomplets pour les EPUB).
  - Lors de l'ouverture d'un signet (`?chapter=...&page=...`), `useEpubReader.js` privilégie `book.value.progress?.cfi`, ignorant le chapitre du signet demandé.

---

## 4. Quiz & Narration Audio

- [ ] **Déclencher le quiz automatiquement selon `preferences.quizFrequency` (`useReaderQuiz.js` & `SettingsQuiz.vue`)**
  - Le réglage `quizFrequency` (`page`, `chapter`, `book`) est configurable dans `SettingsQuiz.vue`, mais aucun écouteur ne déclenche automatiquement le quiz en fin de page, de chapitre ou de livre (ouverture manuelle uniquement).
- [ ] **Gérer les bandes dessinées CBZ dans le quiz (`useReaderQuiz.js`)**
  - Les CBZ ont `text: ''` : cliquer sur le bouton Quiz affiche systématiquement `'Ce passage est trop court pour créer un quiz.'` (désactiver le bouton ou adapter le comportement).
- [ ] **Synchroniser la lecture TTS avec l'EPUB et le mode `scroll` (`ReaderView.vue` & `useReaderNarration.js`)**
  - `ReaderView.vue` passe `currentText.value` à `toggleSpeech()`, ce qui ne correspond pas à la page courante `epubjs` et ne lit qu'une tranche en mode `scroll` au lieu du chapitre complet.
- [ ] **Corriger la fiabilité TTS & SFX sur Android WebView (`useReaderNarration.js`)**
  - `window.speechSynthesis` et `utterance.onboundary` ne se déclenchent pas de manière fiable sur Android WebView (empêchant `playContextualSfx` de jouer). Prévoir un pont Capacitor natif.

---

## 5. Performance, Importation & Stockage

- [ ] **Optimiser le chargement des pages CBZ (`app/src/composables/useComicPages.js`)**
  - `useComicPages.js` décompresse et crée des `URL.createObjectURL` pour **toutes** les images du chapitre simultanément (`Promise.all`), risquant un crash mémoire sur mobile pour les gros CBZ. Passer à un chargement paresseux (lazy loading page par page + `URL.revokeObjectURL`).
- [x] **Éviter le découpage "1 page PDF = 1 chapitre" (`app/src/services/bookImporter.js`)**
  - Pour un PDF de 300 pages, le sélecteur de chapitres contient 300 entrées. Regrouper les pages par sections/chapitres logiques ou blocs (ex. 10–15 pages) ou détecter les titres/sommaire PDF (`getOutline()`).
- [ ] **Optimiser le stockage IndexedDB (`app/src/services/bookImporter.js` & `libraryDb.js`)**
  - Actuellement, le `Blob` brut du fichier ET tout le texte extrait sont stockés ensemble dans IndexedDB. Sur mobile, privilégier `@capacitor/filesystem` pour les gros binaires ou séparer le contenu lourd des métadonnées de bibliothèque.

---

## 6. CSS, Layout & Responsive Mobile

- [x] **Masquer `MobileBottomNav.vue` sur `/reader/:id` au lieu de compenser par des marges négatives (`responsive-mobile.css`)**
  - `responsive-mobile.css` utilise des marges négatives fragiles (`margin: -22px -17px calc(-79px - env(safe-area-inset-bottom, 0))`) pour couvrir la barre de navigation mobile dans le lecteur. Masquer proprement `MobileBottomNav` sur la route `reader`.
- [x] **Supprimer le plafond `22px` sur `.reading-text` sur mobile (`app/src/styles/responsive-mobile.css`)**
  - `font-size: min(var(--reader-font-size), 22px)` empêche l'utilisateur d'utiliser des tailles entre `23px` et `32px` sur mobile.
- [x] **Augmenter les tailles de police trop petites sur mobile (`app/src/styles/responsive-mobile.css`)**
  - Plusieurs libellés utilisent `8px`–`10px` (`.reader-book-title`, `.chapter-picker`, `.reader-counter`, `.reader-progress-label`, `.mobile-bottom-nav a`, `.empty-description`), nuisant à la lisibilité et à l'accessibilité.
