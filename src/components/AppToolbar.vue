<script setup lang="ts">
import { ImagePlus, MousePointer2, Circle, Square, ArrowUpRight, Type, Group, Ungroup, Undo2, Redo2, Download, ZoomIn, ZoomOut, Maximize, ShieldCheck, PencilRuler } from '@lucide/vue'
import type { useAnnotations } from '../composables/useAnnotations'
import type { useZoom } from '../composables/useZoom'

defineProps<{
  annotations: ReturnType<typeof useAnnotations>
  zoom: ReturnType<typeof useZoom>
  hasImage: boolean
}>()

const emit = defineEmits<{
  'file-selected': [file: File]
  export: []
}>()

function onFileInputChange(event: Event): void {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) emit('file-selected', file)
  target.value = ''
}
</script>

<template>
  <header class="flex h-14 shrink-0 items-center gap-1.5 border-b border-neutral-200 bg-white px-3">
    <RouterLink
      to="/"
      title="Back to home"
      class="flex items-center gap-1.5 rounded-md px-1.5 py-1.5 text-neutral-900 transition-colors hover:bg-neutral-100"
    >
      <PencilRuler class="h-4 w-4" />
      <span class="hidden text-sm font-semibold sm:inline">Annotate</span>
    </RouterLink>

    <div class="mx-1 h-6 w-px bg-neutral-200" />

    <label
      title="Open image"
      class="flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100"
    >
      <ImagePlus class="h-4 w-4" :stroke-width="2" />
      <span>Open</span>
      <input type="file" accept="image/png,image/jpeg,image/webp" class="hidden" @change="onFileInputChange" />
    </label>

    <div class="mx-1 h-6 w-px bg-neutral-200" />

    <div class="flex items-center gap-0.5 rounded-md bg-neutral-100 p-0.5">
      <button
        type="button"
        title="Select (V)"
        :disabled="!hasImage"
        class="rounded px-2 py-1.5 transition-colors disabled:opacity-40"
        :class="annotations.activeTool.value === 'select' ? 'bg-white shadow-sm text-neutral-900' : 'text-neutral-500 hover:text-neutral-800'"
        @click="annotations.activeTool.value = 'select'"
      >
        <MousePointer2 class="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Ellipse (C)"
        :disabled="!hasImage"
        class="rounded px-2 py-1.5 transition-colors disabled:opacity-40"
        :class="annotations.activeTool.value === 'ellipse' ? 'bg-white shadow-sm text-neutral-900' : 'text-neutral-500 hover:text-neutral-800'"
        @click="annotations.activeTool.value = 'ellipse'"
      >
        <Circle class="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Rectangle (R)"
        :disabled="!hasImage"
        class="rounded px-2 py-1.5 transition-colors disabled:opacity-40"
        :class="annotations.activeTool.value === 'rectangle' ? 'bg-white shadow-sm text-neutral-900' : 'text-neutral-500 hover:text-neutral-800'"
        @click="annotations.activeTool.value = 'rectangle'"
      >
        <Square class="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Arrow (A)"
        :disabled="!hasImage"
        class="rounded px-2 py-1.5 transition-colors disabled:opacity-40"
        :class="annotations.activeTool.value === 'arrow' ? 'bg-white shadow-sm text-neutral-900' : 'text-neutral-500 hover:text-neutral-800'"
        @click="annotations.activeTool.value = 'arrow'"
      >
        <ArrowUpRight class="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Text (T)"
        :disabled="!hasImage"
        class="rounded px-2 py-1.5 transition-colors disabled:opacity-40"
        :class="annotations.activeTool.value === 'text' ? 'bg-white shadow-sm text-neutral-900' : 'text-neutral-500 hover:text-neutral-800'"
        @click="annotations.activeTool.value = 'text'"
      >
        <Type class="h-4 w-4" />
      </button>
    </div>

    <div class="mx-1 h-6 w-px bg-neutral-200" />

    <button
      type="button"
      title="Group (Ctrl/Cmd+G)"
      :disabled="!annotations.canGroup.value"
      class="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
      @click="annotations.group()"
    >
      <Group class="h-4 w-4" />
    </button>
    <button
      type="button"
      title="Ungroup (Ctrl/Cmd+Shift+G)"
      :disabled="!annotations.canUngroup.value"
      class="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
      @click="annotations.ungroup()"
    >
      <Ungroup class="h-4 w-4" />
    </button>

    <div class="mx-1 h-6 w-px bg-neutral-200" />

    <button
      type="button"
      title="Undo (Ctrl/Cmd+Z)"
      :disabled="!annotations.canUndo.value"
      class="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
      @click="annotations.undo()"
    >
      <Undo2 class="h-4 w-4" />
    </button>
    <button
      type="button"
      title="Redo (Ctrl/Cmd+Shift+Z)"
      :disabled="!annotations.canRedo.value"
      class="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
      @click="annotations.redo()"
    >
      <Redo2 class="h-4 w-4" />
    </button>

    <div class="mx-1 h-6 w-px bg-neutral-200" />

    <div class="flex items-center gap-0.5">
      <button
        type="button"
        title="Zoom out"
        :disabled="!hasImage"
        class="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
        @click="zoom.zoomOut()"
      >
        <ZoomOut class="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Fit to screen"
        :disabled="!hasImage"
        class="min-w-12 rounded-md px-1.5 py-1 text-center text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
        @click="zoom.fitToScreen()"
      >
        {{ zoom.percentage.value }}%
      </button>
      <button
        type="button"
        title="Zoom in"
        :disabled="!hasImage"
        class="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
        @click="zoom.zoomIn()"
      >
        <ZoomIn class="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Zoom to 100%"
        :disabled="!hasImage"
        class="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-30"
        @click="zoom.zoomTo100()"
      >
        <Maximize class="h-4 w-4" />
      </button>
    </div>

    <div class="flex-1" />

    <span class="mr-2 hidden items-center gap-1 text-xs text-neutral-400 sm:flex">
      <ShieldCheck class="h-3.5 w-3.5" />
      Images never leave your browser
    </span>

    <button
      type="button"
      title="Export"
      :disabled="!hasImage"
      class="flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-neutral-700 disabled:opacity-40"
      @click="emit('export')"
    >
      <Download class="h-4 w-4" />
      Export
    </button>
  </header>
</template>
