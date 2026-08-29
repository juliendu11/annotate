import type { Point } from './coordinates'
import type { Annotation, EllipseAnnotation, ArrowAnnotation } from '../types/annotations'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Normalizes a drag rectangle (which may have negative width/height when
 * dragging up/left) into a rect with positive width/height and a
 * consistent top-left origin. Optionally constrains to a square, so
 * Shift+drag produces a perfect circle.
 */
export function normalizeRect(x0: number, y0: number, x1: number, y1: number, constrainSquare = false): Rect {
  let width = x1 - x0
  let height = y1 - y0

  if (constrainSquare) {
    const size = Math.max(Math.abs(width), Math.abs(height))
    width = (width < 0 ? -1 : 1) * size
    height = (height < 0 ? -1 : 1) * size
  }

  const x = width < 0 ? x0 + width : x0
  const y = height < 0 ? y0 + height : y0

  return { x, y, width: Math.abs(width), height: Math.abs(height) }
}

/** Shortest distance from a point to a line segment. */
export function distanceToSegment(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSquared = dx * dx + dy * dy

  if (lengthSquared === 0) {
    return Math.hypot(point.x - start.x, point.y - start.y)
  }

  let t = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared
  t = Math.max(0, Math.min(1, t))

  const closestX = start.x + t * dx
  const closestY = start.y + t * dy
  return Math.hypot(point.x - closestX, point.y - closestY)
}

/**
 * Approximate distance from a point to an unfilled ellipse's contour.
 * Computes the "normalized radius" of the point (1.0 = exactly on the
 * contour) and scales the deviation by the smaller radius, which is an
 * accurate-enough approximation for hit-testing tolerance purposes without
 * needing a closed-form ellipse-distance solution.
 */
export function distanceToEllipseContour(point: Point, ellipse: Rect): number {
  const cx = ellipse.x + ellipse.width / 2
  const cy = ellipse.y + ellipse.height / 2
  const rx = Math.max(ellipse.width / 2, 0.01)
  const ry = Math.max(ellipse.height / 2, 0.01)

  const dx = point.x - cx
  const dy = point.y - cy
  const normalizedRadius = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry))

  return Math.abs(normalizedRadius - 1) * Math.min(rx, ry)
}

/** True when the point falls within the ellipse's filled area (inclusive of its contour). */
export function isPointInsideEllipse(point: Point, ellipse: Rect): boolean {
  const cx = ellipse.x + ellipse.width / 2
  const cy = ellipse.y + ellipse.height / 2
  const rx = Math.max(ellipse.width / 2, 0.01)
  const ry = Math.max(ellipse.height / 2, 0.01)

  const dx = point.x - cx
  const dy = point.y - cy
  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1
}

/** True when the point falls within `rect`, inflated by `tolerance` on every side. Used for text hit-testing (a filled box, unlike the shape outlines above). */
export function isPointInsideRect(point: Point, rect: Rect, tolerance = 0): boolean {
  return (
    point.x >= rect.x - tolerance &&
    point.x <= rect.x + rect.width + tolerance &&
    point.y >= rect.y - tolerance &&
    point.y <= rect.y + rect.height + tolerance
  )
}

export function clampPointToBounds(point: Point, width: number, height: number): Point {
  return {
    x: Math.min(Math.max(point.x, 0), width),
    y: Math.min(Math.max(point.y, 0), height),
  }
}

/** Bounding box in image space, used for selection outlines and resize handles. */
export function getAnnotationBounds(annotation: Annotation): Rect {
  if (annotation.type === 'ellipse' || annotation.type === 'rectangle' || annotation.type === 'text') {
    return { x: annotation.x, y: annotation.y, width: annotation.width, height: annotation.height }
  }
  const x = Math.min(annotation.startX, annotation.endX)
  const y = Math.min(annotation.startY, annotation.endY)
  return {
    x,
    y,
    width: Math.abs(annotation.endX - annotation.startX),
    height: Math.abs(annotation.endY - annotation.startY),
  }
}

/**
 * The three points (barb, tip, barb) forming an arrowhead polygon. Scales
 * with strokeWidth (in image pixels) so the head stays proportionate at
 * any resolution instead of a fixed pixel size that would look tiny on a
 * 4000px-wide image or oversized on a small one.
 */
export function computeArrowHeadPoints(annotation: ArrowAnnotation): [Point, Point, Point] {
  const { startX, startY, endX, endY, strokeWidth } = annotation
  const angle = Math.atan2(endY - startY, endX - startX)
  const length = Math.max(strokeWidth * 3.2, 10)
  const spread = Math.PI / 7.5

  const tip = { x: endX, y: endY }
  const barb1 = {
    x: endX - length * Math.cos(angle - spread),
    y: endY - length * Math.sin(angle - spread),
  }
  const barb2 = {
    x: endX - length * Math.cos(angle + spread),
    y: endY - length * Math.sin(angle + spread),
  }

  return [barb1, tip, barb2]
}

export function isEllipseDegenerate(ellipse: Pick<EllipseAnnotation, 'width' | 'height'>): boolean {
  return ellipse.width < 2 || ellipse.height < 2
}

/** A rectangle drag that never grew past a hairline in one axis isn't worth keeping. */
export function isRectangleDegenerate(rect: Pick<Rect, 'width' | 'height'>): boolean {
  return rect.width < 2 || rect.height < 2
}

/** True when two axis-aligned rects overlap (touching edges count). Used for marquee selection. */
export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y
}

/** Smallest rect containing all of `rects`, or null for an empty list. Used for the group selection outline and group-move clamping. */
export function getBoundingRect(rects: Rect[]): Rect | null {
  if (rects.length === 0) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const rect of rects) {
    minX = Math.min(minX, rect.x)
    minY = Math.min(minY, rect.y)
    maxX = Math.max(maxX, rect.x + rect.width)
    maxY = Math.max(maxY, rect.y + rect.height)
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

export function isArrowDegenerate(arrow: Pick<ArrowAnnotation, 'startX' | 'startY' | 'endX' | 'endY'>): boolean {
  return Math.hypot(arrow.endX - arrow.startX, arrow.endY - arrow.startY) < 2
}

export function isTextDegenerate(text: string): boolean {
  return text.trim().length === 0
}

export type EllipseHandlePosition = 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se'
export type ArrowHandlePosition = 'start' | 'end'

/** The 8 resize handle positions (4 corners + 4 edge midpoints) for an ellipse's bounding box, in image space. */
export function getEllipseHandlePoints(rect: Rect): Array<{ position: EllipseHandlePosition; point: Point }> {
  const { x, y, width, height } = rect
  const midX = x + width / 2
  const midY = y + height / 2
  const right = x + width
  const bottom = y + height

  return [
    { position: 'nw', point: { x, y } },
    { position: 'n', point: { x: midX, y } },
    { position: 'ne', point: { x: right, y } },
    { position: 'e', point: { x: right, y: midY } },
    { position: 'se', point: { x: right, y: bottom } },
    { position: 's', point: { x: midX, y: bottom } },
    { position: 'sw', point: { x, y: bottom } },
    { position: 'w', point: { x, y: midY } },
  ]
}

/**
 * Resizes a rect by dragging one handle to `currentPoint`, keeping the
 * opposite edge/corner fixed as the anchor. normalizeRect handles the case
 * where the drag flips the rect past its anchor (e.g. dragging the "se"
 * handle above/left of "nw").
 */
export function resizeRectByHandle(original: Rect, handle: EllipseHandlePosition, currentPoint: Point): Rect {
  let left = original.x
  let top = original.y
  let right = original.x + original.width
  let bottom = original.y + original.height

  if (handle.includes('w')) left = currentPoint.x
  if (handle.includes('e')) right = currentPoint.x
  if (handle.includes('n')) top = currentPoint.y
  if (handle.includes('s')) bottom = currentPoint.y

  return normalizeRect(left, top, right, bottom)
}

/**
 * Uniform scale factor implied by dragging a corner `handle` to
 * `currentPoint`, as the larger of the resulting width/height ratio versus
 * `original`. Used for text: unlike a free-form shape, its box can't
 * stretch independently on each axis — both dimensions grow together with
 * fontSize — so resizing picks one scale and applies it uniformly.
 */
export function computeResizeScale(original: Rect, handle: EllipseHandlePosition, currentPoint: Point): number {
  const resized = resizeRectByHandle(original, handle, currentPoint)
  const widthRatio = original.width > 0.01 ? resized.width / original.width : 1
  const heightRatio = original.height > 0.01 ? resized.height / original.height : 1
  return Math.max(widthRatio, heightRatio)
}

/**
 * Given a new size and which corner handle was dragged, positions the rect
 * so the opposite corner stays anchored in place — the counterpart to
 * computeResizeScale above, once the caller has turned the scale into a
 * concrete new width/height (e.g. by re-measuring text at the scaled
 * fontSize).
 */
export function positionRectForHandle(original: Rect, handle: EllipseHandlePosition, newWidth: number, newHeight: number): Point {
  const anchorX = handle.includes('w') ? original.x + original.width : original.x
  const anchorY = handle.includes('n') ? original.y + original.height : original.y
  return {
    x: handle.includes('w') ? anchorX - newWidth : anchorX,
    y: handle.includes('n') ? anchorY - newHeight : anchorY,
  }
}

/**
 * Clamps a rect's position so it stays within [0, boundsWidth] x [0,
 * boundsHeight] whenever it's smaller than the bounds, or keeps at least
 * some overlap with the bounds when it's larger — used while dragging an
 * annotation so it can never be moved fully off the image.
 */
export function clampRectPosition(x: number, y: number, width: number, height: number, boundsWidth: number, boundsHeight: number): Point {
  const maxX = Math.max(boundsWidth - width, 0)
  const maxY = Math.max(boundsHeight - height, 0)
  const minX = Math.min(boundsWidth - width, 0)
  const minY = Math.min(boundsHeight - height, 0)

  return {
    x: Math.min(Math.max(x, minX), maxX),
    y: Math.min(Math.max(y, minY), maxY),
  }
}
