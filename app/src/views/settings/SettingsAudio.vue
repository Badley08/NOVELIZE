<script setup>
import { onMounted, ref } from 'vue'
import { AudioLines, Cpu, FolderPlus, Gauge, Headphones, Play, Volume2 } from '@lucide/vue'
import SettingsSectionHeader from '../../components/SettingsSectionHeader.vue'
import SfxContributeDialog from '../../components/SfxContributeDialog.vue'
import { preferences } from '../../js/services/preferences'
import { testSfx } from '../../js/services/sfx'
import { getRankedVoices } from '../../js/utils/voiceSelector'

const voices = ref([])
const contributeOpen = ref(false)

function refreshVoices() {
  voices.value = getRankedVoices(preferences.appLanguage || 'fr').slice(0, 12)
}

onMounted(() => {
  refreshVoices()
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices, { once: true })
  }
})
</script>

<template>
  <SettingsSectionHeader :icon="Volume2" title="Narration et ambiance" description="Réglez le moteur neural Piper, la voix et les effets audio contextuels." />

  <div class="setting-row setting-column">
    <div class="setting-copy">
      <strong>Moteur de synthèse vocale</strong>
      <span>Piper Neural Web (ONNX) génère une voix naturelle phrase par phrase en arrière-plan, avec repli système automatique.</span>
    </div>
    <div class="theme-options">
      <button class="theme-option" :class="{ active: preferences.ttsEngine === 'piper' }" @click="preferences.ttsEngine = 'piper'">
        <Cpu :size="18" /><span>Piper Neural</span>
      </button>
      <button class="theme-option" :class="{ active: preferences.ttsEngine === 'system' }" @click="preferences.ttsEngine = 'system'">
        <AudioLines :size="18" /><span>Voix Système</span>
      </button>
    </div>
  </div>

  <div v-if="preferences.ttsEngine === 'piper'" class="setting-row setting-column">
    <div class="setting-copy">
      <strong>Modèle Piper (Français optimisé)</strong>
      <span>Les modèles Low/Medium garantissent une génération quasi instantanée.</span>
    </div>
    <select v-model="preferences.piperVoiceId" class="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs">
      <option value="fr_FR-siwis-low">Siwis Low (Rapide · Féminin FR)</option>
      <option value="fr_FR-siwis-medium">Siwis Medium (Haute qualité · Féminin FR)</option>
      <option value="fr_FR-gilles-low">Gilles Low (Rapide · Masculin FR)</option>
    </select>
  </div>

  <div class="setting-row setting-column">
    <div class="setting-copy">
      <strong>Voix système de secours (FR/EN/JP/ES/PT)</strong>
      <span>Utilisée si Piper est hors-ligne sans cache ou pour le japonais.</span>
    </div>
    <div class="flex w-full flex-col gap-2">
      <div class="audio-info"><AudioLines :size="18" /><span>Voix active : {{ preferences.narrationVoiceName || 'Automatique (Meilleure voix détectée)' }}</span></div>
      <select v-model="preferences.narrationVoiceName" class="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs">
        <option value="">Automatique (Meilleure voix naturelle)</option>
        <option v-for="v in voices" :key="v.name" :value="v.name">
          {{ v.name }} ({{ v.lang }})
        </option>
      </select>
    </div>
  </div>

  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Vitesse de narration <span>{{ preferences.narrationRate.toFixed(2) }}x</span></strong><span>Ajustez le rythme de lecture audio.</span></div>
    <div class="range-control"><Gauge :size="16" /><input v-model.number="preferences.narrationRate" type="range" min="0.7" max="1.8" step="0.05" aria-label="Vitesse de narration"></div>
  </div>

  <div class="setting-row">
    <div class="setting-copy"><strong>Effets sonores contextuels (SFX)</strong><span>Déclenche des sons d’action/magie lors de la lecture. Désactivable à tout moment si cela vous fait sursauter.</span></div>
    <button class="switch" role="switch" :aria-checked="preferences.sfxEnabled" :class="{ on: preferences.sfxEnabled }" @click="preferences.sfxEnabled = !preferences.sfxEnabled"><span></span></button>
  </div>

  <div v-if="preferences.sfxEnabled" class="setting-row setting-column">
    <div class="flex w-full items-center justify-between gap-2">
      <div class="setting-copy"><strong>Volume des effets (SFX) <span>{{ Math.round(preferences.sfxVolume * 100) }}%</span></strong><span>Les effets sont joués au moment où le mot est prononcé.</span></div>
      <div class="flex items-center gap-2">
        <button class="secondary-button inline-flex items-center gap-1.5 px-3 py-1.5 text-xs" @click="contributeOpen = true"><FolderPlus :size="13" /> Ajouter des SFX</button>
        <button class="secondary-button inline-flex items-center gap-1.5 px-3 py-1.5 text-xs" @click="testSfx(preferences.sfxVolume)"><Play :size="13" /> Tester</button>
      </div>
    </div>
    <div class="range-control"><Volume2 :size="16" /><input v-model.number="preferences.sfxVolume" type="range" min="0" max="1" step="0.05" aria-label="Volume des effets sonores"></div>
  </div>

  <div class="setting-row setting-column">
    <div class="setting-copy"><strong>Volume d’ambiance <span>{{ Math.round(preferences.ambientVolume * 100) }}%</span></strong><span>Contrôle le niveau sonore des nappes d’ambiance.</span></div>
    <div class="range-control"><Headphones :size="16" /><input v-model.number="preferences.ambientVolume" type="range" min="0" max="1" step="0.05" aria-label="Volume d’ambiance"></div>
  </div>

  <div class="setting-row">
    <div class="setting-copy"><strong>Animations de changement de page</strong><span>Transition 3D fluide lors du passage à la page suivante.</span></div>
    <button class="switch" role="switch" :aria-checked="preferences.pageTurnAnimations" :class="{ on: preferences.pageTurnAnimations }" @click="preferences.pageTurnAnimations = !preferences.pageTurnAnimations"><span></span></button>
  </div>

  <div class="setting-row">
    <div class="setting-copy"><strong>Son de changement de page</strong><span>Effet papier subtil lorsque vous tournez une page.</span></div>
    <button class="switch" role="switch" :aria-checked="preferences.pageTurnSound" :class="{ on: preferences.pageTurnSound }" @click="preferences.pageTurnSound = !preferences.pageTurnSound"><span></span></button>
  </div>

  <div class="feature-note"><Headphones :size="17" /><p>Conseil : utilisez des écouteurs ou un casque pour une immersion optimale lors de la lecture en mode musique.</p></div>
  <SfxContributeDialog :open="contributeOpen" @close="contributeOpen = false" />
</template>
