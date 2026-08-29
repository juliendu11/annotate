import rough from 'roughjs'
import type { RoughCanvas } from 'roughjs/bin/canvas'
import type { ImageDocument } from '../types/image'
import type { Annotation, EllipseAnnotation, RectangleAnnotation, ArrowAnnotation, TextAnnotation } from '../types/annotations'
import { computeArrowHeadPoints } from './geometry'
import { buildStrokeOptions, buildFilledShapeOptions } from './rough'
import { getTextLines, TEXT_LINE_HEIGHT_RATIO, TEXT_BASELINE_RATIO, TEXT_FONT_FAMILY } from './textLayout'

function drawEllipse(roughCanvas: RoughCanvas, annotation: EllipseAnnotation): void {
  const cx = annotation.x + annotation.width / 2
  const cy = annotation.y + annotation.height / 2
  roughCanvas.ellipse(cx, cy, Math.max(annotation.width, 0), Math.max(annotation.height, 0), buildFilledShapeOptions(annotation))
}

function drawRectangle(roughCanvas: RoughCanvas, annotation: RectangleAnnotation): void {
  roughCanvas.rectangle(
    annotation.x,
    annotation.y,
    Math.max(annotation.width, 0),
    Math.max(annotation.height, 0),
    buildFilledShapeOptions(annotation),
  )
}

function drawArrow(roughCanvas: RoughCanvas, annotation: ArrowAnnotation): void {
  const options = buildStrokeOptions(annotation)
  roughCanvas.line(annotation.startX, annotation.startY, annotation.endX, annotation.endY, options)

  const [barb1, tip, barb2] = computeArrowHeadPoints(annotation)
  roughCanvas.linearPath(
    [
      [barb1.x, barb1.y],
      [tip.x, tip.y],
      [barb2.x, barb2.y],
    ],
    options,
  )
}

/**
 * Shared by the export canvas. Uses the exact same layout math
 * (utils/textLayout.ts) as the SVG preview (TextAnnotation.vue), so the
 * exported text lands at the same baseline/line spacing as the on-screen
 * preview.
 */
function drawText(ctx: CanvasRenderingContext2D, annotation: TextAnnotation): void {
  ctx.save()
  ctx.font = `${annotation.fontSize}px ${TEXT_FONT_FAMILY}`
  ctx.fillStyle = annotation.strokeColor
  ctx.textBaseline = 'alphabetic'

  const lineHeight = annotation.fontSize * TEXT_LINE_HEIGHT_RATIO
  const baselineY = annotation.y + annotation.fontSize * TEXT_BASELINE_RATIO
  getTextLines(annotation.text).forEach((line, index) => {
    ctx.fillText(line, annotation.x, baselineY + index * lineHeight)
  })

  ctx.restore()
}

/**
 * Shared by the export canvas. Uses the exact same seed + option-building
 * (utils/rough.ts) as the SVG preview (EllipseAnnotation.vue /
 * ArrowAnnotation.vue), so rough.js's deterministic sketch RNG reproduces
 * an identical hand-drawn result — this is what keeps the on-screen
 * preview and the exported file visually identical, not just aligned.
 */
export function renderAnnotationsToCanvas(canvas: HTMLCanvasElement, annotations: Annotation[]): void {
  const roughCanvas = rough.canvas(canvas)
  const ctx = canvas.getContext('2d')
  for (const annotation of annotations) {
    if (annotation.type === 'ellipse') {
      drawEllipse(roughCanvas, annotation)
    } else if (annotation.type === 'rectangle') {
      drawRectangle(roughCanvas, annotation)
    } else if (annotation.type === 'arrow') {
      drawArrow(roughCanvas, annotation)
    } else if (ctx) {
      drawText(ctx, annotation)
    }
  }
}

/**
 * Renders the original image at full native resolution plus all
 * annotations onto an offscreen canvas and returns the PNG blob. Never
 * touches the DOM/CSS-scaled preview, so the output always matches
 * image.naturalWidth x image.naturalHeight exactly.
 */
export async function exportImageWithAnnotations(image: ImageDocument, annotations: Annotation[]): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not create a 2D canvas context for export.')
  }

  ctx.drawImage(image.bitmap, 0, 0)
  renderAnnotationsToCanvas(canvas, annotations)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('Failed to generate the exported image.'))
      }
    }, 'image/png')
  })
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function buildExportFileName(imageName: string): string {
  return `${imageName}-annotated.png`
}
