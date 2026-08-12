import { ref, shallowRef } from 'vue'
import type { ImageDocument } from '../types/image'

const SUPPORTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])

function stripExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.')
  return dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName
}

/**
 * Loads a single image entirely client-side: nothing is ever uploaded.
 * Uses createImageBitmap with `imageOrientation: 'from-image'` so the
 * decoded bitmap (used for export) matches what an <img> tag displays —
 * both apply EXIF orientation, which matters for phone photos like
 * 4032x3024 iPhone shots that carry a rotation tag.
 */
export function useImageLoader() {
  const image = shallowRef<ImageDocument | null>(null)
  const error = ref<string | null>(null)
  const isLoading = ref(false)

  async function loadFile(file: File): Promise<void> {
    if (!SUPPORTED_TYPES.has(file.type)) {
      error.value = 'Unsupported file type. Please use PNG, JPEG, or WebP.'
      return
    }

    isLoading.value = true
    error.value = null

    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      const objectUrl = URL.createObjectURL(file)
      const previous = image.value

      image.value = {
        name: stripExtension(file.name),
        naturalWidth: bitmap.width,
        naturalHeight: bitmap.height,
        objectUrl,
        bitmap,
      }

      if (previous) {
        URL.revokeObjectURL(previous.objectUrl)
        previous.bitmap.close()
      }
    } catch {
      error.value = 'Could not load this image. The file may be corrupted or unsupported.'
    } finally {
      isLoading.value = false
    }
  }

  function clear(): void {
    if (image.value) {
      URL.revokeObjectURL(image.value.objectUrl)
      image.value.bitmap.close()
      image.value = null
    }
  }

  return { image, error, isLoading, loadFile, clear }
}
