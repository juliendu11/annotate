export interface ImageDocument {
  /** Original file name without extension, used to build the export filename. */
  name: string
  /** Original resolution in pixels — never changes regardless of display size. */
  naturalWidth: number
  naturalHeight: number
  /** Object URL backing the <img> element; must be revoked when replaced. */
  objectUrl: string
  /** Decoded bitmap used for fast, memory-conscious redraws during export. */
  bitmap: ImageBitmap
}
