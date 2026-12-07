import { ref } from 'vue'

const STORAGE_KEY = 'novelize-reading-days-v1'

function readDays() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(stored) ? stored.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)) : []
  } catch (error) {
    console.error('Impossible de lire l’historique de lecture.', error)
    return []
  }
}

function dayKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function shiftDay(day, amount) {
  const date = new Date(`${day}T12:00:00`)
  date.setDate(date.getDate() + amount)
  return dayKey(date)
}

export const readingDays = ref(readDays())

export function recordReadingDay(date = new Date()) {
  const key = dayKey(date)
  if (readingDays.value.includes(key)) return

  const updated = [...readingDays.value, key].sort().slice(-365)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    readingDays.value = updated
  } catch (error) {
    console.error('Impossible d’enregistrer votre activité de lecture.', error)
  }
}

export function getReadingStreak(days, today = dayKey(new Date())) {
  const recordedDays = new Set(days)
  let cursor = recordedDays.has(today) ? today : shiftDay(today, -1)
  let streak = 0

  while (recordedDays.has(cursor)) {
    streak += 1
    cursor = shiftDay(cursor, -1)
  }

  return streak
}

export function getReadingWeek(days, date = new Date()) {
  const weekday = (date.getDay() + 6) % 7
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - weekday, 12)
  const recordedDays = new Set(days)
  const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

  return labels.map((label, index) => {
    const day = new Date(monday)
    day.setDate(monday.getDate() + index)
    const key = dayKey(day)
    return { label, done: recordedDays.has(key), today: key === dayKey(date) }
  })
}
