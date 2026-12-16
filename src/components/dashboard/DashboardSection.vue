<script setup>
defineProps({
  sectionId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  icon: {
    type: String,
    required: true,
  },
  expanded: {
    type: Boolean,
    default: true,
  },
  focused: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['toggle', 'focus'])
</script>

<template>
  <section
    :data-dashboard-section="sectionId"
    class="grid h-full min-h-0 min-w-0 grid-rows-[3rem_minmax(0,1fr)] overflow-hidden"
    @focusin="emit('focus')"
  >
    <button
      type="button"
      class="group relative flex h-12 w-full shrink-0 items-center justify-between bg-surface-raised px-4 text-left transition-colors hover:bg-[#454a59] outline-none after:absolute after:bottom-0 after:left-1/2 after:h-0.5 after:w-full after:-translate-x-1/2 after:origin-center after:scale-x-0 after:bg-gradient-to-r after:from-transparent after:via-accent after:to-transparent after:transition-transform after:duration-300 after:ease-out after:content-['']"
      :class="[expanded ? 'rounded-t-xl' : 'rounded-xl', { 'after:scale-x-100': focused }]"
      :aria-expanded="expanded"
      @click="emit('toggle')"
    >
      <span class="flex min-w-0 items-center gap-3">
        <icon :name="icon" class="shrink-0 text-accent" size="lg" />

        <span class="truncate text-sm font-semibold text-text-primary">
          {{ title }}
        </span>

        <slot name="badge" />
      </span>

      <span class="flex shrink-0 items-center gap-3">
        <slot name="status" />

        <icon
          :name="expanded ? 'chevron-up' : 'chevron-down'"
          class="text-text-muted transition-transform group-hover:text-accent"
        />
      </span>
    </button>

    <div
      v-show="expanded"
      class="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-b-lg bg-black/10 px-2 pt-3"
      :inert="!expanded"
    >
      <slot />
    </div>
  </section>
</template>
