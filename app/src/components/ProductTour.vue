<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { driver } from 'driver.js'
import 'driver.js/dist/driver.css'
import { isMotionEnabled } from '../js/services/motion'

const emit = defineEmits(['close'])
let tour
let finished = false

function finish() {
  if (finished) return
  finished = true
  localStorage.setItem('novelize-tour-completed', 'true')
  emit('close')
}

function makeSteps() {
  const isMobile = window.matchMedia('(max-width: 760px)').matches
  const importTarget = document.querySelector('.import-top-button') ? '.import-top-button' : '.empty-import'
  const collectionTarget = document.querySelector('.book-grid') ? '.book-grid' : '.empty-library'
  const settingsTarget = isMobile ? '.mobile-settings-shortcut' : '.settings-link'
  const steps = [
    {
      element: isMobile ? '.mobile-bottom-nav' : '.side-nav',
      popover: {
        title: 'Vos espaces de lecture',
        description: 'La barre regroupe votre bibliothèque et Explorer. Dans Explorer, choisissez Dossiers, Récents, Favoris ou Signets.',
        side: isMobile ? 'top' : 'right',
      },
    },
    {
      element: importTarget,
      popover: {
        title: 'Ajouter vos livres',
        description: 'Importez un fichier depuis votre appareil. Novelize ne précharge aucun livre : votre bibliothèque reste la vôtre.',
        side: 'bottom',
      },
    },
    {
      element: collectionTarget,
      popover: {
        title: 'Reprendre votre lecture',
        description: 'Les livres importés apparaissent ici. Ouvrez-en un pour retrouver votre progression, poser un signet ou surligner un passage.',
        side: 'top',
      },
    },
    {
      element: settingsTarget,
      popover: {
        title: 'Régler votre expérience',
        description: 'Dans Paramètres, choisissez le défilement ou les pages, les thèmes et polices, la narration, les effets sonores et les quiz.',
        side: 'bottom',
      },
    },
  ]

  return steps.filter((step) => document.querySelector(step.element))
}

onMounted(() => {
  tour = driver({
    allowClose: true,
    animate: isMotionEnabled(),
    overlayColor: 'rgba(7, 6, 12, 0.78)',
    stagePadding: 8,
    popoverClass: 'novelize-tour-popover',
    showProgress: true,
    progressText: 'Étape {{current}} sur {{total}}',
    nextBtnText: 'Suivant',
    prevBtnText: 'Précédent',
    doneBtnText: 'Terminer',
    onDestroyed: finish,
    steps: makeSteps(),
  })
  tour.drive()
})

onBeforeUnmount(() => {
  if (!finished) {
    finished = true
    tour?.destroy()
  }
})
</script>

<template>
  <span hidden aria-hidden="true"></span>
</template>
