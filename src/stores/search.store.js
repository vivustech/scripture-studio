import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const useSearchStore = defineStore('search', () => {
  const query = ref('')
  const translation = ref('eng_kjv')

  watch(translation, (value) => {
    sessionStorage.setItem(TRANSLATION_STORAGE_KEY, value)
  })

  const results = ref([])
  const selectedBook = ref(null)
  const selectedChapter = ref(null)
  const selectedVerses = ref([])

  const loading = ref(false)
  const error = ref(null)

  function setQuery(value) {
    query.value = value
  }

  function setTranslation(value) {
    if (translation.value === value) return

    translation.value = value
    clearResults()
    error.value = null
  }

  function setResults(value) {
    results.value = Array.isArray(value) ? value : []
  }

  function selectChapter(book, chapter) {
    selectedBook.value = book
    selectedChapter.value = chapter
    selectedVerses.value = []
  }

  function toggleVerse(verse) {
    const number = Number(verse)

    if (!Number.isInteger(number) || number < 1) return

    const index = selectedVerses.value.indexOf(number)

    if (index === -1) {
      selectedVerses.value.push(number)
      selectedVerses.value.sort((a, b) => a - b)
    } else {
      selectedVerses.value.splice(index, 1)
    }
  }

  function selectVerse(verse) {
    const number = Number(verse)

    if (!Number.isInteger(number) || number < 1) return

    selectedVerses.value = [number]
  }

  function selectVerses(startVerse, endVerse) {
    const start = Number(startVerse)
    const end = Number(endVerse)

    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start) {
      return
    }

    selectedVerses.value = Array.from({ length: end - start + 1 }, (_, index) => start + index)
  }

  function clearSelection() {
    selectedBook.value = null
    selectedChapter.value = null
    selectedVerses.value = []
  }

  function clearResults() {
    results.value = []
    clearSelection()
  }

  function resetSearch() {
    query.value = ''
    results.value = []
    clearSelection()
    loading.value = false
    error.value = null
  }

  return {
    query,
    translation,
    results,
    selectedBook,
    selectedChapter,
    selectedVerses,
    loading,
    error,
    setQuery,
    setTranslation,
    setResults,
    selectChapter,
    toggleVerse,
    selectVerse,
    selectVerses,
    clearSelection,
    clearResults,
    resetSearch,
  }
})
