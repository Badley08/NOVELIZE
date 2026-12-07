<script setup>
import { BookOpen, Check, Contrast, Languages, Layers, Moon, Palette, Sparkles, Sun } from '@lucide/vue'
import SettingsSectionHeader from '../../components/SettingsSectionHeader.vue'
import { preferences } from '../../js/services/preferences'
</script>

<template>
  <SettingsSectionHeader :icon="Palette" title="Apparence" description="Choisissez le style Liquid Glass, les couleurs et les animations." />

  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Style d’interface</strong><span>Liquid Glass est activé par défaut ; vous pouvez revenir au design classique à tout moment.</span></div>
    <div class="theme-options">
      <button class="theme-option" :class="{ active: preferences.uiStyle === 'liquid-glass' }" @click="preferences.uiStyle = 'liquid-glass'">
        <Sparkles :size="18" /><span>Liquid Glass</span>
      </button>
      <button class="theme-option" :class="{ active: preferences.uiStyle === 'classic' }" @click="preferences.uiStyle = 'classic'">
        <Layers :size="18" /><span>Design Normal</span>
      </button>
    </div>
  </div>

  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Thème du lecteur</strong><span>Le thème choisi s’applique à vos livres.</span></div>
    <div class="theme-options">
      <button class="theme-option theme-light" :class="{ active: preferences.theme === 'light' }" @click="preferences.theme = 'light'"><Sun :size="18" /><span>Clair</span></button>
      <button class="theme-option theme-sepia" :class="{ active: preferences.theme === 'sepia' }" @click="preferences.theme = 'sepia'"><BookOpen :size="18" /><span>Sépia</span></button>
      <button class="theme-option theme-night" :class="{ active: preferences.theme === 'night' }" @click="preferences.theme = 'night'"><Moon :size="18" /><span>Nuit</span></button>
      <button class="theme-option theme-dynamic" :class="{ active: preferences.theme === 'dynamic' }" @click="preferences.theme = 'dynamic'"><Contrast :size="18" /><span>Dynamique</span></button>
    </div>
  </div>

  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Couleur d’accent</strong><span>Personnalisez les actions et repères.</span></div>
    <div class="color-options">
      <button v-for="color in ['#6C5CE7', '#00A9A4', '#E49A35', '#E46D75', '#4285D4']" :key="color" class="color-swatch" :style="{ '--swatch': color }" :class="{ active: preferences.accent === color }" :aria-label="`Choisir la couleur ${color}`" @click="preferences.accent = color">
        <Check v-if="preferences.accent === color" :size="15" />
      </button>
      <label class="custom-color" title="Choisir une autre couleur"><input v-model="preferences.accent" type="color" aria-label="Choisir une couleur personnalisée"><span>Personnalisée</span></label>
    </div>
  </div>

  <div class="setting-row">
    <div class="setting-copy"><strong>Langue de l’interface</strong><span>Français ou Anglais pour la narration et l’application.</span></div>
    <div class="flex items-center gap-2">
      <Languages :size="16" class="opacity-70" />
      <select v-model="preferences.appLanguage" class="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-medium">
        <option value="fr">Français</option>
        <option value="en">English</option>
      </select>
    </div>
  </div>

  <div class="setting-row">
    <div class="setting-copy"><strong>Animations de l’interface</strong><span>Désactivez les transitions pour privilégier la rapidité.</span></div>
    <button class="switch" role="switch" :aria-checked="preferences.animations" :class="{ on: preferences.animations }" @click="preferences.animations = !preferences.animations"><span></span></button>
  </div>
</template>
