import { onBeforeUnmount, ref, toRaw } from 'vue'

export function useComicPages(book, chapter) {
  const imageUrls = ref([])
  let loadToken = 0

  function clear() {
    loadToken += 1
    imageUrls.value.forEach((url) => URL.revokeObjectURL(url))
    imageUrls.value = []
  }

  async function load() {
    const token = ++loadToken
    const currentBook = book.value
    if (!currentBook) return
    const { default: JSZip } = await import('jszip')
    const archive = await JSZip.loadAsync(toRaw(currentBook).file)
    const names = chapter.value?.images ?? []
    const urls = await Promise.all(names.map(async (name) => {
      const image = archive.file(name)
      if (!image) throw new Error(`La page « ${name} » est absente de l’archive.`)
      return URL.createObjectURL(await image.async('blob'))
    }))
    if (token !== loadToken) {
      urls.forEach((url) => URL.revokeObjectURL(url))
      return
    }
    imageUrls.value.forEach((url) => URL.revokeObjectURL(url))
    imageUrls.value = urls
  }

  onBeforeUnmount(clear)
  return { imageUrls, load, clear }
}
