<script setup>
import { computed } from 'vue'
import { useBannerStore } from '@/stores/banner.store'
import { usePreparedStore } from '@/stores/prepared.store'
import { useScriptureStore } from '@/stores/scripture.store'

const bannerStore = useBannerStore()
const preparedStore = usePreparedStore()

const currentPassage = computed(() => preparedStore.currentPassage)

const scriptureStore = useScriptureStore()

const displayedTranslation = computed(() => {
  const translation = scriptureStore.translations.find(
    (item) => item.id === bannerStore.scripture.translation,
  )

  return translation?.name || bannerStore.scripture.translation
})

function displayPreparedPassage() {
  if (!currentPassage.value) return

  bannerStore.displayScripture(currentPassage.value)
}
</script>

<template>
  <section class="flex flex-col gap-3">
    <div
      class="rounded-xl border border-border p-4"
      :style="{
        backgroundColor: bannerStore.style.backgroundColor,
        color: bannerStore.style.textColor,
      }"
    >
      <p
        class="shrink-0 truncate text-sm font-semibold"
        :style="{ color: bannerStore.style.referenceColor }"
      >
        {{ bannerStore.scripture.reference || 'No Scripture displayed' }}
      </p>

      <p class="mt-1 line-clamp-2 text-xs leading-relaxed">
        {{ bannerStore.scripture.text || 'Select a passage to display.' }}
      </p>

      <p class="mt-1 shrink-0 truncate text-xs opacity-70">
        {{ displayedTranslation }}
      </p>
    </div>

    <div class="flex gap-2">
      <button
        type="button"
        @click="displayPreparedPassage"
        :disabled="!currentPassage"
        class="btn btn-primary min-w-0 flex-[7]"
      >
        Display Selected Verse
      </button>

      <button
        type="button"
        @click="bannerStore.setVisibility(!bannerStore.visible)"
        class="btn btn-secondary min-w-0 flex-[3]"
        :class="
          bannerStore.visible
            ? 'border-danger text-danger hover:bg-danger/10'
            : 'border-success text-success hover:bg-success/10'
        "
      >
        {{ bannerStore.visible ? 'Hide' : 'Show' }}
      </button>
    </div>
  </section>
</template>
