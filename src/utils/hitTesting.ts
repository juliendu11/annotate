import type { Point } from './coordinates'
import type { Annotation } from '../types/annotations'
import { distanceToSegment, distanceToEllipseContour, isPointInsideEllipse, isPointInsideRect } from './geometry'

/**
 * Tolerance is expected in image-space pixels, already converted from a
 * fixed screen-space tolerance (e.g. 8 CSS px / scale) by the caller, so
 * hit testing feels equally forgiving regardless of the current zoom
 * level.
 */
export function hitTestAnnotation(point: Point, annotation: Annotation, tolerance: number): boolean {
  if (annotation.type === 'ellipse') {
    if (annotation.fillStyle !== 'none' && isPointInsideEllipse(point, annotation)) {
      return true
    }
    return distanceToEllipseContour(point, annotation) <= tolerance
  }
  if (annotation.type === 'text') {
    return isPointInsideRect(point, annotation, tolerance)
  }
  return (
    distanceToSegment(point, { x: annotation.startX, y: annotation.startY }, { x: annotation.endX, y: annotation.endY }) <=
    tolerance
  )
}

/** Returns the topmost (last-drawn) annotation under the point, or null. */
export function hitTestAnnotations(point: Point, annotations: Annotation[], tolerance: number): Annotation | null {
  for (let i = annotations.length - 1; i >= 0; i -= 1) {
    const annotation = annotations[i]
    if (annotation && hitTestAnnotation(point, annotation, tolerance)) {
      return annotation
    }
  }
  return null
}
