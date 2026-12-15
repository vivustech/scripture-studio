<script setup>
function refreshApp() {
  window.location.reload()
}
</script>

<template>
  <header class="flex shrink-0 items-center justify-between border-b border-border pb-4">
    <h1 class="text-lg font-bold tracking-tight text-text-primary">Scripture Studio</h1>

    <div class="flex items-center gap-2">
      <button
        type="button"
        @click="refreshApp"
        class="btn-icon flex h-9 w-9 items-center justify-center"
        title="Refresh application"
        aria-label="Refresh application"
      >
        <icon name="refresh" />
      </button>

      <RouterLink
        to="/settings"
        class="btn-icon flex h-9 w-9 items-center justify-center"
        title="Settings"
        aria-label="Settings"
      >
        <icon name="settings" />
      </RouterLink>
    </div>
  </header>
</template>
