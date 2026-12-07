<script setup>
import { ref } from 'vue'
import { AlignJustify, AlignLeft, AudioLines, BookOpen, FileUp, Sun, X } from '@lucide/vue'
import SettingsSectionHeader from '../../components/SettingsSectionHeader.vue'
import { useCustomFonts } from '../../js/composables/useCustomFonts'
import { preferences } from '../../js/services/preferences'

const { customFonts, fontError, importFont, removeFont } = useCustomFonts()
const fontInput = ref(null)
</script>

<template>
  <SettingsSectionHeader :icon="BookOpen" title="Confort de lecture" description="Adaptez l’affichage du texte à vos habitudes." />
  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Mode de lecture</strong><span>Changez de mode à tout moment dans le lecteur.</span></div>
    <div class="segmented-control">
      <button :class="{ active: preferences.readingMode === 'scroll' }" @click="preferences.readingMode = 'scroll'"><AudioLines :size="16" /> Défilement</button>
      <button :class="{ active: preferences.readingMode === 'pages' }" @click="preferences.readingMode = 'pages'"><BookOpen :size="16" /> Page par page</button>
    </div>
  </div>
  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Taille du texte <span>{{ preferences.fontSize }} px</span></strong><span>Choisissez une taille confortable.</span></div>
    <div class="range-control"><span>A</span><input v-model.number="preferences.fontSize" type="range" min="14" max="32" step="1" aria-label="Taille de la police"><span class="large-a">A</span></div>
  </div>
  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Espacement des lignes <span>{{ preferences.lineHeight.toFixed(2) }}</span></strong><span>Plus d’espace peut rendre les longs passages plus reposants.</span></div>
    <div class="range-control"><span class="range-label">Serré</span><input v-model.number="preferences.lineHeight" type="range" min="1.3" max="2.2" step="0.05" aria-label="Espacement des lignes"><span class="range-label">Aéré</span></div>
  </div>
  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Alignement & Marges</strong><span>Inspiré des liseuses dédiées (eBoox / Play Books).</span></div>
    <div class="segmented-control">
      <button :class="{ active: preferences.textAlign === 'left' }" @click="preferences.textAlign = 'left'"><AlignLeft :size="15" /> À gauche</button>
      <button :class="{ active: preferences.textAlign === 'justify' }" @click="preferences.textAlign = 'justify'"><AlignJustify :size="15" /> Justifié</button>
    </div>
    <div class="segmented-control mt-2">
      <button :class="{ active: preferences.readerWidth === 560 }" @click="preferences.readerWidth = 560">Marges larges</button>
      <button :class="{ active: preferences.readerWidth === 690 }" @click="preferences.readerWidth = 690">Équilibré</button>
      <button :class="{ active: preferences.readerWidth === 860 }" @click="preferences.readerWidth = 860">Pleine largeur</button>
    </div>
  </div>
  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Luminosité du lecteur <span>{{ Math.round((preferences.readerBrightness ?? 1) * 100) }}%</span></strong><span>Réduisez la luminosité pour lire confortablement dans le noir.</span></div>
    <div class="range-control"><Sun :size="16" /><input v-model.number="preferences.readerBrightness" type="range" min="0.5" max="1" step="0.05" aria-label="Luminosité du lecteur"></div>
  </div>
  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Police de lecture</strong><span>Les polices importées restent enregistrées localement.</span></div>
    <select v-model="preferences.fontFamily" class="font-select" aria-label="Police de lecture">
      <option value="literary">Littéraire · avec empattements</option>
      <option value="system">Système · sans empattements</option>
      <option value="dyslexic">Lisible · espacement élargi</option>
      <option v-for="font in customFonts" :key="font.id" :value="font.family">{{ font.name }} · importée</option>
    </select>
    <div v-if="customFonts.length" class="custom-font-list">
      <div v-for="font in customFonts" :key="font.id" class="custom-font-row">
        <span>{{ font.name }}</span><button class="icon-button" :aria-label="`Supprimer ${font.name}`" @click="removeFont(font)"><X :size="15" /></button>
      </div>
    </div>
    <p v-if="fontError" class="field-error" role="alert">{{ fontError }}</p>
    <input ref="fontInput" class="visually-hidden" type="file" accept=".woff,.woff2,.ttf,.otf" aria-label="Importer une police de lecture" @change="importFont">
    <button class="button button-outline font-import-button" @click="fontInput?.click()"><FileUp :size="16" /> Importer une police</button>
  </div>
</template>
