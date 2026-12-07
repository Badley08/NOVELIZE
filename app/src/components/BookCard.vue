<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import {
  ArrowUpRight, BookOpen, Bookmark, FileText, Heart, Trash2,
} from '@lucide/vue'
import { isMotionEnabled } from '../js/services/motion'

const props = defineProps({
  book: { type: Object, required: true },
  index: { type: Number, required: true },
  showBookmarks: { type: Boolean, default: false },
})
defineEmits(['open', 'favorite', 'delete'])

const card = ref(null)
let entrance

onMounted(() => {
  if (!isMotionEnabled()) return
  entrance = gsap.fromTo(card.value, { autoAlpha: 0, y: 12, rotateX: -2 }, {
  autoAlpha: 1,
  y: 0,
  rotateX: 0,
  duration: 0.32,
  delay: Math.min(props.index * 0.035, 0.21),
  ease: 'power2.out',
  onComplete: () => gsap.set(card.value, { clearProps: 'transform,opacity,visibility' }),
  })
})

onBeforeUnmount(() => entrance?.kill())
</script>

<template>
  <article ref="card" class="book-card glass-surface" :style="{ '--card-index': index }">
    <button class="book-cover-button" :aria-label="`Ouvrir ${book.title}`" @click="$emit('open', book)">
      <div class="book-cover" :class="[`cover-${index % 4}`, { 'has-cover-img': Boolean(book.cover) }]">
        <img v-if="book.cover" :src="book.cover" :alt="`Couverture de ${book.title}`" class="book-cover-img" loading="lazy">
        <div v-else class="cover-lines" aria-hidden="true"></div>
        <component :is="book.format === 'PDF' ? FileText : BookOpen" v-if="!book.cover" class="cover-icon" :size="27" stroke-width="1.45" />
        <span class="cover-format">{{ book.format }}</span>
        <span v-if="!book.cover" class="cover-title">{{ book.title }}</span>
        <span v-if="!book.cover" class="cover-author">{{ book.author }}</span>
      </div>
    </button>
    <div class="book-card-body">
      <div class="book-card-top">
        <div class="book-title-block">
          <button class="book-title-button" @click="$emit('open', book)">{{ book.title }}</button>
          <p class="book-author">{{ book.author }}</p>
        </div>
        <button class="icon-button favorite-button" :class="{ favored: book.favorite }" :aria-label="book.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'" @click="$emit('favorite', book)">
          <Heart :size="18" :fill="book.favorite ? 'currentColor' : 'none'" />
        </button>
      </div>
      <div class="book-meta">
        <span><FileText :size="13" />{{ book.chapters.length }} {{ book.chapters.length === 1 ? 'section' : 'sections' }}</span>
        <span>{{ Math.round(book.progress?.percent ?? 0) }}%</span>
      </div>
      <div class="progress-track" role="progressbar" :aria-valuenow="Math.round(book.progress?.percent ?? 0)" aria-valuemin="0" aria-valuemax="100">
        <span :style="{ width: `${book.progress?.percent ?? 0}%` }"></span>
      </div>
      <div class="book-card-actions">
        <button class="continue-link" @click="$emit('open', book)">{{ book.progress?.percent ? 'Reprendre' : 'Commencer' }} <ArrowUpRight :size="15" /></button>
        <button class="icon-button delete-button" :aria-label="`Supprimer ${book.title}`" @click="$emit('delete', book)"><Trash2 :size="16" /></button>
      </div>
      <div v-if="showBookmarks" class="bookmarks-list">
        <button v-for="(mark, markIndex) in book.bookmarks" :key="mark.id ?? markIndex" class="bookmark-row" @click="$emit('open', book, mark)">
          <Bookmark :size="14" /><span>{{ mark.label || `Repère · section ${mark.chapter + 1}` }}</span>
        </button>
      </div>
    </div>
  </article>
</template>
