import { describe, it, expect } from 'vitest'
import { useHistory } from './useHistory'

describe('useHistory', () => {
  it('starts with the initial present and empty past/future', () => {
    const history = useHistory(0)
    expect(history.present.value).toBe(0)
    expect(history.canUndo.value).toBe(false)
    expect(history.canRedo.value).toBe(false)
  })

  it('undoes to the previous state', () => {
    const history = useHistory(0)
    history.push(1)
    history.push(2)
    history.undo()
    expect(history.present.value).toBe(1)
    expect(history.canUndo.value).toBe(true)
    expect(history.canRedo.value).toBe(true)
  })

  it('redoes after an undo', () => {
    const history = useHistory(0)
    history.push(1)
    history.undo()
    history.redo()
    expect(history.present.value).toBe(1)
    expect(history.canRedo.value).toBe(false)
  })

  it('clears the future when a new action is pushed after an undo', () => {
    const history = useHistory(0)
    history.push(1)
    history.push(2)
    history.undo()
    history.push(3)

    expect(history.present.value).toBe(3)
    expect(history.canRedo.value).toBe(false)

    history.undo()
    expect(history.present.value).toBe(1)
  })

  it('is a no-op to undo with no past or redo with no future', () => {
    const history = useHistory(0)
    history.undo()
    expect(history.present.value).toBe(0)
    history.redo()
    expect(history.present.value).toBe(0)
  })
})
