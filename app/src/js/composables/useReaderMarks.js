import { ref } from 'vue'
import { updateBook } from '../services/library'
import { notify } from '../services/notifications'

export function useReaderMarks(getLocation) {
  const selectionText = ref('')
  const selectionCfi = ref('')
  const selectionAvailable = ref(false)

  function captureSelection() {
    const text = window.getSelection()?.toString().trim() ?? ''
    selectionText.value = text.length > 300 ? text.slice(0, 300) : text
    selectionCfi.value = ''
    selectionAvailable.value = Boolean(selectionText.value)
  }

  function setExternalSelection({ text, cfiRange = '' }) {
    const clean = (text || '').trim()
    selectionText.value = clean.length > 300 ? clean.slice(0, 300) : clean
    selectionCfi.value = cfiRange
    selectionAvailable.value = Boolean(selectionText.value)
  }

  function selectWordAtPoint(clientX, clientY) {
    try {
      let range = null
      if (document.caretRangeFromPoint) {
        range = document.caretRangeFromPoint(clientX, clientY)
      } else if (document.caretPositionFromPoint) {
        const pos = document.caretPositionFromPoint(clientX, clientY)
        if (pos) {
          range = document.createRange()
          range.setStart(pos.offsetNode, pos.offset)
          range.setEnd(pos.offsetNode, pos.offset)
        }
      }
      if (!range || range.startContainer.nodeType !== Node.TEXT_NODE) return
      const content = range.startContainer.textContent || ''
      let start = range.startOffset
      let end = range.startOffset
      while (start > 0 && /[\p{L}\p{N}’'-]/u.test(content[start - 1])) start -= 1
      while (end < content.length && /[\p{L}\p{N}’'-]/u.test(content[end])) end += 1
      if (end > start) {
        range.setStart(range.startContainer, start)
        range.setEnd(range.startContainer, end)
        const sel = window.getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
        captureSelection()
      }
    } catch {
      // Ignore unsupported caret lookup
    }
  }

  async function saveMark(kind) {
    const { book, chapterIndex, pageIndex, currentText, onHighlightCfi } = getLocation()
    if (!book) return
    const quote = selectionText.value || currentText.slice(0, 120)
    const marker = {
      id: crypto.randomUUID(),
      chapter: chapterIndex,
      page: pageIndex,
      cfiRange: selectionCfi.value || undefined,
      label: quote ? quote.replace(/\s+/g, ' ').slice(0, 64) : `Section ${chapterIndex + 1}`,
      quote,
      createdAt: Date.now(),
    }

    try {
      if (kind === 'stop') {
        const updated = await updateBook(book.id, { manualStop: marker })
        Object.assign(book, updated)
        selectionText.value = ''
        selectionCfi.value = ''
        selectionAvailable.value = false
        window.getSelection()?.removeAllRanges()
        notify('Point d’arrêt enregistré : vous pourrez revenir ici à tout moment.')
        return
      }

      const field = kind === 'highlight' ? 'highlights' : 'bookmarks'
      const values = book[field] ?? []
      const updated = await updateBook(book.id, { [field]: [...values, marker] })
      Object.assign(book, updated)
      if (kind === 'highlight' && marker.cfiRange) onHighlightCfi?.(marker.cfiRange)
      selectionText.value = ''
      selectionCfi.value = ''
      selectionAvailable.value = false
      window.getSelection()?.removeAllRanges()
      notify(kind === 'highlight' ? 'Passage surligné.' : 'Passage ajouté aux signets.')
    } catch (error) {
      console.error('Impossible d’enregistrer ce repère.', error)
      notify(error.message, 'error')
    }
  }

  return {
    selectionText,
    selectionAvailable,
    captureSelection,
    setExternalSelection,
    selectWordAtPoint,
    addBookmark: () => saveMark('bookmark'),
    highlightSelection: () => saveMark('highlight'),
    markManualStop: () => saveMark('stop'),
  }
}
