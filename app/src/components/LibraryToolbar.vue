<script setup>
import { ArrowDownAZ, ArrowDownWideNarrow, Search } from '@lucide/vue'

defineProps({
  count: { type: Number, required: true },
  modelValue: { type: String, required: true },
  sortByTitle: { type: Boolean, required: true },
})
defineEmits(['update:modelValue', 'toggle-sort'])
</script>

<template>
  <div class="library-toolbar">
    <div class="library-count"><span>{{ count }}</span> {{ count === 1 ? 'livre' : 'livres' }}</div>
    <label class="search-field">
      <Search :size="17" />
      <input :value="modelValue" type="search" placeholder="Rechercher dans ma bibliothèque" aria-label="Rechercher un livre" @input="$emit('update:modelValue', $event.target.value)">
      <kbd>/</kbd>
    </label>
    <button class="icon-button sort-button" :aria-label="sortByTitle ? 'Trier par dernière ouverture' : 'Trier par titre'" :title="sortByTitle ? 'Trier par dernière ouverture' : 'Trier par titre'" @click="$emit('toggle-sort')">
      <ArrowDownAZ v-if="sortByTitle" :size="18" />
      <ArrowDownWideNarrow v-else :size="18" />
    </button>
  </div>
</template>
