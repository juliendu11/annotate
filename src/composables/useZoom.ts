import { ref, computed } from 'vue'
import { computeFitScale } from '../utils/coordinates'

export type ZoomMode = 'fit' | 'custom'

const MIN_ZOOM = 0.05
const MAX_ZOOM = 4
const ZOOM_STEP = 1.25

/**
 * Zoom only ever changes the CSS display size of the image — never a
 * canvas viewport or infinite-workspace transform. `scale` is the single
 * source of truth consumed by the coordinate conversion utils.
 */
export function useZoom() {
  const mode = ref<ZoomMode>('fit')
  const customScale = ref<number>(1)
  const fitScale = ref<number>(1)

  const scale = computed<number>(() => (mode.value === 'fit' ? fitScale.value : customScale.value))
  const percentage = computed<number>(() => Math.round(scale.value * 100))

  function setFitScale(naturalWidth: number, naturalHeight: number, containerWidth: number, containerHeight: number): void {
    fitScale.value = computeFitScale(naturalWidth, naturalHeight, containerWidth, containerHeight)
  }

  function fitToScreen(): void {
    mode.value = 'fit'
  }

  function zoomTo100(): void {
    customScale.value = 1
    mode.value = 'custom'
  }

  function zoomIn(): void {
    customScale.value = Math.min(MAX_ZOOM, scale.value * ZOOM_STEP)
    mode.value = 'custom'
  }

  function zoomOut(): void {
    customScale.value = Math.max(MIN_ZOOM, scale.value / ZOOM_STEP)
    mode.value = 'custom'
  }

  function reset(): void {
    mode.value = 'fit'
    customScale.value = 1
    fitScale.value = 1
  }

  return { mode, scale, percentage, setFitScale, fitToScreen, zoomTo100, zoomIn, zoomOut, reset }
}
