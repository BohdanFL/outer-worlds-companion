# Специфікація: Редагований блочний Довідник правил для GM

**Дата:** 2026-12-20  
**Проєкт:** Позамежні світи (Outer Worlds Companion)  
**Статус:** До реалізації

---

## 1. Мета та межі (Scope)

Перетворити статичний «Довідник Halcyon» (`RulesReferenceDrawer`) на повноцінний блочний конструктор правил, який Ведучий (**GM**) може редагувати безпосередньо в інтерфейсі без змін у коді та редеплою, із real-time синхронізацією для всіх гравців через Firestore.

### Що входить у реалізацію
- Уніфікована блочна модель даних (`ReferenceGuideDoc`: вкладки + 4 типи блоків) без вкладених масивів (повна сумісність із Firestore).
- Генерація початкового наповнення (`createDefaultReferenceGuide`) із актуальних констант правил (усі 4 вкладки: «Травми к20», «Перевірки», «Зброя і шкода», «Риси й Проф.»).
- Збереження кастомної версії довідника в `meta/campaign` (`referenceGuide`) із фолбеком у `localStorage` та миттєвим оновленням у всіх підключених клієнтів.
- Повноцінний GM-редактор усередині `RulesReferenceDrawer`:
  - керування вкладками: створення, перейменування, переміщення (`← / →`), видалення;
  - 5 типів блоків: **Текст**, **Примітка (Callout)**, **Список**, **Картки (детальні як Риси / компактні як Професії)**, **Таблиця**;
  - переміщення блоків (`↑ / ↓`), додавання та видалення;
  - редактор таблиць: редагування заголовків, додавання/видалення колонок і рядків, перемикач підсвітки рядків (`звичайний / критичний / акцент`) та індивідуальна заливка окремих комірок (`звичайна / жовта / червона / зелена`);
  - скидання всього довідника до стандартних правил із підтвердженням.
- Unit-тести чистої доменної логіки (`src/domain/referenceGuide.test.ts`).

### Що свідомо НЕ змінюється
- Системна математика анкети (бонуси професій `+1`, модифікатори ОЗ від рис `+10 / -5`, блокування навичок рисою «Дурень») лишається на типізованих константах у `src/domain/constants.ts`, щоб редагування тексту довідника не могло зламати формули персонажів.

---

## 2. Модель даних (`src/domain/types.ts`)

```ts
export type ReferenceCalloutTone = 'amber' | 'teal' | 'red';
export type ReferenceRowTone = 'default' | 'critical' | 'accent';

export interface ReferenceTableRow {
  id: string;
  cells: string[];
  tone?: ReferenceRowTone;
}

export type ReferenceBlock =
  | {
      id: string;
      type: 'text';
      title?: string;
      body: string;
    }
  | {
      id: string;
      type: 'callout';
      tone: ReferenceCalloutTone;
      title?: string;
      body: string;
    }
  | {
      id: string;
      type: 'list';
      title?: string;
      items: string[];
    }
  | {
      id: string;
      type: 'table';
      title?: string;
      headers: string[];
      rows: ReferenceTableRow[];
      colorizeMultipliers?: boolean;
    };

export interface ReferenceTab {
  id: string;
  title: string;
  blocks: ReferenceBlock[];
}

export interface ReferenceGuideDoc {
  tabs: ReferenceTab[];
  updatedAt?: number;
}
```

> **Чому `ReferenceTableRow` є об’єктом, а не `string[][]`:** Firestore забороняє вкладені масиви (`Array<Array<T>>`). Масив об’єктів `{ id, cells, tone }` повністю валідний для Firestore, дає стабільні React-ключі та дозволяє підсвічувати окремі рядки (напр. критичні травми 1–5).

У `CampaignMetaDoc` зберігається поле `referenceGuide?: ReferenceGuideDoc | null`.

---

## 3. Чиста доменна логіка (`src/domain/referenceGuide.ts`)

- `createDefaultReferenceGuide()` — будує 4 стандартні вкладки з `INJURY_TABLE_D20`, `CHECK_FAILURE_TABLE`, `CHECK_DIFFICULTY_TABLE`, `MELEE_WEAPONS`, `RANGED_WEAPONS`, `DAMAGE_TYPES_TABLE`, `TRAITS`, `PROFESSIONS`.
- `resolveReferenceGuide(customGuide?)` — повертає глибоку копію `customGuide`, якщо там є хоча б 1 вкладка, інакше дефолтний довідник.
- Чисті функції редагування:
  - вкладки: `addReferenceTab`, `renameReferenceTab`, `moveReferenceTab`, `deleteReferenceTab` (не дозволяє видалити останню вкладку);
  - блоки: `createEmptyReferenceBlock`, `addReferenceBlock`, `updateReferenceBlock`, `moveReferenceBlock`, `deleteReferenceBlock`;
  - таблиці: `addTableRow`, `deleteTableRow`, `addTableColumn`, `deleteTableColumn` (підтримує інваріант `row.cells.length === headers.length`);
  - `sanitizeReferenceGuide(guide)` — нормалізує рядки та видаляє `undefined`-поля перед записом у Firestore.

---

## 4. Збереження та інтеграція

- **`src/services/firebase/meta.ts`:** `updateReferenceGuide(guide: ReferenceGuideDoc | null)` записує `referenceGuide` у `meta/campaign` із `{ merge: true }` (або в `localStorage` у демо-режимі), зберігаючи `gmPinHash` та інші поля метаданих.
- **`src/App.tsx`:** передає `isGm={role === 'gm'}`, `customGuide={meta.referenceGuide}` та `onSaveGuide` у `RulesReferenceDrawer`. Збереження та скидання логуються в `EventLogPanel` (`type: 'gm_edit'`) і підтверджуються toast-сповіщенням.

---

## 5. UX та UI (`src/components/reference/`)

1. **`ReferenceBlockView.tsx`** — рендер блоків у стилі Halcyon (читання для всіх гравців і GM):
   - `text`: заголовок + абзац (підтримка переносів рядків `whitespace-pre-line`).
   - `callout`: кольорова картка (`amber` / `teal` / `red`) із заголовком і текстом.
   - `list`: заголовок + охайний маркований список.
   - `table`: адаптивна таблиця з горизонтальним скролом, підсвічуванням рядків (`critical` — червоний, `accent` — бурштиновий) та опціональним кольоруванням множників (`×2` червоним, `-1/3` зеленим).
2. **`ReferenceBlockEditor.tsx`** — редактор одного блоку з панеллю керування (`↑`, `↓`, `Видалити`) та спеціалізованими контролами для кожного з 4 типів.
3. **`RulesReferenceDrawer.tsx`** — шухляда-контейнер:
   - У режимі перегляду: компактна ширина (`max-w-lg`), вкладки перемикаються в один клік, у шапці для GM є кнопка **«Редагувати»** (та бейдж `Змінено GM`, якщо активна кастомна версія).
   - У режимі редагування (тільки GM): плавне розширення до `max-w-3xl`, панель керування вкладками (`+ Вкладка`, інлайн-перейменування, `← / →`, видалення), список редагованих блоків, панель **«+ Додати блок»** (`Текст`, `Примітка`, `Список`, `Таблиця`) та зафіксований футер (`Скинути до стандартних`, `Скасувати`, `Зберегти зміни`).

---

## 6. План реалізації

1. Оновити типи в `src/domain/types.ts` та прибрати попередню чернетку `RulesReferenceOverride` із `constants.ts` / `meta.ts`.
2. Створити `src/domain/referenceGuide.ts` і покрити тестами в `src/domain/referenceGuide.test.ts`.
3. Оновити `src/services/firebase/meta.ts` (`updateReferenceGuide`) і підключити в `src/App.tsx`.
4. Створити `ReferenceBlockView.tsx`, `ReferenceBlockEditor.tsx` та оновити `RulesReferenceDrawer.tsx`.
5. Прогнати `npm test` і `npm run build` для перевірки типів, тестів і продакшн-збірки.
