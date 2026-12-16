<script setup>
import { nextTick, onMounted, onBeforeUnmount, ref, watch, computed } from 'vue'
import { useBannerStore } from '@/stores/banner.store'
import { useScriptureStore } from '@/stores/scripture.store'

const bannerStore = useBannerStore()
const scriptureStore = useScriptureStore()

const verseContainer = ref(null)
const verseElement = ref(null)
const headingElement = ref(null)
const underlineWidth = ref(0)

const isPreview = new URLSearchParams(window.location.search).get('preview') === 'true'

const MIN_FONT_SIZE = 12

let resizeObserver

const displayedTranslation = computed(() => {
  const translation = scriptureStore.translations.find(
    (item) => item.id === bannerStore.scripture.translation,
  )

  return translation?.name || bannerStore.scripture.translation
})

function fits(container, element) {
  const containerRect = container.getBoundingClientRect()
  const elementRect = element.getBoundingClientRect()

  return (
    elementRect.height <= containerRect.height + 0.5 &&
    elementRect.width <= containerRect.width + 0.5
  )
}

async function fitVerse() {
  await nextTick()

  const container = verseContainer.value
  const element = verseElement.value

  if (!container || !element) return

  // Restore the original responsive font size before measuring.
  element.style.fontSize = ''

  const baseFontSize = parseFloat(getComputedStyle(element).fontSize)

  let low = MIN_FONT_SIZE
  let high = baseFontSize
  let best = MIN_FONT_SIZE

  // Find the largest font size that fits.
  element.style.fontSize = `${MIN_FONT_SIZE}px`

  if (!fits(container, element)) {
    return
  }

  while (high - low > 0.5) {
    const middle = (low + high) / 2

    element.style.fontSize = `${middle}px`

    if (fits(container, element)) {
      best = middle
      low = middle
    } else {
      high = middle
    }
  }

  element.style.fontSize = `${best}px`
}

async function updateUnderlineWidth() {
  await nextTick()

  if (!headingElement.value) return

  underlineWidth.value = headingElement.value.offsetWidth + (isPreview ? 20 : 50)
}

watch(
  () => bannerStore.scripture.text,
  () => fitVerse(),
)

watch(() => bannerStore.scripture.reference, updateUnderlineWidth)

watch(
  () => bannerStore.visible,
  (visible) => {
    if (visible) fitVerse()
  },
  { flush: 'post' },
)

onMounted(async () => {
  bannerStore.initialize()

  if (scriptureStore.translations.length === 0) {
    await scriptureStore.loadTranslations()
  }

  updateUnderlineWidth()

  await nextTick()

  resizeObserver = new ResizeObserver(() => {
    fitVerse()
  })

  if (verseContainer.value) {
    resizeObserver.observe(verseContainer.value)
  }

  await document.fonts.ready
  await fitVerse()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<template>
  <main
    class="fixed inset-0 flex h-full w-full items-center justify-center px-4 py-4 transition-opacity duration-300"
    :class="{ 'pointer-events-none opacity-0': !bannerStore.visible && !isPreview }"
  >
    <div v-if="isPreview && !bannerStore.visible" class="font-medium text-text-muted">
      Banner Hidden
    </div>

    <div
      v-else-if="bannerStore.scripture.text?.trim()"
      class="relative flex h-full w-full max-w-none flex-col items-center gap-1 overflow-hidden rounded-lg px-8 py-3 transition-opacity duration-300"
      :class="{ 'opacity-0': !bannerStore.visible }"
      :style="{
        '--banner-background': bannerStore.style.backgroundColor,
        background: `
          linear-gradient(
            135deg,
            color-mix(in srgb, var(--banner-background) 86%, white) 0%,
            color-mix(in srgb, var(--banner-background) 82%, black) 100%
          )
        `,
        color: bannerStore.style.textColor,
        boxShadow: '0 2px 12px 3px rgb(0 0 0 / 35%)',
        maxWidth: isPreview ? '100%' : `${bannerStore.style.bannerWidth ?? 90}%`,
      }"
    >
      <span
        class="absolute right-4 top-3 text-sm font-semibold tracking-widest opacity-75 sm:text-base"
        :style="{ color: bannerStore.style.referenceColor }"
      >
        {{ displayedTranslation }}
      </span>

      <h1
        ref="headingElement"
        class="w-fit shrink-0 font-semibold leading-tight tracking-wide [text-shadow:0_2px_4px_rgb(0_0_0_/_60%)]"
        :style="{ color: bannerStore.style.referenceColor }"
      >
        {{ bannerStore.scripture.reference }}
      </h1>

      <div
        class="h-px shrink-0"
        :style="{
          width: `${underlineWidth}px`,
          backgroundColor: bannerStore.style.referenceColor,
        }"
      ></div>

      <div
        ref="verseContainer"
        class="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden"
        :class="{ 'px-2': isPreview, 'px-8': !isPreview }"
      >
        <p
          ref="verseElement"
          class="w-full text-3xl text-center font-medium leading-[1.2] sm:text-4xl [text-shadow:0_2px_5px_rgb(0_0_0_/_65%)]"
          :class="{ 'preview-verse': isPreview }"
        >
          {{ bannerStore.scripture.text }}
        </p>
      </div>
    </div>
  </main>
</template>

<style scoped>
.banner-fade-enter-active,
.banner-fade-leave-active {
  transition: opacity 300ms ease;
}

.banner-fade-enter-from,
.banner-fade-leave-to {
  opacity: 0;
}

.preview-verse {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

@media (min-width: 500px) {
  .preview-verse {
    -webkit-line-clamp: 3;
  }
}
</style>
