import rough from 'roughjs'
import type { Options, Drawable } from 'roughjs/bin/core'
import type { EllipseAnnotation, ArrowAnnotation, FilledShapeAnnotation, Sloppiness, StrokeStyle } from '../types/annotations'

/**
 * A single shared generator produces the SVG preview's path data.
 * roughjs's sketch output is a pure function of its input options + seed
 * (see node_modules/roughjs/bin/math.js — the RNG is seeded solely from
 * `options.seed`, no external entropy), so as long as the canvas export
 * builds options the same way (buildStrokeOptions/buildFilledShapeOptions
 * below) with the same seed, it reproduces the exact same sketch —
 * whichever RoughCanvas/RoughGenerator instance draws it.
 */
export const roughGenerator = rough.generator()

/** roughness magnitude per sloppiness preset, matching Excalidraw's own Architect/Artist/Cartoonist values. */
export function sloppinessToRoughness(sloppiness: Sloppiness): number {
  switch (sloppiness) {
    case 'architect':
      return 0.4
    case 'artist':
      return 1
    case 'cartoonist':
      return 2.8
  }
}

/** Dash pattern in image-space pixels, scaled to strokeWidth so dashes stay proportionate at any resolution. */
export function strokeStyleToDash(strokeStyle: StrokeStyle, strokeWidth: number): number[] | undefined {
  switch (strokeStyle) {
    case 'solid':
      return undefined
    case 'dashed':
      return [strokeWidth * 3, strokeWidth * 2.5]
    case 'dotted':
      return [strokeWidth * 0.5, strokeWidth * 2.5]
  }
}

type StrokeSource = Pick<EllipseAnnotation | ArrowAnnotation, 'strokeColor' | 'strokeWidth' | 'strokeStyle' | 'sloppiness' | 'seed'>

/** Shared by the SVG preview and the canvas export so both draw from identical rough.js options. */
export function buildStrokeOptions(annotation: StrokeSource): Options {
  return {
    stroke: annotation.strokeColor,
    strokeWidth: annotation.strokeWidth,
    roughness: sloppinessToRoughness(annotation.sloppiness),
    seed: annotation.seed,
    strokeLineDash: strokeStyleToDash(annotation.strokeStyle, annotation.strokeWidth),
    preserveVertices: false,
  }
}

/** Stroke options plus rough.js fill settings — shared by the ellipse and rectangle preview/export. */
export function buildFilledShapeOptions(annotation: FilledShapeAnnotation): Options {
  const options = buildStrokeOptions(annotation)
  if (annotation.fillStyle === 'none') {
    return options
  }
  return {
    ...options,
    fill: annotation.fillColor,
    fillStyle: annotation.fillStyle,
    fillWeight: annotation.strokeWidth / 2,
  }
}

/**
 * A rough.js path plus the SVG dash pattern for the outline stroke. `toPaths()`
 * (unlike RoughSVG/RoughCanvas) does not carry `strokeLineDash` through, so the
 * SVG preview components have to re-apply it themselves — otherwise the stroke
 * style would only ever show up in the canvas export, never on screen.
 */
export interface RoughPath {
  d: string
  stroke: string
  strokeWidth: number
  fill?: string
  /** `stroke-dasharray` value, present only on the outline stroke path when the style is dashed/dotted. */
  strokeDasharray?: string
}

export function drawableToPaths(drawable: Drawable): RoughPath[] {
  const dash = drawable.options.strokeLineDash
  // `toPaths()` emits one entry per `drawable.sets` entry, in the same order —
  // only the 'path' set is the outline stroke (fillPath/fillSketch are the fill).
  return roughGenerator.toPaths(drawable).map((path, index) => {
    if (dash && dash.length && drawable.sets[index]?.type === 'path') {
      return { ...path, strokeDasharray: dash.join(' ') }
    }
    return path
  })
}
