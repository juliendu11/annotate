<script setup lang="ts">
import { computed } from 'vue'
import type { Annotation } from '../../types/annotations'
import { getAnnotationBounds, getEllipseHandlePoints } from '../../utils/geometry'

const props = defineProps<{ annotation: Annotation; scale: number }>()

/**
 * Handle/outline sizes are defined in screen pixels and divided by scale
 * so they render at a constant, comfortable size regardless of zoom —
 * without this a handle would shrink to a few image-pixels wide (and
 * become nearly unclickable) on a 4000px+ image viewed at "Fit".
 */
const HANDLE_SCREEN_RADIUS = 5
const OUTLINE_SCREEN_WIDTH = 1.5
const DASH_SCREEN_LENGTH = 4

const handleRadius = computed(() => HANDLE_SCREEN_RADIUS / props.scale)
const outlineWidth = computed(() => OUTLINE_SCREEN_WIDTH / props.scale)
const dashLength = computed(() => DASH_SCREEN_LENGTH / props.scale)

const bounds = computed(() => getAnnotationBounds(props.annotation))

const boxHandles = computed(() =>
  props.annotation.type === 'ellipse' || props.annotation.type === 'rectangle' ? getEllipseHandlePoints(bounds.value) : [],
)

/** Text only exposes corner handles: resizing scales fontSize uniformly, so an edge-midpoint handle (stretch one axis only) wouldn't mean anything. */
const textHandles = computed(() =>
  props.annotation.type === 'text'
    ? getEllipseHandlePoints(bounds.value).filter((handle) => ['nw', 'ne', 'sw', 'se'].includes(handle.position))
    : [],
)

const arrowHandles = computed(() => {
  const annotation = props.annotation
  if (annotation.type !== 'arrow') return []
  return [
    { position: 'start' as const, point: { x: annotation.startX, y: annotation.startY } },
    { position: 'end' as const, point: { x: annotation.endX, y: annotation.endY } },
  ]
})
</script>

<template>
  <g class="pointer-events-none">
    <rect
      v-if="annotation.type === 'ellipse' || annotation.type === 'rectangle' || annotation.type === 'text'"
      :x="bounds.x"
      :y="bounds.y"
      :width="bounds.width"
      :height="bounds.height"
      fill="none"
      stroke="#3b82f6"
      :stroke-width="outlineWidth"
      :stroke-dasharray="`${dashLength} ${dashLength}`"
    />
    <circle
      v-for="handle in boxHandles"
      :key="handle.position"
      :cx="handle.point.x"
      :cy="handle.point.y"
      :r="handleRadius"
      fill="white"
      stroke="#3b82f6"
      :stroke-width="outlineWidth"
    />
    <circle
      v-for="handle in textHandles"
      :key="handle.position"
      :cx="handle.point.x"
      :cy="handle.point.y"
      :r="handleRadius"
      fill="white"
      stroke="#3b82f6"
      :stroke-width="outlineWidth"
    />
    <circle
      v-for="handle in arrowHandles"
      :key="handle.position"
      :cx="handle.point.x"
      :cy="handle.point.y"
      :r="handleRadius"
      fill="white"
      stroke="#3b82f6"
      :stroke-width="outlineWidth"
    />
  </g>
</template>
