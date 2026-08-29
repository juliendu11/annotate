<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import type { ImageDocument } from '../types/image'
import type { Annotation, ArrowAnnotation, EllipseAnnotation, RectangleAnnotation, TextAnnotation } from '../types/annotations'
import { MIN_FONT_SIZE } from '../types/annotations'
import type { useAnnotations } from '../composables/useAnnotations'
import type { useZoom } from '../composables/useZoom'
import AnnotationOverlay from './AnnotationOverlay.vue'
import PropertiesPanel from './PropertiesPanel.vue'
import GroupsPanel from './GroupsPanel.vue'
import { getPointRelativeToElement, screenToImageCoordinates, type Point } from '../utils/coordinates'
import {
  normalizeRect,
  clampPointToBounds,
  clampRectPosition,
  getAnnotationBounds,
  getBoundingRect,
  getEllipseHandlePoints,
  resizeRectByHandle,
  computeResizeScale,
  positionRectForHandle,
  rectsIntersect,
  isEllipseDegenerate,
  isRectangleDegenerate,
  isArrowDegenerate,
  isTextDegenerate,
  type Rect,
  type EllipseHandlePosition,
} from '../utils/geometry'
import { hitTestAnnotations } from '../utils/hitTesting'
import { measureTextSize, TEXT_LINE_HEIGHT_RATIO, TEXT_FONT_FAMILY } from '../utils/textLayout'

const props = defineProps<{
  image: ImageDocument
  annotations: ReturnType<typeof useAnnotations>
  zoom: ReturnType<typeof useZoom>
}>()

/** Fixed screen-pixel tolerances, converted to image-space via /scale so hit testing feels equally forgiving at any zoom. */
const HIT_TOLERANCE_SCREEN_PX = 8
const HANDLE_TOLERANCE_SCREEN_PX = 10

const containerRef = ref<HTMLDivElement | null>(null)
const svgRef = ref<SVGSVGElement | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
let resizeObserver: ResizeObserver | null = null

/** Id of the text annotation currently being typed into, if any — drives the live textarea overlay below and hides that annotation's SVG rendering. */
const editingTextId = ref<string | null>(null)

const editingAnnotation = computed<TextAnnotation | null>(() => {
  const id = editingTextId.value
  if (!id) return null
  const found = props.annotations.annotations.value.find((annotation) => annotation.id === id)
  return found?.type === 'text' ? found : null
})

/** Screen-space (CSS px, relative to the image box) position/size for the live textarea, kept in lockstep with the SVG preview's font metrics. */
const textareaStyle = computed(() => {
  const annotation = editingAnnotation.value
  if (!annotation) return {}
  const scale = props.zoom.scale.value
  return {
    left: `${annotation.x * scale}px`,
    top: `${annotation.y * scale}px`,
    width: `${Math.max(annotation.width, annotation.fontSize) * scale}px`,
    height: `${annotation.height * scale}px`,
    fontSize: `${annotation.fontSize * scale}px`,
    lineHeight: String(TEXT_LINE_HEIGHT_RATIO),
    fontFamily: TEXT_FONT_FAMILY,
    color: annotation.strokeColor,
  }
})

const displayWidth = computed(() => props.image.naturalWidth * props.zoom.scale.value)
const displayHeight = computed(() => props.image.naturalHeight * props.zoom.scale.value)

/** Shown while drawing (a tool other than select is active) or while anything is selected — same trigger Excalidraw uses for its panel. */
const showPropertiesPanel = computed(
  () => props.annotations.activeTool.value !== 'select' || props.annotations.selectedAnnotations.value.length > 0,
)

/** Rubber-band rectangle (image space) while marquee-selecting, or null. */
const marqueeRect = ref<Rect | null>(null)

function measureContainer(): void {
  const el = containerRef.value
  if (!el) return
  props.zoom.setFitScale(props.image.naturalWidth, props.image.naturalHeight, el.clientWidth, el.clientHeight)
}

onMounted(() => {
  measureContainer()
  if (containerRef.value) {
    resizeObserver = new ResizeObserver(() => measureContainer())
    resizeObserver.observe(containerRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  stopWindowListeners()
})

watch(
  () => props.image,
  () => measureContainer(),
)

type TextHandlePosition = 'nw' | 'ne' | 'sw' | 'se'

type Interaction =
  | { kind: 'draw-ellipse'; id: string; startPoint: Point }
  | { kind: 'draw-rectangle'; id: string; startPoint: Point }
  | { kind: 'draw-arrow'; id: string; startPoint: Point }
  | { kind: 'move'; startPoint: Point; originals: Annotation[] }
  | { kind: 'marquee'; startPoint: Point; additive: boolean }
  | { kind: 'resize-ellipse'; id: string; handle: EllipseHandlePosition; original: EllipseAnnotation | RectangleAnnotation }
  | { kind: 'resize-arrow'; id: string; handle: 'start' | 'end'; original: ArrowAnnotation }
  | { kind: 'resize-text'; id: string; handle: TextHandlePosition; original: TextAnnotation }

let interaction: Interaction | null = null

function toImagePoint(event: PointerEvent | MouseEvent): Point | null {
  const svg = svgRef.value
  if (!svg) return null
  const screenPoint = getPointRelativeToElement(event, svg)
  return screenToImageCoordinates(screenPoint.x, screenPoint.y, props.zoom.scale.value)
}

function beginTextEdit(id: string): void {
  props.annotations.beginTransaction()
  props.annotations.selectAnnotation(id)
  editingTextId.value = id
  void nextTick(() => {
    textareaRef.value?.focus()
    textareaRef.value?.select()
  })
}

/** Folds the in-progress text edit into one history entry, or discards it (and deletes the annotation) when left empty. */
function finishTextEditing(): void {
  const id = editingTextId.value
  if (id === null) return
  editingTextId.value = null

  const draft = props.annotations.annotations.value.find((annotation) => annotation.id === id)
  const empty = !draft || draft.type !== 'text' || isTextDegenerate(draft.text)

  if (empty) {
    props.annotations.cancelTransaction()
    if (props.annotations.annotations.value.some((annotation) => annotation.id === id)) {
      props.annotations.deleteAnnotation(id)
    } else {
      props.annotations.selectAnnotation(null)
    }
  } else {
    props.annotations.commitTransaction()
    props.annotations.activeTool.value = 'select'
    props.annotations.selectAnnotation(id)
  }
}

function onTextareaInput(event: Event): void {
  const id = editingTextId.value
  const annotation = editingAnnotation.value
  if (!id || !annotation) return
  const text = (event.target as HTMLTextAreaElement).value
  const size = measureTextSize(text, annotation.fontSize)
  props.annotations.updateDraft(id, { text, width: size.width, height: size.height })
}

function onDoubleClick(event: MouseEvent): void {
  if (props.annotations.activeTool.value !== 'select') return
  const imagePoint = toImagePoint(event)
  if (!imagePoint) return
  const hitTolerance = HIT_TOLERANCE_SCREEN_PX / props.zoom.scale.value
  const hit = hitTestAnnotations(imagePoint, props.annotations.annotations.value, hitTolerance)
  if (hit?.type === 'text') {
    beginTextEdit(hit.id)
  }
}

function findBoxHandleAtPoint(
  annotation: EllipseAnnotation | RectangleAnnotation,
  point: Point,
  tolerance: number,
): EllipseHandlePosition | null {
  const bounds = getAnnotationBounds(annotation)
  for (const handle of getEllipseHandlePoints(bounds)) {
    if (Math.hypot(point.x - handle.point.x, point.y - handle.point.y) <= tolerance) {
      return handle.position
    }
  }
  return null
}

function findArrowHandleAtPoint(annotation: ArrowAnnotation, point: Point, tolerance: number): 'start' | 'end' | null {
  if (Math.hypot(point.x - annotation.startX, point.y - annotation.startY) <= tolerance) return 'start'
  if (Math.hypot(point.x - annotation.endX, point.y - annotation.endY) <= tolerance) return 'end'
  return null
}

/** Only the four corners are draggable for text — see the comment on SelectionHandles.vue's textHandles. */
function findTextHandleAtPoint(annotation: TextAnnotation, point: Point, tolerance: number): TextHandlePosition | null {
  const bounds = getAnnotationBounds(annotation)
  for (const handle of getEllipseHandlePoints(bounds)) {
    if (handle.position !== 'nw' && handle.position !== 'ne' && handle.position !== 'sw' && handle.position !== 'se') continue
    if (Math.hypot(point.x - handle.point.x, point.y - handle.point.y) <= tolerance) {
      return handle.position
    }
  }
  return null
}

function onPointerDown(event: PointerEvent): void {
  /**
   * Without this, the browser's default mousedown action (moving focus off
   * the clicked element, since the svg itself isn't focusable) fires after
   * our handler and steals focus back from the textarea we just opened for
   * text editing below — which immediately blurs and discards it.
   */
  event.preventDefault()

  if (editingTextId.value !== null) {
    finishTextEditing()
  }

  const imagePoint = toImagePoint(event)
  if (!imagePoint) return

  const scale = props.zoom.scale.value
  const handleTolerance = HANDLE_TOLERANCE_SCREEN_PX / scale
  const hitTolerance = HIT_TOLERANCE_SCREEN_PX / scale
  const tool = props.annotations.activeTool.value

  if (tool === 'select') {
    // Resize handles only apply to a single selection.
    const selected = props.annotations.selectedAnnotation.value

    if (selected?.type === 'ellipse' || selected?.type === 'rectangle') {
      const handle = findBoxHandleAtPoint(selected, imagePoint, handleTolerance)
      if (handle) {
        props.annotations.beginTransaction()
        interaction = { kind: 'resize-ellipse', id: selected.id, handle, original: { ...selected } }
        startWindowListeners()
        return
      }
    } else if (selected?.type === 'arrow') {
      const handle = findArrowHandleAtPoint(selected, imagePoint, handleTolerance)
      if (handle) {
        props.annotations.beginTransaction()
        interaction = { kind: 'resize-arrow', id: selected.id, handle, original: { ...selected } }
        startWindowListeners()
        return
      }
    } else if (selected?.type === 'text') {
      const handle = findTextHandleAtPoint(selected, imagePoint, handleTolerance)
      if (handle) {
        props.annotations.beginTransaction()
        interaction = { kind: 'resize-text', id: selected.id, handle, original: { ...selected } }
        startWindowListeners()
        return
      }
    }

    const hit = hitTestAnnotations(imagePoint, props.annotations.annotations.value, hitTolerance)

    if (hit) {
      if (event.shiftKey) {
        // Shift+click toggles this annotation (and its group) in the selection without starting a move.
        props.annotations.toggleAnnotationSelection(hit.id)
        return
      }
      if (!props.annotations.isSelected(hit.id)) {
        props.annotations.selectAnnotation(hit.id)
      }
      const originals = props.annotations.selectedAnnotations.value.map((annotation) => ({ ...annotation }))
      props.annotations.beginTransaction()
      interaction = { kind: 'move', startPoint: imagePoint, originals }
      startWindowListeners()
      return
    }

    // Empty space: start a marquee. Shift keeps the current selection and adds to it.
    if (!event.shiftKey) props.annotations.selectAnnotation(null)
    marqueeRect.value = { x: imagePoint.x, y: imagePoint.y, width: 0, height: 0 }
    interaction = { kind: 'marquee', startPoint: imagePoint, additive: event.shiftKey }
    startWindowListeners()
    return
  }

  const clamped = clampPointToBounds(imagePoint, props.image.naturalWidth, props.image.naturalHeight)

  if (tool === 'ellipse') {
    const draft = props.annotations.createEllipse({ x: clamped.x, y: clamped.y, width: 0, height: 0 })
    props.annotations.beginTransaction()
    props.annotations.insertDraft(draft)
    interaction = { kind: 'draw-ellipse', id: draft.id, startPoint: clamped }
    startWindowListeners()
  } else if (tool === 'rectangle') {
    const draft = props.annotations.createRectangle({ x: clamped.x, y: clamped.y, width: 0, height: 0 })
    props.annotations.beginTransaction()
    props.annotations.insertDraft(draft)
    interaction = { kind: 'draw-rectangle', id: draft.id, startPoint: clamped }
    startWindowListeners()
  } else if (tool === 'arrow') {
    const draft = props.annotations.createArrow(clamped.x, clamped.y, clamped.x, clamped.y)
    props.annotations.beginTransaction()
    props.annotations.insertDraft(draft)
    interaction = { kind: 'draw-arrow', id: draft.id, startPoint: clamped }
    startWindowListeners()
  } else if (tool === 'text') {
    const draft = props.annotations.createText(clamped.x, clamped.y)
    props.annotations.beginTransaction()
    props.annotations.insertDraft(draft)
    editingTextId.value = draft.id
    void nextTick(() => textareaRef.value?.focus())
  }
}

function onWindowPointerMove(event: PointerEvent): void {
  const current = interaction
  if (!current) return
  const imagePoint = toImagePoint(event)
  if (!imagePoint) return

  const boundsWidth = props.image.naturalWidth
  const boundsHeight = props.image.naturalHeight
  const clamped = clampPointToBounds(imagePoint, boundsWidth, boundsHeight)

  switch (current.kind) {
    case 'draw-ellipse':
    case 'draw-rectangle': {
      const rect = normalizeRect(current.startPoint.x, current.startPoint.y, clamped.x, clamped.y, event.shiftKey)
      props.annotations.updateDraft(current.id, rect)
      break
    }
    case 'draw-arrow': {
      props.annotations.updateDraft(current.id, { endX: clamped.x, endY: clamped.y })
      break
    }
    case 'marquee': {
      marqueeRect.value = normalizeRect(current.startPoint.x, current.startPoint.y, clamped.x, clamped.y)
      break
    }
    case 'move': {
      const rawDeltaX = imagePoint.x - current.startPoint.x
      const rawDeltaY = imagePoint.y - current.startPoint.y

      // Clamp the whole selection's bounding box as one unit, so a group keeps
      // its internal spacing when dragged against an image edge.
      const groupBounds = getBoundingRect(current.originals.map((original) => getAnnotationBounds(original)))
      let deltaX = rawDeltaX
      let deltaY = rawDeltaY
      if (groupBounds) {
        const clampedPos = clampRectPosition(
          groupBounds.x + rawDeltaX,
          groupBounds.y + rawDeltaY,
          groupBounds.width,
          groupBounds.height,
          boundsWidth,
          boundsHeight,
        )
        deltaX = clampedPos.x - groupBounds.x
        deltaY = clampedPos.y - groupBounds.y
      }

      for (const original of current.originals) {
        if (original.type === 'arrow') {
          props.annotations.updateDraft(original.id, {
            startX: original.startX + deltaX,
            startY: original.startY + deltaY,
            endX: original.endX + deltaX,
            endY: original.endY + deltaY,
          })
        } else {
          props.annotations.updateDraft(original.id, { x: original.x + deltaX, y: original.y + deltaY })
        }
      }
      break
    }
    case 'resize-ellipse': {
      const rect = resizeRectByHandle(getAnnotationBounds(current.original), current.handle, clamped)
      props.annotations.updateDraft(current.id, rect)
      break
    }
    case 'resize-arrow': {
      props.annotations.updateDraft(
        current.id,
        current.handle === 'start' ? { startX: clamped.x, startY: clamped.y } : { endX: clamped.x, endY: clamped.y },
      )
      break
    }
    case 'resize-text': {
      const bounds = getAnnotationBounds(current.original)
      const scale = computeResizeScale(bounds, current.handle, clamped)
      const fontSize = Math.max(MIN_FONT_SIZE, current.original.fontSize * scale)
      const size = measureTextSize(current.original.text, fontSize)
      const position = positionRectForHandle(bounds, current.handle, size.width, size.height)
      props.annotations.updateDraft(current.id, { fontSize, width: size.width, height: size.height, x: position.x, y: position.y })
      break
    }
  }
}

function onWindowPointerUp(): void {
  const current = interaction
  interaction = null
  stopWindowListeners()
  if (!current) return

  if (current.kind === 'marquee') {
    const rect = marqueeRect.value
    marqueeRect.value = null
    if (rect && (rect.width > 2 || rect.height > 2)) {
      const hitIds = props.annotations.annotations.value
        .filter((annotation) => rectsIntersect(rect, getAnnotationBounds(annotation)))
        .map((annotation) => annotation.id)
      props.annotations.selectAnnotations(current.additive ? [...props.annotations.selectedIds.value, ...hitIds] : hitIds)
    }
    return
  }

  if (current.kind === 'draw-ellipse' || current.kind === 'draw-rectangle' || current.kind === 'draw-arrow') {
    const created = props.annotations.annotations.value.find((annotation) => annotation.id === current.id)
    const degenerate = created
      ? created.type === 'ellipse'
        ? isEllipseDegenerate(created)
        : created.type === 'rectangle'
          ? isRectangleDegenerate(created)
          : created.type === 'arrow' && isArrowDegenerate(created)
      : true

    if (degenerate) {
      props.annotations.cancelTransaction()
      props.annotations.selectAnnotation(null)
    } else {
      props.annotations.commitTransaction()
      props.annotations.activeTool.value = 'select'
      props.annotations.selectAnnotation(current.id)
    }
  } else {
    props.annotations.commitTransaction()
  }
}

function startWindowListeners(): void {
  window.addEventListener('pointermove', onWindowPointerMove)
  window.addEventListener('pointerup', onWindowPointerUp)
}

function stopWindowListeners(): void {
  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
}
</script>

<template>
  <div class="relative flex flex-1 overflow-hidden">
    <PropertiesPanel v-if="showPropertiesPanel" :annotations="annotations" />
    <GroupsPanel v-if="annotations.groups.value.length > 0" :annotations="annotations" />
    <div ref="containerRef" class="relative flex flex-1 overflow-auto bg-neutral-100 p-6">
      <div
        class="relative m-auto shrink-0 shadow-lg ring-1 ring-black/5"
        :style="{ width: `${displayWidth}px`, height: `${displayHeight}px` }"
      >
        <img :src="image.objectUrl" alt="" class="block h-full w-full select-none" draggable="false" />
        <svg
          ref="svgRef"
          class="absolute inset-0 h-full w-full touch-none"
          :class="annotations.activeTool.value !== 'select' ? 'cursor-crosshair' : 'cursor-default'"
          :viewBox="`0 0 ${image.naturalWidth} ${image.naturalHeight}`"
          @pointerdown="onPointerDown"
          @dblclick="onDoubleClick"
        >
          <AnnotationOverlay
            :annotations="annotations.annotations.value"
            :selected-annotations="annotations.selectedAnnotations.value"
            :scale="zoom.scale.value"
            :editing-annotation-id="editingTextId"
          />
          <rect
            v-if="marqueeRect"
            :x="marqueeRect.x"
            :y="marqueeRect.y"
            :width="marqueeRect.width"
            :height="marqueeRect.height"
            fill="#3b82f6"
            fill-opacity="0.08"
            stroke="#3b82f6"
            :stroke-width="1 / zoom.scale.value"
            :stroke-dasharray="`${4 / zoom.scale.value} ${4 / zoom.scale.value}`"
            class="pointer-events-none"
          />
        </svg>
        <textarea
          v-if="editingAnnotation"
          ref="textareaRef"
          :value="editingAnnotation.text"
          class="absolute resize-none overflow-hidden border-0 bg-transparent p-0 outline-none"
          style="white-space: pre"
          :style="textareaStyle"
          @input="onTextareaInput"
          @blur="finishTextEditing"
          @keydown.esc="($event.target as HTMLTextAreaElement).blur()"
        />
      </div>
    </div>
  </div>
</template>
