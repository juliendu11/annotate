/**
 * All coordinates and dimensions are stored in the *original image's*
 * pixel space (naturalWidth x naturalHeight), never in CSS/screen pixels.
 * This guarantees exports at full resolution stay pixel-accurate regardless
 * of zoom or window size. See utils/coordinates.ts for the conversion layer.
 */

export type AnnotationType = 'ellipse' | 'rectangle' | 'arrow' | 'text'

export type StrokeStyle = 'solid' | 'dashed' | 'dotted'
export type FillStyle = 'hachure' | 'cross-hatch' | 'solid' | 'none'
/** Maps to roughjs "roughness": how far the hand-drawn line strays from the true geometry. */
export type Sloppiness = 'architect' | 'artist' | 'cartoonist'

export interface BaseAnnotation {
  id: string
  strokeColor: string
  /**
   * When set, this annotation belongs to a group: selecting any member
   * selects them all, and a move/style change applies to the whole group.
   * Purely an editor concern — it has no effect on how the shape is drawn
   * or exported.
   */
  groupId?: string
}

/**
 * Fields shared by the rough.js-rendered shapes (ellipse, arrow). Plain
 * text isn't sketched by rough.js, so it doesn't carry these.
 */
export interface ShapeAnnotation extends BaseAnnotation {
  /**
   * Stroke width in original-image pixels (not CSS pixels). A value of 4
   * means 4px wide at the image's native resolution, so it renders
   * identically thin/thick whether previewed at 25% zoom or exported at
   * 100%. The overlay compensates for the current zoom when rendering so
   * the on-screen appearance still looks consistent.
   */
  strokeWidth: number
  strokeStyle: StrokeStyle
  sloppiness: Sloppiness
  /**
   * Fixed random seed for the rough.js sketch renderer. Generated once at
   * creation and kept for the shape's lifetime so its hand-drawn wobble
   * stays visually stable across re-renders (drag/resize/zoom) instead of
   * re-shuffling on every redraw, and stays identical between the SVG
   * preview and the canvas export.
   */
  seed: number
}

export interface EllipseAnnotation extends ShapeAnnotation {
  type: 'ellipse'
  x: number
  y: number
  width: number
  height: number
  fillStyle: FillStyle
  fillColor: string
}

export interface RectangleAnnotation extends ShapeAnnotation {
  type: 'rectangle'
  x: number
  y: number
  width: number
  height: number
  fillStyle: FillStyle
  fillColor: string
}

export interface ArrowAnnotation extends ShapeAnnotation {
  type: 'arrow'
  startX: number
  startY: number
  endX: number
  endY: number
}

export interface TextAnnotation extends BaseAnnotation {
  type: 'text'
  /** Top-left of the text box, in original-image pixels. */
  x: number
  y: number
  /** Measured bounding box (utils/textLayout.ts), kept in sync with `text`/`fontSize` so selection/hit-testing/move all use the same rect. */
  width: number
  height: number
  text: string
  /** Font size in original-image pixels, same convention as strokeWidth above. */
  fontSize: number
}

export type Annotation = EllipseAnnotation | RectangleAnnotation | ArrowAnnotation | TextAnnotation

/** Ellipse + rectangle share the same box geometry and fill fields. */
export type FilledShapeAnnotation = EllipseAnnotation | RectangleAnnotation

export type ActiveTool = 'select' | 'ellipse' | 'rectangle' | 'arrow' | 'text'

export const DEFAULT_STROKE_COLOR = '#e03131'
export const DEFAULT_STROKE_WIDTH = 4
export const DEFAULT_STROKE_STYLE: StrokeStyle = 'solid'
export const DEFAULT_SLOPPINESS: Sloppiness = 'artist'
export const DEFAULT_FILL_STYLE: FillStyle = 'none'
export const DEFAULT_FILL_COLOR = '#ffc9c9'

export const DEFAULT_FONT_SIZE = 20
/** Floor for corner-handle resize, so dragging a text box down to nothing can't collapse or invert its fontSize. */
export const MIN_FONT_SIZE = 8

export const STROKE_WIDTH_OPTIONS = [2, 4, 8] as const
export const FONT_SIZE_OPTIONS = [16, 20, 28, 36] as const
export const STROKE_STYLE_OPTIONS: StrokeStyle[] = ['solid', 'dashed', 'dotted']
export const SLOPPINESS_OPTIONS: Sloppiness[] = ['architect', 'artist', 'cartoonist']
export const FILL_STYLE_OPTIONS: FillStyle[] = ['none', 'hachure', 'cross-hatch', 'solid']

/** Excalidraw-like default palette: a neutral/black plus five accent hues. */
export const STROKE_COLOR_OPTIONS = ['#1e1e1e', '#e03131', '#2f9e44', '#1971c2', '#f08c00', '#9c36b5'] as const

/** Transparent plus soft pastel fills, matching the accent hues above. */
export const FILL_COLOR_OPTIONS = ['transparent', '#ffc9c9', '#b2f2bb', '#a5d8ff', '#ffec99', '#eebefa'] as const
