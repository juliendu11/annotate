<script setup lang="ts">
import { computed } from 'vue'
import type { ArrowAnnotation } from '../../types/annotations'
import { computeArrowHeadPoints } from '../../utils/geometry'
import { roughGenerator, buildStrokeOptions, drawableToPaths } from '../../utils/rough'

const props = defineProps<{ annotation: ArrowAnnotation }>()

/**
 * Shaft + head are two separate rough.js drawables sharing the same
 * seed/options, sketched as hand-drawn strokes (an open two-segment "v",
 * not a filled triangle) to match Excalidraw's default arrowhead look.
 */
const paths = computed(() => {
  const a = props.annotation
  const options = buildStrokeOptions(a)

  const shaft = roughGenerator.line(a.startX, a.startY, a.endX, a.endY, options)
  const [barb1, tip, barb2] = computeArrowHeadPoints(a)
  const head = roughGenerator.linearPath(
    [
      [barb1.x, barb1.y],
      [tip.x, tip.y],
      [barb2.x, barb2.y],
    ],
    options,
  )

  return [...drawableToPaths(shaft), ...drawableToPaths(head)]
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
      fill="none"
    />
  </g>
</template>
