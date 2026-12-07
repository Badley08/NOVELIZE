<script setup>
import { BookOpen, Plus } from '@lucide/vue'

defineProps({ importing: { type: Boolean, default: false } })
defineEmits(['import'])
</script>

<template>
  <div class="empty-library glass-surface">
    <div class="empty-visual">
      <div class="empty-book"><BookOpen :size="35" :stroke-width="1.5" /></div>
    </div>
    <h2>Votre bibliothèque est vide</h2>
    <p class="empty-description">Ajoutez un livre depuis votre appareil pour commencer votre lecture.</p>
    <button class="button button-primary empty-import" data-tour="import" :disabled="importing" @click="$emit('import')">
      <Plus :size="18" />{{ importing ? 'Lecture du fichier…' : 'Choisir un fichier' }}
    </button>
    <p class="supported-formats">Formats acceptés</p>
    <div class="format-chips"><span>EPUB</span><span>PDF</span><span>DOCX</span><span>TXT</span><span>MD</span><span>CBZ</span></div>
  </div>
</template>
