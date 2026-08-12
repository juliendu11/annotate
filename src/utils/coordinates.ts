/**
 * Coordinate conversion between screen (CSS) pixels and the original
 * image's pixel space.
 *
 * The image is always displayed uniformly scaled (never stretched), so a
 * single `scale` factor (screenPixels = imagePixels * scale) fully
 * describes the mapping. `scale` is `displayWidth / naturalWidth`, which
 * is also `displayHeight / naturalHeight` since aspect ratio is preserved.
 *
 * Screen coordinates passed in/out here are expected to already be
 * relative to the image element's top-left corner (use
 * `getPointRelativeToElement` to convert a raw PointerEvent first). This
 * keeps the conversion itself free of any knowledge of scroll position,
 * window size, or where the image sits on the page.
 */

export interface Point {
  x: number
  y: number
}

export function screenToImageCoordinates(screenX: number, screenY: number, scale: number): Point {
  return {
    x: screenX / scale,
    y: screenY / scale,
  }
}

export function imageToScreenCoordinates(imageX: number, imageY: number, scale: number): Point {
  return {
    x: imageX * scale,
    y: imageY * scale,
  }
}

/** Point of a pointer/mouse event relative to the given element's content box. */
export function getPointRelativeToElement(event: PointerEvent | MouseEvent, element: Element): Point {
  const rect = element.getBoundingClientRect()
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  }
}

/**
 * Scale factor that fits an image of naturalWidth x naturalHeight inside a
 * container of containerWidth x containerHeight without cropping or
 * distortion ("Fit" zoom mode). Never upscales past 100% area increase in
 * a way that would look blurry beyond the container bounds — it simply
 * picks the largest scale that still fits both dimensions.
 */
export function computeFitScale(
  naturalWidth: number,
  naturalHeight: number,
  containerWidth: number,
  containerHeight: number,
): number {
  if (naturalWidth <= 0 || naturalHeight <= 0 || containerWidth <= 0 || containerHeight <= 0) {
    return 1
  }
  return Math.min(containerWidth / naturalWidth, containerHeight / naturalHeight)
}
