<script setup>
import { ref } from 'vue'
import { Check, FolderOpen, Headphones, Languages, Palette, Sparkles, Volume2 } from '@lucide/vue'
import { preferences } from '../js/services/preferences'
import { notify } from '../js/services/notifications'

const emit = defineEmits(['complete'])
const step = ref(0)
const stepsCount = 4

const themes = [
  { value: 'dynamic', label: 'Nuit Violette' },
  { value: 'light', label: 'Clair' },
  { value: 'sepia', label: 'Sépia' },
  { value: 'night', label: 'Sombre' },
]

async function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission().catch(() => null)
  }
  notify('Permissions audio et notifications vérifiées.')
}

function finishWizard() {
  preferences.isWizardCompleted = true
  emit('complete')
}
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md">
    <div class="glass-panel liquid-refract w-full max-w-lg rounded-3xl p-6 text-white shadow-2xl">
      <!-- Progress indicators -->
      <div class="mb-5 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span
            v-for="idx in stepsCount"
            :key="idx"
            class="h-2 rounded-full transition-all duration-300"
            :class="idx - 1 === step ? 'w-7 bg-violet-400' : 'w-2 bg-white/25'"
          />
        </div>
        <span class="text-xs font-medium text-white/65">Étape {{ step + 1 }} / {{ stepsCount }}</span>
      </div>

      <!-- Step 1: Language -->
      <div v-if="step === 0" class="space-y-4">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/25 text-violet-300">
            <Languages :size="22" />
          </div>
          <div>
            <h2 class="text-lg font-bold">Bienvenue dans NoveLize</h2>
            <p class="text-xs text-white/70">Choisissez votre langue d’interface</p>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3 pt-2">
          <button
            class="rounded-2xl border p-4 text-left transition"
            :class="preferences.appLanguage === 'fr' ? 'border-violet-400 bg-violet-500/20' : 'border-white/15 bg-white/5 hover:bg-white/10'"
            @click="preferences.appLanguage = 'fr'"
          >
            <strong class="block text-sm">Français</strong>
            <span class="text-xs text-white/65">Interface & narration FR</span>
          </button>
          <button
            class="rounded-2xl border p-4 text-left transition"
            :class="preferences.appLanguage === 'en' ? 'border-violet-400 bg-violet-500/20' : 'border-white/15 bg-white/5 hover:bg-white/10'"
            @click="preferences.appLanguage = 'en'"
          >
            <strong class="block text-sm">English</strong>
            <span class="text-xs text-white/65">UI & narration EN</span>
          </button>
        </div>
      </div>

      <!-- Step 2: Liquid Glass vs Classic & Theme -->
      <div v-else-if="step === 1" class="space-y-4">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500/25 text-teal-300">
            <Palette :size="22" />
          </div>
          <div>
            <h2 class="text-lg font-bold">Style & Apparence</h2>
            <p class="text-xs text-white/70">Liquid Glass est activé par défaut</p>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <button
            class="rounded-2xl border p-3.5 text-left transition"
            :class="preferences.uiStyle === 'liquid-glass' ? 'border-violet-400 bg-violet-500/20' : 'border-white/15 bg-white/5'"
            @click="preferences.uiStyle = 'liquid-glass'"
          >
            <strong class="block text-sm">Liquid Glass</strong>
            <span class="text-xs text-white/65">Verre fluide & reflets</span>
          </button>
          <button
            class="rounded-2xl border p-3.5 text-left transition"
            :class="preferences.uiStyle === 'classic' ? 'border-violet-400 bg-violet-500/20' : 'border-white/15 bg-white/5'"
            @click="preferences.uiStyle = 'classic'"
          >
            <strong class="block text-sm">Design Normal</strong>
            <span class="text-xs text-white/65">Classique & sobre</span>
          </button>
        </div>
        <div class="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <button
            v-for="t in themes"
            :key="t.value"
            class="rounded-xl border px-3 py-2 text-xs font-medium transition"
            :class="preferences.theme === t.value ? 'border-violet-400 bg-violet-500/25' : 'border-white/15 bg-white/5'"
            @click="preferences.theme = t.value"
          >
            {{ t.label }}
          </button>
        </div>
      </div>

      <!-- Step 3: File Access & Background Activity -->
      <div v-else-if="step === 2" class="space-y-4">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/25 text-indigo-300">
            <FolderOpen :size="22" />
          </div>
          <div>
            <h2 class="text-lg font-bold">Accès fichiers & Arrière-plan</h2>
            <p class="text-xs text-white/70">Pour lire vos livres comme de la musique</p>
          </div>
        </div>
        <div class="space-y-2.5 text-xs text-white/80">
          <div class="rounded-2xl border border-white/15 bg-white/5 p-3.5">
            <strong class="block text-sm text-white">Accès aux livres locaux</strong>
            Importez vos fichiers EPUB, PDF, DOCX, TXT, MD et CBZ directement depuis votre appareil, 100 % hors-ligne.
          </div>
          <div class="rounded-2xl border border-white/15 bg-white/5 p-3.5">
            <strong class="block text-sm text-white">Lecture en arrière-plan (Mode Musique)</strong>
            Autorisez l’activité en arrière-plan et les contrôles média pour écouter vos romans écran verrouillé sans interruption.
          </div>
        </div>
        <button
          class="w-full rounded-xl border border-violet-400/50 bg-violet-500/20 py-2.5 text-xs font-semibold text-violet-100 hover:bg-violet-500/30"
          @click="requestNotificationPermission"
        >
          Autoriser notifications & contrôles média
        </button>
      </div>

      <!-- Step 4: Headphones & SFX Warning -->
      <div v-else class="space-y-4">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/25 text-amber-300">
            <Headphones :size="22" />
          </div>
          <div>
            <h2 class="text-lg font-bold">Immersion & Effets Sonores (SFX)</h2>
            <p class="text-xs text-white/70">Conseils pour une expérience optimale</p>
          </div>
        </div>
        <div class="space-y-2.5 text-xs text-white/85">
          <div class="flex gap-3 rounded-2xl border border-teal-400/30 bg-teal-500/15 p-3.5">
            <Headphones :size="18" class="mt-0.5 shrink-0 text-teal-300" />
            <div>
              <strong class="block text-sm text-white">Utilisez un casque ou des écouteurs</strong>
              Pour profiter pleinement de la narration naturelle et des ambiances sonores, le port d’écouteurs est vivement recommandé.
            </div>
          </div>
          <div class="flex gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/15 p-3.5">
            <Volume2 :size="18" class="mt-0.5 shrink-0 text-amber-300" />
            <div>
              <strong class="block text-sm text-white">Attention aux effets sonores (SFX)</strong>
              Des effets sonores contextuels (épées, tonnerre, magie…) peuvent vous faire sursauter pendant la lecture. Vous pouvez les activer ou les désactiver sans souci dans les Paramètres Audio.
            </div>
          </div>
        </div>
      </div>

      <!-- Footer buttons -->
      <div class="mt-6 flex items-center justify-between gap-3">
        <button
          v-if="step > 0"
          class="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/10"
          @click="step -= 1"
        >
          Précédent
        </button>
        <span v-else />
        <button
          v-if="step < stepsCount - 1"
          class="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/30 hover:bg-violet-500"
          @click="step += 1"
        >
          Suivant <Sparkles :size="14" />
        </button>
        <button
          v-else
          class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500"
          @click="finishWizard"
        >
          Commencer à lire <Check :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>
