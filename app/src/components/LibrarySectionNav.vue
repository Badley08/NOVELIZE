<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()
const tabs = computed(() => {
  const sections = [
    { label: 'Dossiers', name: 'folders' },
    { label: 'Récents', name: 'recent' },
    { label: 'Favoris', name: 'favorites' },
    { label: 'Signets', name: 'bookmarks' },
  ]
  return sections.some((section) => section.name === route.name) ? sections : []
})
</script>

<template>
  <nav v-if="tabs.length" class="library-section-nav glass-surface" aria-label="Sections Explorer">
    <RouterLink v-for="tab in tabs" :key="tab.name" :to="{ name: tab.name }" active-class="active">
      {{ tab.label }}
    </RouterLink>
  </nav>
</template>
