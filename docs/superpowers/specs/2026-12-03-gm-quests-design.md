# Специфікація: Система квестів для GM (Фаза 1)

**Дата:** 2026-12-03  
**Проєкт:** Позамежні світи (Outer Worlds Companion)  
**Статус:** Узгоджено дизайн; очікує фінального рев’ю специфікації

---

## 1. Мета та межі (Scope)

Додати до кампанії повноцінну систему квестів, керовану Ведучим (**GM — Game Master**), із real-time синхронізацією через Firestore (та фолбеком у `localStorage`), підтримкою спільних і таємних особистих завдань, чеклістом підзавдань та опціональною автовидачею нагород (ОД / біти) в 1 клік.

### У межах Фази 1 (реалізується зараз)
- Модель даних (`QuestDoc`) і чисті доменні правила (`src/domain/quests.ts` + unit-тести).
- Сервіс збереження та real-time підписки (`src/services/firebase/quests.ts`) + інтеграція в `App.tsx` (включно з `forceRefresh`).
- Логування подій квестів у `EventLogPanel` (`quest_change`).
- Перевикористовувана картка квесту (`QuestCard`) із підтримкою `mode: 'gm' | 'player'`, форма створення/редагування (`QuestFormModal`) та панель керування для GM (`GmQuestsPanel`).
- Повна інтеграція на `GmDashboardPage`: перемикач `Партія | Квести`, кнопка `+ Новий квест`, фільтри за статусом і виконавцями, бейджі активних квестів і швидка кнопка `+ Квест` на картках персонажів.

### Поза межами Фази 1 (відкладено на Фазу 2)
- Інтеграція блоку квестів у `CharacterSheetPage.tsx` (анкета гравця зараз перебуває в процесі редизайну).
- Toast-сповіщення гравця про новий квест усередині `CharacterSheetPage`.
- Уся логіка видимості для гравця (`filterQuestsForCharacter`) та read-only режим у `QuestCard` закладаються вже зараз, щоб у Фазі 2 достатньо було вбудувати компонент у оновлену анкету.

---

## 2. Архітектура та модель даних

### 2.1. Типи (`src/domain/types.ts`)

```ts
export type QuestScope = 'party' | 'assigned';
export type QuestCategory = 'main' | 'side' | 'secret';
export type QuestStatus = 'active' | 'completed' | 'failed';

export interface QuestObjective {
  id: string;
  text: string;
  done: boolean;
}

export interface QuestDoc {
  id: string;
  title: string;
  description: string;
  scope: QuestScope;
  assigneeIds: string[];
  category: QuestCategory;
  status: QuestStatus;
  objectives: QuestObjective[];
  rewardXp?: number;
  rewardBits?: number;
  rewardText?: string;
  rewardGranted?: boolean;
  gmNotes?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}
```

До `GameEventType` додається значення `'quest_change'`.

### 2.2. Чисті доменні правила (`src/domain/quests.ts`)

- `isQuestVisibleToCharacter(quest, characterId): boolean` — повертає `true`, якщо `quest.scope === 'party'` або `quest.assigneeIds.includes(characterId)`.
- `filterQuestsForCharacter(quests, characterId): QuestDoc[]` — фільтрує та сортує квести, видимі конкретному персонажу.
- `getQuestRecipients(quest, characters): CharacterDoc[]` — повертає список актуальних персонажів, які мають отримати нагороду: усі поточні персонажі для `scope === 'party'` або лише ті, чиї `id` є в `assigneeIds` (видалені персонажі безпечно ігноруються).
- `hasNumericReward(quest): boolean` — `true`, якщо `(quest.rewardXp ?? 0) > 0 || (quest.rewardBits ?? 0) > 0`.
- `sortQuests(quests): QuestDoc[]` — активні зверху (пріоритет категорій: `main` → `secret` → `side`, у межах категорії новіші `createdAt` вище); завершені та провалені нижче за `(completedAt ?? updatedAt)` у зворотному порядку.
- `formatRewardSummary(quest): string` — форматує рядок нагороди (напр. `"+150 ОД, +50 біт., Ключ-картка"`).

### 2.3. Збереження та real-time синхронізація (`src/services/firebase/quests.ts`)

Окрема Firestore-колекція `quests` (поточні `firestore.rules` уже дозволяють читання/запис для авторизованої сесії партії: `allow read, write: if request.auth != null`) + локальний фолбек `ow_local_quests_v1` із подією `ow-local-quests-change` та `storage`.

Експортовані функції:
- `subscribeQuests(onData, onError?)`: `onSnapshot` або підписка на `localStorage`, повертає функцію відписки.
- `forceRefreshQuests()`: `getDocsFromServer` (викликається паралельно з `forceRefreshCharacters()` у `App.tsx`).
- `saveQuest(quest)`: створює або повністю оновлює документ квесту (очищаючи `undefined`-поля перед записом у Firestore).
- `patchQuest(questId, patch)`: часткове оновлення (`objectives`, `status`, `rewardGranted`, `completedAt`, `updatedAt`).
- `deleteQuest(questId)`: видаляє документ квесту.

---

## 3. Потоки даних і завершення квесту з нагородами

### 3.1. Створення / редагування квесту
1. GM відкриває `QuestFormModal` (із шапки дашборду, зі вкладки «Квести» або через `+ Квест` на картці конкретного персонажа).
2. Якщо передано `defaultAssigneeId`, форма ініціалізується з `scope = 'assigned'` та `assigneeIds = [defaultAssigneeId]`.
3. Валідація перед збереженням:
   - `title.trim().length > 0` (обов’язково).
   - Якщо `scope === 'assigned'`, має бути вибрано щонайменше 1 персонажа.
   - `rewardXp` та `rewardBits` — порожні або невід’ємні цілі числа (`>= 0`).
   - Порожні рядки підзавдань відфільтровуються.
4. Після `saveQuest` записується подія в `events` (`actor: 'gm'`, `type: 'quest_change'`) і показується toast.

### 3.2. Перемикання підзавдань (чекліст)
- GM клікає по підзавданню прямо в `QuestCard` → викликається `patchQuest(quest.id, { objectives: nextObjectives })` без відкриття модального вікна.

### 3.3. Зміна статусу та 1-клік автовидача нагороди
Коли GM завершує активний квест (`completeQuest(quest, grantRewards)`):
- Якщо `grantRewards === true` **і** `!quest.rewardGranted` **і** `hasNumericReward(quest)`:
  1. Локальний прапорець блокування (`busyQuestId`) запобігає повторному кліку під час асинхронної операції.
  2. Першим записом оновлюється сам квест: `patchQuest(quest.id, { status: 'completed', rewardGranted: true, completedAt: now })`.
  3. Знаходяться `recipients = getQuestRecipients(quest, characters)`.
  4. Для кожного персонажа з `recipients` виконується `patchCharacter(char.id, patch)` із додаванням `rewardXp` та/або `rewardBits`.
  5. У `events` додається підсумкова подія (`characterId: 'party'` або id єдиного персонажа, `characterName`: «Уся партія» або імена отримувачів, `type: 'quest_change'`, `summary`: `Виконано квест «...» (+150 ОД, +50 біт.)`).
- Якщо `grantRewards === false`: оновлюється лише `{ status: 'completed', completedAt: now }` + запис у `events`.
- Якщо квест переводиться у `failed` або повертається в `active`: змінюється лише `status` (прапорець `rewardGranted` ніколи не скидається, щоб унеможливити випадкове повторне нарахування нагороди).

---

## 4. Компоненти інтерфейсу

| Компонент | Файл | Відповідальність |
|---|---|---|
| `QuestCard` | `src/components/quests/QuestCard.tsx` | Відображення картки квесту в стилі Halcyon (категорія, статус, виконавці, опис, чекліст, нагорода з бейджем «Видано ✓»). У `mode="gm"` показує `gmNotes`, клікабельний чекліст і кнопки дій (`Виконано + нагорода`, `Виконано`, `Провалено`, `Повернути`, `Редагувати`, `Видалити`). У `mode="player"` — суворо read-only, `gmNotes` не рендериться. |
| `QuestFormModal` | `src/components/quests/QuestFormModal.tsx` | Модальне вікно створення/редагування квесту (закриття по `Esc` та кліку на фон, додавання/видалення кроків чеклісту, вибір `Уся партія` або чекбокси персонажів, поля нагороди та нотатки GM). |
| `GmQuestsPanel` | `src/components/quests/GmQuestsPanel.tsx` | Вкладка керування квестами на дашборді GM: фільтр за статусом (`Активні`, `Виконані`, `Провалені`, `Усі`), фільтр за виконавцем (`Усі`, `Уся партія`, або конкретний персонаж), список `QuestCard` та порожній стан із кнопкою створення. |
| `GmDashboardPage` | `src/pages/GmDashboardPage.tsx` | Кнопка `+ Новий квест` у шапці; перемикач вкладок `Партія (N) | Квести (M)` у лівій 8-колонковій області (лог подій праворуч залишається закріпленим на обох вкладках); на картці кожного персонажа — компактний бейдж кількості активних квестів (клік відкриває вкладку «Квести» з фільтром по цьому персонажу) та швидка кнопка `+ Квест`. |
| `EventLogPanel` | `src/components/gm/EventLogPanel.tsx` | Додається колір індикатора для `quest_change` (`border-l-violet-700`). |

---

## 5. Обробка помилок і тестування

- **Помилки мережі / Firestore:** дії збереження, видалення й автовидачі обгортаються в `try/catch` із відображенням зрозумілого toast-повідомлення та коректним зняттям стану завантаження.
- **Видалені персонажі:** якщо персонажа видалено після призначення квесту, його ID не ламає рендер (показується лише існуючий список або «Персонажа видалено», а при видачі нагороди він пропускається).
- **Автоматичні тести (`src/domain/quests.test.ts`):**
  1. Видимість спільних, вибіркових і таємних квестів (`isQuestVisibleToCharacter`, `filterQuestsForCharacter`).
  2. Розрахунок отримувачів нагороди (`getQuestRecipients`), включно зі сценарієм видаленого персонажа.
  3. Сортування квестів за статусом, категорією та часом (`sortQuests`).
  4. Визначення наявності числової нагороди та форматування опису (`hasNumericReward`, `formatRewardSummary`).
- **Перевірка збірки:** `npm run typecheck`, `npm test`, `npm run build`.
