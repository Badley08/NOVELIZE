<script setup>
import { ArrowUpRight, Info, RotateCcw } from '@lucide/vue'
import SettingsSectionHeader from '../../components/SettingsSectionHeader.vue'

function restartTour() {
  localStorage.removeItem('novelize-tour-completed')
  window.dispatchEvent(new CustomEvent('novelize:tour'))
}
</script>

<template>
  <SettingsSectionHeader :icon="Info" title="À propos de NoveLize" description="Lecture privée et locale, conçue pour Android." />
  <div class="about-brand-card">
    <img src="../../assets/novelize-mark.svg" width="56" height="56" alt="">
    <div><strong>NoveLize</strong><span>Votre espace de lecture personnel</span></div>
  </div>
  <div class="about-list">
    <div><span>Éditeur</span><strong>Karlito Dev</strong></div>
    <div><span>Contact</span><a href="tel:+18294697265">+1 (829) 469-7265</a></div>
    <div><span>Licence</span><a href="https://www.gnu.org/licenses/old-licenses/gpl-2.0.html" target="_blank" rel="noreferrer">GNU GPL v2.0 (GPLv2) <ArrowUpRight :size="14" /></a></div>
  </div>
  <p class="license-note">NoveLize est distribué sous licence libre GNU GPLv2 (General Public License v2.0).</p>
  <button class="button button-outline tour-restart" @click="restartTour"><RotateCcw :size="16" /> Relancer la visite guidée</button>
</template>
