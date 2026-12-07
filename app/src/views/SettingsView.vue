<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { AudioLines, BookOpen, Info, Palette, Sparkles } from '@lucide/vue'
import SettingsNavigation from '../components/SettingsNavigation.vue'
import SettingsAbout from './settings/SettingsAbout.vue'
import SettingsAppearance from './settings/SettingsAppearance.vue'
import SettingsAudio from './settings/SettingsAudio.vue'
import SettingsQuiz from './settings/SettingsQuiz.vue'
import SettingsReading from './settings/SettingsReading.vue'

const route = useRoute()
const sections = [
  { id: 'reading', title: 'Lecture', icon: BookOpen, component: SettingsReading },
  { id: 'appearance', title: 'Apparence', icon: Palette, component: SettingsAppearance },
  { id: 'audio', title: 'Audio', icon: AudioLines, component: SettingsAudio },
  { id: 'quiz', title: 'Quiz', icon: Sparkles, component: SettingsQuiz },
  { id: 'about', title: 'À propos', icon: Info, component: SettingsAbout },
]
const activeSection = computed(() => sections.find((section) => section.id === (route.params.section || 'reading')) ?? sections[0])
</script>

<template>
  <section class="settings-page">
    <header class="page-heading settings-heading">
      <div>
        <p class="eyebrow">À VOTRE IMAGE</p>
        <h1>Paramètres</h1>
        <p class="page-description">Ajustez votre expérience de lecture. Vos choix restent sur cet appareil.</p>
      </div>
    </header>
    <div class="settings-layout">
      <SettingsNavigation :sections="sections" :active-section="activeSection.id" />
      <div class="settings-panel glass-surface"><component :is="activeSection.component" /></div>
    </div>
  </section>
</template>
