import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'scripture-studio-translations'

const defaultCollection = {
  defaultTranslationId: 'NKJV',
  translations: [
    {
      id: 'NKJV',
      name: 'New King James Version',
      shortName: 'NKJV',
      languageEnglishName: 'English',
    },
  ],
}

function loadCollection() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)

    if (saved) {
      const collection = JSON.parse(saved)

      if (
        Array.isArray(collection.translations) &&
        collection.translations.length &&
        collection.translations.some((item) => item.id === collection.defaultTranslationId)
      ) {
        return collection
      }
    }
  } catch (error) {
    console.error('Unable to load translation collection:', error)
  }

  return defaultCollection
}

export const useTranslationStore = defineStore('translations', () => {
  const collection = loadCollection()

  const translations = ref(collection.translations)
  const defaultTranslationId = ref(collection.defaultTranslationId)

  function addTranslation(translation) {
    if (translations.value.some((item) => item.id === translation.id)) {
      return
    }

    translations.value.push({
      id: translation.id,
      name: translation.englishName || translation.name,
      shortName: translation.shortName || translation.id,
      languageEnglishName: translation.languageEnglishName || '',
      language: translation.language || '',
      licenseUrl: translation.licenseUrl || '',
      license: translation.license || null,
    })
  }

  function removeTranslation(translationId) {
    if (translationId === defaultTranslationId.value) return

    translations.value = translations.value.filter((item) => item.id !== translationId)
  }

  function setDefaultTranslation(translationId) {
    const exists = translations.value.some((item) => item.id === translationId)

    if (exists) {
      defaultTranslationId.value = translationId
    }
  }

  watch(
    [translations, defaultTranslationId],
    () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          translations: translations.value,
          defaultTranslationId: defaultTranslationId.value,
        }),
      )
    },
    { deep: true },
  )

  return {
    translations,
    defaultTranslationId,
    addTranslation,
    removeTranslation,
    setDefaultTranslation,
  }
})
