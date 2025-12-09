# 🏗️ MStroy Frontend Test Assignment

Этот проект представляет собой реализацию тестового задания для позиции **Frontend Developer** в компании **MStroy**.  
Цель — создать модуль отображения древовидной структуры с использованием **Vue 3**, **TypeScript** и **AG Grid**, а также разработать дерево-ориентированное хранилище данных.

---

## 🚀 Стек технологий

- **Vue 3 (Composition API + script setup)**
- **TypeScript**
- **AG Grid Enterprise**
- **Vitest + Vue Test Utils**
- **Vite**
- **ESLint + Prettier**

---

# 📁 Основные модули

## 1️⃣ TreeStore — хранилище древовидной структуры

Класс `TreeStore` реализует высокопроизводительное дерево с использованием `Map`-индексов.

Поддерживает:

- `getAll()` — вернуть полный список элементов
- `getItem(id)` — получить элемент по ID
- `getChildren(id)` — прямые дети
- `getAllChildren(id)` — все потомки
- `getAllParents(id)` — путь до корня
- `addItem(item)` — добавление элемента
- `removeItem(id)` — удаление элемента вместе с потомками
- `updateItem(patch)` — частичное обновление, включая смену родителя

---

## 2️⃣ ItemsTable — компонент отображения дерева в AG Grid

Компонент `ItemsTable.vue` формирует древовидное отображение на основе данных `TreeStore`.

Реализовано:

- формирование `rowData` с полями:
  - **category** — «Группа» или «Элемент»
  - **path** — путь от корня
- колонки:
  - «№ п/п» — авто-нумерация строк
  - «Наименование»
  - «Категория» (autoGroupColumnDef)
  - «Путь» — скрытая колонка
- `treeData` режим AG Grid
- автоматическое раскрытие всех групп
- адаптивная ширина колонок
- анимация строк

---

# 🧪 Тестирование

Используется:

- **Vitest**
- **Vue Test Utils**

Покрыто:

- методы `TreeStore`
- рендеринг `ItemsTable`
- вычисление `category`, `path`, `rowData`
- работа `valueGetter` функций
- конфигурация колонок AG Grid

Запуск:

```bash
npm install
npm run dev
npm run test:unit
```
