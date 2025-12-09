export interface Item {
  id: string | number
  parent: string | number | null
  label: string
  [key: string]: unknown
}

export type Id = Item['id']
type ParentId = Id | null

/**
 * TreeStore обеспечивает быстрый доступ к элементам дерева
 * за счёт индексов на Map.
 */
export class TreeStore<T extends Item = Item> {
  private items: T[]

  private readonly itemById = new Map<Id, T>()
  private readonly childrenByParent = new Map<ParentId, T[]>()
  private readonly parentById = new Map<Id, ParentId>()
  private readonly positionById = new Map<Id, number>()

  constructor(items: T[] = []) {
    this.items = [...items]
    this.rebuildIndexes()
  }

  /** Нормализуем parent к null/Id */
  private static normalizeParent(parent: Item['parent']): ParentId {
    return (parent ?? null) as ParentId
  }

  /** Полная пересборка индексов из текущего массива items */
  private rebuildIndexes(): void {
    this.itemById.clear()
    this.childrenByParent.clear()
    this.parentById.clear()
    this.positionById.clear()

    this.items.forEach((item, index) => {
      const parentId = TreeStore.normalizeParent(item.parent)
      this.indexItem(item, parentId, index)
    })
  }

  /** Индексация одного элемента: parent, children, position */
  private indexItem(item: T, parentId: ParentId, index: number): void {
    this.itemById.set(item.id, item)
    this.parentById.set(item.id, parentId)
    this.positionById.set(item.id, index)

    const siblings = this.childrenByParent.get(parentId)
    if (siblings) {
      siblings.push(item)
    } else {
      this.childrenByParent.set(parentId, [item])
    }
  }

  /** Отвязать элемент от родителя в childrenByParent */
  private unlinkFromParent(id: Id, parentId: ParentId): void {
    const siblings = this.childrenByParent.get(parentId)
    if (!siblings) return

    const nextSiblings = siblings.filter((node) => node.id !== id)

    if (nextSiblings.length) {
      this.childrenByParent.set(parentId, nextSiblings)
    } else {
      this.childrenByParent.delete(parentId)
    }
  }

  /** Все элементы (плоский массив, копия) */
  getAll(): T[] {
    return [...this.items]
  }

  /** Корневые элементы (parent === null) */
  getRoots(): T[] {
    return [...(this.childrenByParent.get(null) ?? [])]
  }

  getItem(id: Id): T | undefined {
    return this.itemById.get(id)
  }

  /** Прямые дети элемента (либо корня, если id === null) */
  getChildren(id: Id | null): T[] {
    return [...(this.childrenByParent.get(id as ParentId) ?? [])]
  }

  /** Все потомки (BFS) */
  getAllChildren(id: Id): T[] {
    const result: T[] = []
    const queue: T[] = this.getChildren(id)

    while (queue.length) {
      const child = queue.shift() as T
      result.push(child)

      const children = this.childrenByParent.get(child.id as ParentId)
      if (children?.length) {
        queue.push(...children)
      }
    }

    return result
  }

  /** Все предки до корня (от ближнего к дальнему) */
  getAllParents(id: Id): T[] {
    const parents: T[] = []
    let currentParent = this.parentById.get(id) ?? null

    while (currentParent !== null) {
      const parentItem = this.itemById.get(currentParent)
      if (!parentItem) break

      parents.push(parentItem)
      currentParent = this.parentById.get(parentItem.id) ?? null
    }

    return parents
  }

  /** Добавление одного элемента */
  addItem(item: T): void {
    if (this.itemById.has(item.id)) {
      throw new Error(`Item with id ${String(item.id)} already exists`)
    }

    const parentId = TreeStore.normalizeParent(item.parent)
    this.items.push(item)

    const index = this.items.length - 1
    this.indexItem(item, parentId, index)
  }

  /** Удаление элемента и всех его потомков */
  removeItem(id: Id): void {
    if (!this.itemById.has(id)) {
      return
    }

    const toRemove = new Set<Id>()
    const queue: Id[] = [id]

    while (queue.length) {
      const currentId = queue.shift() as Id
      if (toRemove.has(currentId)) continue

      toRemove.add(currentId)

      const children = this.childrenByParent.get(currentId)
      if (children?.length) {
        children.forEach((child) => queue.push(child.id as Id))
      }
    }

    this.items = this.items.filter((item) => !toRemove.has(item.id as Id))
    this.rebuildIndexes()
  }
  /** Частичное обновление элемента (с учётом смены parent) */
  updateItem(patch: T): void {
    const existingIndex = this.positionById.get(patch.id)
    if (existingIndex === undefined) {
      throw new Error(`Item with id ${String(patch.id)} does not exist`)
    }

    const previous = this.items[existingIndex]
    if (previous === undefined) {
      throw new Error(
        `Internal error: item with id ${String(
          patch.id,
        )} has index ${existingIndex}, but items[${existingIndex}] is undefined`,
      )
    }

    const previousParent = this.parentById.get(patch.id) ?? null
    const nextParent = TreeStore.normalizeParent(patch.parent ?? previous.parent)

    const updated: T = { ...previous, ...patch }

    this.items[existingIndex] = updated
    this.itemById.set(updated.id, updated)
    this.parentById.set(updated.id, nextParent)

    if (previousParent !== nextParent) {
      // перемещение к другому родителю
      this.unlinkFromParent(updated.id, previousParent)

      const nextSiblings = this.childrenByParent.get(nextParent)
      if (nextSiblings) {
        nextSiblings.push(updated)
      } else {
        this.childrenByParent.set(nextParent, [updated])
      }
    } else {
      // обновление на месте без смены родителя
      const siblings = this.childrenByParent.get(nextParent)
      if (siblings) {
        const idx = siblings.findIndex((node) => node.id === updated.id)
        if (idx !== -1) {
          siblings[idx] = updated
        }
      }
    }
  }
}
