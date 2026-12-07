<script setup>
import { RouterLink, useRoute } from 'vue-router'
import { Settings } from '@lucide/vue'
import { navigation } from '../js/data/navigation'

defineProps({ hidden: { type: Boolean, default: false } })
const route = useRoute()
</script>

<template>
  <nav class="mobile-bottom-nav glass-surface" :class="{ 'nav-hidden': hidden }" aria-label="Navigation principale" data-tour="mobile-navigation">
    <RouterLink
      v-for="item in navigation"
      :key="item.to"
      :to="item.to"
      :class="{ selected: item.routes.includes(route.name) }"
      :aria-current="item.routes.includes(route.name) ? 'page' : undefined"
    >
      <component :is="item.icon" :size="19" :stroke-width="1.8" /><span>{{ item.label }}</span>
    </RouterLink>
    <RouterLink
      to="/settings"
      class="mobile-settings-shortcut"
      :class="{ selected: route.path.startsWith('/settings') }"
      :aria-current="route.path.startsWith('/settings') ? 'page' : undefined"
    >
      <Settings :size="19" :stroke-width="1.8" /><span>Réglages</span>
    </RouterLink>
  </nav>
</template>
