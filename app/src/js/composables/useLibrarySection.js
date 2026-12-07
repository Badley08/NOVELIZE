import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { addBook, library, removeBook, updateBook } from '../services/library'
import { notify } from '../services/notifications'

export function useLibrarySection() {
  const route = useRoute()
  const router = useRouter()
  const search = ref('')
  const sortByTitle = ref(false)
  const importing = ref(false)
  const duplicateDialog = ref({ open: false, names: [], pendingFiles: [] })
  const folderFormat = computed(() => route.query.format?.toString().toUpperCase() ?? '')
  const formats = computed(() => [...new Set(library.books.map((book) => book.format))].sort())
  const section = computed(() => ({
    library: { eyebrow: 'VOTRE ESPACE DE LECTURE', title: 'Votre bibliothèque', description: 'Retrouvez ici les livres que vous avez ajoutés.' },
    folders: { eyebrow: 'VOTRE COLLECTION', title: 'Parcourir par format', description: 'Retrouvez vos fichiers par type de document.' },
    recent: { eyebrow: 'REPRENDRE VOTRE LECTURE', title: 'Récemment ouverts', description: 'Vos lectures les plus récentes, toujours à portée de main.' },
    favorites: { eyebrow: 'VOS INDISPENSABLES', title: 'Favoris', description: 'Les livres que vous avez choisis de garder près de vous.' },
    bookmarks: { eyebrow: 'VOTRE REPÈRE', title: 'Signets', description: 'Retrouvez les passages marqués dans vos livres.' },
  }[route.name] ?? { eyebrow: 'VOTRE ESPACE DE LECTURE', title: 'Bibliothèque', description: '' }))

  const visibleBooks = computed(() => {
    let books = [...library.books]
    if (route.name === 'favorites') books = books.filter((book) => book.favorite)
    if (route.name === 'bookmarks') books = books.filter((book) => book.bookmarks?.length)
    if (route.name === 'recent') books = books.filter((book) => book.lastReadAt).sort((a, b) => b.lastReadAt - a.lastReadAt)
    if (route.name === 'folders' && folderFormat.value) books = books.filter((book) => book.format === folderFormat.value)

    const query = search.value.trim().toLocaleLowerCase()
    if (query) books = books.filter((book) => `${book.title} ${book.author} ${book.fileName}`.toLocaleLowerCase().includes(query))
    return books.sort((left, right) => sortByTitle.value
      ? left.title.localeCompare(right.title, undefined, { sensitivity: 'base' })
      : (right.lastReadAt ?? right.importedAt) - (left.lastReadAt ?? left.importedAt))
  })

  async function runImport(files) {
    if (!files.length) return
    importing.value = true
    const outcomes = await Promise.allSettled(files.map((file) => addBook(file)))
    importing.value = false
    const added = outcomes.filter((outcome) => outcome.status === 'fulfilled').length
    const failed = outcomes.filter((outcome) => outcome.status === 'rejected')

    if (added) notify(`${added} ${added === 1 ? 'livre ajouté' : 'livres ajoutés'} à votre bibliothèque.`)
    if (failed.length) {
      notify(failed.map((outcome) => outcome.reason?.message ?? 'Erreur de lecture inconnue').join(' · '), 'error')
    }
  }

  async function importFiles(event) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return

    const duplicates = files.filter((file) => library.books.some(
      (b) => b.fileName === file.name && b.size === file.size,
    ))
    if (duplicates.length) {
      duplicateDialog.value = {
        open: true,
        names: duplicates.map((f) => f.name),
        pendingFiles: files,
      }
      return
    }
    await runImport(files)
  }

  async function confirmDuplicateImport() {
    const files = duplicateDialog.value.pendingFiles
    duplicateDialog.value = { open: false, names: [], pendingFiles: [] }
    await runImport(files)
  }

  function cancelDuplicateImport() {
    const nonDuplicates = duplicateDialog.value.pendingFiles.filter(
      (file) => !library.books.some((b) => b.fileName === file.name && b.size === file.size),
    )
    duplicateDialog.value = { open: false, names: [], pendingFiles: [] }
    if (nonDuplicates.length) void runImport(nonDuplicates)
  }

  async function toggleFavorite(book) {
    try {
      await updateBook(book.id, { favorite: !book.favorite })
    } catch (error) {
      console.error('Impossible de modifier ce favori.', error)
      notify(error.message, 'error')
    }
  }

  let pendingDeleteId = ''
  async function deleteImportedBook(book) {
    if (pendingDeleteId !== book.id) {
      pendingDeleteId = book.id
      notify(`Cliquez à nouveau sur la corbeille pour supprimer « ${book.title} ».`, 'info')
      window.setTimeout(() => { if (pendingDeleteId === book.id) pendingDeleteId = '' }, 4000)
      return
    }
    pendingDeleteId = ''
    try {
      await removeBook(book.id)
      notify('Livre supprimé de cet appareil.')
    } catch (error) {
      console.error('Impossible de supprimer ce livre.', error)
      notify(error.message, 'error')
    }
  }

  function openBook(book, bookmark) {
    router.push({
      name: 'reader',
      params: { id: book.id },
      query: bookmark ? { chapter: bookmark.chapter, page: bookmark.page } : undefined,
    })
  }

  return {
    route, router, search, sortByTitle, importing, duplicateDialog, section, folderFormat, formats, visibleBooks,
    importFiles, confirmDuplicateImport, cancelDuplicateImport, toggleFavorite, deleteImportedBook, openBook,
  }
}
