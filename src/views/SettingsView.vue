<script setup>
import { onMounted } from 'vue'
import { useBannerStore } from '@/stores/banner.store'
import { useSettingsStore } from '@/stores/settings.store'
import { useScriptureStore } from '@/stores/scripture.store'

const bannerStore = useBannerStore()
const settingsStore = useSettingsStore()
const scriptureStore = useScriptureStore()

onMounted(async () => {
  bannerStore.initialize()

  if (scriptureStore.translations.length === 0) {
    try {
      await scriptureStore.loadTranslations()
    } catch {
      // The store exposes the error for display.
    }
  }
})

function updateColor(property, value) {
  bannerStore.updateStyle({
    [property]: value,
  })
}

function updateBannerWidth(value) {
  bannerStore.updateStyle({
    bannerWidth: value,
  })
}
</script>

<template>
  <main class="min-h-screen w-full bg-app p-4">
    <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header class="flex items-center justify-between">
        <div>
          <h1 class="text-xl font-bold text-text-primary">Settings</h1>

          <p class="text-xs text-text-muted">Application Configuration</p>
        </div>

        <RouterLink to="/" class="btn btn-secondary" title="Return to Dashboard">
          Dashboard
        </RouterLink>
      </header>

      <section class="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4">
        <h2 class="text-sm font-semibold text-text-primary">Banner Appearance</h2>

        <label class="flex items-center justify-between gap-4">
          <span class="text-sm text-text-muted">Background Color</span>

          <input
            type="color"
            :value="bannerStore.style.backgroundColor"
            @input="updateColor('backgroundColor', $event.target.value)"
            class="h-9 w-12 cursor-pointer rounded border border-border bg-surface-raised p-1"
          />
        </label>

        <label class="flex items-center justify-between gap-4">
          <span class="text-sm text-text-muted">Scripture Text Color</span>

          <input
            type="color"
            :value="bannerStore.style.textColor"
            @input="updateColor('textColor', $event.target.value)"
            class="h-9 w-12 cursor-pointer rounded border border-border bg-surface-raised p-1"
          />
        </label>

        <label class="flex items-center justify-between gap-4">
          <span class="text-sm text-text-muted">Reference Color</span>

          <input
            type="color"
            :value="bannerStore.style.referenceColor"
            @input="updateColor('referenceColor', $event.target.value)"
            class="h-9 w-12 cursor-pointer rounded border border-border bg-surface-raised p-1"
          />
        </label>

        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <span class="text-sm text-text-muted">Banner Content Width</span>

            <span class="text-sm font-semibold text-text-primary">
              {{ bannerStore.style.bannerWidth }}%
            </span>
          </div>

          <input
            type="range"
            min="60"
            max="100"
            step="1"
            :value="bannerStore.style.bannerWidth"
            @input="updateBannerWidth(Number($event.target.value))"
            class="w-full cursor-pointer accent-accent"
          />

          <div class="flex justify-between text-xs text-text-muted">
            <span>60%</span>
            <span>100%</span>
          </div>
        </div>
      </section>

      <div class="border-t border-border" />

      <section class="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <h2 class="text-sm font-semibold text-text-primary">Scripture Preferences</h2>

        <label class="flex flex-col gap-2">
          <span class="text-sm text-text-muted">Default Translation</span>

          <select v-model="settingsStore.defaultTranslation" class="field-select">
            <option
              v-for="translation in scriptureStore.availableTranslations"
              :key="translation.id"
              :value="translation.id"
            >
              {{ translation.name }}
            </option>
          </select>
        </label>

        <p
          v-if="scriptureStore.error"
          class="rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {{ scriptureStore.error }}
        </p>
      </section>
    </div>
  </main>
</template>
