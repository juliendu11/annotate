<script setup lang="ts">
import { computed } from 'vue'
import type { useAnnotations } from '../composables/useAnnotations'
import type { StrokeStyle, Sloppiness, FillStyle } from '../types/annotations'
import {
  STROKE_COLOR_OPTIONS,
  FILL_COLOR_OPTIONS,
  STROKE_WIDTH_OPTIONS,
  STROKE_STYLE_OPTIONS,
  SLOPPINESS_OPTIONS,
  FILL_STYLE_OPTIONS,
  FONT_SIZE_OPTIONS,
} from '../types/annotations'

const props = defineProps<{
  annotations: ReturnType<typeof useAnnotations>
}>()

/** The most recently added shape in the selection, used as the reference for the panel's current values (works for single- and multi-select). */
const referenceShape = computed(() => {
  const list = props.annotations.selectedAnnotations.value
  return list.length > 0 ? list[list.length - 1]! : null
})

const isFilledShape = (annotation: { type: string } | null): boolean =>
  annotation?.type === 'ellipse' || annotation?.type === 'rectangle'

/** Reflects the reference shape's current style when a selection exists, otherwise the defaults the next new shape will use — matching Excalidraw's panel. */
const current = computed(() => {
  const shape = referenceShape.value
  return {
    strokeColor: shape?.strokeColor ?? props.annotations.strokeColor.value,
    strokeWidth: shape && shape.type !== 'text' ? shape.strokeWidth : props.annotations.strokeWidth.value,
    strokeStyle: shape && shape.type !== 'text' ? shape.strokeStyle : props.annotations.strokeStyle.value,
    sloppiness: shape && shape.type !== 'text' ? shape.sloppiness : props.annotations.sloppiness.value,
    fillStyle: isFilledShape(shape) ? (shape as { fillStyle: FillStyle }).fillStyle : props.annotations.fillStyle.value,
    fillColor: isFilledShape(shape) ? (shape as { fillColor: string }).fillColor : props.annotations.fillColor.value,
    fontSize: shape?.type === 'text' ? shape.fontSize : props.annotations.fontSize.value,
  }
})

/** Fill only applies to ellipses/rectangles: hide those controls unless such a shape is active/selected. */
const showFillControls = computed(() => {
  const list = props.annotations.selectedAnnotations.value
  if (list.length > 0) return list.some((annotation) => isFilledShape(annotation))
  return props.annotations.activeTool.value === 'ellipse' || props.annotations.activeTool.value === 'rectangle'
})

/** Stroke width/style/sloppiness are rough.js sketch controls — not meaningful for plain text. */
const showShapeStyleControls = computed(() => {
  const list = props.annotations.selectedAnnotations.value
  if (list.length > 0) return list.some((annotation) => annotation.type !== 'text')
  return props.annotations.activeTool.value !== 'text'
})

const showFontSizeControl = computed(() => {
  const list = props.annotations.selectedAnnotations.value
  if (list.length > 0) return list.some((annotation) => annotation.type === 'text')
  return props.annotations.activeTool.value === 'text'
})

const strokeDash: Record<StrokeStyle, string> = {
  solid: '',
  dashed: '5 3',
  dotted: '1.5 3',
}

const sloppinessPath: Record<Sloppiness, string> = {
  architect: 'M2 8 L22 8',
  artist: 'M2 8 Q7 5 12 8 T22 8',
  cartoonist: 'M2 9 Q5 3 9 8 T15 4 T22 9',
}

const fillPreviewStyle: Record<FillStyle, Record<string, string>> = {
  none: {
    backgroundImage:
      'linear-gradient(45deg, transparent 48%, #d4d4d4 49%, #d4d4d4 51%, transparent 52%)',
  },
  hachure: {
    backgroundImage: 'repeating-linear-gradient(45deg, currentColor 0 1.5px, transparent 1.5px 6px)',
  },
  'cross-hatch': {
    backgroundImage:
      'repeating-linear-gradient(45deg, currentColor 0 1.5px, transparent 1.5px 6px), repeating-linear-gradient(-45deg, currentColor 0 1.5px, transparent 1.5px 6px)',
  },
  solid: {
    backgroundColor: 'currentColor',
  },
}
</script>

<template>
  <div class="absolute left-4 top-4 z-10 flex w-52 flex-col gap-3.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg">
    <div>
      <p class="mb-1.5 text-[11px] font-medium text-neutral-500">Stroke</p>
      <div class="flex items-center gap-1.5">
        <button
          v-for="color in STROKE_COLOR_OPTIONS"
          :key="color"
          type="button"
          class="h-6 w-6 rounded-md border transition-transform hover:scale-110"
          :class="current.strokeColor === color ? 'border-neutral-900 ring-2 ring-neutral-300' : 'border-neutral-200'"
          :style="{ backgroundColor: color }"
          :title="color"
          @click="annotations.setStyle({ strokeColor: color })"
        />
        <label class="ml-auto flex h-6 w-6 items-center justify-center rounded-md border border-neutral-200" title="Custom color">
          <input
            :value="current.strokeColor"
            type="color"
            class="h-5 w-5 cursor-pointer rounded bg-transparent p-0"
            @input="annotations.setStyle({ strokeColor: ($event.target as HTMLInputElement).value })"
          />
        </label>
      </div>
    </div>

    <div v-if="showFillControls">
      <p class="mb-1.5 text-[11px] font-medium text-neutral-500">Background</p>
      <div class="flex items-center gap-1.5">
        <button
          v-for="color in FILL_COLOR_OPTIONS"
          :key="color"
          type="button"
          class="h-6 w-6 rounded-md border bg-[length:8px_8px]"
          :class="[
            current.fillColor === color ? 'border-neutral-900 ring-2 ring-neutral-300' : 'border-neutral-200',
            color === 'transparent' ? 'bg-[conic-gradient(#e5e5e5_90deg,#fff_90deg_180deg,#e5e5e5_180deg_270deg,#fff_270deg)]' : '',
          ]"
          :style="color === 'transparent' ? {} : { backgroundColor: color }"
          :title="color"
          @click="annotations.setStyle({ fillColor: color })"
        />
      </div>
    </div>

    <div v-if="showFillControls">
      <p class="mb-1.5 text-[11px] font-medium text-neutral-500">Fill style</p>
      <div class="flex items-center gap-1.5">
        <button
          v-for="style in FILL_STYLE_OPTIONS"
          :key="style"
          type="button"
          class="h-6 w-8 rounded-md border text-neutral-700"
          :class="current.fillStyle === style ? 'border-neutral-900 ring-2 ring-neutral-300' : 'border-neutral-200'"
          :style="fillPreviewStyle[style]"
          :title="style"
          @click="annotations.setStyle({ fillStyle: style })"
        />
      </div>
    </div>

    <div v-if="showFontSizeControl">
      <p class="mb-1.5 text-[11px] font-medium text-neutral-500">Font size</p>
      <div class="flex items-center gap-1.5">
        <button
          v-for="size in FONT_SIZE_OPTIONS"
          :key="size"
          type="button"
          class="flex h-7 w-8 items-center justify-center rounded-md border font-semibold text-neutral-700"
          :class="current.fontSize === size ? 'border-neutral-900 bg-neutral-100' : 'border-neutral-200 hover:bg-neutral-50'"
          :style="{ fontSize: `${Math.min(size, 20)}px` }"
          :title="`${size}px`"
          @click="annotations.setStyle({ fontSize: size })"
        >
          A
        </button>
      </div>
    </div>

    <div v-if="showShapeStyleControls">
      <p class="mb-1.5 text-[11px] font-medium text-neutral-500">Stroke width</p>
      <div class="flex items-center gap-1.5">
        <button
          v-for="width in STROKE_WIDTH_OPTIONS"
          :key="width"
          type="button"
          class="flex h-7 w-8 items-center justify-center rounded-md border"
          :class="current.strokeWidth === width ? 'border-neutral-900 bg-neutral-100' : 'border-neutral-200 hover:bg-neutral-50'"
          @click="annotations.setStyle({ strokeWidth: width })"
        >
          <span class="rounded-full bg-neutral-800" :style="{ width: `${width}px`, height: `${width}px` }" />
        </button>
      </div>
    </div>

    <div v-if="showShapeStyleControls">
      <p class="mb-1.5 text-[11px] font-medium text-neutral-500">Stroke style</p>
      <div class="flex items-center gap-1.5">
        <button
          v-for="style in STROKE_STYLE_OPTIONS"
          :key="style"
          type="button"
          class="flex h-7 w-8 items-center justify-center rounded-md border"
          :class="current.strokeStyle === style ? 'border-neutral-900 bg-neutral-100' : 'border-neutral-200 hover:bg-neutral-50'"
          :title="style"
          @click="annotations.setStyle({ strokeStyle: style })"
        >
          <svg width="20" height="8" viewBox="0 0 20 8">
            <line x1="1" y1="4" x2="19" y2="4" stroke="#404040" stroke-width="2" :stroke-dasharray="strokeDash[style]" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>

    <div v-if="showShapeStyleControls">
      <p class="mb-1.5 text-[11px] font-medium text-neutral-500">Sloppiness</p>
      <div class="flex items-center gap-1.5">
        <button
          v-for="level in SLOPPINESS_OPTIONS"
          :key="level"
          type="button"
          class="flex h-7 w-8 items-center justify-center rounded-md border"
          :class="current.sloppiness === level ? 'border-neutral-900 bg-neutral-100' : 'border-neutral-200 hover:bg-neutral-50'"
          :title="level"
          @click="annotations.setStyle({ sloppiness: level })"
        >
          <svg width="24" height="12" viewBox="0 0 24 12">
            <path :d="sloppinessPath[level]" fill="none" stroke="#404040" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>
