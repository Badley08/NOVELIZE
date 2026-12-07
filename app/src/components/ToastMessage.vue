<script setup>
import { notification } from '../js/services/notifications'
</script>

<template>
  <Transition name="toast">
    <div v-if="notification.message" :key="notification.id" class="toast-message" :class="`toast-${notification.kind}`" role="status" aria-live="polite">
      <span>{{ notification.message }}</span>
      <button class="icon-button" aria-label="Fermer le message" @click="notification.message = ''">×</button>
    </div>
  </Transition>
</template>
