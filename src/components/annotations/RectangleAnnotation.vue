<script setup lang="ts">
import { computed } from 'vue'
import type { RectangleAnnotation } from '../../types/annotations'
import { roughGenerator, buildFilledShapeOptions, drawableToPaths } from '../../utils/rough'

const props = defineProps<{ annotation: RectangleAnnotation }>()

/**
 * Rendered as rough.js <path> data (not a plain SVG <rect>) for the
 * hand-drawn Excalidraw-style sketch. The same seed + options are replayed
 * byte-for-byte by the canvas export (see utils/rough.ts / exportImage.ts),
 * so the exported PNG matches this preview exactly.
 */
const paths = computed(() => {
  const a = props.annotation
  const drawable = roughGenerator.rectangle(a.x, a.y, Math.max(a.width, 0), Math.max(a.height, 0), buildFilledShapeOptions(a))
  return drawableToPaths(drawable)
})
</script>

<template>
  <g>
    <path
      v-for="(path, index) in paths"
      :key="index"
      :d="path.d"
      :stroke="path.stroke"
      :stroke-width="path.strokeWidth"
      :stroke-dasharray="path.strokeDasharray"
      :fill="path.fill ?? 'none'"
      fill-rule="nonzero"
    />
  </g>
</template>
