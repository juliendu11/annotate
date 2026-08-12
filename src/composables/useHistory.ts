import { ref, computed, type Ref } from 'vue'

/**
 * Generic past/present/future undo-redo stack. Kept intentionally low
 * level (raw refs are exposed) so callers like useAnnotations can
 * implement transactional updates (e.g. "one history entry per drag")
 * on top of it without the primitive dictating that policy.
 */
export function useHistory<T>(initialPresent: T) {
  const past = ref<T[]>([]) as Ref<T[]>
  const present = ref<T>(initialPresent) as Ref<T>
  const future = ref<T[]>([]) as Ref<T[]>

  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)

  function push(newPresent: T): void {
    past.value.push(present.value)
    present.value = newPresent
    future.value = []
  }

  function undo(): void {
    const previous = past.value.pop()
    if (previous === undefined) return
    future.value.unshift(present.value)
    present.value = previous
  }

  function redo(): void {
    const next = future.value.shift()
    if (next === undefined) return
    past.value.push(present.value)
    present.value = next
  }

  function reset(newPresent: T): void {
    past.value = []
    present.value = newPresent
    future.value = []
  }

  return { past, present, future, canUndo, canRedo, push, undo, redo, reset }
}
