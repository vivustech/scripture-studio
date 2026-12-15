import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'scripture-studio-settings'

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
  } catch {
    return {}
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Settings remain available for the current session.
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const savedSettings = loadSettings()

  const defaultTranslation = ref(savedSettings.defaultTranslation || 'eng_kjv')

  watch(defaultTranslation, (translation) => {
    saveSettings({
      defaultTranslation: translation,
    })
  })

  function setDefaultTranslation(value) {
    if (!value || typeof value !== 'string') return

    defaultTranslation.value = value
  }

  return {
    defaultTranslation,
    setDefaultTranslation,
  }
})
