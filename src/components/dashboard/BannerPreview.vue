<script setup>
import { ref } from 'vue'

const isLoading = ref(true)
</script>

<template>
  <section class="w-full overflow-hidden">
    <div class="relative aspect-[4/1] w-full overflow-hidden bg-surface">
      <div v-if="isLoading" class="absolute inset-0 z-10 flex items-center justify-center">
        <div class="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent" />
      </div>

      <iframe
        src="/banner?preview=true"
        title="Scripture banner output preview"
        class="block h-[133.333%] w-[133.333%] origin-top-left scale-75 border-0 transition-opacity duration-200"
        :class="isLoading ? 'opacity-0' : 'opacity-100'"
        @load="isLoading = false"
      />
    </div>
  </section>
</template>
