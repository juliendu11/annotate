<script setup lang="ts">
import { computed } from 'vue'
import type { TextAnnotation } from '../../types/annotations'
import { getTextLines, TEXT_LINE_HEIGHT_RATIO, TEXT_BASELINE_RATIO, TEXT_FONT_FAMILY } from '../../utils/textLayout'

const props = defineProps<{ annotation: TextAnnotation }>()

const lines = computed(() => getTextLines(props.annotation.text))
const baselineY = computed(() => props.annotation.y + props.annotation.fontSize * TEXT_BASELINE_RATIO)
const lineHeight = computed(() => props.annotation.fontSize * TEXT_LINE_HEIGHT_RATIO)
</script>

<template>
  <text
    :x="annotation.x"
    :y="baselineY"
    :font-size="annotation.fontSize"
    :font-family="TEXT_FONT_FAMILY"
    :fill="annotation.strokeColor"
    style="white-space: pre"
  >
    <tspan v-for="(line, index) in lines" :key="index" :x="annotation.x" :dy="index === 0 ? 0 : lineHeight">{{ line }}</tspan>
  </text>
</template>
