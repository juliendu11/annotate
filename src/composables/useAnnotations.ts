import { computed, ref } from 'vue'
import { useHistory } from './useHistory'
import type {
  Annotation,
  ActiveTool,
  EllipseAnnotation,
  RectangleAnnotation,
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
  /** Ids of every currently selected annotation. Single-select is just a length-1 list. */
  const selectedIds = ref<string[]>([])
  /** User-chosen labels per groupId. Cosmetic only, kept out of undo history; groups without an entry fall back to "Group N". */
  const groupNames = ref<Record<string, string>>({})
  const activeTool = ref<ActiveTool>('select')

  const strokeColor = ref<string>(DEFAULT_STROKE_COLOR)
  const strokeWidth = ref<number>(DEFAULT_STROKE_WIDTH)
  const strokeStyle = ref<StrokeStyle>(DEFAULT_STROKE_STYLE)
  const sloppiness = ref<Sloppiness>(DEFAULT_SLOPPINESS)
  const fillStyle = ref<FillStyle>(DEFAULT_FILL_STYLE)
  const fillColor = ref<string>(DEFAULT_FILL_COLOR)
  const fontSize = ref<number>(DEFAULT_FONT_SIZE)

  const annotations = computed<Annotation[]>(() => history.present.value)
  const selectedAnnotations = computed<Annotation[]>(() =>
    annotations.value.filter((annotation) => selectedIds.value.includes(annotation.id)),
  )
  /** The selection when — and only when — exactly one annotation is selected. Drives the single-shape resize handles / properties. */
  const selectedAnnotation = computed<Annotation | null>(() =>
    selectedAnnotations.value.length === 1 ? selectedAnnotations.value[0]! : null,
  )
  const canGroup = computed<boolean>(() => {
    const list = selectedAnnotations.value
    if (list.length < 2) return false
    // Already one intact group? Nothing to do.
    const firstGroup = list[0]!.groupId
    return firstGroup === undefined || list.some((a) => a.groupId !== firstGroup)
  })
  const canUngroup = computed<boolean>(() => selectedAnnotations.value.some((a) => a.groupId !== undefined))

  /** Distinct groups present in the annotation list, in first-appearance order, with a display name and member count. */
  const groups = computed<Array<{ id: string; name: string; count: number }>>(() => {
    const counts = new Map<string, number>()
    for (const annotation of annotations.value) {
      if (annotation.groupId === undefined) continue
      counts.set(annotation.groupId, (counts.get(annotation.groupId) ?? 0) + 1)
    }
    return [...counts.entries()].map(([id, count], index) => ({
      id,
      count,
      name: groupNames.value[id]?.trim() || `Group ${index + 1}`,
    }))
  })

  let transactionSnapshot: Annotation[] | null = null

  /** Widen a set of ids so that picking any grouped annotation pulls in the rest of its group. */
  function expandGroups(ids: string[]): string[] {
    const idSet = new Set(ids)
    const groupIds = new Set<string>()
    for (const annotation of annotations.value) {
      if (annotation.groupId !== undefined && idSet.has(annotation.id)) groupIds.add(annotation.groupId)
    }
    if (groupIds.size === 0) return [...idSet]
    for (const annotation of annotations.value) {
      if (annotation.groupId !== undefined && groupIds.has(annotation.groupId)) idSet.add(annotation.id)
    }
    return [...idSet]
  }

  function pruneSelection(): void {
    const existing = new Set(annotations.value.map((annotation) => annotation.id))
    selectedIds.value = selectedIds.value.filter((id) => existing.has(id))
  }

  /** Replace the selection with a single annotation (and its group), or clear it with null. */
  function selectAnnotation(id: string | null): void {
    selectedIds.value = id === null ? [] : expandGroups([id])
  }

  /** Replace the selection with exactly these annotations (each expanded to its group). */
  function selectAnnotations(ids: string[]): void {
    selectedIds.value = expandGroups([...new Set(ids)])
  }

  /** Add the annotation (and its group) to the selection, or remove it if already fully selected. */
  function toggleAnnotationSelection(id: string): void {
    const target = expandGroups([id])
    const current = new Set(selectedIds.value)
    const fullySelected = target.every((t) => current.has(t))
    if (fullySelected) {
      for (const t of target) current.delete(t)
    } else {
      for (const t of target) current.add(t)
    }
    selectedIds.value = [...current]
  }

  function selectAll(): void {
    selectedIds.value = annotations.value.map((annotation) => annotation.id)
  }

  function isSelected(id: string): boolean {
    return selectedIds.value.includes(id)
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

  function createRectangle(rect: Rect): RectangleAnnotation {
    return {
      id: generateId(),
      type: 'rectangle',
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
   * Updates the drawing defaults (for the next new shape) and live-patches
   * every currently selected annotation too — matching Excalidraw's
   * properties panel, which edits the selection when one exists and
   * otherwise just sets what the next shape will look like.
   */
  function setStyle(patch: StylePatch): void {
    if (patch.strokeColor !== undefined) strokeColor.value = patch.strokeColor
    if (patch.strokeWidth !== undefined) strokeWidth.value = patch.strokeWidth
    if (patch.strokeStyle !== undefined) strokeStyle.value = patch.strokeStyle
    if (patch.sloppiness !== undefined) sloppiness.value = patch.sloppiness
    if (patch.fillStyle !== undefined) fillStyle.value = patch.fillStyle
    if (patch.fillColor !== undefined) fillColor.value = patch.fillColor
    if (patch.fontSize !== undefined) fontSize.value = patch.fontSize

    const ids = new Set(selectedIds.value)
    if (ids.size === 0) return

    history.push(
      history.present.value.map((annotation) => {
        if (!ids.has(annotation.id)) return annotation
        if (annotation.type === 'ellipse' || annotation.type === 'rectangle') {
          const { fontSize: _fontSize, ...shapePatch } = patch
          return { ...annotation, ...shapePatch }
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

  /** Bundle the selected annotations into a new group (needs at least two). One history entry. */
  function group(): void {
    if (!canGroup.value) return
    const ids = new Set(selectedIds.value)
    const groupId = generateId()
    history.push(history.present.value.map((annotation) => (ids.has(annotation.id) ? { ...annotation, groupId } : annotation)))
  }

  /** Drop the group membership of every selected annotation. One history entry. */
  function ungroup(): void {
    if (!canUngroup.value) return
    const ids = new Set(selectedIds.value)
    history.push(
      history.present.value.map((annotation) => {
        if (!ids.has(annotation.id) || annotation.groupId === undefined) return annotation
        const { groupId: _groupId, ...rest } = annotation
        return rest as Annotation
      }),
    )
  }

  /** Disband one group by id (used from the groups panel). One history entry. */
  function ungroupById(groupId: string): void {
    if (!annotations.value.some((annotation) => annotation.groupId === groupId)) return
    history.push(
      history.present.value.map((annotation) => {
        if (annotation.groupId !== groupId) return annotation
        const { groupId: _groupId, ...rest } = annotation
        return rest as Annotation
      }),
    )
  }

  /** Select every member of a group (and switch to the select tool). */
  function selectGroup(groupId: string): void {
    selectedIds.value = annotations.value.filter((annotation) => annotation.groupId === groupId).map((annotation) => annotation.id)
    if (selectedIds.value.length > 0) activeTool.value = 'select'
  }

  /** Rename a group. Blank clears the override, restoring the "Group N" default. */
  function setGroupName(groupId: string, name: string): void {
    const next = { ...groupNames.value }
    if (name.trim() === '') delete next[groupId]
    else next[groupId] = name
    groupNames.value = next
  }

  function deleteAnnotation(id: string): void {
    history.push(history.present.value.filter((annotation) => annotation.id !== id))
    if (selectedIds.value.includes(id)) {
      selectedIds.value = selectedIds.value.filter((selectedId) => selectedId !== id)
    }
  }

  function deleteSelected(): void {
    if (selectedIds.value.length === 0) return
    const ids = new Set(selectedIds.value)
    history.push(history.present.value.filter((annotation) => !ids.has(annotation.id)))
    selectedIds.value = []
  }

  /** Call once at pointerdown, before any live-preview mutation. */
  function beginTransaction(): void {
    transactionSnapshot = history.present.value
    history.present.value = cloneAnnotations(transactionSnapshot)
  }

  /** Adds a new annotation to the in-progress draft (used while drawing); does not touch history. */
  function insertDraft(annotation: Annotation): void {
    history.present.value.push(annotation)
    selectedIds.value = [annotation.id]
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
    pruneSelection()
  }

  function redo(): void {
    history.redo()
    pruneSelection()
  }

  function reset(): void {
    history.reset([])
    selectedIds.value = []
    groupNames.value = {}
    transactionSnapshot = null
  }

  return {
    annotations,
    selectedIds,
    selectedAnnotation,
    selectedAnnotations,
    canGroup,
    canUngroup,
    groups,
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
    selectAnnotations,
    toggleAnnotationSelection,
    selectAll,
    isSelected,
    createEllipse,
    createRectangle,
    createArrow,
    createText,
    setStyle,
    group,
    ungroup,
    ungroupById,
    selectGroup,
    setGroupName,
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
