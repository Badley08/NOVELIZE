<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { Capacitor } from '@capacitor/core'
import { RouterView, useRoute, useRouter } from 'vue-router'
import AppSidebar from './components/AppSidebar.vue'
import LiquidGlassFilters from './components/LiquidGlassFilters.vue'
import MobileBottomNav from './components/MobileBottomNav.vue'
import ProductTour from './components/ProductTour.vue'
import SplashScreen from './components/SplashScreen.vue'
import ToastMessage from './components/ToastMessage.vue'
import WizardSetup from './components/WizardSetup.vue'
import { ensureCustomFontsLoaded } from './js/composables/useCustomFonts'
import { useScrollHide } from './js/composables/useScrollHide'
import { loadLibrary } from './js/services/library'
import { isMotionEnabled } from './js/services/motion'
import { notify } from './js/services/notifications'
import { preferences } from './js/services/preferences'

const route = useRoute()
const router = useRouter()
const showSplash = ref(true)
const tourOpen = ref(false)
const tourPending = ref(false)
const isReader = computed(() => route.name === 'reader')
const { hidden: navHidden } = useScrollHide()
const isNativeApp = Capacitor.isNativePlatform()

function onContextMenu(event) {
  if (isNativeApp) event.preventDefault()
}

async function openTour() {
  if (route.name === 'reader' || route.name === 'settings') {
    tourPending.value = true
    await router.push('/')
    return
  }
  await nextTick()
  tourOpen.value = true
}

function onViewEntered() {
  if (!tourPending.value) return
  tourPending.value = false
  tourOpen.value = true
}

function onSplashDone() {
  showSplash.value = false
  if (preferences.isWizardCompleted && localStorage.getItem('novelize-tour-completed') !== 'true') {
    void openTour()
  }
}

function onWizardComplete() {
  if (localStorage.getItem('novelize-tour-completed') !== 'true') {
    void openTour()
  }
}

function enterView(element, done) {
  gsap.killTweensOf(element)
  if (!isMotionEnabled()) {
    gsap.set(element, { clearProps: 'all' })
    done()
    return
  }

  gsap.fromTo(element, { autoAlpha: 0, y: 10, scale: 0.992 }, {
    autoAlpha: 1,
    y: 0,
    scale: 1,
    duration: 0.28,
    ease: 'power3.out',
    onComplete: done,
  })
}

function leaveView(element, done) {
  gsap.killTweensOf(element)
  if (!isMotionEnabled()) {
    done()
    return
  }

  gsap.to(element, {
    autoAlpha: 0,
    y: -6,
    duration: 0.16,
    ease: 'power2.in',
    onComplete: done,
  })
}

onMounted(async () => {
  window.addEventListener('novelize:tour', openTour)
  await ensureCustomFontsLoaded()
  try {
    await loadLibrary()
  } catch (error) {
    console.error('Impossible de charger la bibliothèque locale.', error)
    notify(error.message || 'Impossible de charger la bibliothèque.', 'error')
  }
})

onBeforeUnmount(() => window.removeEventListener('novelize:tour', openTour))
</script>

<template>
  <div class="app-frame" :class="{ 'reader-frame': isReader }" :data-theme="preferences.theme" :data-ui="preferences.uiStyle" @contextmenu="onContextMenu">
    <LiquidGlassFilters />
    <AppSidebar v-if="!isReader" :hidden="navHidden" @open-tour="openTour" />
    <div class="main-column">
      <main class="page-content">
        <RouterView v-slot="{ Component }">
          <Transition :css="false" mode="out-in" @enter="enterView" @leave="leaveView" @after-enter="onViewEntered">
            <component :is="Component" :key="route.fullPath" />
          </Transition>
        </RouterView>
      </main>
    </div>
    <MobileBottomNav v-if="!isReader" :hidden="navHidden" />
    <ToastMessage />
    <SplashScreen v-if="showSplash" @done="onSplashDone" />
    <WizardSetup v-if="!showSplash && !preferences.isWizardCompleted" @complete="onWizardComplete" />
    <ProductTour v-if="!showSplash && preferences.isWizardCompleted && tourOpen" @close="tourOpen = false" />
  </div>
</template>
