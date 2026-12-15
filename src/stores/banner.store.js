import { defineStore } from 'pinia'
import { ref } from 'vue'
import { connectBannerSocket, sendBannerUpdate } from '@/services/banner-socket.service'

export const useBannerStore = defineStore('banner', () => {
  const visible = ref(true)

  const scripture = ref({
    reference: '',
    text: '',
    translation: 'NKJV',
  })

  const style = ref({
    backgroundColor: '#202b45',
    textColor: '#ffffff',
    referenceColor: '#f5cf83',
    bannerWidth: 90,
  })

  let disconnect = null

  function initialize() {
    if (disconnect) return

    disconnect = connectBannerSocket((state) => {
      visible.value = state.visible
      scripture.value = state.scripture
      style.value = {
        ...style.value,
        ...state.style,
      }
    })
  }

  function publishState() {
    sendBannerUpdate({
      visible: visible.value,
      scripture: scripture.value,
      style: style.value,
    })
  }

  function displayScripture(passage) {
    scripture.value = {
      reference: passage.reference,
      text: passage.text,
      translation: passage.translation ?? 'NKJV',
    }

    visible.value = true
    publishState()
  }

  function setVisibility(value) {
    visible.value = value
    publishState()
  }

  function updateStyle(changes) {
    style.value = {
      ...style.value,
      ...changes,
    }

    publishState()
  }

  return {
    visible,
    scripture,
    style,
    initialize,
    displayScripture,
    setVisibility,
    updateStyle,
  }
})
