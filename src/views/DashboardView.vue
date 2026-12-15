<script setup>
import { onMounted, ref } from 'vue'
import ScriptureSearch from '@/components/search/ScriptureSearch.vue'
import PreparedList from '@/components/prepared/PreparedList.vue'
import LiveScripture from '@/components/scripture/LiveScripture.vue'
import { useBannerStore } from '@/stores/banner.store'
import { usePreparedStore } from '@/stores/prepared.store'

const bannerStore = useBannerStore()
const preparedStore = usePreparedStore()

const searchExpanded = ref(true)
const preparedExpanded = ref(true)
const liveExpanded = ref(true)

onMounted(() => {
  bannerStore.initialize()
  preparedStore.initialize()
})

function refreshApp() {
  window.location.reload()
}
</script>

<template>
  <main class="h-dvh w-full overflow-hidden bg-app p-4">
    <div class="mx-auto flex h-full w-full max-w-3xl flex-col gap-4">
      <header class="flex shrink-0 items-center justify-between">
        <div>
          <h1 class="text-xl font-bold text-text-primary">Scripture Studio</h1>
          <p class="text-xs text-text-muted">Live Scripture Control</p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="refreshApp"
            class="btn-icon flex h-10 w-10 items-center justify-center"
            title="Refresh application"
            aria-label="Refresh application"
          >
            <icon name="refresh" size="20" />
          </button>

          <RouterLink to="/settings" class="btn btn-secondary"> Settings </RouterLink>
        </div>
      </header>

      <!-- Search and Prepared Scripture share the available height. -->
      <div class="flex min-h-0 flex-1 flex-col gap-3">
        <section
          class="flex min-h-0 flex-col"
          :class="searchExpanded ? 'flex-1 basis-0' : 'shrink-0'"
        >
          <button
            type="button"
            class="group flex w-full shrink-0 items-center justify-between rounded-xl border border-border bg-surface-raised px-4 py-3 text-left transition-colors hover:border-accent/60 hover:bg-[#454a59]"
            :aria-expanded="searchExpanded"
            @click="searchExpanded = !searchExpanded"
          >
            <span class="flex items-center gap-3">
              <icon name="search" class="text-accent" size="lg" />
              <span class="text-sm font-semibold text-text-primary"> Scripture Search </span>
            </span>

            <icon
              :name="searchExpanded ? 'chevron-up' : 'chevron-down'"
              class="text-text-muted transition-transform group-hover:text-accent"
            />
          </button>

          <div v-if="searchExpanded" class="flex min-h-0 flex-1 flex-col pt-3">
            <ScriptureSearch />
          </div>
        </section>

        <div class="shrink-0 border-t border-border" />

        <section
          class="flex min-h-0 flex-col"
          :class="preparedExpanded ? 'flex-1 basis-0' : 'shrink-0'"
        >
          <button
            type="button"
            class="group flex w-full shrink-0 items-center justify-between rounded-xl border border-border bg-surface-raised px-4 py-3 text-left transition-colors hover:border-accent/60 hover:bg-[#454a59]"
            :aria-expanded="preparedExpanded"
            @click="preparedExpanded = !preparedExpanded"
          >
            <span class="flex items-center gap-3">
              <icon name="list" class="text-accent" size="lg" />
              <span class="text-sm font-semibold text-text-primary">
                Prepared Scripture
                <span class="ml-1 text-xs font-normal text-text-muted">
                  ({{ preparedStore.passages.length }})
                </span>
              </span>
            </span>

            <icon
              :name="preparedExpanded ? 'chevron-up' : 'chevron-down'"
              class="text-text-muted transition-transform group-hover:text-accent"
            />
          </button>

          <div v-if="preparedExpanded" class="flex min-h-0 flex-1 flex-col pt-3">
            <PreparedList />
          </div>
        </section>
      </div>

      <div class="shrink-0 border-t border-border" />

      <!-- Live Scripture gets its natural height when expanded. -->
      <section class="flex shrink-0 flex-col">
        <button
          type="button"
          class="group flex w-full items-center justify-between rounded-xl border border-border bg-surface-raised px-4 py-3 text-left transition-colors hover:border-accent/60 hover:bg-[#454a59]"
          :aria-expanded="liveExpanded"
          @click="liveExpanded = !liveExpanded"
        >
          <span class="flex items-center gap-3">
            <icon name="radio" class="text-accent" size="lg" />
            <span class="text-sm font-semibold text-text-primary"> Live Scripture </span>
          </span>

          <div class="flex items-center gap-3">
            <span
              class="rounded-full px-2.5 py-1 text-xs font-medium"
              :class="
                bannerStore.visible ? 'bg-success/15 text-success' : 'bg-surface text-text-muted'
              "
            >
              {{ bannerStore.visible ? 'Visible' : 'Hidden' }}
            </span>

            <icon
              :name="liveExpanded ? 'chevron-up' : 'chevron-down'"
              class="text-text-muted transition-transform group-hover:text-accent"
            />
          </div>
        </button>

        <LiveScripture v-if="liveExpanded" class="pt-3" />
      </section>
    </div>
  </main>
</template>
