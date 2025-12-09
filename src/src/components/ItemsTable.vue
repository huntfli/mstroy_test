<script setup lang="ts">
import type { ColDef, GetDataPath, ValueGetterParams } from 'ag-grid-community'
import { computed } from 'vue'

import type { Item, TreeStore } from '../store/TreeStore'
import AgGridWrapper from './AgGridWrapper.vue'

defineOptions({ name: 'ItemsTable' })

const { store } = defineProps<{
  store: TreeStore
}>()

type Category = 'Группа' | 'Элемент'

type ItemRow = Item & {
  category: Category
  path: string[]
}

/**
 * Строим путь до элемента от корня.
 */
const buildPath = (item: Item, store: TreeStore): string[] => {
  const parents = store.getAllParents(item.id)

  return [
    ...parents
      .slice()
      .reverse()
      .map((p) => p.label),
    item.label,
  ]
}

/**
 * Определяем категорию: группа или элемент.
 */
const getCategory = (item: Item, store: TreeStore): Category => {
  const children = store.getChildren(item.id)
  return children.length ? 'Группа' : 'Элемент'
}

/**
 * Плоский массив строк для AG Grid.
 */
const rowData = computed<ItemRow[]>(() =>
  store.getAll().map((item) => ({
    ...item,
    category: getCategory(item, store),
    path: buildPath(item, store),
  })),
)

/**
 * Общие настройки колонок.
 */
const defaultColDef: ColDef = {
  sortable: true,
  resizable: true,
  flex: 1,
}

/**
 * Геттеры значений вынесены в отдельные функции,
 * чтобы не создавать лишние лямбды в колонках.
 */
const indexValueGetter = (params: ValueGetterParams): number => (params.node?.rowIndex ?? 0) + 1

const pathValueGetter = (params: ValueGetterParams): string => {
  const data = params.data as ItemRow | undefined
  return Array.isArray(data?.path) ? data.path.join(' / ') : ''
}

/**
 * Конфигурация колонок. Не зависит от пропсов/реактивности —
 * достаточно константы, без computed.
 */
const columnDefs: ColDef[] = [
  {
    headerName: '№ п/п',
    width: 90,
    pinned: 'left',
    sortable: false,
    valueGetter: indexValueGetter,
  },
  {
    headerName: 'Наименование',
    field: 'label',
  },
  {
    headerName: 'Путь',
    valueGetter: pathValueGetter,
    hide: true,
  },
]

/**
 * Колонка для treeData.
 */
const autoGroupColumnDef: ColDef<ItemRow> = {
  headerName: 'Категория',
  field: 'category',
  minWidth: 220,
  pinned: undefined,
  cellRendererParams: {
    suppressCount: true,
    innerRenderer: (params: { data?: ItemRow }) => params.data?.category ?? '',
  },
}

/**
 * Путь для treeData.
 */
const getDataPath: GetDataPath<ItemRow> = (data) => data.path
</script>

<template>
  <section class="items-table">
    <header class="items-table__header">
      <h2>Пример отображения в полностью развернутом виде:</h2>
      <small>Режим: просмотр</small>
    </header>

    <div class="ag-theme-alpine items-table__grid">
      <AgGridWrapper
        class="items-table__ag"
        :columnDefs="columnDefs"
        :rowData="rowData"
        :defaultColDef="defaultColDef"
        :autoGroupColumnDef="autoGroupColumnDef"
        :treeData="true"
        :getDataPath="getDataPath"
        :groupDefaultExpanded="-1"
        :animateRows="true"
      />
    </div>
  </section>
</template>

<style scoped>
.items-table {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.items-table__header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.items-table__header small {
  color: #3f51b5;
  cursor: default;
}

.items-table__grid {
  width: 100%;
  height: 480px;
}

.items-table__ag {
  width: 100%;
  height: 100%;
}
</style>
