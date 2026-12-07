<script setup>
import { ArrowRight, Bookmark, Pause, Play, SkipBack, SkipForward } from '@lucide/vue'

defineProps({
  progressPercent: { type: Number, default: 0 },
  bookmarkCount: { type: Number, default: 0 },
  isSpeaking: { type: Boolean, default: false },
  canGoBack: { type: Boolean, default: false },
  canGoForward: { type: Boolean, default: false },
})
const emit = defineEmits(['previous', 'next', 'toggle-speech'])
</script>

<template>
  <footer class="reader-bottom">
    <div class="reader-bottom-info">
      <span class="reader-progress-label">{{ progressPercent }}% lu</span>
      <span v-if="bookmarkCount" class="bookmark-count"><Bookmark :size="13" />{{ bookmarkCount }}</span>
    </div>
    <div class="reader-bottom-actions">
      <button class="icon-button" aria-label="Page précédente" :disabled="!canGoBack" @click="emit('previous')"><SkipBack :size="19" /></button>
      <button class="play-button" :aria-label="isSpeaking ? 'Arrêter la narration' : 'Lire à voix haute'" @click="emit('toggle-speech')">
        <Pause v-if="isSpeaking" :size="20" fill="currentColor" /><Play v-else :size="20" fill="currentColor" />
      </button>
      <button class="icon-button next-page-button" aria-label="Page suivante" :disabled="!canGoForward" @click="emit('next')"><SkipForward :size="19" /></button>
      <button class="button button-quiet reader-next-button" :disabled="!canGoForward" @click="emit('next')">Continuer <ArrowRight :size="16" /></button>
    </div>
  </footer>
</template>
