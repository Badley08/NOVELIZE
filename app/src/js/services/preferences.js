import { reactive, watch } from 'vue'

const STORAGE_KEY = 'novelize-preferences-v1'

export const defaultPreferences = {
  uiStyle: 'liquid-glass', // 'liquid-glass' (default) | 'classic'
  theme: 'dynamic',
  accent: '#6C5CE7',
  appLanguage: 'fr',
  fontFamily: 'literary',
  fontSize: 19,
  lineHeight: 1.65,
  readerWidth: 690,
  textAlign: 'left',
  readerBrightness: 1.0,
  readingMode: 'scroll',
  animations: true,
  pageTurnAnimations: true,
  pageTurnSound: true,
  sfxEnabled: true,
  sfxVolume: 0.8,
  ambientVolume: 0.5,
  ttsEngine: 'system',
  piperVoiceId: 'fr_FR-siwis-low',
  narrationRate: 1.0,
  narrationPitch: 1.0,
  narrationVoiceName: '',
  quizEnabled: true,
  quizFrequency: 'chapter',
  customFonts: [],
  isWizardCompleted: false,
}

function readStoredPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    return { ...defaultPreferences, ...stored }
  } catch (error) {
    console.error('Impossible de lire les préférences Novelize.', error)
    return { ...defaultPreferences }
  }
}

export const preferences = reactive(readStoredPreferences())

watch(
  preferences,
  (value) => localStorage.setItem(STORAGE_KEY, JSON.stringify(value)),
  { deep: true },
)

function resolveReaderFontFamily() {
  const custom = preferences.customFonts?.find((item) => item.family === preferences.fontFamily)
  if (custom) return `"${custom.family}", Georgia, serif`
  if (preferences.fontFamily === 'system') return 'Inter, "Segoe UI", Roboto, Arial, sans-serif'
  if (preferences.fontFamily === 'dyslexic') return 'Verdana, Arial, sans-serif'
  return 'Georgia, "Times New Roman", serif'
}

export function applyPreferences() {
  const root = document.documentElement
  root.dataset.theme = preferences.theme
  root.dataset.ui = preferences.uiStyle || 'liquid-glass'
  root.dataset.motion = preferences.animations ? 'on' : 'off'
  root.style.setProperty('--accent', preferences.accent)
  root.style.setProperty('--reader-font-size', `${preferences.fontSize}px`)
  root.style.setProperty('--reader-line-height', String(preferences.lineHeight))
  root.style.setProperty('--reader-font-family', resolveReaderFontFamily())
  root.style.setProperty('--reader-max-width', `${preferences.readerWidth || 690}px`)
  root.style.setProperty('--reader-text-align', preferences.textAlign || 'left')
  root.style.setProperty('--reader-brightness', String(preferences.readerBrightness ?? 1.0))
}

watch(preferences, applyPreferences, { deep: true, immediate: true })

export function setPreference(key, value) {
  preferences[key] = value
}
