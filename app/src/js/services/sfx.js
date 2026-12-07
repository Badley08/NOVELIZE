/**
 * sfx.js - effets sonores contextuels pour la narration
 *
 * API historique (inchangee) :
 *   findContextualSfx(text)            -> { file, matchIndex, matchedWord } | null
 *   playSfxFile(file, volume)          -> boolean
 *   playContextualSfx(text, volume)    -> boolean   (joue immediatement le 1er match)
 *   testSfx(volume)                    -> boolean
 *
 * Nouveautes :
 *   findAllContextualSfx(text, opts)   -> tous les matchs tries par position
 *   createSfxSync(text, opts)          -> synchronise les SFX avec la lecture de la voix
 *   speakWithSfx(text, opts)           -> Web Speech API + SFX synchronises
 *   preloadSfx / stopAllSfx / setSfxEnabled / setSfxMasterVolume / listSfxFiles
 *
 * Convention des mots-cles dans CUE_DEFS :
 *   'mot'   -> debut de mot (prefixe) : 'frappa' trouve aussi 'frappait'
 *   'mot$'  -> mot exact : 'mer$' trouve 'mer' mais pas 'merci' ni 'mercenaire'
 *   Dans tous les cas, le mot doit COMMENCER a une frontiere (donc 'ice$' ne
 *   se declenche plus dans 'police', ni 'orage' dans 'courage').
 */

const SFX_BASE_PATH = '/sfx/'
const AMBIENT_VOLUME_FACTOR = 0.35 // les ambiances restent en fond
const AMBIENT_FADE_MS = 800
const MAX_CONCURRENT_SFX = 4

/* ------------------------------------------------------------------ */
/* 1. Definition des cues                                              */
/* ------------------------------------------------------------------ */

const CUE_DEFS = [
  // 1. Combat & Action
  { file: 'sword_draw.mp3', words: ['drew his sword', 'drew her sword', 'unsheathed', 'dégaina', 'tira son épée', 'sortit sa lame'] },
  { file: 'sword_clash.mp3', words: ['sword clash', 'clash of blades', 'choc des lames', 'entrechoqu', 'croisa le fer', 'lame$', 'lames$', 'épée'] },
  { file: 'sword_slash.mp3', words: ['sword slash', 'slashes', 'slashed', "coup d'épée", 'tranch', 'sifflement métallique', 'fendit'] },
  { file: 'arrow_shot.mp3', words: ['arrow', 'flèche', 'arc$', 'arcs$', 'décoche', 'cocha une flèche'] },
  { file: 'punch_hit.mp3', words: ['punched', 'fist struck', 'coup de poing', 'frappa', 'poing', 'impact', 'gifle', 'heurt'] },
  { file: 'shield_block.mp3', words: ['shield', 'bouclier', 'para le coup', 'parade', 'blindage'] },
  { file: 'explosion.mp3', words: ['explosion', 'detonation', 'détonation', 'déflagration', 'explosa', 'tonnerre', 'orage', 'grondement'] },
  { file: 'monster_roar.mp3', words: ['roar', 'rugissement', 'rugit', 'hurla', 'créature', 'monstre', 'bête$', 'bêtes$', 'hurlement'] },
  { file: 'whoosh.mp3', words: ['whoosh', 'swoosh', "fendit l'air", 'souffle', 'rafale', 'esquiva', 'bondit'] },
  { file: 'body_fall.mp3', words: ['fell to the ground', 'collapsed', "s'effondra", 'tomba lourdement', "s'écroula", 'chute$', 'chutes$'] },

  // 2. Magie & Fantaisie
  { file: 'fireball.mp3', words: ['fireball', 'boule de feu', 'flamme', 'étincelle', 'brasier', 'embras'] },
  { file: 'ice_crystal.mp3', words: ['ice$', 'frost', 'glace', 'givre', 'cristal', 'gela', 'blizzard'] },
  { file: 'lightning_strike.mp3', words: ['lightning', 'thunderbolt', 'foudre', "éclair d'énergie", 'éclair'] },
  { file: 'healing_chime.mp3', words: ['healing', 'healed', 'sort de soin', 'guérison', 'soigna', 'lumière douce', 'apaisa'] },
  { file: 'magic_circle.mp3', words: ['magic circle', 'cercle magique', 'rune', 'glyphe'] },
  { file: 'summoning.mp3', words: ['summon', 'invocation', 'invoqua', 'portail lumineux'] },
  { file: 'teleport.mp3', words: ['teleport', 'téléport', 'se téléporta', 'disparut dans un éclair'] },
  { file: 'dark_aura.mp3', words: ['dark aura', 'forbidden magic', 'aura maléfique', 'ombre gigantesque', 'ténèbres', 'sinistre'] },
  { file: 'magic_cast.mp3', words: ['cast a spell', 'incantation', 'lance un sort', 'sortilège', 'magie', 'runique', 'sceptre', 'bâton'] },
  { file: 'level_up.mp3', words: ['level up', 'leveled up', 'levelled up', 'montée de niveau', 'maîtrisé'] },

  // 3. Ambiances (jouees en boucle, volume reduit, une seule a la fois)
  { file: 'ambient_storm.mp3', words: ['tempête', 'storm', 'ouragan'] },
  { file: 'ambient_rain.mp3', words: ['pluie', 'rain$', 'rains$', 'rained', 'raining', 'averse', 'gouttes'] },
  { file: 'ambient_wind.mp3', words: ['vent hurlait', 'wind blew', 'wind$', 'vent$', 'vents$', 'brise$', 'brises$'] },
  { file: 'ambient_campfire.mp3', words: ['crépitement', 'feu de camp', 'torche', 'campfire', 'cheminée'] },
  { file: 'ambient_forest.mp3', words: ['forêt', 'forest', 'bois$', 'feuillage'] },
  { file: 'ambient_ocean.mp3', words: ['océan', 'ocean', 'mer$', 'vagues$', 'waves$'] },
  { file: 'ambient_river.mp3', words: ['rivière', 'ruisseau', 'river$', 'rivers$', 'stream$'] },
  { file: 'ambient_night.mp3', words: ['grillons', 'nuit tombée', 'clair de lune'] },
  { file: 'ambient_tavern.mp3', words: ['taverne', 'auberge', 'tavern'] },

  // 4. Lieux & Vie Quotidienne
  { file: 'door_slam.mp3', words: ['slammed the door', 'claqua la porte', 'porte se referma'] },
  { file: 'door_knock.mp3', words: ['knocked', 'frappa à la porte', 'toqua', 'coups à la porte'] },
  { file: 'door_open.mp3', words: ['opened the door', 'door swung open', 'ouvrit la porte', 'poussa la lourde porte', 'grincement'] },
  { file: 'steps_stone.mp3', words: ['footsteps', 'chaque pas résonnait', 'escalier', 'pas rapides', 'couloir', 'dalle'] },
  { file: 'steps_grass.mp3', words: ['herbe', 'prairie', 'sentier'] },
  { file: 'school_bell.mp3', words: ['sonnerie', 'alarme', 'bipa', 'school bell'] },
  { file: 'mug_clink.mp3', words: ['chopes', 'chope$', 'verres$', 'trinqu', 'clink'] },

  // 5. Atmosphère & Tension
  { file: 'heartbeat.mp3', words: ['heartbeat', 'cœur battait', 'coeur battait', 'battement de cœur', 'battement de coeur', 'pouls$'] },
  { file: 'glass_shatter.mp3', words: ['shattered', 'vitraux', 'verre brisé', 'éclats de verre'] },
  { file: 'bell_toll.mp3', words: ['bell tolled', 'glas$', 'cloche'] },
  { file: 'eerie_wind.mp3', words: ['glacé', 'hanté', 'frisson'] },

  // 6. Déplacement
  { file: 'horse_gallop.mp3', words: ['gallop', 'galop', 'cheval$', 'chevaux$', 'monture'] },
  { file: 'carriage_wheels.mp3', words: ['calèche', 'chariot', 'carriage'] },
  { file: 'ship_creak.mp3', words: ['navire', 'bateau', 'pont du navire'] },
  { file: 'train_pass.mp3', words: ['train$', 'trains$', 'rails magnétiques', 'locomotive'] },
  { file: 'car_engine.mp3', words: ['moteur', 'voiture', 'engine'] },
]

/* ------------------------------------------------------------------ */
/* 2. Compilation en REGEX                                             */
/* ------------------------------------------------------------------ */

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Une regex par cue. Groupe 1 = le mot trouve. Les variantes les plus longues
// passent en premier pour que "frappa à la porte" l'emporte sur "frappa".
function compileWords(words) {
  const alternatives = [...words]
    .sort((a, b) => b.length - a.length)
    .map((raw) => {
      const exact = raw.endsWith('$')
      const word = (exact ? raw.slice(0, -1) : raw).toLowerCase()
      const src = escapeRe(word).replace(/ /g, '\\s+')
      return exact ? `${src}(?![\\p{L}])` : src
    })
  return new RegExp(`(?:^|[^\\p{L}])(${alternatives.join('|')})`, 'gu')
}

const cues = CUE_DEFS.map((def, order) => ({
  file: def.file,
  ambient: def.file.startsWith('ambient_'),
  order,
  regex: compileWords(def.words),
}))

// Minuscules + apostrophes typographiques -> ' (meme longueur : les index restent valides)
function normalizeText(text) {
  return String(text || '').toLowerCase().replace(/[’‘`´]/g, "'")
}

/* ------------------------------------------------------------------ */
/* 3. Detection                                                        */
/* ------------------------------------------------------------------ */

/**
 * Tous les cues du texte, tries par position.
 * options :
 *   maxCues      (8)    nombre maximum de cues
 *   dedupeChars  (160)  ignore le meme fichier s'il revient dans cette distance
 *   fromIndex    (0)    ignore les matchs avant cet index
 * Un match qui commence a l'interieur d'un match deja retenu est ignore
 * (ex : "tira son épée" ne declenche pas aussi "épée").
 */
export function findAllContextualSfx(text, options = {}) {
  const { maxCues = 8, dedupeChars = 160, fromIndex = 0 } = options
  const normalized = normalizeText(text)
  if (!normalized) return []

  const found = []
  for (const cue of cues) {
    for (const m of normalized.matchAll(cue.regex)) {
      const matchedWord = m[1]
      const matchIndex = m.index + m[0].length - matchedWord.length
      found.push({ file: cue.file, ambient: cue.ambient, order: cue.order, matchIndex, matchedWord })
    }
  }

  found.sort(
    (a, b) =>
      a.matchIndex - b.matchIndex ||
      b.matchedWord.length - a.matchedWord.length ||
      a.order - b.order
  )

  const result = []
  const lastByFile = new Map()
  let coveredUntil = -1

  for (const c of found) {
    if (c.matchIndex < fromIndex) continue
    if (c.matchIndex < coveredUntil) continue
    const last = lastByFile.get(c.file)
    if (last !== undefined && c.matchIndex - last < dedupeChars) continue

    result.push({ file: c.file, ambient: c.ambient, matchIndex: c.matchIndex, matchedWord: c.matchedWord })
    lastByFile.set(c.file, c.matchIndex)
    coveredUntil = c.matchIndex + c.matchedWord.length
    if (result.length >= maxCues) break
  }
  return result
}

// Compatibilite : premier cue du texte (par position), ou null
export function findContextualSfx(text) {
  return findAllContextualSfx(text, { maxCues: 1 })[0] || null
}

export function listSfxFiles() {
  return cues.map((c) => c.file)
}

/* ------------------------------------------------------------------ */
/* 4. Lecture audio                                                    */
/* ------------------------------------------------------------------ */

const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0))
const hasAudio = () => typeof Audio !== 'undefined'

const audioCache = new Map()
const blobUrlPromises = new Map()
const activeOneShots = new Set()
let activeAmbient = null // { file, audio, volume, fadeId }
let sfxEnabled = true
let masterVolume = 1

function resolveBlobUrl(file) {
  if (!blobUrlPromises.has(file)) {
    const promise = fetch(`${SFX_BASE_PATH}${file}`)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => (blob ? URL.createObjectURL(blob) : `${SFX_BASE_PATH}${file}`))
      .catch(() => `${SFX_BASE_PATH}${file}`)
    blobUrlPromises.set(file, promise)
  }
  return blobUrlPromises.get(file)
}

function getBase(file) {
  let base = audioCache.get(file)
  if (!base) {
    base = new Audio()
    base.preload = 'auto'
    audioCache.set(file, base)
    void resolveBlobUrl(file).then((url) => {
      if (base.src !== url) base.src = url
    })
  }
  return base
}

function stopAudio(audio) {
  try {
    audio.pause()
    audio.currentTime = 0
  } catch {
    /* ignore */
  }
}

function fadeTo(audio, target, ms, done) {
  if (ms <= 0) {
    try { audio.volume = clamp01(target) } catch { /* ignore */ }
    done?.()
    return null
  }
  const start = audio.volume
  const t0 = Date.now()
  const id = setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms)
    try { audio.volume = clamp01(start + (target - start) * k) } catch { /* ignore */ }
    if (k >= 1) {
      clearInterval(id)
      done?.()
    }
  }, 50)
  return id
}

function stopOneShots() {
  for (const audio of activeOneShots) stopAudio(audio)
  activeOneShots.clear()
}

export function preloadSfx(files) {
  if (!hasAudio()) return
  const list = files && files.length ? files : [...new Set(listSfxFiles())]
  for (const file of list) {
    try { getBase(file) } catch { /* ignore */ }
  }
}

/**
 * Joue un fichier une fois.
 * options.exclusive (true) : coupe les sons precedents (comportement historique).
 *                    false : autorise le chevauchement (max 4 sons simultanes).
 */
export function playSfxFile(file, volume = 0.8, { exclusive = true } = {}) {
  if (!file || !sfxEnabled || !hasAudio()) return false
  try {
    if (exclusive) {
      stopOneShots()
    } else {
      while (activeOneShots.size >= MAX_CONCURRENT_SFX) {
        const oldest = activeOneShots.values().next().value
        stopAudio(oldest)
        activeOneShots.delete(oldest)
      }
    }
    const audio = getBase(file).cloneNode(true)
    audio.volume = clamp01(volume * masterVolume)
    activeOneShots.add(audio)
    const release = () => activeOneShots.delete(audio)
    audio.addEventListener('ended', release)
    audio.addEventListener('error', release)
    if (audio.src) {
      audio.play().catch(release)
    } else {
      void resolveBlobUrl(file).then((url) => {
        audio.src = url
        audio.play().catch(release)
      })
    }
    return true
  } catch {
    return false
  }
}

function playAmbient(file, volume = 0.8) {
  if (!file || !sfxEnabled || !hasAudio()) return false
  if (activeAmbient && activeAmbient.file === file) return true
  try {
    stopAmbient(AMBIENT_FADE_MS)
    const audio = getBase(file).cloneNode(true)
    const target = clamp01(volume * AMBIENT_VOLUME_FACTOR * masterVolume)
    audio.loop = true
    audio.volume = 0
    const entry = { file, audio, volume, fadeId: null }
    activeAmbient = entry
    audio.play().catch(() => {
      if (activeAmbient === entry) activeAmbient = null
    })
    entry.fadeId = fadeTo(audio, target, AMBIENT_FADE_MS)
    return true
  } catch {
    return false
  }
}

export function stopAmbient(fadeMs = AMBIENT_FADE_MS) {
  const entry = activeAmbient
  if (!entry) return
  activeAmbient = null
  if (entry.fadeId) clearInterval(entry.fadeId)
  fadeTo(entry.audio, 0, fadeMs, () => stopAudio(entry.audio))
}

export function stopAllSfx() {
  stopOneShots()
  stopAmbient(0)
}

export function setSfxEnabled(value) {
  sfxEnabled = Boolean(value)
  if (!sfxEnabled) stopAllSfx()
}

export function isSfxEnabled() {
  return sfxEnabled
}

export function setSfxMasterVolume(value) {
  masterVolume = clamp01(value)
  if (activeAmbient) {
    activeAmbient.audio.volume = clamp01(activeAmbient.volume * AMBIENT_VOLUME_FACTOR * masterVolume)
  }
}

export function getSfxMasterVolume() {
  return masterVolume
}

/* ------------------------------------------------------------------ */
/* 5. Synchronisation avec la voix                                     */
/* ------------------------------------------------------------------ */

/**
 * Prepare les SFX d'un texte et les declenche au bon moment de la lecture.
 *
 * Trois sources de timing, combinees automatiquement :
 *   - onBoundary(charIndex) : evenement `boundary` de la Web Speech API (le plus precis)
 *   - estimation temporelle : utilisee tant qu'aucun boundary n'est arrive
 *                             (moteurs sans boundary, Android, voix reseau)
 *   - attachAudio(audioEl)  : TTS cloud (ElevenLabs, Google...) via la progression de l'audio
 *
 * options :
 *   volume (0.8)           volume des SFX
 *   rate (1)               vitesse de la voix (sert a l'estimation)
 *   charsPerSecond (14)    debit moyen a vitesse 1 (estimation)
 *   leadMs (0)             avance (ms) pour declencher un peu avant le mot
 *   lookaheadChars (2)     tolerance en caracteres (apostrophes : "l'épée")
 *   ambient (true)         jouer les ambiances
 *   keepAmbient (false)    laisser l'ambiance continuer apres stop()
 *   maxCues, dedupeChars   passes a findAllContextualSfx
 *   onCue(cue)             callback a chaque SFX declenche
 */
export function createSfxSync(text, options = {}) {
  const {
    volume = 0.8,
    rate = 1,
    charsPerSecond = 14,
    leadMs = 0,
    lookaheadChars = 2,
    ambient = true,
    keepAmbient = false,
    maxCues,
    dedupeChars,
    onCue,
  } = options

  const source = String(text || '')
  const pending = findAllContextualSfx(source, { maxCues, dedupeChars })
  const timeline = pending.map((c) => ({ ...c }))

  let timers = []
  let started = false
  let finished = false
  let mode = 'idle' // idle | estimated | boundary | progress

  preloadSfx([...new Set(pending.map((c) => c.file))])

  const clearTimers = () => {
    timers.forEach(clearTimeout)
    timers = []
  }

  function fire(cue) {
    const i = pending.indexOf(cue)
    if (i === -1 || finished) return
    pending.splice(i, 1)
    if (cue.ambient) {
      if (ambient) playAmbient(cue.file, volume)
    } else {
      playSfxFile(cue.file, volume, { exclusive: false })
    }
    if (onCue) onCue(cue)
  }

  function advanceTo(charIndex) {
    const limit = charIndex + lookaheadChars
    for (const cue of [...pending]) {
      if (cue.matchIndex <= limit) fire(cue)
    }
  }

  function scheduleEstimated() {
    const cps = Math.max(4, charsPerSecond * rate)
    for (const cue of [...pending]) {
      const delay = Math.max(0, (cue.matchIndex / cps) * 1000 - leadMs)
      timers.push(setTimeout(() => fire(cue), delay))
    }
  }

  const api = {
    cues: timeline,

    // A appeler au debut de la lecture (utterance.onstart / audio 'play')
    start({ estimate = true } = {}) {
      if (started || finished) return api
      started = true
      if (estimate) {
        mode = 'estimated'
        scheduleEstimated()
      } else {
        mode = 'progress'
        advanceTo(0)
      }
      return api
    },

    // Web Speech API : utterance.onboundary = (e) => sync.onBoundary(e.charIndex)
    onBoundary(charIndex) {
      if (finished) return
      if (!started) api.start({ estimate: false })
      if (mode !== 'boundary') {
        mode = 'boundary'
        clearTimers()
      }
      advanceTo(charIndex)
    },

    // Progression 0..1 (audio cloud) : estime la position dans le texte
    onProgress(ratio) {
      if (finished) return
      if (!started) api.start({ estimate: false })
      clearTimers()
      mode = 'progress'
      advanceTo(Math.floor(clamp01(ratio) * source.length))
    },

    // Lie la synchronisation a un element <audio> / new Audio() (TTS cloud)
    attachAudio(audioEl) {
      const onPlay = () => api.start({ estimate: false })
      const onTime = () => {
        const d = audioEl.duration
        if (d > 0 && Number.isFinite(d)) api.onProgress(audioEl.currentTime / d)
      }
      const onEnd = () => api.stop()
      audioEl.addEventListener('play', onPlay)
      audioEl.addEventListener('timeupdate', onTime)
      audioEl.addEventListener('ended', onEnd)
      if (!audioEl.paused) onPlay()
      return () => {
        audioEl.removeEventListener('play', onPlay)
        audioEl.removeEventListener('timeupdate', onTime)
        audioEl.removeEventListener('ended', onEnd)
      }
    },

    // Fin naturelle : annule les cues restants, laisse finir les sons en cours
    stop() {
      if (finished) return
      finished = true
      clearTimers()
      pending.length = 0
      if (!keepAmbient) stopAmbient()
    },

    // Arret brutal (bouton stop, changement de page)
    cancel() {
      api.stop()
      stopAllSfx()
    },
  }

  return api
}

/**
 * Web Speech API + SFX synchronises, en un appel.
 *   const job = speakWithSfx(texte, { lang: 'fr-FR', rate: 1 })
 *   await job.done   // true si lu jusqu'au bout, false si annule
 *   job.cancel()
 * options : lang, rate, pitch, volume, voice (SpeechSynthesisVoice),
 *           sfx (true), sfxVolume (0.8), interrupt (true) + options de createSfxSync
 */
export function speakWithSfx(text, options = {}) {
  const {
    lang = 'fr-FR',
    rate = 1,
    pitch = 1,
    volume = 1,
    voice = null,
    sfx = true,
    sfxVolume = 0.8,
    interrupt = true,
    ...syncOptions
  } = options

  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    return { cancel() {}, done: Promise.resolve(false), sync: null }
  }

  if (interrupt) synth.cancel()

  const utterance = new SpeechSynthesisUtterance(String(text || ''))
  utterance.lang = lang
  utterance.rate = rate
  utterance.pitch = pitch
  utterance.volume = volume
  if (voice) utterance.voice = voice

  const sync = sfx ? createSfxSync(text, { volume: sfxVolume, rate, ...syncOptions }) : null

  const done = new Promise((resolve) => {
    utterance.onstart = () => sync && sync.start()
    utterance.onboundary = (e) => {
      if (sync && (e.name === undefined || e.name === 'word')) sync.onBoundary(e.charIndex)
    }
    utterance.onend = () => {
      if (sync) sync.stop()
      resolve(true)
    }
    utterance.onerror = () => {
      if (sync) sync.cancel()
      resolve(false)
    }
  })

  synth.speak(utterance)

  return {
    sync,
    done,
    cancel() {
      synth.cancel()
      if (sync) sync.cancel()
    },
  }
}

/* ------------------------------------------------------------------ */
/* 6. Historique : lecture immediate (sans synchronisation)           */
/* ------------------------------------------------------------------ */

export function playContextualSfx(text, volume = 0.8) {
  const match = findContextualSfx(text)
  if (!match) return false
  return playSfxFile(match.file, volume)
}

export function testSfx(volume = 0.8) {
  return playSfxFile('magic_cast.mp3', volume)
}