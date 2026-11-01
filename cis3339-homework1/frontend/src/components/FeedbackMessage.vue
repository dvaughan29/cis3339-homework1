<script setup>
defineProps({
  message: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: 'success',
  },
})
</script>

<template>
  <div
    v-if="message"
    class="feedback"
    :class="type"
    :role="type === 'error' ? 'alert' : 'status'"
  >
    {{ message }}
  </div>
</template>

<style scoped>
.feedback {
  margin: 16px 0;
  padding: 12px 16px;
  border: 1px solid;
  border-radius: 8px;
}

.success {
  color: #166534;
  background: #f0fdf4;
  border-color: #86efac;
}

.error {
  color: #991b1b;
  background: #fef2f2;
  border-color: #fca5a5;
}

.info {
  color: #1e40af;
  background: #eff6ff;
  border-color: #93c5fd;
}
</style>