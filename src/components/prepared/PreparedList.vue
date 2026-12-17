<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useBannerStore } from '@/stores/banner.store'
import { usePreparedStore } from '@/stores/prepared.store'

const preparedStore = usePreparedStore()
const bannerStore = useBannerStore()

const scrollContainer = ref(null)
const preparedSection = ref(null)
const scrollBehavior = ref('smooth')

let lastArrowNavigation = 0
const ARROW_NAVIGATION_INTERVAL = 50

const currentPassage = computed(() => preparedStore.currentPassage)

const currentPassageDisplayed = computed(() => {
  return bannerStore.visible && currentPassage.value && isDisplayed(currentPassage.value)
})

const shouldHideBanner = computed(() => {
  return bannerStore.visible && (!currentPassage.value || currentPassageDisplayed.value)
})

function isDisplayed(passage) {
  return (
    bannerStore.visible &&
    bannerStore.scripture.reference === passage.reference &&
    bannerStore.scripture.translation === passage.translation
  )
}

function moveUp(index) {
  preparedStore.reorderPassages(index, index - 1)
}

function moveDown(index) {
  preparedStore.reorderPassages(index, index + 1)
}

function displayPassage(passage) {
  if (!passage) return

  bannerStore.displayScripture(passage)
}

function toggleDisplay() {
  if (shouldHideBanner.value) {
    bannerStore.setVisibility(false)
    return
  }

  displayPassage(currentPassage.value)
}

function selectPassage(id) {
  preparedStore.selectPassage(id)
  preparedSection.value?.focus({ preventScroll: true })
}

function navigate(direction) {
  const targetIndex = preparedStore.currentIndex + direction
  const passages = preparedStore.passages

  if (targetIndex < 0 || targetIndex >= passages.length) return

  const passage = passages[targetIndex]

  selectPassage(passage.id)
  displayPassage(passage)
}

function handleKeydown(event) {
  const passages = preparedStore.passages
  const index = preparedStore.currentIndex

  if (!passages.length) return

  const target = event.target

  // Don't intercept shortcuts while interacting with editable controls.
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, [contenteditable="true"]'))
  ) {
    return
  }

  // Ignore repeated Enter/Space events while a key is held.
  if ((event.key === 'Enter' || event.key === ' ') && event.repeat) {
    event.preventDefault()
    return
  }

  // Allow individual buttons to handle their own Enter/Space events.
  if ((event.key === 'Enter' || event.key === ' ') && target.closest('button')) {
    return
  }

  if (event.key === 'Escape') {
    if (bannerStore.visible) {
      event.preventDefault()
      bannerStore.setVisibility(false)
    }

    return
  }

  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault()

    const now = Date.now()

    if (event.repeat && now - lastArrowNavigation < ARROW_NAVIGATION_INTERVAL) {
      return
    }

    lastArrowNavigation = now
    scrollBehavior.value = event.repeat ? 'auto' : 'smooth'

    const direction = event.key === 'ArrowUp' ? -1 : 1

    if (event.ctrlKey) {
      if (index < 0) return

      const targetIndex = index + direction

      if (targetIndex < 0 || targetIndex >= passages.length) return

      preparedStore.reorderPassages(index, targetIndex)
      return
    }

    const targetIndex = index < 0 ? (direction === 1 ? 0 : passages.length - 1) : index + direction

    if (targetIndex < 0 || targetIndex >= passages.length) return

    preparedStore.selectPassage(passages[targetIndex].id)
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()

    const passage = passages[index]

    if (!passage) return

    if (currentPassageDisplayed.value) {
      const nextPassage = passages[index + 1]

      if (nextPassage) {
        selectPassage(nextPassage.id)
        displayPassage(nextPassage)
      } else {
        bannerStore.setVisibility(false)
      }

      return
    }

    displayPassage(passage)
  }
}

function handleKeyup(event) {
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    scrollBehavior.value = 'smooth'
  }
}

async function scrollPassageIntoView(passageId) {
  if (!passageId) return

  await nextTick()

  requestAnimationFrame(() => {
    const container = scrollContainer.value

    if (!container) return

    const row = Array.from(container.querySelectorAll('[data-passage-id]')).find(
      (element) => element.dataset.passageId === passageId,
    )

    if (!row) return

    const containerRect = container.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()

    const visibleTop = containerRect.top + container.clientTop
    const visibleBottom = visibleTop + container.clientHeight

    let scrollDelta = 0

    if (rowRect.top < visibleTop) {
      scrollDelta = rowRect.top - visibleTop
    } else if (rowRect.bottom > visibleBottom) {
      scrollDelta = rowRect.bottom - visibleBottom
    } else {
      return
    }

    container.scrollTo({
      top: container.scrollTop + scrollDelta,
      behavior: scrollBehavior.value,
    })
  })
}

function handlePassageMoveEnd(event) {
  const selectedId = currentPassage.value?.id

  // Only check visibility when the selected row finishes moving.
  if (
    event.propertyName !== 'transform' ||
    !selectedId ||
    event.target?.dataset?.passageId !== selectedId
  ) {
    return
  }

  scrollPassageIntoView(selectedId)
}

function removePassage(passage) {
  const wasDisplayed = isDisplayed(passage)

  preparedStore.removePassage(passage.id, {
    clearSelection: wasDisplayed,
  })

  if (wasDisplayed) {
    bannerStore.setVisibility(false)
  }
}

function handleFocusout(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) {
    preparedStore.clearSelection()
  }
}

// Keep the selected passage visible when selection or order changes.
watch(
  () => [preparedStore.currentPassage?.id, ...preparedStore.passages.map((passage) => passage.id)],
  () => {
    const passage = currentPassage.value

    if (passage) {
      scrollPassageIntoView(passage.id)
    }
  },
)

// Follow passages displayed from another control or browser instance.
watch(
  () => [bannerStore.scripture.reference, bannerStore.scripture.translation],
  ([reference, translation]) => {
    const passage = preparedStore.passages.find(
      (item) => item.reference === reference && item.translation === translation,
    )

    if (passage) {
      scrollPassageIntoView(passage.id)
    }
  },
)
</script>

<template>
  <section
    ref="preparedSection"
    class="flex min-h-0 flex-1 flex-col gap-3 outline-none"
    tabindex="0"
    @keydown="handleKeydown"
    @keyup="handleKeyup"
    @focusout="handleFocusout"
  >
    <div
      v-if="preparedStore.passages.length === 0"
      class="rounded-lg border border-dashed border-border p-4 text-center text-sm text-text-muted"
    >
      No prepared verses yet.
    </div>

    <div v-else ref="scrollContainer" class="min-h-0 min-w-0 flex-1 overflow-y-auto pr-1 pb-3">
      <TransitionGroup
        name="passage"
        tag="div"
        class="flex flex-col gap-1"
        @transitionend="handlePassageMoveEnd"
      >
        <div
          v-for="(passage, index) in preparedStore.passages"
          :key="passage.id"
          :data-passage-id="passage.id"
          @click="selectPassage(passage.id)"
          class="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border p-2 hover:bg-surface-raised"
          :class="{
            'border-accent bg-accent/10': passage.id === currentPassage?.id,
            'border-border bg-surface': passage.id !== currentPassage?.id,
          }"
        >
          <span
            class="w-1.5 shrink-0 self-stretch rounded-md"
            :class="isDisplayed(passage) ? 'bg-success' : 'bg-transparent'"
            :title="isDisplayed(passage) ? 'Currently displayed' : ''"
          />

          <div class="min-w-0 flex-1 text-left">
            <span class="block text-sm font-medium text-text-primary">
              {{ passage.reference }}
            </span>

            <span class="block truncate text-xs text-text-muted">
              {{ passage.text }}
            </span>
          </div>

          <div class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              :disabled="index === 0"
              @click.stop="moveUp(index)"
              class="btn-icon flex h-11 w-8 items-center justify-center text-lg"
              aria-label="Move verse up"
            >
              ↑
            </button>

            <button
              type="button"
              :disabled="index === preparedStore.passages.length - 1"
              @click.stop="moveDown(index)"
              class="btn-icon flex h-11 w-8 items-center justify-center text-lg"
              aria-label="Move verse down"
            >
              ↓
            </button>

            <button
              type="button"
              @click.stop="removePassage(passage)"
              class="btn-icon flex h-11 w-8 items-center justify-center text-lg text-danger hover:text-danger"
              aria-label="Remove verse"
            >
              ×
            </button>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <button
        type="button"
        :disabled="!preparedStore.hasPrevious"
        @click="navigate(-1)"
        class="btn btn-secondary flex-1"
      >
        Previous
      </button>

      <button
        type="button"
        :disabled="!shouldHideBanner && !currentPassage"
        @click="toggleDisplay"
        class="btn flex-[1.5]"
        :class="
          shouldHideBanner
            ? 'border-danger bg-danger text-white hover:bg-danger/90'
            : 'border-success bg-success text-white hover:bg-success/90'
        "
      >
        {{ shouldHideBanner ? 'Hide' : 'Display' }}
      </button>

      <button
        type="button"
        :disabled="!preparedStore.hasNext"
        @click="navigate(1)"
        class="btn btn-secondary flex-1"
      >
        Next
      </button>
    </div>

    <p class="shrink-0 text-xs text-text-muted">
      ↑ / ↓ Select · Ctrl + ↑ / ↓ Reorder · Enter / Space Display or Advance · Esc Hide
    </p>
  </section>
</template>

<style scoped>
.passage-move {
  transition: transform 150ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .passage-move {
    transition: none;
  }
}
</style>
