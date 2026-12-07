<script setup>
import { ArrowUpRight, MessageCircle, Send, Sparkles, Volume2, X } from '@lucide/vue'

defineProps({
  open: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])

const whatsappUrl = 'https://wa.me/18294697265?text=' + encodeURIComponent(
  'Salut ! Voici un effet sonore (SFX) pour NoveLize :'
)

const namingExamples = [
  'epee_choc.mp3',
  'sort_magie_feu.mp3',
  'pluie_orage.mp3',
  'porte_qui_grince.mp3',
  'pas_sur_pierre.mp3',
]
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md" @click.self="emit('close')">
      <div class="glass-panel liquid-refract max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-[#121022]/95 p-6 text-white shadow-2xl">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/25 text-emerald-300">
            <Send :size="20" />
          </div>
          <div>
            <h3 class="text-base font-bold">Envoyer des SFX pour NoveLize</h3>
            <p class="text-xs text-white/70">Aidez à enrichir les effets sonores de l’app !</p>
          </div>
        </div>
        <button class="icon-button" aria-label="Fermer" @click="emit('close')"><X :size="17" /></button>
      </div>

      <ol class="mt-4 space-y-2.5 text-xs leading-relaxed text-white/85">
        <li class="rounded-2xl border border-white/10 bg-white/5 p-3">
          <strong class="block text-violet-300">1. Trouver un son sur Pixabay</strong>
          Allez sur
          <a
            href="https://pixabay.com/sound-effects/search"
            target="_blank"
            rel="noreferrer"
            style="color: #5eead4;"
            class="mt-1 inline-flex items-center gap-1 rounded-lg border border-teal-400/50 bg-teal-500/20 px-2.5 py-1 font-semibold underline decoration-teal-300 hover:bg-teal-500/30"
          >
            pixabay.com/sound-effects/search <ArrowUpRight :size="13" />
          </a>
          et téléchargez un son libre de droits.
        </li>
        <li class="rounded-2xl border border-white/10 bg-white/5 p-3">
          <strong class="block text-amber-300">2. Format MP3 très court (max 10 secondes)</strong>
          Choisissez un fichier <code>.mp3</code> très court (<strong>1 à 10 secondes maximum</strong>) pour ne pas couvrir les voix pendant la lecture.
        </li>
        <li class="rounded-2xl border border-white/10 bg-white/5 p-3">
          <strong class="block text-emerald-300">3. Renommer clairement le fichier</strong>
          Donnez-lui un nom descriptif pour que je sache tout de suite ce que fait ce son :
          <div class="mt-2 flex flex-wrap gap-1.5">
            <code v-for="name in namingExamples" :key="name" class="rounded-lg border border-white/15 bg-black/30 px-2 py-0.5 text-[11px] text-violet-200">{{ name }}</code>
          </div>
        </li>
        <li class="rounded-2xl border border-white/10 bg-white/5 p-3">
          <strong class="block text-sky-300">4. Me l’envoyer directement</strong>
          Envoyez-moi le fichier <code>.mp3</code> renommé sur WhatsApp (avec une petite note si besoin) pour que je l’intègre à la prochaine mise à jour !
        </li>
      </ol>

      <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
        <span class="inline-flex items-center gap-1.5 text-[11px] text-white/65"><Volume2 :size="14" /> Merci pour votre contribution !</span>
        <div class="flex items-center gap-2">
          <a
            :href="whatsappUrl"
            target="_blank"
            rel="noreferrer"
            class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <MessageCircle :size="14" /> Envoyer sur WhatsApp
          </a>
          <button class="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20" @click="emit('close')">
            <Sparkles :size="14" /> Fermer
          </button>
        </div>
      </div>
    </div>
    </div>
  </Teleport>
</template>
