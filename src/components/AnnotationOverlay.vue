<script setup lang="ts">
import { computed } from 'vue'
import type { Annotation } from '../types/annotations'
import { getAnnotationBounds, getBoundingRect } from '../utils/geometry'
import EllipseAnnotationView from './annotations/EllipseAnnotation.vue'
import RectangleAnnotationView from './annotations/RectangleAnnotation.vue'
import ArrowAnnotationView from './annotations/ArrowAnnotation.vue'
import TextAnnotationView from './annotations/TextAnnotation.vue'
import SelectionHandles from './annotations/SelectionHandles.vue'

const props = defineProps<{
  annotations: Annotation[]
  selectedAnnotations: Annotation[]
  scale: number
  /** The text annotation currently being typed into, if any — its SVG rendering is skipped in favor of the live textarea overlay. */
  editingAnnotationId: string | null
}>()

/** Per-annotation dashed outlines shown only for a multi-selection (a single selection gets the full resize handles instead). */
const multiOutlines = computed(() =>
  props.selectedAnnotations.length > 1
    ? props.selectedAnnotations.map((annotation) => ({ id: annotation.id, ...getAnnotationBounds(annotation) }))
    : [],
)

const groupBounds = computed(() =>
  props.selectedAnnotations.length > 1
    ? getBoundingRect(props.selectedAnnotations.map((annotation) => getAnnotationBounds(annotation)))
    : null,
)

const outlineWidth = computed(() => 1.5 / props.scale)
const dashLength = computed(() => 4 / props.scale)
</script>

<template>
  <g>
    <template v-for="annotation in annotations" :key="annotation.id">
      <EllipseAnnotationView v-if="annotation.type === 'ellipse'" :annotation="annotation" />
      <RectangleAnnotationView v-else-if="annotation.type === 'rectangle'" :annotation="annotation" />
      <ArrowAnnotationView v-else-if="annotation.type === 'arrow'" :annotation="annotation" />
      <TextAnnotationView v-else-if="annotation.type === 'text' && annotation.id !== editingAnnotationId" :annotation="annotation" />
    </template>

    <template v-if="multiOutlines.length">
      <rect
        v-if="groupBounds"
        :x="groupBounds.x"
        :y="groupBounds.y"
        :width="groupBounds.width"
        :height="groupBounds.height"
        fill="none"
        stroke="#3b82f6"
        :stroke-width="outlineWidth"
        class="pointer-events-none"
      />
      <rect
        v-for="outline in multiOutlines"
        :key="outline.id"
        :x="outline.x"
        :y="outline.y"
        :width="outline.width"
        :height="outline.height"
        fill="none"
        stroke="#3b82f6"
        :stroke-width="outlineWidth"
        :stroke-dasharray="`${dashLength} ${dashLength}`"
        class="pointer-events-none"
      />
    </template>
    <SelectionHandles v-else-if="selectedAnnotations.length === 1" :annotation="selectedAnnotations[0]!" :scale="scale" />
  </g>
</template>
