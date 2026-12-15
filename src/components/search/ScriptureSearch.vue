<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useScriptureStore } from '@/stores/scripture.store'
import { useSearchStore } from '@/stores/search.store'
import { useSettingsStore } from '@/stores/settings.store'
import { usePreparedStore } from '@/stores/prepared.store'
import VerseSelection from '@/components/search/VerseSelection.vue'
import { parseScriptureReference } from '@/services/scripture-parser.service'
import { getChapter } from '@/services/bible-api.service'

const scriptureStore = useScriptureStore()
const searchStore = useSearchStore()
const settingsStore = useSettingsStore()
const preparedStore = usePreparedStore()

const searchTerm = ref('')
const referenceError = ref('')
const resolvedBookIds = ref(null)
const searching = ref(false)

let debounceTimer = null
let searchRequestId = 0

const isChapterSelected = computed(() => {
  return Boolean(searchStore.selectedBook && searchStore.selectedChapter)
})

const selectedCount = computed(() => {
  return searchStore.selectedVerses.length
})

watch(
  () => searchStore.query,
  (value) => {
    clearTimeout(debounceTimer)

    searchRequestId++
    scriptureStore.invalidateChapterRequest()

    if (!value.trim()) {
      searchTerm.value = ''
      referenceError.value = ''
      resolvedBookIds.value = null
      searching.value = false
      searchStore.clearSelection()
      return
    }

    debounceTimer = setTimeout(() => {
      processSearch(value)
    }, 300)
  },
)

watch(
  () => settingsStore.defaultTranslation,
  async (translationId) => {
    if (!translationId || translationId === searchStore.translation) return

    searchStore.setTranslation(translationId)
    searchStore.query = ''

    searchTerm.value = ''

    await loadBooksForSelectedTranslation()
  },
)

const parsedReference = computed(() => {
  return parseScriptureReference(searchTerm.value)
})

const filteredBooks = computed(() => {
  const parsed = parsedReference.value
  const query = (parsed?.book || searchTerm.value).trim().toLowerCase()

  if (!query) return []

  const hasOrdinal = /^[1-3]\s/.test(query)

  const normalize = (value, ignoreOrdinal = false) => {
    const normalized = value.toLowerCase().trim()

    return ignoreOrdinal ? normalized.replace(/^[1-3]\s+/, '') : normalized
  }

  const matches = scriptureStore.books.filter((book) => {
    const names = [book.name, book.commonName].filter(Boolean)

    return names.some((name) => {
      const normalizedName = normalize(name, !hasOrdinal)
      const normalizedQuery = normalize(query, !hasOrdinal)

      return normalizedName.includes(normalizedQuery)
    })
  })

  return resolvedBookIds.value
    ? matches.filter((book) => resolvedBookIds.value.includes(book.id))
    : matches
})

async function processSearch(value) {
  const requestId = ++searchRequestId
  searching.value = true

  try {
    searchTerm.value = value.trim()
    referenceError.value = ''
    resolvedBookIds.value = null

    searchStore.clearSelection()
    scriptureStore.currentChapter = null

    const parsed = parsedReference.value

    if (!parsed) return

    // Eliminate books that do not contain the requested chapter.
    const candidates = filteredBooks.value.filter(
      (book) => Number(book.numberOfChapters) >= parsed.chapter,
    )

    if (!candidates.length) {
      referenceError.value = 'No matching book contains that chapter.'
      return
    }

    // Chapter-only references can be resolved using chapter counts.
    if (parsed.startVerse === null) {
      resolvedBookIds.value = candidates.map((book) => book.id)
      return
    }

    // Check the requested verse range in every candidate chapter.
    const results = await Promise.all(
      candidates.map(async (book) => {
        try {
          const valid = await chapterContainsRange(book, parsed)

          return {
            book,
            valid,
            error: null,
          }
        } catch (error) {
          return {
            book,
            valid: false,
            error,
          }
        }
      }),
    )

    if (requestId !== searchRequestId) return

    const failedLookups = results.filter((result) => result.error)

    if (failedLookups.length) {
      referenceError.value =
        'Unable to verify all matching books. Check your connection and try again.'
      return
    }

    const validBooks = results.filter((result) => result.valid).map((result) => result.book)

    if (!validBooks.length) {
      referenceError.value = 'No matching book contains the requested verse or range.'
      return
    }

    resolvedBookIds.value = validBooks.map((book) => book.id)

    if (validBooks.length === 1) {
      await loadReference(validBooks[0], parsed, requestId)
    } else {
      scriptureStore.currentChapter = null
    }
  } catch (error) {
    if (requestId === searchRequestId) {
      console.error('Scripture search failed:', error)
      referenceError.value =
        'Unable to complete the Scripture search. Check your connection and try again.'
    }
  } finally {
    if (requestId === searchRequestId) {
      searching.value = false
    }
  }
}

async function loadReference(book, reference, requestId) {
  searchStore.selectChapter(book, reference.chapter)

  try {
    const response = await scriptureStore.loadChapter(
      searchStore.translation,
      book.id,
      reference.chapter,
    )

    if (requestId !== searchRequestId || !response) return

    if (reference.startVerse === null) return

    const availableVerses =
      response.chapter?.content
        ?.filter((item) => Number.isInteger(item.number) && item.number > 0)
        .map((item) => item.number) ?? []

    const start = reference.startVerse
    const end = reference.endVerse

    if (!availableVerses.includes(start) || !availableVerses.includes(end)) {
      searchStore.clearSelection()
      referenceError.value = 'The requested verse or verse range does not exist in this chapter.'
      return
    }

    searchStore.selectVerses(start, end)
  } catch {
    if (requestId === searchRequestId) {
      referenceError.value =
        'Unable to load the requested chapter. Check your connection and try again.'
    }
  }
}

async function loadBooksForSelectedTranslation() {
  const requestId = ++searchRequestId

  clearTimeout(debounceTimer)

  scriptureStore.invalidateChapterRequest()

  searchStore.clearSelection()
  scriptureStore.currentChapter = null

  referenceError.value = ''
  resolvedBookIds.value = null
  searching.value = false

  try {
    await scriptureStore.loadBooks(searchStore.translation)

    if (requestId !== searchRequestId) return

    if (searchStore.query.trim()) {
      await processSearch(searchStore.query)
    }
  } catch (error) {
    if (requestId !== searchRequestId) return

    console.error('Unable to load books for selected translation:', error)
  }
}

async function selectChapter(book, chapter) {
  clearTimeout(debounceTimer)
  const requestId = ++searchRequestId
  const parsed = parsedReference.value

  scriptureStore.invalidateChapterRequest()
  searchStore.clearSelection()
  referenceError.value = ''

  if (parsed && parsed.chapter === chapter) {
    await loadReference(book, parsed, requestId)
    return
  }

  searchStore.selectChapter(book, chapter)

  try {
    await scriptureStore.loadChapter(searchStore.translation, book.id, chapter)

    if (requestId !== searchRequestId) return
  } catch {
    // The store exposes the error for display.
  }
}

function backToChapterSelection() {
  searchRequestId++
  scriptureStore.invalidateChapterRequest()

  searchStore.clearSelection()
  searchStore.selectedBook = null
  searchStore.selectedChapter = null
}

function addSelectedVerses() {
  const book = searchStore.selectedBook
  const chapter = searchStore.selectedChapter

  if (!book || !chapter || !selectedCount.value) return

  const translation = searchStore.translation

  for (const verseNumber of searchStore.selectedVerses) {
    const alreadyPrepared = preparedStore.passages.some(
      (passage) =>
        passage.book === book.name &&
        Number(passage.chapter) === Number(chapter) &&
        Number(passage.verse) === Number(verseNumber) &&
        passage.translation === translation,
    )

    if (alreadyPrepared) continue

    const verse = scriptureStore.currentChapter?.chapter?.content?.find(
      (item) => item.number === verseNumber,
    )

    if (!verse) continue

    preparedStore.addPassage({
      book: book.name,
      chapter,
      verse: verseNumber,
      reference: `${book.name} ${chapter}:${verseNumber}`,
      text: verse.text ?? '',
      translation,
    })
  }

  searchStore.clearSelection()
}

async function chapterContainsRange(book, reference) {
  const response = await getChapter(searchStore.translation, book.id, reference.chapter)

  const availableVerses = new Set(
    response?.chapter?.content
      ?.filter((item) => Number.isInteger(item.number))
      .map((item) => item.number) ?? [],
  )

  for (let verse = reference.startVerse; verse <= reference.endVerse; verse++) {
    if (!availableVerses.has(verse)) return false
  }

  return true
}

function handleChapterWheel(event) {
  const container = event.currentTarget

  if (container.scrollWidth <= container.clientWidth) return

  event.preventDefault()
  event.stopPropagation()

  container.scrollLeft += event.deltaY || event.deltaX
}

onMounted(async () => {
  try {
    const translations = await scriptureStore.loadTranslations()

    const selectedTranslation =
      translations.find((translation) => translation.id === settingsStore.defaultTranslation) ||
      translations.find((translation) => translation.id === searchStore.translation) ||
      translations[0]

    if (!selectedTranslation) {
      scriptureStore.error = 'No translations are available from this Bible provider.'
      return
    }

    searchStore.setTranslation(selectedTranslation.id)
    await loadBooksForSelectedTranslation()
  } catch {
    // The store exposes the error for display.
  }
})

onBeforeUnmount(() => {
  clearTimeout(debounceTimer)
  searchRequestId++
  scriptureStore.invalidateChapterRequest()
})
</script>

<template>
  <section class="flex min-h-0 flex-1 flex-col gap-3">
    <!-- Fixed search controls -->
    <div class="flex shrink-0 gap-2">
      <input
        v-model="searchStore.query"
        type="search"
        placeholder="Search a book or reference..."
        class="field min-w-0 flex-1"
        @keydown.enter.prevent="addSelectedVerses"
        @focus="$event.target.select()"
      />

      <select
        v-model="searchStore.translation"
        @change="loadBooksForSelectedTranslation"
        class="field-select max-w-36"
      >
        <option
          v-for="translation in scriptureStore.availableTranslations"
          :key="translation.id"
          :value="translation.id"
        >
          {{ translation.name }}
        </option>
      </select>
    </div>

    <!-- Chapter selection -->
    <div v-if="!isChapterSelected" class="min-h-0 flex-1 overflow-y-auto pr-1">
      <div v-if="scriptureStore.loading" class="py-4 text-center text-sm text-text-muted">
        Loading Scripture...
      </div>

      <div
        v-else-if="scriptureStore.error"
        class="rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
      >
        {{ scriptureStore.error }}
      </div>

      <div v-else-if="!searchStore.query.trim()" class="py-4 text-center text-sm text-text-muted">
        Search for a book to get started.
      </div>

      <div
        v-else-if="referenceError"
        class="rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
      >
        {{ referenceError }}
      </div>

      <div v-else-if="filteredBooks.length === 0" class="py-4 text-center text-sm text-text-muted">
        No matching books found.
      </div>

      <div v-else class="flex flex-col gap-3">
        <div v-for="book in filteredBooks" :key="book.id" class="flex min-w-0 flex-col gap-2">
          <h3 class="text-sm font-semibold text-text-primary">
            {{ book.name }}
          </h3>

          <div class="flex gap-1.5 overflow-x-auto pb-2" @wheel.prevent.stop="handleChapterWheel">
            <button
              v-for="chapter in book.numberOfChapters"
              :key="chapter"
              type="button"
              @click="selectChapter(book, chapter)"
              class="h-9 min-w-9 shrink-0 rounded-md border text-sm transition"
              :class="
                searchStore.selectedBook?.id === book.id && searchStore.selectedChapter === chapter
                  ? 'border-accent bg-accent text-surface'
                  : 'border-border bg-surface text-text-primary hover:bg-surface-raised'
              "
            >
              {{ chapter }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Verse selection -->
    <div v-else class="flex min-h-0 flex-1 flex-col gap-3">
      <div class="relative flex shrink-0 items-center justify-center">
        <button
          type="button"
          @click="backToChapterSelection"
          class="btn-icon absolute left-0 flex h-9 w-9 items-center justify-center"
          title="Back to chapter selection"
          aria-label="Back to chapter selection"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
        </button>

        <h3 class="font-semibold text-text-primary">
          {{ searchStore.selectedBook?.name }} {{ searchStore.selectedChapter }}
        </h3>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto pr-1">
        <VerseSelection />
      </div>
    </div>

    <button
      v-if="selectedCount > 0 && isChapterSelected"
      type="button"
      @click="addSelectedVerses"
      class="btn btn-primary w-full shrink-0"
    >
      Add {{ selectedCount }} to prepared
    </button>
  </section>
</template>
