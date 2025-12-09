<script setup lang="ts">
import 'ag-grid-enterprise'
import { AgGridVue } from 'ag-grid-vue3'

defineOptions({ name: 'AgGridWrapper' })
</script>

<template>
  <AgGridVue v-bind="$attrs" />
</template>
