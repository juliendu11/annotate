import { describe, it, expect } from 'vitest'
import { useAnnotations } from './useAnnotations'
import type { Rect } from '../utils/geometry'

/** Adds a committed ellipse and returns its id. */
function addEllipse(annotations: ReturnType<typeof useAnnotations>, rect: Rect): string {
  const draft = annotations.createEllipse(rect)
  annotations.beginTransaction()
  annotations.insertDraft(draft)
  annotations.commitTransaction()
  return draft.id
}

const RECT: Rect = { x: 0, y: 0, width: 100, height: 100 }

describe('useAnnotations multi-selection', () => {
  it('selects multiple annotations at once', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)

    a.selectAnnotations([id1, id2])
    expect(a.selectedIds.value.sort()).toEqual([id1, id2].sort())
    // selectedAnnotation (singular) is only set for a lone selection.
    expect(a.selectedAnnotation.value).toBeNull()
  })

  it('toggles an annotation in and out of the selection', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)

    a.selectAnnotation(id1)
    a.toggleAnnotationSelection(id2)
    expect(a.selectedIds.value.sort()).toEqual([id1, id2].sort())

    a.toggleAnnotationSelection(id1)
    expect(a.selectedIds.value).toEqual([id2])
  })

  it('applies a style change to every selected annotation', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)

    a.selectAnnotations([id1, id2])
    a.setStyle({ strokeColor: '#123456' })

    expect(a.annotations.value.every((annotation) => annotation.strokeColor === '#123456')).toBe(true)
  })

  it('deletes every selected annotation in one history step', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)
    addEllipse(a, RECT)

    a.selectAnnotations([id1, id2])
    a.deleteSelected()

    expect(a.annotations.value).toHaveLength(1)
    expect(a.selectedIds.value).toEqual([])
    a.undo()
    expect(a.annotations.value).toHaveLength(3)
  })

  it('select-all picks up every annotation', () => {
    const a = useAnnotations()
    addEllipse(a, RECT)
    addEllipse(a, RECT)
    a.selectAll()
    expect(a.selectedIds.value).toHaveLength(2)
  })
})

describe('useAnnotations grouping', () => {
  it('groups the selection and re-selecting one member pulls in the whole group', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)
    const id3 = addEllipse(a, RECT)

    a.selectAnnotations([id1, id2])
    expect(a.canGroup.value).toBe(true)
    a.group()

    const grouped = a.annotations.value.filter((annotation) => annotation.id === id1 || annotation.id === id2)
    expect(grouped[0]!.groupId).toBeDefined()
    expect(grouped[0]!.groupId).toBe(grouped[1]!.groupId)
    expect(a.annotations.value.find((annotation) => annotation.id === id3)!.groupId).toBeUndefined()

    // Clicking one member selects them all.
    a.selectAnnotation(id1)
    expect(a.selectedIds.value.sort()).toEqual([id1, id2].sort())
  })

  it('ungroups the selection', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)

    a.selectAnnotations([id1, id2])
    a.group()
    a.selectAnnotation(id1)
    expect(a.canUngroup.value).toBe(true)
    a.ungroup()

    expect(a.annotations.value.every((annotation) => annotation.groupId === undefined)).toBe(true)
    a.selectAnnotation(id1)
    expect(a.selectedIds.value).toEqual([id1])
  })

  it('lists groups with a default name, count, and supports renaming', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)
    const id3 = addEllipse(a, RECT)
    const id4 = addEllipse(a, RECT)

    a.selectAnnotations([id1, id2])
    a.group()
    a.selectAnnotations([id3, id4])
    a.group()

    expect(a.groups.value.map((g) => g.name)).toEqual(['Group 1', 'Group 2'])
    expect(a.groups.value.map((g) => g.count)).toEqual([2, 2])

    a.setGroupName(a.groups.value[0]!.id, 'Legend')
    expect(a.groups.value.map((g) => g.name)).toEqual(['Legend', 'Group 2'])

    // Blanking the name restores the default.
    a.setGroupName(a.groups.value[0]!.id, '   ')
    expect(a.groups.value[0]!.name).toBe('Group 1')
  })

  it('selectGroup selects exactly the group members, ungroupById disbands one group', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    const id2 = addEllipse(a, RECT)
    addEllipse(a, RECT)

    a.selectAnnotations([id1, id2])
    a.group()
    const groupId = a.groups.value[0]!.id

    a.selectAnnotation(null)
    a.selectGroup(groupId)
    expect(a.selectedIds.value.sort()).toEqual([id1, id2].sort())

    a.ungroupById(groupId)
    expect(a.groups.value).toHaveLength(0)
    expect(a.annotations.value.every((annotation) => annotation.groupId === undefined)).toBe(true)
  })

  it('will not group fewer than two annotations', () => {
    const a = useAnnotations()
    const id1 = addEllipse(a, RECT)
    a.selectAnnotation(id1)
    expect(a.canGroup.value).toBe(false)
    a.group()
    expect(a.annotations.value[0]!.groupId).toBeUndefined()
  })
})
