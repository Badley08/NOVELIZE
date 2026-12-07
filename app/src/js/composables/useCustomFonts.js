import { onMounted, ref } from 'vue'
import { getPreference, savePreference } from '../services/libraryDb'
import { preferences } from '../services/preferences'
import { notify } from '../services/notifications'

let fontsLoadedPromise = null

export async function ensureCustomFontsLoaded() {
  if (fontsLoadedPromise) return fontsLoadedPromise
  fontsLoadedPromise = (async () => {
    const list = preferences.customFonts ?? []
    for (const font of list) {
      try {
        const alreadyLoaded = Array.from(document.fonts).some((f) => f.family === font.family)
        if (alreadyLoaded) continue
        const source = await getPreference(`font:${font.id}`)
        if (!source) continue
        const face = new FontFace(font.family, source)
        await face.load()
        document.fonts.add(face)
      } catch (error) {
        console.error(`Impossible de charger la police « ${font.name} ».`, error)
      }
    }
  })()
  return fontsLoadedPromise
}

export function useCustomFonts() {
  const customFonts = ref([])
  const fontError = ref('')

  onMounted(async () => {
    customFonts.value = preferences.customFonts ?? []
    await ensureCustomFontsLoaded()
  })

  async function importFont(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!/\.(woff2?|ttf|otf)$/i.test(file.name)) {
      fontError.value = 'Choisissez un fichier de police WOFF, WOFF2, TTF ou OTF.'
      return
    }

    const font = {
      id: crypto.randomUUID(),
      name: file.name.replace(/\.(woff2?|ttf|otf)$/i, ''),
      family: `NovelizeUserFont${customFonts.value.length + 1}`,
    }

    try {
      const source = await file.arrayBuffer()
      const face = new FontFace(font.family, source)
      await face.load()
      document.fonts.add(face)
      await savePreference(`font:${font.id}`, source)
      customFonts.value.push(font)
      preferences.customFonts = [...customFonts.value]
      preferences.fontFamily = font.family
      notify('Police ajoutée à vos réglages de lecture.')
    } catch (error) {
      console.error('Impossible d’importer cette police.', error)
      fontError.value = 'Cette police n’a pas pu être importée. Vérifiez le fichier puis réessayez.'
    }
  }

  async function removeFont(font) {
    try {
      await savePreference(`font:${font.id}`, null)
      customFonts.value = customFonts.value.filter((item) => item.id !== font.id)
      preferences.customFonts = [...customFonts.value]
      if (preferences.fontFamily === font.family) preferences.fontFamily = 'literary'
    } catch (error) {
      console.error('Impossible de supprimer cette police.', error)
      fontError.value = 'Impossible de supprimer cette police du stockage local.'
    }
  }

  return { customFonts, fontError, importFont, removeFont }
}
