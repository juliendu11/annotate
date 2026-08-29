import { onMounted, onUnmounted } from 'vue'

export interface KeyboardShortcutHandlers {
  onSelectTool: () => void
  onEllipseTool: () => void
  onRectangleTool: () => void
  onArrowTool: () => void
  onTextTool: () => void
  onDelete: () => void
  onUndo: () => void
  onRedo: () => void
  onGroup: () => void
  onUngroup: () => void
  onSelectAll: () => void
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

/** Global shortcuts (V/C/A, Delete/Backspace, Cmd/Ctrl+Z, +Shift+Z), suppressed while typing in a form field. */
export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers): void {
  function onKeyDown(event: KeyboardEvent): void {
    if (isEditableTarget(event.target)) return

    const isMod = event.metaKey || event.ctrlKey

    if (isMod && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      if (event.shiftKey) {
        handlers.onRedo()
      } else {
        handlers.onUndo()
      }
      return
    }

    if (isMod && event.key.toLowerCase() === 'g') {
      event.preventDefault()
      if (event.shiftKey) {
        handlers.onUngroup()
      } else {
        handlers.onGroup()
      }
      return
    }

    if (isMod && event.key.toLowerCase() === 'a') {
      event.preventDefault()
      handlers.onSelectAll()
      return
    }

    if (isMod) return

    switch (event.key) {
      case 'v':
      case 'V':
        handlers.onSelectTool()
        break
      case 'c':
      case 'C':
        handlers.onEllipseTool()
        break
      case 'r':
      case 'R':
        handlers.onRectangleTool()
        break
      case 'a':
      case 'A':
        handlers.onArrowTool()
        break
      case 't':
      case 'T':
        handlers.onTextTool()
        break
      case 'Delete':
      case 'Backspace':
        handlers.onDelete()
        break
      default:
        break
    }
  }

  onMounted(() => window.addEventListener('keydown', onKeyDown))
  onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
}
