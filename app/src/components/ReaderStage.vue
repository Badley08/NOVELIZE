<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gsap } from 'gsap'
import { BookmarkCheck, Highlighter, MapPin } from '@lucide/vue'
import { isMotionEnabled } from '../js/services/motion'

const props = defineProps({
  book: { type: Object, required: true },
  chapter: { type: Object, default: null },
  chapterIndex: { type: Number, default: 0 },
  pageIndex: { type: Number, default: 0 },
  pages: { type: Array, default: () => [] },
  currentText: { type: String, default: '' },
  comicImageUrl: { type: String, default: '' },
  isEpub: { type: Boolean, default: false },
  isComic: { type: Boolean, default: false },
  selectionText: { type: String, default: '' },
  preferences: { type: Object, required: true },
  activeSentence: { type: String, default: '' },
})
const emit = defineEmits(['capture-selection', 'long-press-word', 'highlight', 'bookmark', 'mark-stop', 'scroll', 'epub-host-ready', 'turn-page', 'toggle-hud'])
const epubHost = ref(null)
const pageSurface = ref(null)
let pageTransition
let touchStartX = 0
let touchStartY = 0
let longPressTimer = null
let longPressFired = false

function clearLongPress() {
  if (longPressTimer) {
    window.clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

function onPointerDown(event) {
  clearLongPress()
  longPressFired = false
  const { clientX, clientY } = event
  longPressTimer = window.setTimeout(() => {
    longPressFired = true
    emit('long-press-word', { clientX, clientY })
  }, 460)
}

function onPointerMove(event) {
  if (!longPressTimer) return
  if (Math.abs(event.movementX) > 6 || Math.abs(event.movementY) > 6) clearLongPress()
}

function onTouchStart(event) {
  const touch = event.touches?.[0]
  if (!touch) return
  touchStartX = touch.clientX
  touchStartY = touch.clientY
}

function onTouchEnd(event) {
  emit('capture-selection')
  if (props.preferences.readingMode !== 'pages' || props.isEpub) return
  const touch = event.changedTouches?.[0]
  if (!touch) return
  const dx = touch.clientX - touchStartX
  const dy = touch.clientY - touchStartY
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    emit('turn-page', dx < 0 ? 1 : -1)
  }
}

function onPaperClick(event) {
  if (longPressFired) {
    longPressFired = false
    return
  }
  if (window.getSelection()?.toString().trim()) return
  if (props.preferences.readingMode !== 'pages' || props.isEpub) {
    emit('toggle-hud')
    return
  }
  const rect = event.currentTarget.getBoundingClientRect()
  const ratio = (event.clientX - rect.left) / Math.max(1, rect.width)
  if (ratio < 0.22) emit('turn-page', -1)
  else if (ratio > 0.78) emit('turn-page', 1)
  else emit('toggle-hud')
}

const paragraphs = computed(() => props.preferences.readingMode === 'scroll'
  ? (props.chapter?.text ?? '').split(/\n{2,}/).filter(Boolean)
  : [props.currentText])

const chapterHighlights = computed(() => (props.book?.highlights ?? [])
  .filter((item) => item.chapter === props.chapterIndex && (item.quote || item.text))
  .flatMap((item) => (item.quote || item.text).split(/\n+/).map((s) => s.trim()).filter(Boolean)))

function splitParagraphSegments(text) {
  const needles = [...chapterHighlights.value]
  const stopParts = props.book?.manualStop?.chapter === props.chapterIndex
    ? (props.book?.manualStop?.quote || '').split(/\n+/).map((s) => s.trim()).filter(Boolean)
    : []
  for (const sp of stopParts) needles.unshift(sp)
  const active = props.activeSentence?.trim()
  if (active && active.length > 3) needles.unshift(active)

  if (!needles.length) return [{ text, type: 'normal' }]

  let segments = [{ text, type: 'normal' }]
  for (const needle of needles) {
    const type = needle === active ? 'speaking' : stopParts.includes(needle) ? 'stop' : 'highlight'
    const nextSegments = []
    for (const seg of segments) {
      if (seg.type !== 'normal') {
        nextSegments.push(seg)
        continue
      }
      let idx = seg.text.indexOf(needle)
      let matchLen = needle.length
      if (idx === -1) {
        const lowerIdx = seg.text.toLowerCase().indexOf(needle.toLowerCase())
        if (lowerIdx !== -1) idx = lowerIdx
      }
      if (idx === -1) {
        nextSegments.push(seg)
        continue
      }
      if (idx > 0) nextSegments.push({ text: seg.text.slice(0, idx), type: 'normal' })
      nextSegments.push({ text: seg.text.slice(idx, idx + matchLen), type })
      if (idx + matchLen < seg.text.length) {
        nextSegments.push({ text: seg.text.slice(idx + matchLen), type: 'normal' })
      }
    }
    segments = nextSegments
  }
  return segments
}

watch(
  () => [props.chapterIndex, props.pageIndex],
  ([chapter, page], [previousChapter, previousPage]) => {
    if (!pageSurface.value || props.isEpub || props.preferences.readingMode !== 'pages' || !isMotionEnabled() || !props.preferences.pageTurnAnimations) return
    const forward = chapter > previousChapter || (chapter === previousChapter && page > previousPage)
    pageTransition?.kill()
    pageTransition = gsap.fromTo(pageSurface.value, {
      autoAlpha: 0.72,
      rotationY: forward ? -8 : 8,
      x: forward ? 18 : -18,
      transformPerspective: 1000,
    }, {
      autoAlpha: 1,
      rotationY: 0,
      x: 0,
      duration: 0.32,
      ease: 'power3.out',
    })
  },
  { flush: 'post' },
)

watch(
  () => [props.isEpub, props.book?.id],
  () => {
    if (props.isEpub && epubHost.value) emit('epub-host-ready', epubHost.value)
  },
  { flush: 'post' },
)

onMounted(() => {
  if (props.isEpub && epubHost.value) emit('epub-host-ready', epubHost.value)
})
onBeforeUnmount(() => pageTransition?.kill())
</script>

<template>
  <main class="reader-stage" @scroll.passive="emit('scroll', $event)">
    <div v-if="isEpub" ref="epubHost" id="epub-reader" class="epub-host" aria-label="Texte du livre EPUB"></div>
    <div v-else-if="isComic" ref="pageSurface" class="comic-page" @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
      <img v-if="comicImageUrl" :src="comicImageUrl" :alt="`Page ${pageIndex + 1} de ${book.title}`">
    </div>
    <article v-else ref="pageSurface" class="reading-paper" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="clearLongPress" @pointercancel="clearLongPress" @mouseup="emit('capture-selection')" @touchstart.passive="onTouchStart" @touchend="onTouchEnd" @click="onPaperClick">
      <header class="chapter-heading">
        <span class="chapter-overline">SECTION {{ String(chapterIndex + 1).padStart(2, '0') }}</span>
        <h1>{{ chapter?.title }}</h1>
        <span class="chapter-divider"></span>
      </header>
      <div
        class="reading-text"
        :class="{ 'font-dyslexic': preferences.fontFamily === 'dyslexic' }"
      >
        <p v-for="(paragraph, index) in paragraphs" :key="`${chapterIndex}-${pageIndex}-${index}`">
          <template v-for="(seg, sIdx) in splitParagraphSegments(paragraph)" :key="sIdx">
            <mark v-if="seg.type === 'speaking'" class="reader-speaking-highlight">{{ seg.text }}</mark>
            <mark v-else-if="seg.type === 'stop'" class="reader-stop-marker" title="Point d'arrêt manuel">{{ seg.text }}</mark>
            <mark v-else-if="seg.type === 'highlight'" class="reader-highlight">{{ seg.text }}</mark>
            <template v-else>{{ seg.text }}</template>
          </template>
        </p>
      </div>
      <div v-if="selectionText" class="selection-actions glass-panel">
        <span>{{ selectionText }}</span>
        <button class="icon-button" aria-label="Marquer où je me suis arrêté" title="Marquer arrêt ici" @click="emit('mark-stop')"><MapPin :size="16" /></button>
        <button class="icon-button" aria-label="Surligner cette sélection" title="Surligner" @click="emit('highlight')"><Highlighter :size="16" /></button>
        <button class="icon-button" aria-label="Ajouter cette sélection aux signets" title="Signet" @click="emit('bookmark')"><BookmarkCheck :size="16" /></button>
      </div>
      <footer class="page-footer">
        <span>{{ book.title }}</span>
        <span>{{ pageIndex + 1 }}<template v-if="pages.length > 1"> / {{ pages.length }}</template></span>
      </footer>
    </article>
  </main>
</template>
