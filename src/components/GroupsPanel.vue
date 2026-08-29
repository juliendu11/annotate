<script setup lang="ts">
import { computed } from 'vue'
import { Ungroup } from '@lucide/vue'
import type { useAnnotations } from '../composables/useAnnotations'

const props = defineProps<{
  annotations: ReturnType<typeof useAnnotations>
}>()

const groups = computed(() => props.annotations.groups.value)

/** A group counts as "active" when every one of its members is currently selected. */
function isActive(groupId: string): boolean {
  const memberIds = props.annotations.annotations.value
    .filter((annotation) => annotation.groupId === groupId)
    .map((annotation) => annotation.id)
  const selected = props.annotations.selectedIds.value
  return memberIds.length > 0 && memberIds.every((id) => selected.includes(id))
}

function onRename(groupId: string, event: Event): void {
  props.annotations.setGroupName(groupId, (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="absolute right-4 top-4 z-10 flex max-h-[calc(100%-2rem)] w-56 flex-col gap-2 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg">
    <p class="text-[11px] font-medium text-neutral-500">Groups</p>
    <ul class="flex flex-col gap-1 overflow-y-auto">
      <li
        v-for="group in groups"
        :key="group.id"
        class="group flex items-center gap-1 rounded-md px-1 py-1 transition-colors"
        :class="isActive(group.id) ? 'bg-neutral-100' : 'hover:bg-neutral-50'"
      >
        <button
          type="button"
          class="h-4 w-4 shrink-0 rounded-sm border border-neutral-300"
          :class="isActive(group.id) ? 'bg-blue-500 border-blue-500' : 'bg-white'"
          title="Select group"
          @click="annotations.selectGroup(group.id)"
        />
        <input
          :value="group.name"
          type="text"
          class="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm text-neutral-800 outline-none hover:border-neutral-200 focus:border-blue-400 focus:bg-white"
          @change="onRename(group.id, $event)"
          @keydown.enter="($event.target as HTMLInputElement).blur()"
        />
        <span class="shrink-0 text-[10px] tabular-nums text-neutral-400">{{ group.count }}</span>
        <button
          type="button"
          title="Ungroup"
          class="shrink-0 rounded p-1 text-neutral-400 opacity-0 transition-opacity hover:bg-neutral-200 hover:text-neutral-700 group-hover:opacity-100"
          @click="annotations.ungroupById(group.id)"
        >
          <Ungroup class="h-3.5 w-3.5" />
        </button>
      </li>
    </ul>
  </div>
</template>
