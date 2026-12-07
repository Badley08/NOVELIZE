<script setup>
import { Info, Sparkles } from '@lucide/vue'
import SettingsSectionHeader from '../../components/SettingsSectionHeader.vue'
import { preferences } from '../../js/services/preferences'

const options = [
  { value: 'page', label: 'Après une page', detail: 'Questions courtes sur le passage consulté.' },
  { value: 'chapter', label: 'À la fin d’un chapitre', detail: 'Un bilan du chapitre que vous venez de lire.' },
  { value: 'book', label: 'À la fin du livre', detail: 'Un quiz récapitulatif basé sur l’ensemble du texte.' },
]
</script>

<template>
  <SettingsSectionHeader :icon="Sparkles" title="Quiz de compréhension" description="Des questions construites à partir du livre que vous lisez." />
  <div class="setting-row">
    <div class="setting-copy"><strong>Activer les quiz</strong><span>Vous pouvez aussi lancer un quiz manuellement depuis le lecteur.</span></div>
    <button class="switch" role="switch" :aria-checked="preferences.quizEnabled" :class="{ on: preferences.quizEnabled }" @click="preferences.quizEnabled = !preferences.quizEnabled"><span></span></button>
  </div>
  <div v-if="preferences.quizEnabled" class="setting-row setting-column">
    <div class="setting-copy"><strong>Fréquence des questions</strong><span>Choisissez la partie du livre sur laquelle vous souhaitez être interrogé.</span></div>
    <label v-for="option in options" :key="option.value" class="radio-card" :class="{ selected: preferences.quizFrequency === option.value }">
      <input v-model="preferences.quizFrequency" type="radio" name="quizFrequency" :value="option.value">
      <span class="radio-indicator"></span><span><strong>{{ option.label }}</strong><small>{{ option.detail }}</small></span>
    </label>
  </div>
  <div class="feature-note"><Info :size="17" /><p>Les questions sont générées localement à partir du texte importé. Aucun contenu n’est envoyé à un service externe.</p></div>
</template>
