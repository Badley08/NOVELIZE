import { onBeforeUnmount, toRaw, watch } from 'vue'
import { useRoute } from 'vue-router'
import { notify } from '../services/notifications'
import { preferences } from '../services/preferences'

export function useEpubReader({
  book, chapters, chapter, epubHost, isEpub, saveProgress,
  setChapterIndex, setPageIndex, setPageCount, setError, onEpubSelect,
}) {
  const route = useRoute()
  let epubBook
  let rendition
  let opening = false

  function destroy() {
    rendition?.destroy()
    epubBook?.destroy()
    rendition = undefined
    epubBook = undefined
    opening = false
  }

  function applyStyle() {
    if (!rendition) return
    const themes = {
      light: { background: '#FAFAF9', color: '#1C1917' },
      sepia: { background: '#F4ECD8', color: '#433422' },
      night: { background: '#121214', color: '#E4E4E7' },
      dynamic: { background: '#13111C', color: '#EDE9FE' },
    }
    const colors = themes[preferences.theme] ?? themes.dynamic
    const font = preferences.customFonts?.find((item) => item.family === preferences.fontFamily)?.family
    const fonts = {
      literary: 'Georgia, "Times New Roman", serif',
      system: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
      dyslexic: 'Verdana, Arial, sans-serif',
    }
    rendition.themes.default({
      body: {
        color: `${colors.color} !important`,
        background: `${colors.background} !important`,
        'font-family': `${font ? `"${font}", Georgia, serif` : (fonts[preferences.fontFamily] ?? fonts.literary)} !important`,
        'font-size': `${preferences.fontSize}px !important`,
        'line-height': `${preferences.lineHeight} !important`,
        padding: '1.15em !important',
      },
      p: { 'line-height': `${preferences.lineHeight} !important` },
    })
  }

  async function displayChapter(index) {
    const target = chapters.value[index]?.href
    if (!target || !rendition) return
    try {
      await rendition.display(target)
    } catch (error) {
      console.error('Impossible d’ouvrir cette section EPUB.', error)
      notify('Cette section ne peut pas être ouverte.', 'error')
    }
  }

  async function open() {
    if (!isEpub.value || !epubHost.value || !book.value || rendition || opening) return
    opening = true
    try {
      const { default: ePub } = await import('epubjs')
      const rawFile = toRaw(book.value).file
      const input = rawFile instanceof Blob ? await rawFile.arrayBuffer() : rawFile
      epubBook = ePub(input)
      await epubBook.ready
      rendition = epubBook.renderTo(epubHost.value, {
        width: '100%',
        height: '100%',
        flow: preferences.readingMode === 'scroll' ? 'scrolled-doc' : 'paginated',
        spread: 'none',
        allowScriptedContent: false,
      })
      applyStyle()
      rendition.on('relocated', (location) => {
        const index = Math.max(0, location.start?.index ?? 0)
        const item = epubBook.spine.items[index]
        const foundIndex = chapters.value.findIndex((entry) => entry.href === item?.href)
        if (foundIndex >= 0) setChapterIndex(foundIndex)
        setPageIndex(Math.max(0, (location.start?.displayed?.page ?? 1) - 1))
        setPageCount(location.start?.displayed?.total ?? 0)
        if (location.start?.cfi) void saveProgress(location.start.cfi)
      })

      rendition.on('selected', (cfiRange, contents) => {
        const text = contents?.window?.getSelection?.()?.toString?.()?.trim() || ''
        if (text) onEpubSelect?.({ text, cfiRange })
      })

      for (const hl of book.value?.highlights ?? []) {
        if (hl.cfiRange) {
          try {
            rendition.annotations.add('highlight', hl.cfiRange, {}, null, 'hl', { fill: 'rgba(108, 92, 231, 0.35)' })
          } catch {
            // Ignore invalid CFI
          }
        }
      }

      const hasExplicitChapter = Number.isFinite(Number.parseInt(route.query.chapter, 10))
      const target = hasExplicitChapter ? chapter.value?.href : (book.value.progress?.cfi || chapter.value?.href)
      await rendition.display(target || undefined)
      setError('')
    } catch (error) {
      console.error('Impossible d’afficher le contenu EPUB.', error)
      setError('La mise en page de ce fichier EPUB n’a pas pu être affichée.')
      destroy()
    } finally {
      opening = false
    }
  }

  function turnPage(direction) {
    if (!rendition) return
    const move = direction > 0 ? rendition.next() : rendition.prev()
    move.catch((error) => console.error('Impossible de tourner la page EPUB.', error))
  }

  watch(
    () => [preferences.theme, preferences.fontFamily, preferences.fontSize, preferences.lineHeight],
    applyStyle,
  )

  watch(() => preferences.readingMode, async (mode) => {
    if (!rendition) return
    try {
      const currentCfi = rendition.currentLocation()?.start?.cfi
      await rendition.flow(mode === 'scroll' ? 'scrolled-doc' : 'paginated')
      await rendition.display(currentCfi || chapter.value?.href)
    } catch (error) {
      console.error('Impossible de modifier le mode de lecture EPUB.', error)
      notify('Le mode de lecture EPUB n’a pas pu être modifié.', 'error')
    }
  })

  function highlightCfi(cfiRange) {
    if (!rendition || !cfiRange) return
    try {
      rendition.annotations.add('highlight', cfiRange, {}, null, 'hl', { fill: 'rgba(108, 92, 231, 0.35)' })
    } catch {
      // Ignore
    }
  }

  function displayCfi(cfi) {
    if (!rendition || !cfi) return
    void rendition.display(cfi)
  }

  onBeforeUnmount(destroy)

  return { destroy, open, displayChapter, displayCfi, highlightCfi, turnPage }
}
