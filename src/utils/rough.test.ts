import { describe, it, expect } from 'vitest'
import { sloppinessToRoughness, strokeStyleToDash, drawableToPaths, roughGenerator, buildStrokeOptions } from './rough'
import type { ArrowAnnotation, EllipseAnnotation } from '../types/annotations'

describe('sloppinessToRoughness', () => {
  it('maps each preset to an increasing roughness magnitude', () => {
    const architect = sloppinessToRoughness('architect')
    const artist = sloppinessToRoughness('artist')
    const cartoonist = sloppinessToRoughness('cartoonist')

    expect(architect).toBeLessThan(artist)
    expect(artist).toBeLessThan(cartoonist)
    expect(architect).toBeGreaterThan(0)
  })
})

describe('strokeStyleToDash', () => {
  it('has no dash pattern for a solid stroke', () => {
    expect(strokeStyleToDash('solid', 4)).toBeUndefined()
  })

  it('scales dashed and dotted patterns with stroke width', () => {
    const dashedThin = strokeStyleToDash('dashed', 2)
    const dashedThick = strokeStyleToDash('dashed', 8)
    expect(dashedThin).toBeDefined()
    expect(dashedThick).toBeDefined()
    expect(dashedThick![0]).toBeGreaterThan(dashedThin![0])
  })

  it('uses a shorter dash for dotted than dashed at the same width', () => {
    const dotted = strokeStyleToDash('dotted', 4)!
    const dashed = strokeStyleToDash('dashed', 4)!
    expect(dotted[0]).toBeLessThan(dashed[0])
  })
})

describe('drawableToPaths stroke dash', () => {
  const baseShape = { strokeColor: '#000', strokeWidth: 4, sloppiness: 'artist', seed: 1 } as const

  it('carries a stroke-dasharray onto the outline path for a dashed stroke', () => {
    const arrow = { ...baseShape, strokeStyle: 'dashed' } as ArrowAnnotation
    const line = roughGenerator.line(0, 0, 100, 0, buildStrokeOptions(arrow))
    const paths = drawableToPaths(line)
    expect(paths.some((p) => p.strokeDasharray)).toBe(true)
  })

  it('leaves the outline path undashed for a solid stroke', () => {
    const arrow = { ...baseShape, strokeStyle: 'solid' } as ArrowAnnotation
    const line = roughGenerator.line(0, 0, 100, 0, buildStrokeOptions(arrow))
    expect(drawableToPaths(line).every((p) => p.strokeDasharray === undefined)).toBe(true)
  })

  it('does not dash the hachure fill paths of a filled ellipse', () => {
    const ellipse = {
      ...baseShape,
      strokeStyle: 'dashed',
      fillStyle: 'hachure',
      fillColor: '#f00',
    } as EllipseAnnotation
    const drawable = roughGenerator.ellipse(50, 50, 100, 80, {
      ...buildStrokeOptions(ellipse),
      fill: ellipse.fillColor,
      fillStyle: 'hachure',
    })
    const paths = drawableToPaths(drawable)
    const dashed = paths.filter((p) => p.strokeDasharray)
    // Only the single outline stroke path is dashed, not the fill sketch lines.
    expect(dashed).toHaveLength(1)
  })
})
