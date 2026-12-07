<script setup>
import {
  ArrowLeft, AudioLines, Bookmark, BookOpen, ChevronDown, CircleHelp,
  Highlighter, List, MapPin, Minus, Plus, Search, Settings2,
} from '@lucide/vue'
import { preferences } from '../js/services/preferences'

defineProps({
  title: { type: String, default: '' },
  author: { type: String, default: '' },
  chapter: { type: Object, default: null },
  chapters: { type: Array, default: () => [] },
  chapterIndex: { type: Number, default: 0 },
  fontSize: { type: Number, default: 19 },
  progressPercent: { type: Number, default: 0 },
  selectionAvailable: { type: Boolean, default: false },
  quizEnabled: { type: Boolean, default: true },
  hidden: { type: Boolean, default: false },
})

const emit = defineEmits(['back', 'chapter', 'highlight', 'bookmark', 'mark-stop', 'quiz', 'search', 'font-size'])
</script>

<template>
  <header class="reader-topbar" :class="{ 'nav-hidden': hidden }">
    <button class="icon-button reader-back" aria-label="Retour à la bibliothèque" @click="emit('back')"><ArrowLeft :size="20" /></button>
    <div class="reader-book-title">
      <strong>{{ title }}</strong>
      <span>{{ author }}<template v-if="chapter"> · {{ chapter.title }}</template></span>
    </div>
    <div class="reader-toolbar">
      <div class="mode-control" aria-label="Mode de lecture">
        <button :class="{ active: preferences.readingMode === 'scroll' }" aria-label="Lecture en défilement" title="Défilement" @click="preferences.readingMode = 'scroll'"><AudioLines :size="17" /></button>
        <button :class="{ active: preferences.readingMode === 'pages' }" aria-label="Lecture page par page" title="Page par page" @click="preferences.readingMode = 'pages'"><BookOpen :size="17" /></button>
      </div>
      <button class="icon-button reader-tool-button" aria-label="Surligner le texte sélectionné" :disabled="!selectionAvailable" @click="emit('highlight')"><Highlighter :size="18" /></button>
      <button class="icon-button reader-tool-button" aria-label="Marquer où je me suis arrêté" title="Marquer arrêt ici" @click="emit('mark-stop')"><MapPin :size="18" /></button>
      <button class="icon-button reader-tool-button" aria-label="Ajouter un signet" @click="emit('bookmark')"><Bookmark :size="18" /></button>
      <button class="icon-button reader-tool-button" aria-label="Rechercher dans le livre" title="Rechercher" @click="emit('search')"><Search :size="18" /></button>
      <button v-if="quizEnabled" class="icon-button reader-tool-button" aria-label="Créer un quiz depuis le livre" @click="emit('quiz')"><CircleHelp :size="18" /></button>
      <RouterLink class="icon-button reader-tool-button" to="/settings/reading" aria-label="Réglages de lecture"><Settings2 :size="18" /></RouterLink>
    </div>
  </header>
  <div class="reader-progress-line"><span :style="{ width: `${progressPercent}%` }"></span></div>
  <div class="reader-controls">
    <div class="chapter-picker-wrap">
      <button v-if="hidden" class="icon-button mr-1" aria-label="Retour à la bibliothèque" title="Retour à la bibliothèque" @click="emit('back')"><ArrowLeft :size="17" /></button>
      <label class="chapter-picker">
        <List :size="16" />
        <select :value="chapterIndex" aria-label="Choisir une section" @change="emit('chapter', Number($event.target.value))">
          <option v-for="(item, index) in chapters" :key="`${index}-${item.title}`" :value="index">{{ item.title }}</option>
        </select>
        <ChevronDown :size="15" />
      </label>
    </div>
    <div class="reader-counter">
      <button class="icon-button" aria-label="Réduire le texte" :disabled="fontSize <= 14" @click="emit('font-size', Math.max(14, fontSize - 1))"><Minus :size="16" /></button>
      <span>{{ fontSize }} px</span>
      <button class="icon-button" aria-label="Agrandir le texte" :disabled="fontSize >= 32" @click="emit('font-size', Math.min(32, fontSize + 1))"><Plus :size="16" /></button>
    </div>
  </div>
</template>
