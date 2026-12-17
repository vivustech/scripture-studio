<script setup>
import { computed } from 'vue'
import { icons } from './icons'

const props = defineProps({
  name: {
    type: String,
    required: true,
  },
  size: {
    type: [String, Number],
    default: 'md',
  },
})

const iconComponent = computed(() => icons[props.name])

const iconSize = computed(() => {
  const sizes = {
    xs: 12,
    sm: 16,
    md: 20,
    lg: 24,
    xl: 32,
    '2xl': 40,
  }

  return sizes[props.size] ?? props.size
})
</script>

<template>
  <component
    :is="iconComponent"
    v-if="iconComponent"
    :style="{
      width: iconSize,
      height: iconSize,
    }"
    aria-hidden="true"
    focusable="false"
  />
</template>
