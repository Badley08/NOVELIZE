<script setup>
import { onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import logoMark from '../assets/novelize-mark.svg'
import { isMotionEnabled } from '../js/services/motion'

const emit = defineEmits(['done'])
const logoEl = ref(null)
const textEl = ref(null)

onMounted(() => {
  if (!isMotionEnabled()) {
    window.setTimeout(() => emit('done'), 450)
    return
  }

  gsap.fromTo(logoEl.value, { scale: 0.45, y: -30, autoAlpha: 0 }, {
    scale: 1,
    y: 0,
    autoAlpha: 1,
    duration: 0.65,
    ease: 'back.out(1.7)',
  })
  gsap.fromTo(textEl.value, { y: 14, autoAlpha: 0 }, {
    y: 0,
    autoAlpha: 1,
    duration: 0.45,
    delay: 0.25,
    ease: 'power2.out',
  })
  window.setTimeout(() => emit('done'), 1250)
})
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0f0d1a]/95 backdrop-blur-2xl select-none"
    role="status"
    aria-label="Chargement de NoveLize"
    @click="emit('done')"
  >
    <div class="relative flex items-center justify-center">
      <span class="splash-wave absolute h-36 w-36 rounded-full border border-violet-400/40"></span>
      <span class="splash-wave absolute h-44 w-44 rounded-full border border-teal-400/25" style="animation-delay: 0.45s"></span>
      <img ref="logoEl" :src="logoMark" alt="Logo NoveLize" class="relative z-10 h-28 w-28 drop-shadow-[0_18px_36px_rgba(108,92,231,0.5)]">
    </div>
    <div ref="textEl" class="mt-6 text-center">
      <h1 class="text-2xl font-bold tracking-tight text-white">NoveLize</h1>
      <p class="mt-1 text-xs font-medium tracking-widest text-violet-300/80 uppercase">Lecture Immersive · Audio & Liquid Glass</p>
    </div>
  </div>
</template>
