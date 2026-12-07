<script setup>
import { Headphones, Play, Volume2, X } from '@lucide/vue'

defineProps({
  open: { type: Boolean, default: false },
  bookTitle: { type: String, default: '' },
})

const emit = defineEmits(['listen', 'dismiss'])
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-x-0 bottom-20 z-50 mx-auto w-[min(94%,540px)] px-2">
      <div class="glass-panel liquid-refract rounded-3xl bg-[#121022]/95 p-4 text-white shadow-2xl backdrop-blur-2xl">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-start gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-500/25 text-violet-300">
            <Headphones :size="20" />
          </div>
          <div>
            <h3 class="text-sm font-bold">Écouter « {{ bookTitle }} » comme de la musique ?</h3>
            <p class="mt-1 text-xs leading-relaxed text-white/75">
              Activez le mode narration pour écouter ce livre avec des contrôles type lecteur audio.
              <strong>Utilisez des écouteurs ou un casque</strong> pour une immersion optimale.
            </p>
            <p class="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-200/90">
              <Volume2 :size="13" class="shrink-0" />
              <span>Note : des effets sonores (SFX) peuvent vous faire sursauter ; vous pouvez les désactiver dans les Paramètres.</span>
            </p>
          </div>
        </div>
        <button class="icon-button shrink-0" aria-label="Fermer" @click="emit('dismiss')">
          <X :size="16" />
        </button>
      </div>
      <div class="mt-3 flex items-center justify-end gap-2">
        <button class="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 hover:bg-white/10" @click="emit('dismiss')">
          Lire en silence
        </button>
        <button class="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-600/30 hover:bg-violet-500" @click="emit('listen')">
          <Play :size="14" /> Tester l’écoute
        </button>
      </div>
    </div>
    </div>
  </Teleport>
</template>
