import rough from 'roughjs'
import type { Options, PathInfo, Drawable } from 'roughjs/bin/core'
import type { EllipseAnnotation, ArrowAnnotation, Sloppiness, StrokeStyle } from '../types/annotations'

/**
 * A single shared generator produces the SVG preview's path data.
 * roughjs's sketch output is a pure function of its input options + seed
 * (see node_modules/roughjs/bin/math.js — the RNG is seeded solely from
 * `options.seed`, no external entropy), so as long as the canvas export
 * builds options the same way (buildStrokeOptions/buildEllipseOptions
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

export function buildEllipseOptions(annotation: EllipseAnnotation): Options {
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

export function drawableToPaths(drawable: Drawable): PathInfo[] {
  return roughGenerator.toPaths(drawable)
}
