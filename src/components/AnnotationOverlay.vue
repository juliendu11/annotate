<script setup lang="ts">
import type { Annotation } from '../types/annotations'
import EllipseAnnotationView from './annotations/EllipseAnnotation.vue'
import ArrowAnnotationView from './annotations/ArrowAnnotation.vue'
import TextAnnotationView from './annotations/TextAnnotation.vue'
import SelectionHandles from './annotations/SelectionHandles.vue'

defineProps<{
  annotations: Annotation[]
  selectedAnnotation: Annotation | null
  scale: number
  /** The text annotation currently being typed into, if any — its SVG rendering is skipped in favor of the live textarea overlay. */
  editingAnnotationId: string | null
}>()
</script>

<template>
  <g>
    <template v-for="annotation in annotations" :key="annotation.id">
      <EllipseAnnotationView v-if="annotation.type === 'ellipse'" :annotation="annotation" />
      <ArrowAnnotationView v-else-if="annotation.type === 'arrow'" :annotation="annotation" />
      <TextAnnotationView v-else-if="annotation.id !== editingAnnotationId" :annotation="annotation" />
    </template>
    <SelectionHandles v-if="selectedAnnotation" :annotation="selectedAnnotation" :scale="scale" />
  </g>
</template>
