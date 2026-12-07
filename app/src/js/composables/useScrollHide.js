import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useScrollHide() {
  const hidden = ref(false)
  let lastY = 0

  function onScroll(event) {
    const target = event?.target
    const currentY = target && typeof target.scrollTop === 'number' && target !== document
      ? target.scrollTop
      : (window.scrollY || document.documentElement.scrollTop || 0)

    const delta = currentY - lastY
    if (currentY <= 24) {
      hidden.value = false
    } else if (delta > 8) {
      hidden.value = true
    } else if (delta < -4) {
      hidden.value = false
    }
    lastY = Math.max(0, currentY)
  }

  onMounted(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
  })

  return { hidden, onScroll, show: () => { hidden.value = false } }
}
