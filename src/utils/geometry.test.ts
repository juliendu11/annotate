import { describe, it, expect } from 'vitest'
import {
  distanceToSegment,
  normalizeRect,
  resizeRectByHandle,
  computeResizeScale,
  positionRectForHandle,
  clampRectPosition,
  isEllipseDegenerate,
  isRectangleDegenerate,
  isArrowDegenerate,
  isTextDegenerate,
  isPointInsideEllipse,
  isPointInsideRect,
  rectsIntersect,
  getBoundingRect,
} from './geometry'

describe('distanceToSegment', () => {
  it('computes the perpendicular distance to a horizontal segment', () => {
    expect(distanceToSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5)
  })

  it('is zero for a point on the segment', () => {
    expect(distanceToSegment({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(0)
  })

  it('clamps to the nearest endpoint beyond the segment', () => {
    expect(distanceToSegment({ x: -5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5)
  })
})

describe('normalizeRect', () => {
  it('normalizes an ellipse dragged from bottom-right to top-left', () => {
    expect(normalizeRect(100, 100, 20, 30)).toEqual({ x: 20, y: 30, width: 80, height: 70 })
  })

  it('leaves a top-left-to-bottom-right drag unchanged', () => {
    expect(normalizeRect(10, 10, 60, 40)).toEqual({ x: 10, y: 10, width: 50, height: 30 })
  })

  it('constrains to a perfect square when requested (Shift)', () => {
    const rect = normalizeRect(0, 0, 100, 40, true)
    expect(rect.width).toBe(rect.height)
    expect(rect.width).toBe(100)
  })
})

describe('resizeRectByHandle', () => {
  it('resizes from the se handle, anchored at the opposite corner', () => {
    const rect = resizeRectByHandle({ x: 0, y: 0, width: 100, height: 100 }, 'se', { x: 150, y: 120 })
    expect(rect).toEqual({ x: 0, y: 0, width: 150, height: 120 })
  })

  it('flips the rect when the nw handle is dragged past the opposite corner', () => {
    const rect = resizeRectByHandle({ x: 50, y: 50, width: 100, height: 100 }, 'nw', { x: 200, y: 200 })
    expect(rect).toEqual({ x: 150, y: 150, width: 50, height: 50 })
  })
})

describe('computeResizeScale', () => {
  it('is 1 when the handle is dropped back on its starting point', () => {
    const scale = computeResizeScale({ x: 0, y: 0, width: 100, height: 50 }, 'se', { x: 100, y: 50 })
    expect(scale).toBeCloseTo(1)
  })

  it('picks the larger of the width/height ratio when dragging enlarges the box', () => {
    // width doubles (ratio 2), height only grows by 1.5x -- the larger ratio wins.
    const scale = computeResizeScale({ x: 0, y: 0, width: 100, height: 100 }, 'se', { x: 200, y: 150 })
    expect(scale).toBeCloseTo(2)
  })

  it('is less than 1 when the handle is dragged inward, shrinking the box', () => {
    const scale = computeResizeScale({ x: 0, y: 0, width: 100, height: 100 }, 'se', { x: 50, y: 50 })
    expect(scale).toBeCloseTo(0.5)
  })
})

describe('positionRectForHandle', () => {
  const original = { x: 20, y: 30, width: 100, height: 40 }

  it('keeps the opposite (top-left) corner fixed when dragging se', () => {
    expect(positionRectForHandle(original, 'se', 200, 80)).toEqual({ x: 20, y: 30 })
  })

  it('keeps the opposite (bottom-right) corner fixed when dragging nw', () => {
    expect(positionRectForHandle(original, 'nw', 200, 80)).toEqual({ x: -80, y: -10 })
  })

  it('keeps the bottom-left corner fixed when dragging ne', () => {
    expect(positionRectForHandle(original, 'ne', 200, 80)).toEqual({ x: 20, y: -10 })
  })

  it('keeps the top-right corner fixed when dragging sw', () => {
    expect(positionRectForHandle(original, 'sw', 200, 80)).toEqual({ x: -80, y: 30 })
  })
})

describe('clampRectPosition', () => {
  it('prevents a small annotation from being dragged fully off the image', () => {
    expect(clampRectPosition(-50, -50, 40, 40, 200, 200)).toEqual({ x: 0, y: 0 })
    expect(clampRectPosition(190, 190, 40, 40, 200, 200)).toEqual({ x: 160, y: 160 })
  })

  it('keeps an annotation larger than the image within the clamp range', () => {
    expect(clampRectPosition(-1000, -1000, 300, 300, 200, 200)).toEqual({ x: -100, y: -100 })
  })
})

describe('isPointInsideEllipse', () => {
  const ellipse = { x: 0, y: 0, width: 100, height: 60 }

  it('is true for the center', () => {
    expect(isPointInsideEllipse({ x: 50, y: 30 }, ellipse)).toBe(true)
  })

  it('is true for a point exactly on the contour', () => {
    expect(isPointInsideEllipse({ x: 100, y: 30 }, ellipse)).toBe(true)
  })

  it('is false for a point outside the bounding box', () => {
    expect(isPointInsideEllipse({ x: 110, y: 30 }, ellipse)).toBe(false)
  })

  it('is false for a point inside the bounding box but outside the ellipse (corner)', () => {
    expect(isPointInsideEllipse({ x: 5, y: 5 }, ellipse)).toBe(false)
  })
})

describe('isPointInsideRect', () => {
  const rect = { x: 10, y: 10, width: 100, height: 40 }

  it('is true for a point inside the rect', () => {
    expect(isPointInsideRect({ x: 50, y: 20 }, rect)).toBe(true)
  })

  it('is false for a point outside the rect', () => {
    expect(isPointInsideRect({ x: 200, y: 20 }, rect)).toBe(false)
  })

  it('honors tolerance padding around the edges', () => {
    expect(isPointInsideRect({ x: 115, y: 20 }, rect)).toBe(false)
    expect(isPointInsideRect({ x: 115, y: 20 }, rect, 10)).toBe(true)
  })
})

describe('degenerate shape detection', () => {
  it('flags a near-zero-size ellipse as degenerate', () => {
    expect(isEllipseDegenerate({ width: 1, height: 1 })).toBe(true)
    expect(isEllipseDegenerate({ width: 10, height: 10 })).toBe(false)
  })

  it('flags a near-zero-size rectangle as degenerate', () => {
    expect(isRectangleDegenerate({ width: 1, height: 40 })).toBe(true)
    expect(isRectangleDegenerate({ width: 20, height: 20 })).toBe(false)
  })

  it('flags a very short arrow as degenerate', () => {
    expect(isArrowDegenerate({ startX: 0, startY: 0, endX: 1, endY: 0 })).toBe(true)
    expect(isArrowDegenerate({ startX: 0, startY: 0, endX: 10, endY: 0 })).toBe(false)
  })

  it('flags blank or whitespace-only text as degenerate', () => {
    expect(isTextDegenerate('')).toBe(true)
    expect(isTextDegenerate('   \n  ')).toBe(true)
    expect(isTextDegenerate('hello')).toBe(false)
  })
})

describe('rectsIntersect', () => {
  it('detects overlapping and touching rects', () => {
    expect(rectsIntersect({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 })).toBe(true)
    expect(rectsIntersect({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 5, height: 5 })).toBe(true)
  })

  it('returns false for fully separated rects', () => {
    expect(rectsIntersect({ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 20, width: 5, height: 5 })).toBe(false)
  })

  it('detects a marquee that fully encloses a shape', () => {
    expect(rectsIntersect({ x: -5, y: -5, width: 100, height: 100 }, { x: 10, y: 10, width: 4, height: 4 })).toBe(true)
  })
})

describe('getBoundingRect', () => {
  it('returns null for an empty list', () => {
    expect(getBoundingRect([])).toBeNull()
  })

  it('wraps every input rect', () => {
    const bounds = getBoundingRect([
      { x: 10, y: 10, width: 20, height: 20 },
      { x: 50, y: 5, width: 10, height: 100 },
    ])
    expect(bounds).toEqual({ x: 10, y: 5, width: 50, height: 100 })
  })
})
