const NATURAL_VOICE_KEYWORDS = [
  'natural', 'neural', 'online', 'enhanced', 'premium',
  'google', 'microsoft', 'denise', 'henri', 'eloise',
  'remy', 'vivienne', 'amelie', 'thomas', 'hortense', 'paul', 'julie',
]

export function getRankedVoices(langPrefix = 'fr') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  const voices = window.speechSynthesis.getVoices() || []
  const target = langPrefix.toLowerCase().slice(0, 2)

  // Strictly keep voices matching the requested language so French text never uses an English voice
  const matching = voices.filter((v) => v.lang?.toLowerCase().startsWith(target))

  return [...matching].sort((a, b) => {
    const aScore = NATURAL_VOICE_KEYWORDS.reduce((acc, kw) => acc + (a.name.toLowerCase().includes(kw) ? 2 : 0), 0)
    const bScore = NATURAL_VOICE_KEYWORDS.reduce((acc, kw) => acc + (b.name.toLowerCase().includes(kw) ? 2 : 0), 0)
    if (aScore !== bScore) return bScore - aScore
    return (a.localService === false ? 1 : 0) - (b.localService === false ? 1 : 0)
  })
}

export function pickBestVoice(preferredName = '', langPrefix = 'fr') {
  const ranked = getRankedVoices(langPrefix)
  if (!ranked.length) return null
  if (preferredName) {
    const exact = ranked.find((v) => v.name === preferredName)
    if (exact) return exact
  }
  return ranked[0]
}

export function detectSentenceRole(sentence) {
  const trimmed = sentence.trim()
  const isDialogue = /^[«"—–-]/.test(trimmed) || /["»]/.test(trimmed)
  if (!isDialogue) return { role: 'narrator', pitchOffset: 0, rateOffset: 0 }

  if (/\b(elle|dit-elle|demanda-t-elle|répondit-elle|cria-t-elle|she|her|chan|san|sama)\b/i.test(trimmed)) {
    return { role: 'female', pitchOffset: 0.08, rateOffset: 0.02 }
  }
  if (/\b(il|dit-il|demanda-il|répondit-il|cria-il|he|his|kun)\b/i.test(trimmed)) {
    return { role: 'male', pitchOffset: -0.07, rateOffset: -0.02 }
  }
  return { role: 'dialogue', pitchOffset: 0.04, rateOffset: 0.01 }
}
