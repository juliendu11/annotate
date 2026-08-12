/**
 * Shared text layout constants and measurement, used by the SVG preview
 * (components/annotations/TextAnnotation.vue), the canvas export
 * (utils/exportImage.ts), and annotation creation/editing
 * (composables/useAnnotations.ts, components/ImageWorkspace.vue) so all
 * four measure and position text identically — the same invariant
 * utils/rough.ts keeps for shapes.
 */

export const TEXT_FONT_FAMILY = 'ui-sans-serif, system-ui, -apple-system, sans-serif'
export const TEXT_LINE_HEIGHT_RATIO = 1.25
/** Approximate baseline offset from the top of the text box, as a fraction of fontSize (alphabetic baseline). */
export const TEXT_BASELINE_RATIO = 0.8

export function getTextLines(text: string): string[] {
  return text.length > 0 ? text.split('\n') : ['']
}

let measureContext: CanvasRenderingContext2D | null = null

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (measureContext) return measureContext
  const ctx = document.createElement('canvas').getContext('2d')
  measureContext = ctx
  return ctx
}

export function measureTextSize(text: string, fontSize: number): { width: number; height: number } {
  const lines = getTextLines(text)
  const height = lines.length * fontSize * TEXT_LINE_HEIGHT_RATIO

  const ctx = getMeasureContext()
  if (!ctx) {
    return { width: Math.max(...lines.map((line) => line.length * fontSize * 0.55), fontSize * 0.3), height }
  }

  ctx.font = `${fontSize}px ${TEXT_FONT_FAMILY}`
  const width = Math.max(...lines.map((line) => ctx.measureText(line).width), fontSize * 0.3)
  return { width, height }
}
