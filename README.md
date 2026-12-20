# Позамежні світи — Онлайн-компаньйон для НРІ

> Веб-компаньйон у реальному часі для настільно-рольової кампанії у всесвіті **The Outer Worlds**, стилізований під ретро-футуристичну корпоративну анкету Halcyon.

![React 19](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-0f172a?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![Firebase](https://img.shields.io/badge/Firebase-Firestore_%26_Hosting-1e2629?style=flat-square&logo=firebase&logoColor=ffca28)
![Vitest](https://img.shields.io/badge/Тести-58_пройдено-1e4e5f?style=flat-square&logo=vitest&logoColor=e8a317)

---

## Скриншоти

<!-- Покладіть скриншоти у папку docs/screenshots/ з цими назвами або замініть шляхи нижче -->

### Аркуш персонажа
![Аркуш персонажа](docs/screenshots/character-sheet.png)

### Панель Ведучого (GM)
![Панель Ведучого](docs/screenshots/gm-dashboard.png)

### Система репутації та Довідник правил
![Система репутації](docs/screenshots/reputation.png)

---

## Основні можливості

### Аркуш гравця
- **Автентична A4-анкета + мобільний режим** — адаптивна верстка з вкладками на смартфоні та миттєвою синхронізацією змін у реальному часі.
- **Матриця навичок 8×19 із чернеткою прокачування** — автоматичний підрахунок рівня, очок навичок, бонусів професій і обмежень рис (включно з фемінітивами).
- **Бойові ресурси й травми к20** — інтерактивний облік ОЗ, броні, бітів, активних травм, інвентарю та нотаток.
- **Квести та репутація з фракціями** — відстеження активних завдань і двостороння шкала відносин (`-10 .. +10`) з урахуванням рис персонажа (`Метикуватий`, `Язикатий`, `Неуважний`).

### Панель Ведучого (GM)
- **Огляд партії в реальному часі** — ОЗ, броня, рівень, навички всіх гравців на одному екрані та швидкий перехід у редагування будь-якої анкети.
- **Конструктор квестів** — партійні, персональні та таємні завдання, цілі, розгалуження сюжету з окремими нагородами ОД/бітами.
- **Система репутації з окремою історією** — динамічний список фракцій (із приховуванням від гравців), крок `0.5`, швидкі зміни для всієї партії або окремого персонажа та власний журнал змін із коментарями.
- **Редагований Довідник правил** — блочний редактор вкладок, тексту/списків, карток і таблиць із підсвіткою комірок/рядків та постійним Undo/Redo.
- **Гнучка система рівнів** — налаштування порогів ОД, кількості рівнів і формули очок навичок із попереднім переглядом впливу на партію до збереження.

---

## Стек і структура

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite 6
- **Backend / Sync:** Firebase Auth, Cloud Firestore, Firebase Hosting
- **Тестування:** Vitest (58 unit-тестів чистої доменної логіки)

```text
src/
├── domain/          # Чиста ігрова математика (рівні, навички, квести, репутація, довідник) + тести
├── components/      # UI-модулі: sheet/, gm/, quests/, reputation/, reference/, layout/
├── pages/           # Екрани: Login, RoleSelect, CharacterSheet, GmDashboard
├── services/        # Інтеграція з Firebase Firestore / Auth (+ локальний фолбек)
└── hooks/           # Стан ролі та сесії
```

---

## Швидкий старт

```bash
npm install
npm run dev
```

Без налаштованих ключів Firebase застосунок автоматично запускається в **демо-режимі** на `localStorage` — можна одразу переглядати й тестувати інтерфейс локально.

### Підключення Firebase
Створіть `.env.local` на основі `.env.example` і заповніть конфігурацію вашого Firebase-проєкту:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_PARTY_EMAIL=party@outer-worlds.local
VITE_GM_EMAIL=gm@outer-worlds.local
```

---

## Команди

| Команда | Опис |
| :--- | :--- |
| `npm run dev` | Локальний dev-сервер (Vite) |
| `npm test` | Запуск усіх unit-тестів (Vitest) |
| `npm run typecheck` | Перевірка типів TypeScript |
| `npm run build` | Production-збірка в `dist/` |
| `npx firebase-tools deploy` | Деплой на Firebase Hosting та правил Firestore |

---

*Некомерційний фан-проєкт для домашньої НРІ-кампанії за мотивами всесвіту The Outer Worlds.*
