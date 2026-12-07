import { computed, onBeforeUnmount, ref } from 'vue'
import { notify } from '../services/notifications'
import { preferences } from '../services/preferences'
import { findAllContextualSfx, playSfxFile } from '../services/sfx'
import { detectSentenceRole, pickBestVoice } from '../utils/voiceSelector'
import { detectSentenceLanguage, isSupportedNarrationLanguage } from '../utils/languageDetector'

const PIPER_VOICE_BY_LANG = {
  fr: 'fr_FR-siwis-low',
  en: 'en_US-lessac-low',
  es: 'es_ES-davefx-medium',
  pt: 'pt_BR-edresson-low',
}

export function useReaderNarration() {
  const isSpeaking = ref(false)
  const isPaused = ref(false)
  const isSynthesizing = ref(false)
  const sentences = ref([])
  const sentenceIndex = ref(0)
  const sleepMinutes = ref(0)
  const currentMeta = ref({ title: 'NoveLize', author: 'Narration', cover: null })

  let sleepTimerId = null
  let activeToken = 0
  let lastSfxFile = ''
  let lastSfxSentence = -99
  let onChapterComplete = null
  let activeAudio = null
  let activeAudioUrl = null
  let speakDelayId = null
  let sfxTimeouts = []
  const prefetchCache = new Map()

  function clearSpeakDelay() {
    if (speakDelayId) {
      window.clearTimeout(speakDelayId)
      speakDelayId = null
    }
  }

  function clearSfxTimeout() {
    for (const id of sfxTimeouts) window.clearTimeout(id)
    sfxTimeouts = []
  }

  const activeSentence = computed(() => (isSpeaking.value ? sentences.value[sentenceIndex.value] ?? '' : ''))
  const totalSentences = computed(() => sentences.value.length)

  function clearAudio() {
    if (activeAudio) {
      activeAudio.pause()
      activeAudio.onended = null
      activeAudio.onerror = null
      activeAudio = null
    }
    if (activeAudioUrl) {
      URL.revokeObjectURL(activeAudioUrl)
      activeAudioUrl = null
    }
  }

  function clearPrefetchCache() {
    prefetchCache.clear()
  }

  function clearSleepTimer() {
    if (sleepTimerId) {
      window.clearTimeout(sleepTimerId)
      sleepTimerId = null
    }
    sleepMinutes.value = 0
  }

  function setSleepTimer(minutes) {
    clearSleepTimer()
    if (!minutes || minutes <= 0) return
    sleepMinutes.value = minutes
    sleepTimerId = window.setTimeout(() => {
      stop()
      notify(`Minuteur terminé (${minutes} min). Lecture mise en pause.`)
    }, minutes * 60 * 1000)
  }

  function updateMediaSession(state) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    try {
      navigator.mediaSession.playbackState = state
      if (state !== 'none' && typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: currentMeta.value.title || 'NoveLize',
          artist: currentMeta.value.author || 'Lecture audio',
          album: 'NoveLize · Lecture immersive',
          artwork: currentMeta.value.cover
            ? [{ src: currentMeta.value.cover, sizes: '512x512', type: 'image/jpeg' }]
            : [],
        })
      }
    } catch {
      // MediaSession optional
    }
  }

  function registerMediaSessionHandlers() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    try {
      navigator.mediaSession.setActionHandler('play', () => resume())
      navigator.mediaSession.setActionHandler('pause', () => pause())
      navigator.mediaSession.setActionHandler('previoustrack', () => previousSentence())
      navigator.mediaSession.setActionHandler('nexttrack', () => nextSentence())
      navigator.mediaSession.setActionHandler('stop', () => stop())
    } catch {
      // Ignore unsupported actions
    }
  }

  function splitIntoSentences(text) {
    return (text || '')
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
  }

  async function getPiperModule() {
    if (!piperModulePromise) {
      piperModulePromise = import('@mintplex-labs/piper-tts-web')
    }
    return piperModulePromise
  }

  function resolvePiperVoice(sentenceLang) {
    if (sentenceLang === 'fr' && preferences.piperVoiceId) return preferences.piperVoiceId
    return PIPER_VOICE_BY_LANG[sentenceLang] || null
  }

  async function synthesizeWithPiper() {
    // System TTS is used offline without dynamic /public/piper-wasm imports
    return null
  }

  function triggerSfxForLine(line) {
    if (!preferences.sfxEnabled) return
    if (sfxCooldown <= 0) {
      if (playContextualSfx(line, preferences.sfxVolume)) {
        sfxCooldown = 3
      }
    } else {
      sfxCooldown -= 1
    }
  }

  function ensureVoicesLoaded() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve([])
    const existing = window.speechSynthesis.getVoices()
    if (existing.length) return Promise.resolve(existing)
    return new Promise((resolve) => {
      const done = () => resolve(window.speechSynthesis.getVoices() || [])
      window.speechSynthesis.addEventListener('voiceschanged', done, { once: true })
      window.setTimeout(done, 350)
    })
  }

  function speakWithSystemTts(line, token) {
    if (!('speechSynthesis' in window)) {
      isSpeaking.value = false
      isPaused.value = false
      updateMediaSession('none')
      return
    }
    clearSfxTimeout()
    clearSpeakDelay()

    // Small delay after cancel() avoids Chrome's speechSynthesis silent-drop bug
    const shouldCancel = window.speechSynthesis.speaking || window.speechSynthesis.pending
    if (shouldCancel) window.speechSynthesis.cancel()

    const runSpeak = () => {
      if (token !== activeToken || isPaused.value) return
      const utterance = new SpeechSynthesisUtterance(line)
      const sentenceLang = detectSentenceLanguage(line)
      const preferred = sentenceLang === 'fr' ? preferences.narrationVoiceName : ''
      const voice = pickBestVoice(preferred, sentenceLang)
      if (voice) {
        utterance.voice = voice
        utterance.lang = voice.lang
      } else {
        const langMap = { fr: 'fr-FR', en: 'en-US', ja: 'ja-JP', es: 'es-ES', pt: 'pt-BR' }
        utterance.lang = langMap[sentenceLang] || 'fr-FR'
      }

      const roleInfo = detectSentenceRole(line)
      const rate = Math.min(2.0, Math.max(0.65, (preferences.narrationRate || 1.0) + roleInfo.rateOffset))
      utterance.rate = rate
      utterance.pitch = Math.min(1.5, Math.max(0.7, (preferences.narrationPitch || 1.0) + roleInfo.pitchOffset))

      const allMatches = preferences.sfxEnabled ? findAllContextualSfx(line) : []
      const sfxMatches = []
      const seenFiles = new Set()
      for (const m of allMatches) {
        if (seenFiles.has(m.file)) continue
        if (m.file === lastSfxFile && sentenceIndex.value - lastSfxSentence <= 2) continue
        seenFiles.add(m.file)
        sfxMatches.push(m)
        if (sfxMatches.length >= 2) break
      }

      const playedIndexes = new Set()
      let boundarySupported = false
      const fireMatch = (idx, match) => {
        if (playedIndexes.has(idx) || token !== activeToken || isPaused.value) return
        playedIndexes.add(idx)
        if (playSfxFile(match.file, preferences.sfxVolume)) {
          lastSfxFile = match.file
          lastSfxSentence = sentenceIndex.value
        }
      }

      if (sfxMatches.length) {
        utterance.onboundary = (event) => {
          if (event.name !== 'word') return
          boundarySupported = true
          sfxMatches.forEach((match, idx) => {
            if (event.charIndex >= Math.max(0, match.matchIndex - 2)) {
              fireMatch(idx, match)
            }
          })
        }
        utterance.onstart = () => {
          const estimatedTotalMs = (line.length / (14.5 * rate)) * 1000
          sfxMatches.forEach((match, idx) => {
            const ratio = Math.min(0.92, match.matchIndex / Math.max(1, line.length))
            const id = window.setTimeout(() => {
              if (!boundarySupported) fireMatch(idx, match)
            }, Math.max(80, Math.round(estimatedTotalMs * ratio)))
            sfxTimeouts.push(id)
          })
        }
      }

      utterance.onend = () => {
        clearSfxTimeout()
        if (token !== activeToken || isPaused.value) return
        sentenceIndex.value += 1
        void speakCurrentSentence(token)
      }

      utterance.onerror = (event) => {
        clearSfxTimeout()
        if (token !== activeToken) return
        if (event.error === 'canceled' || event.error === 'interrupted') return
        console.error('Erreur de narration vocale.', event)
        isSpeaking.value = false
        isPaused.value = false
        updateMediaSession('none')
        notify('La narration a rencontré une erreur.', 'error')
      }

      updateMediaSession('playing')
      window.speechSynthesis.speak(utterance)
    }

    if (shouldCancel) {
      speakDelayId = window.setTimeout(runSpeak, 45)
    } else {
      runSpeak()
    }
  }

  async function speakCurrentSentence(token) {
    if (token !== activeToken) return

    if (sentenceIndex.value >= sentences.value.length) {
      isSpeaking.value = false
      isPaused.value = false
      isSynthesizing.value = false
      clearAudio()
      updateMediaSession('none')
      onChapterComplete?.()
      return
    }

    const line = sentences.value[sentenceIndex.value]
    const allMatches = preferences.sfxEnabled ? findAllContextualSfx(line) : []
    const sfxMatches = []
    const seenFiles = new Set()
    for (const m of allMatches) {
      if (seenFiles.has(m.file)) continue
      if (m.file === lastSfxFile && sentenceIndex.value - lastSfxSentence <= 2) continue
      seenFiles.add(m.file)
      sfxMatches.push(m)
      if (sfxMatches.length >= 2) break
    }

    const usePiper = preferences.ttsEngine !== 'system'
    if (usePiper) {
      isSynthesizing.value = true
      const blobPromise = synthesizeWithPiper(sentenceIndex.value, token)
      // Lookahead: pre-generate next sentence in background while current plays
      if (sentenceIndex.value + 1 < sentences.value.length) {
        void synthesizeWithPiper(sentenceIndex.value + 1, token)
      }

      const wavBlob = blobPromise ? await blobPromise : null
      if (token !== activeToken || isPaused.value) {
        isSynthesizing.value = false
        return
      }

      isSynthesizing.value = false
      if (wavBlob instanceof Blob && wavBlob.size > 0) {
        clearAudio()
        clearSfxTimeout()
        window.speechSynthesis?.cancel()
        activeAudioUrl = URL.createObjectURL(wavBlob)
        activeAudio = new Audio(activeAudioUrl)
        const rate = Math.min(2.0, Math.max(0.65, preferences.narrationRate || 1.0))
        activeAudio.playbackRate = rate
        activeAudio.onplay = () => {
          if (!sfxMatches.length) return
          const durationMs = Number.isFinite(activeAudio?.duration)
            ? (activeAudio.duration * 1000) / rate
            : (line.length / (14.5 * rate)) * 1000
          sfxMatches.forEach((match) => {
            const ratio = Math.min(0.92, match.matchIndex / Math.max(1, line.length))
            const id = window.setTimeout(() => {
              if (token === activeToken && !isPaused.value && playSfxFile(match.file, preferences.sfxVolume)) {
                lastSfxFile = match.file
                lastSfxSentence = sentenceIndex.value
              }
            }, Math.max(60, Math.round(durationMs * ratio)))
            sfxTimeouts.push(id)
          })
        }
        activeAudio.onended = () => {
          clearSfxTimeout()
          if (token !== activeToken || isPaused.value) return
          sentenceIndex.value += 1
          void speakCurrentSentence(token)
        }
        activeAudio.onerror = () => {
          if (token !== activeToken) return
          speakWithSystemTts(line, token)
        }
        updateMediaSession('playing')
        activeAudio.play().catch(() => speakWithSystemTts(line, token))
        return
      }
    }

    speakWithSystemTts(line, token)
  }

  async function start(text, meta = {}, onEndCallback = null) {
    if (!isSupportedNarrationLanguage(text)) {
      notify('Langue ou format non supporté pour la narration (supporté : FR, EN, JP, ES, PT).', 'error')
      return
    }
    const list = splitIntoSentences(text)
    if (!list.length) {
      notify('Aucun texte lisible à narrer sur cette page.', 'error')
      return
    }

    const voices = await ensureVoicesLoaded()
    if (!voices.some((v) => v.lang?.toLowerCase().startsWith('fr'))) {
      notify('Aucune voix française système trouvée : lecture avec la voix par défaut.', 'info')
    }

    activeToken += 1
    clearSpeakDelay()
    clearAudio()
    clearPrefetchCache()
    sentences.value = list
    sentenceIndex.value = 0
    lastSfxFile = ''
    lastSfxSentence = -99
    currentMeta.value = { ...currentMeta.value, ...meta }
    onChapterComplete = onEndCallback
    isSpeaking.value = true
    isPaused.value = false
    registerMediaSessionHandlers()
    void speakCurrentSentence(activeToken)
  }

  function pause() {
    if (!isSpeaking.value || isPaused.value) return
    isPaused.value = true
    activeToken += 1
    clearSfxTimeout()
    if (activeAudio) {
      activeAudio.pause()
    }
    window.speechSynthesis?.cancel()
    updateMediaSession('paused')
  }

  function resume() {
    if (!isSpeaking.value || !isPaused.value) return
    isPaused.value = false
    activeToken += 1
    if (activeAudio && activeAudio.paused && activeAudio.src) {
      const token = activeToken
      activeAudio.onended = () => {
        if (token !== activeToken || isPaused.value) return
        sentenceIndex.value += 1
        void speakCurrentSentence(token)
      }
      updateMediaSession('playing')
      activeAudio.play().catch(() => void speakCurrentSentence(token))
      return
    }
    void speakCurrentSentence(activeToken)
  }

  function stop() {
    activeToken += 1
    isSynthesizing.value = false
    clearSpeakDelay()
    clearSfxTimeout()
    clearAudio()
    clearPrefetchCache()
    window.speechSynthesis?.cancel()
    isSpeaking.value = false
    isPaused.value = false
    clearSleepTimer()
    updateMediaSession('none')
  }

  function previousSentence() {
    if (!isSpeaking.value) return
    clearAudio()
    sentenceIndex.value = Math.max(0, sentenceIndex.value - 1)
    if (!isPaused.value) {
      activeToken += 1
      void speakCurrentSentence(activeToken)
    }
  }

  function nextSentence() {
    if (!isSpeaking.value) return
    clearAudio()
    sentenceIndex.value = Math.min(sentences.value.length - 1, sentenceIndex.value + 1)
    if (!isPaused.value) {
      activeToken += 1
      void speakCurrentSentence(activeToken)
    }
  }

  function toggle(text, meta = {}, onEndCallback = null) {
    if (!isSpeaking.value) {
      start(text, meta, onEndCallback)
      return
    }
    if (isPaused.value) resume()
    else pause()
  }

  onBeforeUnmount(stop)

  return {
    isSpeaking,
    isPaused,
    isSynthesizing,
    activeSentence,
    sentenceIndex,
    totalSentences,
    sleepMinutes,
    start,
    pause,
    resume,
    stop,
    toggle,
    previousSentence,
    nextSentence,
    setSleepTimer,
  }
}
