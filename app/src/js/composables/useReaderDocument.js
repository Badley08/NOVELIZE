import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getBook } from '../services/libraryDb'
import { updateBook } from '../services/library'
import { notify } from '../services/notifications'
import { preferences } from '../services/preferences'
import { recordReadingDay } from '../services/readingActivity'
import { useComicPages } from './useComicPages'
import { useEpubReader } from './useEpubReader'
import { playPageTurnSound } from '../utils/pageTurnSound'

export function useReaderDocument(epubHost, { onEpubSelect } = {}) {
  const route = useRoute()
  const book = ref(null)
  const loading = ref(true)
  const loadError = ref('')
  const epubError = ref('')
  const chapterIndex = ref(0)
  const pageIndex = ref(0)
  const epubPageCount = ref(0)
  const isEpub = computed(() => book.value?.format === 'EPUB')
  const isComic = computed(() => book.value?.format === 'CBZ')
  const chapters = computed(() => book.value?.chapters ?? [])
  const chapter = computed(() => chapters.value[chapterIndex.value])
  const pageLimit = computed(() => Math.max(850, Math.round(1500 * (19 / preferences.fontSize))))
  const pages = computed(() => paginate(chapter.value?.text ?? '', pageLimit.value))
  const pageCount = computed(() => isEpub.value
    ? Math.max(1, epubPageCount.value || pages.value.length)
    : isComic.value ? Math.max(1, comics.imageUrls.value.length) : pages.value.length)
  const currentText = computed(() => pages.value[pageIndex.value] ?? '')
  const progressPercent = computed(() => {
    const count = Math.max(1, chapters.value.length)
    return Math.min(100, Math.round(((chapterIndex.value + (pageIndex.value + 1) / pageCount.value) / count) * 100))
  })
  const canGoBack = computed(() => chapterIndex.value > 0 || pageIndex.value > 0)
  const canGoForward = computed(() => preferences.readingMode === 'scroll'
    ? chapterIndex.value < chapters.value.length - 1
    : chapterIndex.value < chapters.value.length - 1 || pageIndex.value < pageCount.value - 1)

  let saveTimer
  let loadToken = 0

  function paginate(text, limit) {
    const result = []
    let page = ''
    for (const paragraph of text.split(/\n{2,}/).filter(Boolean)) {
      for (const word of paragraph.trim().split(/\s+/)) {
        if (page.length + word.length + 1 > limit && page) {
          result.push(page.trim())
          page = ''
        }
        page += `${word} `
      }
      page += '\n\n'
    }
    if (page.trim()) result.push(page.trim())
    return result.length ? result : ['']
  }

  async function saveProgress(cfi) {
    if (!book.value) return
    const progress = { chapter: chapterIndex.value, page: pageIndex.value, percent: progressPercent.value }
    if (cfi) progress.cfi = cfi
    try {
      book.value = await updateBook(book.value.id, { progress, lastReadAt: Date.now() })
    } catch (error) {
      console.error('Impossible d’enregistrer votre progression.', error)
      notify('Votre progression n’a pas pu être enregistrée.', 'error')
    }
  }

  function scheduleSave() {
    window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(saveProgress, 650)
  }

  const comics = useComicPages(book, chapter)
  const epub = useEpubReader({
    book,
    chapters,
    chapter,
    epubHost,
    isEpub,
    saveProgress,
    setChapterIndex: (index) => { chapterIndex.value = index },
    setPageIndex: (index) => { pageIndex.value = index },
    setPageCount: (count) => { epubPageCount.value = count },
    setError: (message) => { epubError.value = message },
    onEpubSelect,
  })

  async function loadBook() {
    const token = ++loadToken
    loading.value = true
    loadError.value = ''
    epub.destroy()
    comics.clear()

    try {
      const loaded = await getBook(route.params.id)
      if (token !== loadToken) return
      if (!loaded) throw new Error('Ce livre n’est plus disponible dans la bibliothèque de cet appareil.')
      book.value = loaded
      recordReadingDay()
      const requestedChapter = Number.parseInt(route.query.chapter, 10)
      const requestedPage = Number.parseInt(route.query.page, 10)
      chapterIndex.value = Number.isFinite(requestedChapter)
        ? Math.min(Math.max(0, requestedChapter), Math.max(0, loaded.chapters.length - 1))
        : (loaded.progress?.chapter ?? 0)
      pageIndex.value = Math.max(0, Number.isFinite(requestedPage) ? requestedPage : (loaded.progress?.page ?? 0))
      if (isComic.value) await comics.load()
      if (token !== loadToken) return
      pageIndex.value = Math.min(pageIndex.value, Math.max(0, pageCount.value - 1))
      loading.value = false
      await nextTick()
      if (isEpub.value && epubHost.value) await epub.open()
    } catch (error) {
      if (token !== loadToken) return
      console.error('Impossible d’ouvrir ce livre.', error)
      loadError.value = error.message || 'Impossible d’ouvrir ce livre.'
      loading.value = false
    }
  }

  function setChapter(index) {
    chapterIndex.value = Math.max(0, Math.min(index, chapters.value.length - 1))
    pageIndex.value = 0
    if (isEpub.value) void epub.displayChapter(chapterIndex.value)
    if (isComic.value) comics.load().catch((error) => {
      console.error('Impossible de charger les pages de cette archive.', error)
      notify(error.message, 'error')
    })
    scheduleSave()
  }

  function turnPage(direction) {
    playPageTurnSound()
    if (isEpub.value) {
      epub.turnPage(direction)
      return
    }

    if (preferences.readingMode === 'scroll') {
      const target = chapterIndex.value + direction
      if (target < 0 || target >= chapters.value.length) return
      chapterIndex.value = target
      pageIndex.value = 0
    } else if (direction > 0 && pageIndex.value + 1 < pageCount.value) {
      pageIndex.value += 1
    } else if (direction < 0 && pageIndex.value > 0) {
      pageIndex.value -= 1
    } else {
      setChapter(chapterIndex.value + direction)
    }
    scheduleSave()
  }

  function handleScroll(event) {
    if (preferences.readingMode !== 'scroll' || isEpub.value || isComic.value) return
    const stage = event.currentTarget
    const distance = stage.scrollHeight - stage.clientHeight
    if (distance <= 0) return
    pageIndex.value = Math.min(pageCount.value - 1, Math.floor((stage.scrollTop / distance) * pageCount.value))
    scheduleSave()
  }

  function handleEpubHostReady(element) {
    epubHost.value = element
    if (!loading.value && isEpub.value) void epub.open()
  }

  function handleKeydown(event) {
    if (event.key === 'ArrowRight') turnPage(1)
    else if (event.key === 'ArrowLeft') turnPage(-1)
  }

  watch(() => route.params.id, loadBook)
  watch(() => preferences.fontSize, () => {
    pageIndex.value = Math.min(pageIndex.value, pages.value.length - 1)
  })
  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
    void loadBook()
  })
  onBeforeUnmount(() => {
    window.clearTimeout(saveTimer)
    window.removeEventListener('keydown', handleKeydown)
    comics.clear()
    epub.destroy()
  })

  return {
    book, loading, loadError, chapterIndex, pageIndex, chapters, chapter, pages, pageCount,
    currentText, progressPercent, canGoBack, canGoForward, imageUrls: comics.imageUrls,
    epubError, isEpub, isComic, setChapter, displayCfi: epub.displayCfi, highlightCfi: epub.highlightCfi, turnPage, handleScroll,
    handleEpubHostReady, saveProgress,
  }
}
