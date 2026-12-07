<script setup>
import { RouterLink, useRoute } from 'vue-router'
import { HelpCircle, Settings } from '@lucide/vue'
import { library } from '../js/services/library'
import { navigation } from '../js/data/navigation'

defineProps({ hidden: { type: Boolean, default: false } })
const emit = defineEmits(['open-tour'])
const route = useRoute()
</script>

<template>
  <aside class="sidebar glass-surface" :class="{ 'nav-hidden': hidden }">
    <RouterLink class="brand" to="/" aria-label="Novelize, bibliothèque">
      <img src="../assets/novelize-mark.svg" alt="" width="38" height="38">
      <span>Nove<span class="brand-accent">Lize</span></span>
    </RouterLink>
    <nav class="side-nav" aria-label="Navigation principale" data-tour="desktop-navigation">
      <RouterLink
        v-for="item in navigation"
        :key="item.to"
        :to="item.to"
        class="nav-link"
        :class="{ selected: item.routes.includes(route.name) }"
      >
        <component :is="item.icon" :size="19" :stroke-width="1.8" />
        <span>{{ item.label }}</span>
        <span v-if="item.to === '/' && library.books.length" class="nav-count">{{ library.books.length }}</span>
      </RouterLink>
    </nav>
    <div class="sidebar-bottom">
      <button class="nav-link tour-link" aria-label="Découvrir l’application" title="Découvrir l’application" @click="emit('open-tour')"><HelpCircle :size="18" :stroke-width="1.8" /></button>
      <RouterLink class="nav-link settings-link" to="/settings" aria-label="Paramètres" title="Paramètres"><Settings :size="18" :stroke-width="1.8" /></RouterLink>
    </div>
  </aside>
</template>
