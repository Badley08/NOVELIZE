<script setup>
import { computed } from 'vue'
import { BookOpen, Check, Flame, Target, Trophy } from '@lucide/vue'
import { library } from '../js/services/library'
import { getReadingStreak, getReadingWeek, readingDays } from '../js/services/readingActivity'

const xp = computed(() => library.books.reduce((total, book) => {
  const progress = Math.max(0, Math.min(100, Math.round(book.progress?.percent ?? 0)))
  return total + progress
}, 0))
const level = computed(() => Math.floor(xp.value / 100) + 1)
const levelProgress = computed(() => xp.value % 100)
const streak = computed(() => getReadingStreak(readingDays.value))
const week = computed(() => getReadingWeek(readingDays.value))
const achievements = computed(() => {
  const progress = library.books.map((book) => book.progress?.percent ?? 0)
  return [
    { title: 'Premières pages', detail: 'Lire un premier passage', icon: BookOpen, unlocked: progress.some((value) => value > 0) },
    { title: 'À mi-chemin', detail: 'Atteindre 50 % d’un livre', icon: Target, unlocked: progress.some((value) => value >= 50) },
    { title: 'Fin de lecture', detail: 'Terminer un livre', icon: Trophy, unlocked: progress.some((value) => value >= 100) },
  ]
})
</script>

<template>
  <section class="reading-dashboard glass-surface" aria-labelledby="reading-dashboard-title">
    <div class="dashboard-heading">
      <div>
        <p class="dashboard-kicker">VOTRE PARCOURS</p>
        <h2 id="reading-dashboard-title">Progression de lecture</h2>
      </div>
      <div class="streak-chip" :class="{ 'streak-active': streak > 0 }">
        <Flame :size="18" />
        <span><strong>{{ streak }}</strong> {{ streak === 1 ? 'jour' : 'jours' }} d’affilée</span>
      </div>
    </div>

    <div class="level-progress-row">
      <div class="level-medallion"><span>{{ level }}</span></div>
      <div class="level-details">
        <div class="level-labels">
          <strong>Niveau {{ level }}</strong>
          <span>{{ levelProgress }} / 100 XP</span>
        </div>
        <div class="level-track" role="progressbar" :aria-valuenow="levelProgress" aria-valuemin="0" aria-valuemax="100">
          <span :style="{ width: `${levelProgress}%` }"></span>
        </div>
        <p>Chaque pourcentage lu fait progresser votre niveau.</p>
      </div>
    </div>

    <div class="reading-week" aria-label="Activité de lecture cette semaine">
      <div v-for="(day, index) in week" :key="`${day.label}-${index}`" class="week-day">
        <span class="week-day-mark" :class="{ completed: day.done, today: day.today }">
          <Check v-if="day.done" :size="13" />
        </span>
        <small>{{ day.label }}</small>
      </div>
    </div>

    <div class="achievement-row" aria-label="Badges de lecture">
      <div v-for="achievement in achievements" :key="achievement.title" class="achievement-item" :class="{ unlocked: achievement.unlocked }" :title="achievement.detail">
        <component :is="achievement.icon" :size="17" />
        <span>{{ achievement.title }}</span>
      </div>
    </div>
  </section>
</template>
