<script setup>
defineProps({
  name: {
    type: String,
    required: true,
  },
  size: {
    type: [String, Number],
    default: 20,
  },
})
</script>

<template>
  <svg
    v-if="name === 'refresh'"
    xmlns="http://www.w3.org/2000/svg"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M20 11a8 8 0 0 0-14.9-3.9L2 10" />
    <path d="M2 5v5h5" />
    <path d="M4 13a8 8 0 0 0 14.9 3.9L22 14" />
    <path d="M22 19v-5h-5" />
  </svg>
</template>
