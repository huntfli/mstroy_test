// TreeStore.spec.ts
import { describe, expect, it } from 'vitest'
import { TreeStore, type Item } from '../src/store/TreeStore'

const makeItems = (): Item[] => [
  { id: 1, parent: null, label: 'Root 1' },
  { id: 2, parent: 1, label: 'Child 1-1' },
  { id: 3, parent: 1, label: 'Child 1-2' },
  { id: 4, parent: 2, label: 'Grandchild 1-1-1' },
  { id: 5, parent: null, label: 'Root 2' },
]

describe('TreeStore', () => {
  it('getAll возвращает копию массива элементов', () => {
    const items = makeItems()
    const store = new TreeStore(items)

    const all = store.getAll()
    expect(all).toHaveLength(items.length)
    expect(all.map((i) => i.id)).toEqual(items.map((i) => i.id))

    // изменяем результат, чтобы убедиться, что это копия
    all.push({ id: 999, parent: null, label: 'Fake' })
    expect(store.getAll()).toHaveLength(items.length)
  })

  it('getItem возвращает элемент по id и undefined для отсутствующих', () => {
    const store = new TreeStore(makeItems())

    expect(store.getItem(1)).toMatchObject({ id: 1, label: 'Root 1' })
    expect(store.getItem(999)).toBeUndefined()
  })

  it('getRoots возвращает корневые элементы', () => {
    const store = new TreeStore(makeItems())

    const roots = store.getRoots()
    const rootIds = roots.map((r) => r.id).sort()

    expect(rootIds).toEqual([1, 5])
  })

  it('getChildren возвращает прямых детей элемента', () => {
    const store = new TreeStore(makeItems())

    const childrenOf1 = store.getChildren(1)
    const childrenIds = childrenOf1.map((c) => c.id).sort()

    expect(childrenIds).toEqual([2, 3])
  })

  it('getChildren(null) возвращает корневые элементы', () => {
    const store = new TreeStore(makeItems())

    const childrenOfNull = store.getChildren(null)
    const ids = childrenOfNull.map((c) => c.id).sort()

    expect(ids).toEqual([1, 5])
  })

  it('getAllChildren возвращает всех потомков (BFS по сути, но порядок не критичен)', () => {
    const store = new TreeStore(makeItems())

    const allChildrenOf1 = store.getAllChildren(1)
    const ids = allChildrenOf1.map((c) => c.id).sort()

    // потомки корня 1: 2, 3, 4
    expect(ids).toEqual([2, 3, 4])
  })

  it('getAllParents возвращает всех предков от ближнего к дальнему', () => {
    const store = new TreeStore(makeItems())

    const parentsOf4 = store.getAllParents(4)

    // структура: 1 (root) -> 2 -> 4
    // ожидаем [2, 1]
    expect(parentsOf4.map((p) => p.id)).toEqual([2, 1])
  })

  it('addItem добавляет новый элемент и индексирует его', () => {
    const store = new TreeStore(makeItems())

    const newItem: Item = { id: 10, parent: 1, label: 'Child 1-3' }
    store.addItem(newItem)

    expect(store.getItem(10)).toMatchObject(newItem)

    const childrenOf1 = store.getChildren(1)
    expect(childrenOf1.some((c) => c.id === 10)).toBe(true)
  })

  it('addItem кидает ошибку при добавлении элемента с существующим id', () => {
    const store = new TreeStore(makeItems())

    expect(() => store.addItem({ id: 1, parent: null, label: 'Duplicate' })).toThrowError(
      /already exists/,
    )
  })

  it('removeItem удаляет элемент без потомков', () => {
    const store = new TreeStore(makeItems())

    // 3 — прямой ребёнок 1, без детей
    store.removeItem(3)

    expect(store.getItem(3)).toBeUndefined()

    const childrenOf1 = store.getChildren(1)
    expect(childrenOf1.some((c) => c.id === 3)).toBe(false)
  })

  it('removeItem удаляет элемент и всех его потомков', () => {
    const store = new TreeStore(makeItems())

    // 2 имеет ребёнка 4
    store.removeItem(2)

    expect(store.getItem(2)).toBeUndefined()
    expect(store.getItem(4)).toBeUndefined()

    const childrenOf1 = store.getChildren(1)
    const ids = childrenOf1.map((c) => c.id)

    // от 1 останется только 3
    expect(ids).toEqual([3])
  })

  it('removeItem для несуществующего id ничего не делает', () => {
    const original = makeItems()
    const store = new TreeStore(original)

    store.removeItem(999)
    expect(store.getAll()).toHaveLength(original.length)
  })

  it('updateItem обновляет поля элемента без смены родителя', () => {
    const store = new TreeStore(makeItems())

    const updatedLabel = 'Updated Child 1-1'
    store.updateItem({ id: 2, parent: 1, label: updatedLabel })

    const item = store.getItem(2)
    expect(item).toBeDefined()
    expect(item?.label).toBe(updatedLabel)

    // родитель остаётся прежним
    const parents = store.getAllParents(2)
    expect(parents[0]?.id).toBe(1)
  })

  it('updateItem кидает ошибку при обновлении несуществующего элемента', () => {
    const store = new TreeStore(makeItems())

    expect(() => store.updateItem({ id: 999, parent: null, label: 'Unknown' })).toThrowError(
      /does not exist/,
    )
  })

  it('updateItem может переназначить родителя (переместить узел)', () => {
    const store = new TreeStore(makeItems())

    // до: 1 -> 2 -> 4; 1 -> 3; 5 — отдельный корень
    // переместим 2 под 5
    store.updateItem({ id: 2, parent: 5, label: 'Child 1-1 moved' })

    // проверяем родителей
    const parentsOf2 = store.getAllParents(2)
    expect(parentsOf2[0]?.id).toBe(5)

    const parentsOf4 = store.getAllParents(4)
    // теперь путь: 5 -> 2 -> 4
    expect(parentsOf4.map((p) => p.id)).toEqual([2, 5])

    // у 1 остаётся только ребёнок 3
    expect(store.getChildren(1).map((c) => c.id)).toEqual([3])

    // у 5 появляются дети [2]
    expect(store.getChildren(5).map((c) => c.id)).toEqual([2])
  })

  it('корректно работает с пустым конструктором', () => {
    const store = new TreeStore()

    expect(store.getAll()).toEqual([])
    expect(store.getRoots()).toEqual([])
    expect(store.getItem(1 as never)).toBeUndefined()
  })

  it('поддерживает дженерики с расширенным типом Item', () => {
    interface ExtendedItem extends Item {
      type: 'folder' | 'file'
    }

    const items: ExtendedItem[] = [
      { id: 'root', parent: null, label: 'Root', type: 'folder' },
      { id: 'file1', parent: 'root', label: 'File 1', type: 'file' },
    ]

    const store = new TreeStore<ExtendedItem>(items)

    const root = store.getItem('root')
    const children = store.getChildren('root')

    expect(root?.type).toBe('folder')
    expect(children[0]?.type).toBe('file')
  })
})
