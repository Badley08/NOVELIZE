import { toRaw } from 'vue'

const DATABASE_NAME = 'novelize-library'
const DATABASE_VERSION = 1

let databasePromise

function toCloneable(value, seen = new WeakMap()) {
  const raw = toRaw(value)
  if (raw === null || typeof raw !== 'object') return raw
  if (raw instanceof Blob || raw instanceof File || raw instanceof ArrayBuffer || raw instanceof Date || ArrayBuffer.isView(raw)) {
    return raw
  }
  if (seen.has(raw)) return seen.get(raw)

  if (Array.isArray(raw)) {
    const arr = []
    seen.set(raw, arr)
    for (let i = 0; i < raw.length; i += 1) {
      arr.push(toCloneable(raw[i], seen))
    }
    return arr
  }

  const out = {}
  seen.set(raw, out)
  for (const key of Object.keys(raw)) {
    const val = raw[key]
    if (typeof val !== 'function' && typeof val !== 'symbol') {
      out[key] = toCloneable(val, seen)
    }
  }
  return out
}

function openDatabase() {
  if (!('indexedDB' in window)) {
    return Promise.reject(new Error('Le stockage local sécurisé n’est pas disponible sur cet appareil.'))
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)

      request.onupgradeneeded = () => {
        const database = request.result
        if (!database.objectStoreNames.contains('books')) {
          database.createObjectStore('books', { keyPath: 'id' })
        }
        if (!database.objectStoreNames.contains('preferences')) {
          database.createObjectStore('preferences', { keyPath: 'key' })
        }
      }

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('Impossible d’ouvrir la bibliothèque locale.'))
      request.onblocked = () => reject(new Error('Fermez les autres fenêtres de Novelize puis réessayez.'))
    })
  }

  return databasePromise
}

async function requestFromStore(storeName, mode, action) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode)
    const store = transaction.objectStore(storeName)
    let request

    try {
      request = action(store)
    } catch (error) {
      reject(error)
      return
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Erreur pendant l’accès aux données locales.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('La modification locale a été annulée.'))
  })
}

export const getBooks = () => requestFromStore('books', 'readonly', (store) => store.getAll())
export const getBook = (id) => requestFromStore('books', 'readonly', (store) => store.get(id))
export const saveBook = (book) => requestFromStore('books', 'readwrite', (store) => store.put(toCloneable(book)))
export const deleteBook = (id) => requestFromStore('books', 'readwrite', (store) => store.delete(id))

export async function getPreference(key) {
  const record = await requestFromStore('preferences', 'readonly', (store) => store.get(key))
  return record?.value
}

export const savePreference = (key, value) =>
  requestFromStore('preferences', 'readwrite', (store) => store.put({ key, value: toCloneable(value) }))
