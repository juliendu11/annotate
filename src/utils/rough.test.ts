import { describe, it, expect } from 'vitest'
import { sloppinessToRoughness, strokeStyleToDash } from './rough'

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
