<script setup>
import { computed } from 'vue'
import { useScriptureStore } from '@/stores/scripture.store'
import { useSearchStore } from '@/stores/search.store'
import { usePreparedStore } from '@/stores/prepared.store'

const scriptureStore = useScriptureStore()
const searchStore = useSearchStore()
const preparedStore = usePreparedStore()

const verses = computed(() => {
  return (
    scriptureStore.currentChapter?.chapter?.content?.filter(
      (item) => Number.isInteger(item.number) && item.number > 0,
    ) ?? []
  )
})

const preparedVerseNumbers = computed(() => {
  const book = searchStore.selectedBook?.name
  const chapter = searchStore.selectedChapter
  const translation = searchStore.translation

  return new Set(
    preparedStore.passages
      .filter(
        (passage) =>
          passage.book === book &&
          Number(passage.chapter) === Number(chapter) &&
          passage.translation === translation,
      )
      .map((passage) => Number(passage.verse)),
  )
})

function isPrepared(verse) {
  return preparedVerseNumbers.value.has(verse.number)
}

function isSelected(verse) {
  return searchStore.selectedVerses.includes(verse.number)
}
</script>

<template>
  <section
    v-if="searchStore.selectedBook && searchStore.selectedChapter"
    class="flex w-full flex-col gap-3"
  >
    <div v-if="scriptureStore.loading" class="py-4 text-center text-sm text-text-muted">
      Loading verses...
    </div>

    <div
      v-else-if="scriptureStore.error"
      class="rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
    >
      {{ scriptureStore.error }}
    </div>

    <div v-else-if="verses.length" class="flex flex-wrap gap-1.5">
      <button
        v-for="verse in verses"
        :key="verse.number"
        type="button"
        :disabled="isPrepared(verse)"
        @click="searchStore.toggleVerse(verse.number)"
        class="flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-sm transition-colors"
        :class="
          isPrepared(verse)
            ? 'border-success bg-success/15 text-success cursor-not-allowed'
            : isSelected(verse)
              ? 'border-accent bg-accent text-surface'
              : 'border-border bg-surface text-text-primary hover:bg-surface-raised'
        "
        :title="isPrepared(verse) ? 'Already in prepared Scripture' : ''"
      >
        {{ verse.number }}
      </button>
    </div>
  </section>
</template>
