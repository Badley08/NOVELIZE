<script setup>
import { Headphones, Pause, Play, SkipBack, SkipForward, Square, Timer, Volume2, VolumeX } from '@lucide/vue'
import { preferences } from '../js/services/preferences'

const props = defineProps({
  isSpeaking: { type: Boolean, default: false },
  isPaused: { type: Boolean, default: false },
  sentenceIndex: { type: Number, default: 0 },
  totalSentences: { type: Number, default: 0 },
  sleepMinutes: { type: Number, default: 0 },
  activeSentence: { type: String, default: '' },
})

const emit = defineEmits(['toggle', 'stop', 'prev', 'next', 'cycle-timer'])

const speeds = [0.85, 1.0, 1.15, 1.35, 1.6]
function cycleSpeed() {
  const idx = speeds.findIndex((s) => Math.abs(s - preferences.narrationRate) < 0.05)
  preferences.narrationRate = speeds[(idx + 1) % speeds.length]
}
</script>

<template>
  <div v-if="isSpeaking" class="glass-panel liquid-refract mx-auto mb-2 flex w-[min(96%,720px)] flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-white shadow-2xl">
    <!-- Left: Animated equalizer & active line -->
    <div class="flex min-w-0 flex-1 items-center gap-3">
      <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/25 text-violet-300">
        <Headphones :size="18" />
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2 text-[11px] font-semibold text-violet-200">
          <span>{{ isPaused ? 'En pause' : 'Lecture audio active' }}</span>
          <span class="text-white/50">·</span>
          <span class="text-white/70">{{ sentenceIndex + 1 }} / {{ Math.max(1, totalSentences) }}</span>
        </div>
        <p class="truncate text-xs text-white/80">{{ activeSentence || 'Narration prête' }}</p>
      </div>
    </div>

    <!-- Center: Music-player controls -->
    <div class="flex items-center gap-1.5">
      <button class="icon-button" aria-label="Phrase précédente" title="Phrase précédente" @click="emit('prev')">
        <SkipBack :size="16" />
      </button>
      <button
        class="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-600/35 transition hover:bg-violet-500"
        :aria-label="isPaused ? 'Reprendre la lecture' : 'Mettre en pause'"
        @click="emit('toggle')"
      >
        <Play v-if="isPaused" :size="16" />
        <Pause v-else :size="16" />
      </button>
      <button class="icon-button" aria-label="Phrase suivante" title="Phrase suivante" @click="emit('next')">
        <SkipForward :size="16" />
      </button>
      <button class="icon-button text-rose-300" aria-label="Arrêter la narration" title="Arrêter" @click="emit('stop')">
        <Square :size="15" />
      </button>
    </div>

    <!-- Right: Speed, Sleep Timer, SFX quick toggle -->
    <div class="flex items-center gap-1.5">
      <button
        class="rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-semibold hover:bg-white/20"
        title="Vitesse de narration"
        @click="cycleSpeed"
      >
        {{ preferences.narrationRate.toFixed(2).replace(/\.00$/, '') }}x
      </button>
      <button
        class="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-semibold hover:bg-white/20"
        :class="{ 'border-violet-400 text-violet-200': sleepMinutes > 0 }"
        title="Minuteur de mise en veille"
        @click="emit('cycle-timer')"
      >
        <Timer :size="13" />
        <span>{{ sleepMinutes > 0 ? `${sleepMinutes}m` : 'Off' }}</span>
      </button>
      <button
        class="icon-button"
        :aria-label="preferences.sfxEnabled ? 'Désactiver les SFX' : 'Activer les SFX'"
        :title="preferences.sfxEnabled ? 'SFX activés (cliquer pour couper)' : 'SFX coupés'"
        @click="preferences.sfxEnabled = !preferences.sfxEnabled"
      >
        <Volume2 v-if="preferences.sfxEnabled" :size="15" class="text-teal-300" />
        <VolumeX v-else :size="15" class="text-white/50" />
      </button>
    </div>
  </div>
</template>
