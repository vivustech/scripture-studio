<script setup>
import { APP_CONFIG } from '@/config/app'

function refreshApp() {
  window.location.reload()
}
</script>

<template>
  <header class="flex shrink-0 items-center justify-between gap-2 border-b border-border pb-4">
    <div class="flex min-w-0 items-center gap-x-2">
      <icon name="open-book" size="lg" class="shrink-0 text-accent" />

      <h1 class="truncate text-lg font-bold tracking-tight text-text-primary">
        {{ APP_CONFIG.name }}
      </h1>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <a
        :href="APP_CONFIG.supportUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="btn-icon group"
        :aria-label="`Support ${APP_CONFIG.name}`"
        :title="`Support ${APP_CONFIG.name}`"
      >
        <icon
          name="coffee"
          class="text-text-muted transition-colors duration-200 group-hover:text-amber-400"
        />
      </a>

      <button
        type="button"
        @click="refreshApp"
        class="btn-icon group"
        title="Refresh"
        aria-label="Refresh"
      >
        <icon
          name="refresh"
          class="text-text-muted transition-colors duration-200 group-hover:text-blue-400"
        />
      </button>

      <RouterLink
        to="/settings"
        class="btn-icon flex h-9 w-9 shrink-0 items-center justify-center"
        title="Settings"
        aria-label="Settings"
      >
        <icon name="settings" />
      </RouterLink>
    </div>
  </header>
</template>
