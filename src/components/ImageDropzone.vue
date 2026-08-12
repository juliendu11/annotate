<script setup lang="ts">
import { ref } from 'vue'
import { ImagePlus } from '@lucide/vue'

const emit = defineEmits<{ 'file-selected': [file: File] }>()

const isDragOver = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

function openFileDialog(): void {
  fileInput.value?.click()
}

function onFileInputChange(event: Event): void {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) emit('file-selected', file)
  target.value = ''
}

function onDrop(event: DragEvent): void {
  isDragOver.value = false
  const file = event.dataTransfer?.files[0]
  if (file) emit('file-selected', file)
}
</script>

<template>
  <div
    class="flex flex-1 items-center justify-center p-8"
    @dragover.prevent="isDragOver = true"
    @dragleave.prevent="isDragOver = false"
    @drop.prevent="onDrop"
  >
    <div
      class="flex w-full max-w-md flex-col items-center gap-4 rounded-xl border-2 border-dashed px-10 py-16 text-center transition-colors"
      :class="isDragOver ? 'border-blue-400 bg-blue-50' : 'border-neutral-300 bg-white'"
    >
      <ImagePlus class="h-10 w-10 text-neutral-400" :stroke-width="1.5" />
      <div class="space-y-1">
        <p class="text-sm font-medium text-neutral-700">Drop an image here</p>
        <p class="text-xs text-neutral-400">or</p>
      </div>
      <button
        type="button"
        class="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-700 active:bg-neutral-800"
        @click="openFileDialog"
      >
        Open image
      </button>
      <p class="mt-2 text-xs text-neutral-400">Images never leave your browser.</p>
    </div>
    <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" @change="onFileInputChange" />
  </div>
</template>
