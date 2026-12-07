import { computed, ref } from 'vue'
import { notify } from '../services/notifications'
import { preferences } from '../services/preferences'

function shuffle(items) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[swap]] = [result[swap], result[index]]
  }
  return result
}

const INVENTED_DISTRACTORS = [
  "Le messager royal déposa une lettre scellée de cire rouge sur la table d'acajou.",
  "Un navire marchand jeta l'ancre dans la baie brumeuse avant le lever du soleil.",
  "Le vieil horloger ajusta ses lunettes en observant les engrenages de cuivre.",
  "Les cloches du marché annoncèrent l'arrivée de la caravane venue du désert.",
  "Un chat noir sauta silencieusement sur le rebord de la fenêtre entrouverte.",
  "Le capitaine ordonna de hisser les voiles malgré les nuages gris à l'horizon.",
  "Dans la serre vitrée, des orchidées argentées s'ouvraient sous la pluie fine.",
  "Les voyageurs s'arrêtèrent près du pont de pierre pour partager du pain chaud.",
  "Une mélodie de violon s'échappait doucement du salon éclairé à la bougie.",
]

function buildClozeQuestion(sentence, vocabulary) {
  const words = sentence.match(/\b[a-zA-ZÀ-ÿ]{5,}\b/g) || []
  const target = words.find((w) => !/^(cette|comme|alors|depuis|avant|après|dans|entre|vers|pour)$/i.test(w))
  if (!target) return null

  const pool = shuffle(vocabulary.filter((w) => w.toLowerCase() !== target.toLowerCase() && Math.abs(w.length - target.length) <= 5))
  if (pool.length < 3) return null

  const masked = sentence.replace(new RegExp(`\\b${target}\\b`), '______')
  return {
    prompt: `Complétez cet extrait du texte : « ${masked} »`,
    answer: target,
    verifyText: sentence,
    options: shuffle([target, ...pool.slice(0, 3)]),
  }
}

export function useReaderQuiz(getSourceText) {
  const open = ref(false)
  const questions = ref([])
  const currentIndex = ref(0)
  const answer = ref(null)
  const checked = ref(false)
  const score = ref(0)
  const currentQuestion = computed(() => questions.value[currentIndex.value])
  let cachedSourceText = ''

  function start() {
    cachedSourceText = getSourceText(preferences.quizFrequency) || ''
    const sentences = cachedSourceText
      .split(/(?<=[.!?…»"])\s+/)
      .map((text) => text.replace(/^[»"\s]+/, '').trim())
      .filter((text) => text.length > 35 && text.length < 240)
    const uniqueSentences = [...new Set(sentences)]
    if (uniqueSentences.length < 2) {
      notify('Ce passage est trop court pour créer un quiz. Lisez une autre page puis réessayez.', 'error')
      return
    }

    const vocabulary = [...new Set((cachedSourceText.match(/\b[a-zA-ZÀ-ÿ]{5,}\b/g) || []))]
    const built = []
    const candidates = shuffle(uniqueSentences)

    for (let i = 0; i < candidates.length && built.length < 5; i += 1) {
      const sentence = candidates[i]
      if (i % 2 === 0) {
        const cloze = buildClozeQuestion(sentence, vocabulary)
        if (cloze) {
          built.push(cloze)
          continue
        }
      }
      // Distinct true-passage vs completely different invented sentences
      const fakes = shuffle(INVENTED_DISTRACTORS.filter((d) => !cachedSourceText.includes(d))).slice(0, 3)
      built.push({
        prompt: 'Lequel de ces passages figure réellement dans le texte lu ?',
        answer: sentence,
        verifyText: sentence,
        options: shuffle([sentence, ...fakes]),
      })
    }

    questions.value = built
    currentIndex.value = 0
    score.value = 0
    answer.value = null
    checked.value = false
    open.value = true
  }

  function selectAnswer(option) {
    if (checked.value || !currentQuestion.value) return
    answer.value = option
    checked.value = true
    const q = currentQuestion.value
    const isCorrect = option === q.answer && (!cachedSourceText || cachedSourceText.includes(q.verifyText || q.answer))
    if (isCorrect) score.value += 1
  }

  function next() {
    if (currentIndex.value + 1 < questions.value.length) {
      currentIndex.value += 1
      answer.value = null
      checked.value = false
      return
    }
    open.value = false
    notify(`Quiz terminé : ${score.value} / ${questions.value.length} bonnes réponses.`)
  }

  return { open, questions, currentIndex, answer, checked, currentQuestion, start, selectAnswer, next }
}
