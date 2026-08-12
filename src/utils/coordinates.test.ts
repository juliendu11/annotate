import { describe, it, expect } from 'vitest'
import { screenToImageCoordinates, imageToScreenCoordinates, computeFitScale } from './coordinates'

describe('screenToImageCoordinates', () => {
  it('maps a screen point to image space using the display scale', () => {
    // source = 4000x3000, display = 1000x750 -> scale = 0.25
    const scale = 1000 / 4000
    const result = screenToImageCoordinates(500, 375, scale)
    expect(result.x).toBeCloseTo(2000)
    expect(result.y).toBeCloseTo(1500)
  })
})

describe('imageToScreenCoordinates', () => {
  it('is the inverse of screenToImageCoordinates', () => {
    const scale = 1000 / 4000
    const result = imageToScreenCoordinates(2000, 1500, scale)
    expect(result.x).toBeCloseTo(500)
    expect(result.y).toBeCloseTo(375)
  })

  it('round-trips screen -> image -> screen for an arbitrary scale', () => {
    const scale = 0.3721
    const original = { x: 123.4, y: 56.7 }
    const image = screenToImageCoordinates(original.x, original.y, scale)
    const back = imageToScreenCoordinates(image.x, image.y, scale)
    expect(back.x).toBeCloseTo(original.x)
    expect(back.y).toBeCloseTo(original.y)
  })
})

describe('computeFitScale', () => {
  it('picks the limiting dimension to fit without distortion', () => {
    // a 4032x3024 landscape photo fit into a 1000x1000 square is width-limited
    const scale = computeFitScale(4032, 3024, 1000, 1000)
    expect(scale).toBeCloseTo(1000 / 4032)
  })

  it('is height-limited for a portrait image in a wide container', () => {
    const scale = computeFitScale(3024, 4032, 2000, 500)
    expect(scale).toBeCloseTo(500 / 4032)
  })
})
