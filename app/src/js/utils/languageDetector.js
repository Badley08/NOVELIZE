// Supported narration languages: French (primary default), English, Japanese, Spanish, Portuguese
const UNSUPPORTED_SCRIPT_RE = /[\u0400-\u04FF\u0600-\u06FF\u0590-\u05FF\u0900-\u097F\u0E00-\u0E7F\uAC00-\uD7AF\u0370-\u03FF]/
const KANA_RE = /[\u3040-\u30FF\u31F0-\u31FF]/
const KANJI_RE = /[\u4E00-\u9FFF]/

export function isSupportedNarrationLanguage(text) {
  const sample = (text || '').slice(0, 3000)
  if (!sample.trim()) return true
  if (UNSUPPORTED_SCRIPT_RE.test(sample)) return false
  if (KANJI_RE.test(sample) && !KANA_RE.test(sample) && !/[a-zA-ZÀ-ÿ]/.test(sample)) {
    return false
  }
  return true
}

export function detectSentenceLanguage(sentence) {
  const s = sentence || ''
  // Japanese (Kana present)
  if (KANA_RE.test(s)) return 'ja'

  // French indicators always keep narrator in French
  if (/[àâçéèêëîïôûùüÿœæ«»]|\b(le|la|les|un|une|des|et|est|dans|pour|avec|sur|pas|que|qui|c'est|n'est|il|elle)\b/i.test(s)) {
    return 'fr'
  }

  // Strongly English sentence (at least 2 common English words, zero French markers)
  const enMatches = s.match(/\b(the|and|with|that|this|you|was|were|have|from|they|she|he|his|her|for|not|but)\b/gi)
  if (enMatches && enMatches.length >= 2) return 'en'

  // Strongly Spanish sentence
  const esMatches = s.match(/[ñ¿¡]|\b(pero|porque|cuando|donde|estaba|tiene|ahora|todos|para|con|los|las)\b/gi)
  if (esMatches && esMatches.length >= 2) return 'es'

  // Strongly Portuguese sentence
  const ptMatches = s.match(/[ãõ]|\b(não|você|está|para|como|mais|muito|também|uma|com)\b/gi)
  if (ptMatches && ptMatches.length >= 2) return 'pt'

  // Default ALWAYS French
  return 'fr'
}
