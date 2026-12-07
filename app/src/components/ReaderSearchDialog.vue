<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Search, X } from '@lucide/vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  chapters: { type: Array, default: () => [] },
})
const emit = defineEmits(['close', 'select-chapter'])
const query = ref('')
const searchInput = ref(null)

watch(() => props.open, async (isOpen) => {
  if (!isOpen) return
  await nextTick()
  searchInput.value?.focus()
})

const results = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (needle.length < 2) return []
  const hits = []
  for (let i = 0; i < props.chapters.length; i += 1) {
    const ch = props.chapters[i]
    const text = ch?.text || ''
    const idx = text.toLowerCase().indexOf(needle)
    if (idx === -1) continue
    const start = Math.max(0, idx - 45)
    const end = Math.min(text.length, idx + needle.length + 75)
    hits.push({
      chapterIndex: i,
      title: ch.title || `Section ${i + 1}`,
      snippet: `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`,
    })
    if (hits.length >= 25) break
  }
  return hits
})

function choose(index) {
  emit('select-chapter', index)
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md" @click.self="emit('close')">
    <div class="glass-panel liquid-refract w-full max-w-lg rounded-3xl p-5 text-white shadow-2xl">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2 text-sm font-bold"><Search :size="17" class="text-violet-300" /> Rechercher dans le livre</div>
        <button class="icon-button" aria-label="Fermer" @click="emit('close')"><X :size="17" /></button>
      </div>
      <input
        ref="searchInput"
        v-model="query"
        type="search"
        placeholder="Mot, personnage ou passage (min. 2 lettres)…"
        class="mt-3 w-full rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-white/50 outline-none focus:border-violet-400"
      >
      <div class="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
        <p v-if="query.trim().length >= 2 && !results.length" class="py-6 text-center text-xs text-white/60">Aucun passage trouvé.</p>
        <button
          v-for="hit in results"
          :key="hit.chapterIndex"
          class="w-full rounded-2xl border border-white/10 bg-white/5 p-3 text-left transition hover:border-violet-400/50 hover:bg-white/10"
          @click="choose(hit.chapterIndex)"
        >
          <strong class="block text-xs text-violet-300">{{ hit.title }}</strong>
          <span class="mt-1 block text-xs leading-relaxed text-white/80">{{ hit.snippet }}</span>
        </button>
      </div>
    </div>
    </div>
  </Teleport>
</template>
