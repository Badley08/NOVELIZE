<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, CircleHelp, MapPin } from '@lucide/vue'
import NarrationPlayerBar from '../components/NarrationPlayerBar.vue'
import NarrationPromptBanner from '../components/NarrationPromptBanner.vue'
import ReaderFooter from '../components/ReaderFooter.vue'
import ReaderHeader from '../components/ReaderHeader.vue'
import ReaderQuizDialog from '../components/ReaderQuizDialog.vue'
import ReaderSearchDialog from '../components/ReaderSearchDialog.vue'
import ReaderStage from '../components/ReaderStage.vue'
import { useReaderDocument } from '../js/composables/useReaderDocument'
import { useReaderMarks } from '../js/composables/useReaderMarks'
import { useReaderNarration } from '../js/composables/useReaderNarration'
import { useReaderQuiz } from '../js/composables/useReaderQuiz'
import { useScrollHide } from '../js/composables/useScrollHide'
import { preferences } from '../js/services/preferences'

const router = useRouter()
const epubHost = ref(null)
const promptDismissed = ref(false)
const searchOpen = ref(false)
const { hidden: hudHidden, onScroll: onHudScroll } = useScrollHide()
let marksApiRef = null
const reader = useReaderDocument(epubHost, {
  onEpubSelect: (payload) => marksApiRef?.setExternalSelection(payload),
})
const {
  book, loading, loadError, chapterIndex, pageIndex, chapters, chapter, pages, currentText,
  progressPercent, canGoBack, canGoForward, imageUrls, epubError, isEpub, isComic,
  setChapter, displayCfi, highlightCfi, turnPage, handleScroll, handleEpubHostReady,
} = reader

const marksApi = useReaderMarks(() => ({
  book: book.value,
  chapterIndex: chapterIndex.value,
  pageIndex: pageIndex.value,
  currentText: currentText.value,
  onHighlightCfi: highlightCfi,
}))
marksApiRef = marksApi
const { selectionText, selectionAvailable, captureSelection, selectWordAtPoint, addBookmark, highlightSelection, markManualStop } = marksApi

const quizApi = useReaderQuiz((scope) => {
  if (scope === 'book') return chapters.value.map((item) => item.text).join('\n')
  if (scope === 'chapter') return chapter.value?.text ?? ''
  return currentText.value
})
const { open: quizOpen, currentQuestion, currentIndex, questions, answer, checked, start: startQuiz, selectAnswer, next: nextQuiz } = quizApi

const narrationApi = useReaderNarration()
const {
  isSpeaking, isPaused, activeSentence, sentenceIndex, totalSentences, sleepMinutes,
  toggle: toggleSpeech, stop: stopSpeech, previousSentence, nextSentence, setSleepTimer,
} = narrationApi

const sleepOptions = [0, 15, 30, 45, 60]
function cycleSleepTimer() {
  const idx = sleepOptions.indexOf(sleepMinutes.value)
  setSleepTimer(sleepOptions[(idx + 1) % sleepOptions.length])
}

function setEpubHost(element) {
  epubHost.value = element
  handleEpubHostReady(element)
}

function toggleNarration() {
  promptDismissed.value = true
  const textToSpeak = (preferences.readingMode === 'scroll' || isEpub.value)
    ? (chapter.value?.text || currentText.value)
    : currentText.value

  toggleSpeech(
    textToSpeak,
    { title: book.value?.title, author: book.value?.author, cover: book.value?.cover },
    () => {
      if (chapterIndex.value + 1 < chapters.value.length) {
        setChapter(chapterIndex.value + 1)
      }
    },
  )
}

function jumpToManualStop() {
  const stop = book.value?.manualStop
  if (!stop) return
  if (isEpub.value && stop.cfiRange) {
    displayCfi(stop.cfiRange)
    return
  }
  setChapter(stop.chapter ?? 0)
}
function exitReader() {
  stopSpeech()
  router.push('/')
}

// Auto-trigger chapter quiz when moving forward to a new chapter if enabled
watch(chapterIndex, (nextIdx, prevIdx) => {
  if (
    preferences.quizEnabled
    && preferences.quizFrequency === 'chapter'
    && nextIdx > prevIdx
    && !isComic.value
    && (chapters.value[prevIdx]?.text?.length ?? 0) > 250
  ) {
    startQuiz()
  }
})

onBeforeUnmount(stopSpeech)
</script>

<template>
  <section class="reader-page" :data-theme="preferences.theme" :class="{ 'reader-pages-mode': preferences.readingMode === 'pages', 'reader-scroll-mode': preferences.readingMode === 'scroll' }">
    <div v-if="loading" class="loading-state reader-loading" role="status"><span class="loading-spinner"></span> Ouverture du livre local…</div>
    <div v-else-if="loadError" class="reader-error">
      <button class="back-link" @click="exitReader"><ArrowLeft :size="17" /> Retour à la bibliothèque</button>
      <div class="empty-filter-icon"><CircleHelp :size="25" /></div>
      <h1>Impossible d’ouvrir ce livre</h1>
      <p>{{ loadError }}</p>
    </div>
    <template v-else-if="book">
      <ReaderHeader
        :title="book.title"
        :author="book.author"
        :chapter="chapter"
        :chapters="chapters"
        :chapter-index="chapterIndex"
        :font-size="preferences.fontSize"
        :progress-percent="progressPercent"
        :selection-available="selectionAvailable"
        :quiz-enabled="preferences.quizEnabled && !isComic"
        :hidden="hudHidden"
        @back="exitReader"
        @chapter="setChapter"
        @font-size="preferences.fontSize = $event"
        @highlight="highlightSelection"
        @bookmark="addBookmark"
        @mark-stop="markManualStop"
        @quiz="startQuiz"
        @search="searchOpen = true"
      />
      <ReaderStage
        :book="book"
        :chapter="chapter"
        :chapter-index="chapterIndex"
        :page-index="pageIndex"
        :pages="pages"
        :current-text="currentText"
        :comic-image-url="imageUrls[pageIndex]"
        :is-epub="isEpub"
        :is-comic="isComic"
        :selection-text="selectionText"
        :preferences="preferences"
        :active-sentence="activeSentence"
        @epub-host-ready="setEpubHost"
        @capture-selection="captureSelection"
        @long-press-word="({ clientX, clientY }) => selectWordAtPoint(clientX, clientY)"
        @highlight="highlightSelection"
        @bookmark="addBookmark"
        @mark-stop="markManualStop"
        @turn-page="turnPage"
        @toggle-hud="hudHidden = !hudHidden"
        @scroll="(e) => { handleScroll(e); onHudScroll(e); }"
      />
      <p v-if="epubError" class="inline-error" role="alert">{{ epubError }}</p>

      <button
        v-if="book.manualStop && book.manualStop.chapter !== chapterIndex"
        class="glass-panel fixed right-4 bottom-20 z-30 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-amber-200 shadow-xl"
        @click="jumpToManualStop"
      >
        <MapPin :size="14" /> Revenir à mon arrêt
      </button>

      <NarrationPromptBanner
        :open="!loading && !isComic && !isSpeaking && !promptDismissed"
        :book-title="book.title"
        @listen="toggleNarration"
        @dismiss="promptDismissed = true"
      />

      <NarrationPlayerBar
        :is-speaking="isSpeaking"
        :is-paused="isPaused"
        :sentence-index="sentenceIndex"
        :total-sentences="totalSentences"
        :sleep-minutes="sleepMinutes"
        :active-sentence="activeSentence"
        @toggle="toggleNarration"
        @stop="stopSpeech"
        @prev="previousSentence"
        @next="nextSentence"
        @cycle-timer="cycleSleepTimer"
      />

      <ReaderFooter
        :progress-percent="progressPercent"
        :bookmark-count="book.bookmarks?.length ?? 0"
        :is-speaking="isSpeaking && !isPaused"
        :can-go-back="canGoBack"
        :can-go-forward="canGoForward"
        @previous="turnPage(-1)"
        @next="turnPage(1)"
        @toggle-speech="toggleNarration"
      />
    </template>

    <ReaderSearchDialog
      :open="searchOpen"
      :chapters="chapters"
      @select-chapter="setChapter"
      @close="searchOpen = false"
    />

    <ReaderQuizDialog
      :open="quizOpen"
      :question="currentQuestion"
      :current-index="currentIndex"
      :total="questions.length"
      :answer="answer"
      :checked="checked"
      @answer="selectAnswer"
      @next="nextQuiz"
      @close="quizOpen = false"
    />
  </section>
</template>
