<script setup>
import { ArrowRight, Check, CircleHelp, X } from '@lucide/vue'

defineProps({
  open: { type: Boolean, default: false },
  question: { type: Object, default: null },
  currentIndex: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  answer: { type: String, default: null },
  checked: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'answer', 'next'])
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="quiz-dialog glass-panel liquid-refract" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
      <button class="icon-button dialog-close" aria-label="Fermer le quiz" @click="emit('close')"><X :size="18" /></button>
      <div class="quiz-dialog-icon"><CircleHelp :size="22" /></div>
      <p class="eyebrow">QUIZ DE COMPRÉHENSION · {{ currentIndex + 1 }}/{{ total }}</p>
      <h2 id="quiz-title">{{ question?.prompt }}</h2>
      <div class="quiz-answers">
        <button v-for="option in question?.options" :key="option" class="quiz-answer" :class="{ correct: checked && option === question.answer, incorrect: checked && option === answer && option !== question.answer }" :disabled="checked" @click="emit('answer', option)">
          {{ option }}<Check v-if="checked && option === question.answer" :size="16" />
        </button>
      </div>
      <div v-if="checked" class="quiz-feedback" role="status">{{ answer === question?.answer ? 'Bonne réponse.' : 'La bonne réponse est le passage affiché en vert.' }}</div>
      <button class="button button-primary quiz-next" :disabled="!checked" @click="emit('next')">
        {{ currentIndex + 1 === total ? 'Terminer le quiz' : 'Question suivante' }} <ArrowRight :size="16" />
      </button>
    </section>
    </div>
  </Teleport>
</template>
