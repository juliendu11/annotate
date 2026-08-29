<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import AppToolbar from '../components/AppToolbar.vue'
import ImageDropzone from '../components/ImageDropzone.vue'
import ImageWorkspace from '../components/ImageWorkspace.vue'
import { useImageLoader } from '../composables/useImageLoader'
import { useAnnotations } from '../composables/useAnnotations'
import { useZoom } from '../composables/useZoom'
import { useKeyboardShortcuts } from '../composables/useKeyboardShortcuts'
import { exportImageWithAnnotations, downloadBlob, buildExportFileName } from '../utils/exportImage'

const imageLoader = useImageLoader()
const annotations = useAnnotations()
const zoom = useZoom()

const isExporting = ref(false)

async function handleFileSelected(file: File): Promise<void> {
  await imageLoader.loadFile(file)
  if (imageLoader.image.value) {
    annotations.reset()
    zoom.reset()
  }
}

async function handleExport(): Promise<void> {
  const image = imageLoader.image.value
  if (!image || isExporting.value) return

  isExporting.value = true
  try {
    const blob = await exportImageWithAnnotations(image, annotations.annotations.value)
    downloadBlob(blob, buildExportFileName(image.name))
  } catch {
    imageLoader.error.value = 'Export failed. Please try again.'
  } finally {
    isExporting.value = false
  }
}

useKeyboardShortcuts({
  onSelectTool: () => {
    annotations.activeTool.value = 'select'
  },
  onEllipseTool: () => {
    annotations.activeTool.value = 'ellipse'
  },
  onRectangleTool: () => {
    annotations.activeTool.value = 'rectangle'
  },
  onArrowTool: () => {
    annotations.activeTool.value = 'arrow'
  },
  onTextTool: () => {
    annotations.activeTool.value = 'text'
  },
  onDelete: () => annotations.deleteSelected(),
  onUndo: () => annotations.undo(),
  onRedo: () => annotations.redo(),
  onGroup: () => annotations.group(),
  onUngroup: () => annotations.ungroup(),
  onSelectAll: () => annotations.selectAll(),
})

function onWindowPaste(event: ClipboardEvent): void {
  const item = Array.from(event.clipboardData?.items ?? []).find((entry) => entry.type.startsWith('image/'))
  const file = item?.getAsFile()
  if (file) void handleFileSelected(file)
}

onMounted(() => window.addEventListener('paste', onWindowPaste))
onUnmounted(() => window.removeEventListener('paste', onWindowPaste))
</script>

<template>
  <div class="flex h-screen flex-col overflow-hidden bg-neutral-50">
    <AppToolbar
      :annotations="annotations"
      :zoom="zoom"
      :has-image="imageLoader.image.value !== null"
      @file-selected="handleFileSelected"
      @export="handleExport"
    />

    <ImageDropzone v-if="!imageLoader.image.value" @file-selected="handleFileSelected" />
    <ImageWorkspace v-else :image="imageLoader.image.value" :annotations="annotations" :zoom="zoom" />

    <div
      v-if="imageLoader.error.value"
      class="fixed bottom-4 left-1/2 -translate-x-1/2 cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm text-white shadow-lg"
      @click="imageLoader.error.value = null"
    >
      {{ imageLoader.error.value }}
    </div>
  </div>
</template>
