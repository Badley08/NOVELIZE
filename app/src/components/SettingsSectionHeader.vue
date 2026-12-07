<script setup>
defineProps({
  icon: { type: [Object, Function], required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
})
</script>

<template>
  <div class="settings-section-head">
    <div class="settings-section-icon"><component :is="icon" :size="20" /></div>
    <div><h2>{{ title }}</h2><p>{{ description }}</p></div>
  </div>
</template>
