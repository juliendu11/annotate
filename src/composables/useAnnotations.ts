import { computed, ref } from 'vue'
import { useHistory } from './useHistory'
import type {
  Annotation,
  ActiveTool,
  EllipseAnnotation,
  ArrowAnnotation,
  TextAnnotation,
  StrokeStyle,
  Sloppiness,
  FillStyle,
} from '../types/annotations'
import {
  DEFAULT_STROKE_COLOR,
  DEFAULT_STROKE_WIDTH,
  DEFAULT_STROKE_STYLE,
  DEFAULT_SLOPPINESS,
  DEFAULT_FILL_STYLE,
  DEFAULT_FILL_COLOR,
  DEFAULT_FONT_SIZE,
} from '../types/annotations'
import type { Rect } from '../utils/geometry'
import { measureTextSize } from '../utils/textLayout'

function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `ann_${Date.now()}_${Math.random().toString(36).slice(2)}`
}

/** roughjs seeds a plain LCG from this number with no external entropy (0 is falsy and would fall back to Math.random), so must stay >= 1. */
function generateSeed(): number {
  return Math.floor(Math.random() * (2 ** 31 - 1)) + 1
}

function cloneAnnotations(annotations: Annotation[]): Annotation[] {
  return annotations.map((annotation) => ({ ...annotation }))
}

/** Style fields a user can change from the properties panel, either as the default for new shapes or live on the current selection. */
export interface StylePatch {
  strokeColor?: string
  strokeWidth?: number
  strokeStyle?: StrokeStyle
  sloppiness?: Sloppiness
  fillStyle?: FillStyle
  fillColor?: string
  fontSize?: number
}

/**
 * Owns the annotation list, selection, active tool, drawing defaults, and
 * undo/redo. Drag/resize interactions use begin/commit/cancelTransaction
 * so a whole pointerdown-to-pointerup gesture collapses into a single
 * history entry instead of one per pointermove (see spec section 30).
 */
export function useAnnotations() {
  const history = useHistory<Annotation[]>([])
  const selectedAnnotationId = ref<string | null>(null)
  const activeTool = ref<ActiveTool>('select')

  const strokeColor = ref<string>(DEFAULT_STROKE_COLOR)
  const strokeWidth = ref<number>(DEFAULT_STROKE_WIDTH)
  const strokeStyle = ref<StrokeStyle>(DEFAULT_STROKE_STYLE)
  const sloppiness = ref<Sloppiness>(DEFAULT_SLOPPINESS)
  const fillStyle = ref<FillStyle>(DEFAULT_FILL_STYLE)
  const fillColor = ref<string>(DEFAULT_FILL_COLOR)
  const fontSize = ref<number>(DEFAULT_FONT_SIZE)

  const annotations = computed<Annotation[]>(() => history.present.value)
  const selectedAnnotation = computed<Annotation | null>(
    () => annotations.value.find((annotation) => annotation.id === selectedAnnotationId.value) ?? null,
  )

  let transactionSnapshot: Annotation[] | null = null

  function selectAnnotation(id: string | null): void {
    selectedAnnotationId.value = id
  }

  function createEllipse(rect: Rect): EllipseAnnotation {
    return {
      id: generateId(),
      type: 'ellipse',
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      strokeColor: strokeColor.value,
      strokeWidth: strokeWidth.value,
      strokeStyle: strokeStyle.value,
      sloppiness: sloppiness.value,
      fillStyle: fillStyle.value,
      fillColor: fillColor.value,
      seed: generateSeed(),
    }
  }

  function createArrow(startX: number, startY: number, endX: number, endY: number): ArrowAnnotation {
    return {
      id: generateId(),
      type: 'arrow',
      startX,
      startY,
      endX,
      endY,
      strokeColor: strokeColor.value,
      strokeWidth: strokeWidth.value,
      strokeStyle: strokeStyle.value,
      sloppiness: sloppiness.value,
      seed: generateSeed(),
    }
  }

  function createText(x: number, y: number): TextAnnotation {
    const size = measureTextSize('', fontSize.value)
    return {
      id: generateId(),
      type: 'text',
      x,
      y,
      width: size.width,
      height: size.height,
      text: '',
      fontSize: fontSize.value,
      strokeColor: strokeColor.value,
    }
  }

  /**
   * Updates the drawing defaults (for the next new shape) and, when a
   * shape is currently selected, live-patches it too — matching
   * Excalidraw's properties panel, which edits the selection when one
   * exists and otherwise just sets what the next shape will look like.
   */
  function setStyle(patch: StylePatch): void {
    if (patch.strokeColor !== undefined) strokeColor.value = patch.strokeColor
    if (patch.strokeWidth !== undefined) strokeWidth.value = patch.strokeWidth
    if (patch.strokeStyle !== undefined) strokeStyle.value = patch.strokeStyle
    if (patch.sloppiness !== undefined) sloppiness.value = patch.sloppiness
    if (patch.fillStyle !== undefined) fillStyle.value = patch.fillStyle
    if (patch.fillColor !== undefined) fillColor.value = patch.fillColor
    if (patch.fontSize !== undefined) fontSize.value = patch.fontSize

    const id = selectedAnnotationId.value
    if (!id) return

    history.push(
      history.present.value.map((annotation) => {
        if (annotation.id !== id) return annotation
        if (annotation.type === 'ellipse') {
          const { fontSize: _fontSize, ...ellipsePatch } = patch
          return { ...annotation, ...ellipsePatch }
        }
        if (annotation.type === 'arrow') {
          const { fillStyle: _fillStyle, fillColor: _fillColor, fontSize: _fontSize, ...arrowPatch } = patch
          return { ...annotation, ...arrowPatch }
        }
        const textPatch: Partial<TextAnnotation> = {}
        if (patch.strokeColor !== undefined) textPatch.strokeColor = patch.strokeColor
        if (patch.fontSize !== undefined) {
          textPatch.fontSize = patch.fontSize
          const size = measureTextSize(annotation.text, patch.fontSize)
          textPatch.width = size.width
          textPatch.height = size.height
        }
        return { ...annotation, ...textPatch }
      }),
    )
  }

  function deleteAnnotation(id: string): void {
    history.push(history.present.value.filter((annotation) => annotation.id !== id))
    if (selectedAnnotationId.value === id) {
      selectedAnnotationId.value = null
    }
  }

  function deleteSelected(): void {
    if (selectedAnnotationId.value) {
      deleteAnnotation(selectedAnnotationId.value)
    }
  }

  /** Call once at pointerdown, before any live-preview mutation. */
  function beginTransaction(): void {
    transactionSnapshot = history.present.value
    history.present.value = cloneAnnotations(transactionSnapshot)
  }

  /** Adds a new annotation to the in-progress draft (used while drawing); does not touch history. */
  function insertDraft(annotation: Annotation): void {
    history.present.value.push(annotation)
    selectedAnnotationId.value = annotation.id
  }

  /** Mutate the in-progress draft for live preview; does not touch history. */
  function updateDraft(id: string, patch: Partial<Annotation>): void {
    const draft = history.present.value
    const index = draft.findIndex((annotation) => annotation.id === id)
    if (index === -1) return
    const current = draft[index]
    if (!current) return
    draft[index] = { ...current, ...patch } as Annotation
  }

  /** Call once at pointerup: folds the whole gesture into one history entry. */
  function commitTransaction(): void {
    if (transactionSnapshot === null) return
    history.past.value.push(transactionSnapshot)
    history.future.value = []
    transactionSnapshot = null
  }

  /** Reverts an in-progress transaction without creating a history entry. */
  function cancelTransaction(): void {
    if (transactionSnapshot === null) return
    history.present.value = transactionSnapshot
    transactionSnapshot = null
  }

  function undo(): void {
    history.undo()
    if (selectedAnnotationId.value && !annotations.value.some((a) => a.id === selectedAnnotationId.value)) {
      selectedAnnotationId.value = null
    }
  }

  function redo(): void {
    history.redo()
    if (selectedAnnotationId.value && !annotations.value.some((a) => a.id === selectedAnnotationId.value)) {
      selectedAnnotationId.value = null
    }
  }

  function reset(): void {
    history.reset([])
    selectedAnnotationId.value = null
    transactionSnapshot = null
  }

  return {
    annotations,
    selectedAnnotationId,
    selectedAnnotation,
    activeTool,
    strokeColor,
    strokeWidth,
    strokeStyle,
    sloppiness,
    fillStyle,
    fillColor,
    fontSize,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    selectAnnotation,
    createEllipse,
    createArrow,
    createText,
    setStyle,
    deleteAnnotation,
    deleteSelected,
    beginTransaction,
    insertDraft,
    updateDraft,
    commitTransaction,
    cancelTransaction,
    undo,
    redo,
    reset,
  }
}
