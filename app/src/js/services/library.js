import { reactive } from 'vue'
import { deleteBook, getBook, getBooks, saveBook } from './libraryDb'
import { importBook as parseBook } from './bookImporter'

export const library = reactive({ books: [], ready: false, importing: false })

export async function loadLibrary() {
  const books = await getBooks()
  library.books = books.sort((left, right) => right.importedAt - left.importedAt)
  library.ready = true
}

export async function addBook(file) {
  library.importing = true
  try {
    const book = await parseBook(file)
    await saveBook(book)
    library.books.unshift(book)
    return book
  } finally {
    library.importing = false
  }
}

export async function updateBook(id, changes) {
  let existing = library.books.find((book) => book.id === id)
  if (!existing) {
    existing = await getBook(id)
    if (!existing) throw new Error('Ce livre ne se trouve plus dans la bibliothèque.')
  }
  const updated = { ...existing, ...changes }
  await saveBook(updated)
  const index = library.books.findIndex((book) => book.id === id)
  if (index >= 0) {
    library.books.splice(index, 1, updated)
  } else {
    library.books.unshift(updated)
  }
  return updated
}

export async function removeBook(id) {
  await deleteBook(id)
  library.books = library.books.filter((book) => book.id !== id)
}
