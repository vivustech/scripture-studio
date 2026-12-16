import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { connectPreparedSocket, sendPreparedUpdate } from '@/services/banner-socket.service'

function normalizePreparedState(state) {
  if (!Array.isArray(state?.passages)) return null

  const passages = state.passages.filter((passage) => {
    return (
      passage &&
      typeof passage.id === 'string' &&
      typeof passage.book === 'string' &&
      passage.book.trim() &&
      Number.isInteger(Number(passage.chapter)) &&
      Number(passage.chapter) > 0 &&
      Number.isInteger(Number(passage.verse)) &&
      Number(passage.verse) > 0 &&
      typeof passage.translation === 'string'
    )
  })

  const requestedIndex = Number(state.currentIndex)

  const currentIndex = passages.length
    ? Number.isInteger(requestedIndex)
      ? Math.min(Math.max(requestedIndex, -1), passages.length - 1)
      : 0
    : -1

  return { passages, currentIndex }
}

export const usePreparedStore = defineStore('prepared', () => {
  const passages = ref([])
  const currentIndex = ref(-1)

  let disconnect = null

  const currentPassage = computed(() => {
    return passages.value[currentIndex.value] ?? null
  })

  const hasPrevious = computed(() => currentIndex.value > 0)

  const hasNext = computed(() => {
    return currentIndex.value < passages.value.length - 1
  })

  function initialize() {
    if (disconnect) return

    disconnect = connectPreparedSocket((state) => {
      const normalizedState = normalizePreparedState(state)

      if (!normalizedState) return

      passages.value = normalizedState.passages
      currentIndex.value = normalizedState.currentIndex
    })
  }

  function publishState() {
    sendPreparedUpdate({
      passages: passages.value,
      currentIndex: currentIndex.value,
    })
  }

  function addPassage(passage) {
    if (!passage?.book || !passage?.chapter || !passage?.verse) return

    passages.value.push({
      id: crypto.randomUUID(),
      book: passage.book,
      chapter: passage.chapter,
      verse: passage.verse,
      reference: passage.reference || `${passage.book} ${passage.chapter}:${passage.verse}`,
      text: passage.text ?? '',
      translation: passage.translation || 'eng_kjv',
    })

    if (currentIndex.value === -1) {
      currentIndex.value = 0
    }

    publishState()
  }

  function removePassage(id, options = {}) {
    const index = passages.value.findIndex((passage) => passage.id === id)

    if (index === -1) return

    passages.value.splice(index, 1)

    if (options.clearSelection) {
      currentIndex.value = -1
    } else if (passages.value.length === 0) {
      currentIndex.value = -1
    } else if (index < currentIndex.value) {
      currentIndex.value--
    } else if (currentIndex.value >= passages.value.length) {
      currentIndex.value = passages.value.length - 1
    }

    publishState()
  }

  function selectPassage(id) {
    const index = passages.value.findIndex((passage) => passage.id === id)

    if (index !== -1 && index !== currentIndex.value) {
      currentIndex.value = index
      publishState()
    }
  }

  function previous() {
    if (hasPrevious.value) {
      currentIndex.value--
      publishState()
    }
  }

  function next() {
    if (hasNext.value) {
      currentIndex.value++
      publishState()
    }
  }

  function reorderPassages(fromIndex, toIndex) {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= passages.value.length ||
      toIndex >= passages.value.length ||
      fromIndex === toIndex
    ) {
      return
    }

    const [passage] = passages.value.splice(fromIndex, 1)
    passages.value.splice(toIndex, 0, passage)

    if (currentIndex.value === fromIndex) {
      currentIndex.value = toIndex
    } else if (fromIndex < currentIndex.value && toIndex >= currentIndex.value) {
      currentIndex.value--
    } else if (fromIndex > currentIndex.value && toIndex <= currentIndex.value) {
      currentIndex.value++
    }

    publishState()
  }

  function clearPassages() {
    passages.value = []
    currentIndex.value = -1

    publishState()
  }

  function clearSelection() {
    if (currentIndex.value === -1) return
    currentIndex.value = -1
    publishState()
  }

  return {
    passages,
    currentIndex,
    currentPassage,
    hasPrevious,
    hasNext,
    initialize,
    addPassage,
    removePassage,
    selectPassage,
    previous,
    next,
    reorderPassages,
    clearPassages,
    clearSelection,
  }
})
