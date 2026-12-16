<script setup>
import { onMounted, ref } from 'vue'
import ScriptureSearch from '@/components/search/ScriptureSearch.vue'
import PreparedList from '@/components/prepared/PreparedList.vue'
import BannerPreview from '@/components/dashboard/BannerPreview.vue'
import DashboardHeader from '@/components/dashboard/DashboardHeader.vue'
import DashboardSection from '@/components/dashboard/DashboardSection.vue'
import { useBannerStore } from '@/stores/banner.store'
import { usePreparedStore } from '@/stores/prepared.store'

const bannerStore = useBannerStore()
const preparedStore = usePreparedStore()

const searchExpanded = ref(true)
const preparedExpanded = ref(true)
const liveExpanded = ref(true)
const focusedSection = ref(null)

const sectionStates = {
  search: searchExpanded,
  prepared: preparedExpanded,
  preview: liveExpanded,
}

const sectionOrder = ['search', 'prepared', 'preview']

function toggleSection(section) {
  const expanded = sectionStates[section]

  expanded.value = !expanded.value

  if (expanded.value) {
    focusedSection.value = section
    return
  }

  const currentIndex = sectionOrder.indexOf(section)
  const nextSections = [
    ...sectionOrder.slice(currentIndex + 1),
    ...sectionOrder.slice(0, currentIndex),
  ]

  focusedSection.value = nextSections.find((name) => sectionStates[name].value) ?? null
}

function handleFocusin(event) {
  focusedSection.value =
    event.target.closest('[data-dashboard-section]')?.dataset.dashboardSection ?? null
}

function handleFocusout(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) {
    focusedSection.value = null
  }
}

onMounted(() => {
  bannerStore.initialize()
  preparedStore.initialize()
})
</script>

<template>
  <main class="flex h-dvh min-h-0 flex-col gap-3 overflow-hidden bg-app p-3">
    <DashboardHeader />

    <div
      class="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden transition-[grid-template-rows] duration-200 ease-in-out"
      :style="{
        gridTemplateRows: `${searchExpanded ? 'minmax(0, 1fr)' : '3rem'} ${preparedExpanded ? 'minmax(0, 1fr)' : '3rem'}`,
      }"
      @focusin="handleFocusin"
      @focusout="handleFocusout"
    >
      <DashboardSection
        section-id="search"
        title="Scripture Search"
        icon="search"
        :expanded="searchExpanded"
        :focused="focusedSection === 'search'"
        @toggle="toggleSection('search')"
      >
        <ScriptureSearch />
      </DashboardSection>

      <DashboardSection
        section-id="prepared"
        title="Prepared Scripture"
        icon="book-open"
        :expanded="preparedExpanded"
        :focused="focusedSection === 'prepared'"
        @toggle="toggleSection('prepared')"
      >
        <PreparedList />
      </DashboardSection>
    </div>

    <!-- Persistent bottom section -->
    <footer class="shrink-0">
      <DashboardSection
        section-id="preview"
        title="Banner Preview"
        icon="monitor"
        :expanded="liveExpanded"
        :focused="focusedSection === 'preview'"
        @toggle="toggleSection('preview')"
      >
        <BannerPreview />
      </DashboardSection>
    </footer>
  </main>
</template>
