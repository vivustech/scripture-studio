import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getAvailableTranslations, getBooks, getChapter } from '@/services/bible-api.service'

export const useScriptureStore = defineStore('scripture', () => {
  const translations = ref([])
  const books = ref([])
  const currentChapter = ref(null)
  const currentScripture = ref(null)

  const translationsLoading = ref(false)
  const booksLoading = ref(false)
  const chapterLoading = ref(false)

  const loading = computed(() => {
    return translationsLoading.value || booksLoading.value || chapterLoading.value
  })

  const error = ref(null)

  let translationsRequestId = 0
  let booksRequestId = 0
  let chapterRequestId = 0

  const availableTranslations = computed(() => translations.value)

  async function loadTranslations() {
    const requestId = ++translationsRequestId

    translationsLoading.value = true
    error.value = null

    try {
      const response = await getAvailableTranslations()

      if (requestId !== translationsRequestId) return translations.value

      if (!Array.isArray(response?.translations)) {
        throw new Error('The Bible API returned an invalid translations response.')
      }

      translations.value = response.translations
        .filter((translation) => translation?.language === 'eng')
        .sort((a, b) =>
          (a.shortName || a.englishName || '').localeCompare(
            b.shortName || b.englishName || '',
            undefined,
            { sensitivity: 'base' },
          ),
        )
        .map((translation) => ({
          id: translation.id,
          name: translation.shortName || translation.englishName,
          fullName: translation.englishName,
          language: translation.language,
          license: translation.license ?? null,
          licenseUrl: translation.licenseUrl ?? null,
        }))

      return translations.value
    } catch (err) {
      if (requestId === translationsRequestId) {
        error.value = err instanceof Error ? err.message : 'Unable to load translations.'
      }

      throw err
    } finally {
      if (requestId === translationsRequestId) {
        translationsLoading.value = false
      }
    }
  }

  function invalidateChapterRequest() {
    chapterRequestId++
    chapterLoading.value = false
    currentChapter.value = null
  }

  async function loadBooks(translationId) {
    const requestId = ++booksRequestId

    invalidateChapterRequest()

    booksLoading.value = true
    books.value = []
    error.value = null

    try {
      const response = await getBooks(translationId)

      if (requestId !== booksRequestId) return books.value

      if (!Array.isArray(response?.books)) {
        throw new Error('The Bible API returned an invalid books response.')
      }

      books.value = response.books

      return books.value
    } catch (err) {
      if (requestId === booksRequestId) {
        error.value = err instanceof Error ? err.message : 'Unable to load books.'
      }

      throw err
    } finally {
      if (requestId === booksRequestId) {
        booksLoading.value = false
      }
    }
  }

  async function loadChapter(translationId, bookId, chapterNumber) {
    const requestId = ++chapterRequestId

    chapterLoading.value = true
    currentChapter.value = null
    error.value = null

    try {
      const response = await getChapter(translationId, bookId, chapterNumber)

      if (requestId !== chapterRequestId) return null

      currentChapter.value = response

      return response
    } catch (err) {
      if (requestId === chapterRequestId) {
        error.value = err instanceof Error ? err.message : 'Unable to load chapter.'
      }

      throw err
    } finally {
      if (requestId === chapterRequestId) {
        chapterLoading.value = false
      }
    }
  }

  function setCurrentScripture(scripture) {
    currentScripture.value = scripture
  }

  return {
    translations,
    books,
    currentChapter,
    currentScripture,
    loading,
    translationsLoading,
    booksLoading,
    chapterLoading,
    error,
    availableTranslations,
    loadTranslations,
    loadBooks,
    loadChapter,
    invalidateChapterRequest,
    setCurrentScripture,
  }
})
