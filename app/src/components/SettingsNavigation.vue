<script setup>
import { RouterLink } from 'vue-router'
import { ChevronRight, CircleHelp } from '@lucide/vue'

defineProps({ sections: { type: Array, required: true }, activeSection: { type: String, required: true } })

function restartTour() {
  localStorage.removeItem('novelize-tour-completed')
  window.dispatchEvent(new CustomEvent('novelize:tour'))
}
</script>

<template>
  <nav class="settings-nav" aria-label="Sections des paramètres">
    <RouterLink v-for="section in sections" :key="section.id" :to="{ name: 'settings', params: { section: section.id } }" :class="{ active: activeSection === section.id }">
      <component :is="section.icon" :size="18" stroke-width="1.8" />
      <span>{{ section.title }}</span>
      <ChevronRight class="settings-nav-arrow" :size="15" />
    </RouterLink>
    <button class="settings-nav-tour" @click="restartTour"><CircleHelp :size="17" /> Revoir la visite guidée</button>
  </nav>
</template>
