# «Позамежні світи» (Інтерактивний компаньйон) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Побудувати адаптивний real-time вебзастосунок-компаньйон «Позамежні світи» в естетиці корпоративного бланку *Halcyon* із підтримкою інтерактивних карток персонажів, створення/редагування анкет, панелі ведучого (GM) та деплоєм на Firebase Hosting.

**Architecture:** Статичний SPA на React 19 + TypeScript + Vite + Tailwind CSS v4 підключений напряму до Firebase (Email/Password Auth, Cloud Firestore real-time `onSnapshot` + `getDocsFromServer`, Firebase Hosting на безкоштовному плані Spark). Уся ігрова математика (ОЗ, броня 0–5, рівні 0–10, бюджет навичок, бонус професії `+1`, «Визначний ум», «Дурень», м’яка перевірка рис) винесена в чистий тестований доменний шар `src/domain/`, а зображення з форми створення стискаються клієнтським Canvas у легкий WebP (~30–50 КБ), що не потребує Firebase Storage.

**Tech Stack:** React 19, TypeScript (strict), Vite, Tailwind CSS v4, Lucide React, Firebase Web SDK v11+ (Auth, Firestore), Vitest, Testing Library, Firebase Hosting + Firebase MCP.

## Global Constraints

- **Мова інтерфейсу:** Увесь UI, повідомлення, мітки, назви навичок/рис/професій та лог подій — **українською мовою**.
- **Точна структура навичок (строго за бланком і специфікацією):** 8 основних навичок і 19 вузьких піднавичок, кожна `0..5`:
  1. Ближній бій (`melee`): Сила (`strength`), Влучання (`meleeAccuracy`)
  2. Дистанційний бій (`ranged`): Влучання (`rangedAccuracy`), Шкода (`damage`)
  3. Вибухівка (`explosives`): Складання (`crafting`), Метання (`throwing`)
  4. Захист (`defense`): Ухилення (`dodge`), Блок (`block`)
  5. Спостережливість (`perception`): Зір (`sight`), Слух (`hearing`)
  6. Потаємність (`stealth`): Скрадання (`sneak`), Злам (`lockpick`), Хакерство (`hacking`)
  7. Розмова (`speech`): Переконання (`persuasion`), Брехня (`lie`), Погрози (`intimidation`)
  8. Техніка (`tech`): Інженерія (`engineering`), Медицина (`medicine`), Наука (`science`)
- **Шкала рівнів (0–10):** `0: 0`, `1: 250`, `2: 500`, `3: 850`, `4: 1250`, `5: 1750`, `6: 2500`, `7: 3500`, `8: 5000`, `9: 7000`, `10: 10000`.
- **Бюджет очок навичок:** старт `2` (`3` з рисою *«Визначний ум»*), `+3` за кожен рівень `1..10`, додатково `+1` на рівнях `3`, `6`, `9` за *«Визначний ум»*.
- **Здоров’я (ОЗ):** база `15`, `+10` для *«Непробивний»*, `-5` для *«Хворобливий»* (індивідуальний максимум, без шаблону `/15`).
- **Броня:** 5 зірочок (`0..5`), клікабельна на картці персонажа.
- **Професійний бонус `+1`:** автоматично безкоштовний (не витрачає очки рівня; для вузької навички діє навіть якщо основна `< 5`), сумарна стеля будь-якої навички — `5`.
- **Риса «Дурень»:** блокує 3 обрані основні навички (та їхні вузькі піднавички) з візуальним червоним закресленням.
- **MVP межі:** без кидків кубиків, без генератора травм, без ініціативи, без масового нарахування досвіду/бітів, без статусів персонажів (*Активні/Запасні/Вільні/Архів*), 100% безкоштовний Firebase Spark-план.
- **Початкові персонажі кампанії:** Гріша Ковшовий (з `аркуш персонажа - Гріша Ковшовий.jpg`) та Волтер Ватт (з `Волтер Ватт (персонаж 1).pdf`).

---

## File Structure Map

```text
outer-worlds/
├── .gitignore
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html
├── firebase.json
├── .firebaserc
├── firestore.rules
├── firestore.indexes.json
├── public/
│   └── assets/
│       ├── portraits/
│       │   ├── grisha-kovshovyi.webp
│       │   └── walter-watt.webp
│       └── signatures/
│           ├── grisha-kovshovyi.png
│           └── walter-watt.png
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── domain/
│   │   ├── types.ts                  # Усі доменні та Firestore-типи
│   │   ├── constants.ts              # 8×19 навичок, 11 рис, 18 професій, 28 архетипів, шкала ОД, к20 травми, зброя, корпорації
│   │   ├── rules.ts                  # Чисті формули розрахунку ОЗ, рівня, очок, навичок, м’яких попереджень
│   │   └── rules.test.ts             # Vitest юніт-тести (включно з кейсами Гріші та Волтера)
│   ├── utils/
│   │   ├── imageCompress.ts          # Стиснення завантажених фото у WebP Data URL (Canvas)
│   │   └── imageCompress.test.ts     # Тести ресайзу/валідації файлів
│   ├── data/
│   │   └── seedCharacters.ts         # Стартові анкети: Гріша Ковшовий та Волтер Ватт
│   ├── services/
│   │   └── firebase/
│   │       ├── config.ts             # Ініціалізація Firebase App, Auth, Firestore
│   │       ├── auth.ts               # Вхід спільним паролем, вихід, persistence
│   │       ├── pin.ts                # SHA-256 хешування та перевірка 4-значного GM PIN
│   │       ├── pin.test.ts           # Юніт-тести GM PIN
│   │       ├── characters.ts         # onSnapshot, getDocsFromServer, CRUD, seed
│   │       ├── events.ts             # Запис подій та підписка на останні 50 подій
│   │       └── meta.ts               # Підписка та оновлення meta/campaign (GM PIN)
│   ├── hooks/
│   │   ├── useSessionRole.ts         # Збереження обраної ролі/персонажа у localStorage
│   │   └── useDebouncedSave.ts       # Дебаунс-автозбереження (~800мс) з індикатором стану
│   ├── components/
│   │   ├── layout/
│   │   │   └── TopBar.tsx            # Верхня панель: лого, «Оновити дані», «Довідник», «Змінити роль / Вийти»
│   │   ├── reference/
│   │   │   └── RulesReferenceDrawer.tsx # Висувний довідник (к20 травми, перевірки к6, зброя, риси/професії)
│   │   ├── sheet/
│   │   │   ├── SkillIcons.tsx        # 8 кастомних SVG-іконок навичок за референсом паперового бланку
│   │   │   ├── HalcyonStamps.tsx     # SVG-штампи: Halcyon, Hephaestos, СПЛАЧЕНО, лого The Outer Worlds
│   │   │   ├── HealthCertificate.tsx # «Довідка про здоров’я» зі скріпкою, печаткою та +/- ОЗ контролами
│   │   │   ├── ArmorStars.tsx        # 5 клікабельних зірочок броні (0..5)
│   │   │   ├── LevelXpPanel.tsx      # Таблиця рівнів 1–10, прогрес ОД, кнопка +ОД, бейдж вільних очок
│   │   │   ├── SkillMatrix.tsx       # Матриця 8×19 навичок, чернетка, «Підтвердити прокачування», «Дурень»
│   │   │   ├── InjuriesPanel.tsx     # Активні травми + швидкий вибір зі списку к20 або вільний текст
│   │   │   ├── BioAndNotesPanel.tsx  # Портрет, метадані, пасивні бонуси, біти, автобіографія, інвентар, нотатник
│   │   │   └── CharacterFormModal.tsx# Модалка створення/редагування анкети (+ завантаження фото WebP)
│   │   └── gm/
│   │       ├── EventLogPanel.tsx     # Стрічка останніх 50 подій у реальному часі
│   │       ├── GmPinModal.tsx        # Запит 4-значного PIN для входу в панель GM
│   │       └── GmSettingsModal.tsx   # Налаштування/вимкнення GM PIN та імпорт стартових анкет
│   └── pages/
│       ├── LoginPage.tsx             # Екран входу за спільним паролем компанії
│       ├── RoleSelectPage.tsx        # Вибір GM або персонажа + кнопка створення нової анкети
│       ├── CharacterSheetPage.tsx    # Інтерактивний бланк (ПК-макет Halcyon + мобільна шапка й 3 вкладки)
│       └── GmDashboardPage.tsx       # Компактний дашборд партії + редагування анкет + лог подій
```

---

### Task 1: Project Scaffolding, Git Init & Firebase Setup

**Files:**
- Create: `.gitignore`, `.env.example`, `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/index.css`, `src/App.tsx`
- Create: `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`

**Interfaces:**
- Produces: Налаштований Vite + React 19 + TS + Tailwind v4 + Vitest workspace та ініціалізований Firebase-проєкт (Firestore + Hosting + Auth config).

- [ ] **Step 1: Initialize Git repository and create `.gitignore`**

Run: `git init`

Create `.gitignore`:
```gitignore
node_modules/
dist/
.env
.env.local
.env.*.local
.firebase/
firebase-debug.log
firestore-debug.log
ui-debug.log
```

- [ ] **Step 2: Create `package.json` and install dependencies**

Create `package.json`:
```json
{
  "name": "outer-worlds-companion",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "firebase": "^11.6.0",
    "lucide-react": "^0.511.0",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.4",
    "@types/react": "^19.1.2",
    "@types/react-dom": "^19.1.2",
    "@vitejs/plugin-react": "^4.4.1",
    "jsdom": "^26.1.0",
    "tailwindcss": "^4.1.4",
    "typescript": "^5.8.3",
    "vite": "^6.3.2",
    "vitest": "^3.1.2"
  }
}
```

Run: `npm install`
Expected: `added ... packages` with exit code 0.

- [ ] **Step 3: Create TypeScript, Vite, and HTML configuration**

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

Create `vite.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
```

Create `index.html`:
```html
<!doctype html>
<html lang="uk">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Позамежні світи — Анкета Halcyon</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Oswald:wght@500;600;700&family=PT+Serif:ital,wght@0,400;0,700;1,400&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="bg-[#ebe5d8] text-[#1c1b18] antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `src/index.css`:
```css
@import "tailwindcss";

@theme {
  --font-display: "Oswald", sans-serif;
  --font-mono: "IBM Plex Mono", monospace;
  --font-serif: "PT Serif", Georgia, serif;
  --color-halcyon-paper: #faf7f0;
  --color-halcyon-cream: #f2e8d5;
  --color-halcyon-desk: #e5ddd0;
  --color-halcyon-ink: #1b1a17;
  --color-halcyon-gold: #e8a317;
  --color-halcyon-stamp: #c82333;
  --color-halcyon-teal: #1e4e5f;
}

.paper-card {
  background-color: var(--color-halcyon-paper);
  background-image: radial-gradient(rgba(27, 26, 23, 0.03) 1px, transparent 0);
  background-size: 16px 16px;
}

.health-slip {
  background-color: #dcd3c1;
  background-image: linear-gradient(135deg, rgba(255, 255, 255, 0.28) 0%, rgba(160, 145, 118, 0.14) 100%);
}

.bio-card {
  background-color: #f6e1d3;
  background-image: repeating-linear-gradient(
    transparent,
    transparent 27px,
    rgba(27, 26, 23, 0.25) 27px,
    rgba(27, 26, 23, 0.25) 28px
  );
}
```

Create `src/main.tsx` and placeholder `src/App.tsx`:
```tsx
// src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

```tsx
// src/App.tsx
export function App() {
  return <main className="p-6 font-mono">Позамежні світи — Halcyon</main>;
}
```

- [ ] **Step 4: Create Firebase project and config via Firebase MCP**

Use Firebase MCP tools (`firebase_create_project`, `firebase_create_app`, `firebase_get_sdk_config`) to create project (e.g. `outer-worlds-halcyon` or unique suffix), register Web App, and save SDK keys into `.env.local` (and keys template into `.env.example`):

Create `.env.example`:
```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_PARTY_EMAIL=party@outer-worlds.local
```

Create `firebase.json`:
```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

Create `firestore.rules`:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

Create `firestore.indexes.json`:
```json
{
  "indexes": [],
  "fieldOverrides": []
}
```

- [ ] **Step 5: Verify build and commit**

Run: `npm run build`
Expected: `dist/` built cleanly with 0 TypeScript errors.

```bash
git add .gitignore .env.example package.json package-lock.json tsconfig.json vite.config.ts index.html firebase.json .firebaserc firestore.rules firestore.indexes.json src/main.tsx src/index.css src/App.tsx
git commit -m "chore: scaffold Vite React TS Tailwind app and Firebase config"
```

---

### Task 2: Domain Constants & Game Rules Engine (TDD)

**Files:**
- Create: `src/domain/types.ts`
- Create: `src/domain/constants.ts`
- Create: `src/domain/rules.ts`
- Test: `src/domain/rules.test.ts`

**Interfaces:**
- Produces:
  - Types: `MainSkillId`, `SubSkillId`, `TraitId`, `ProfessionId`, `CorporationId`, `CharacterDoc`, `CharacterDraftSkills`, `ComputedCharacterStats`, `GameEventDoc`, `GameEventType`, `CampaignMetaDoc`
  - Constants: `MAIN_SKILLS`, `SUB_SKILLS`, `TRAITS`, `PROFESSIONS`, `ARCHETYPES`, `CORPORATIONS`, `LEVEL_THRESHOLDS`, `INJURY_TABLE_D20`, `CHECK_FAILURE_TABLE`, `MELEE_WEAPONS`, `RANGED_WEAPONS`, `MAX_SKILL_LEVEL`, `MAX_ARMOR`
  - Functions: `createEmptyMainSkills()`, `createEmptySubSkills()`, `calculateMaxHp(traitIds)`, `calculateLevel(xp)`, `getNextLevelXp(level)`, `calculateTotalSkillPoints(level, traitIds)`, `getProfessionSkillBonus(professionId)`, `validateTraitsSoft(traitIds)`, `computeCharacterStats(character, draft?)`, `canIncrementMainSkill(stats, skillId)`, `canDecrementDraftMainSkill(character, draft, skillId)`, `canIncrementSubSkill(stats, subSkillId)`, `canDecrementDraftSubSkill(character, draft, subSkillId)`

- [ ] **Step 1: Create `src/domain/types.ts` and `src/domain/constants.ts`**

Create `src/domain/types.ts` with all exact strongly-typed interfaces matching `TECH_STACK.md` (`MainSkillId`, `SubSkillId`, `TraitId`, `ProfessionId`, `CorporationId`, `CharacterDoc`, `GameEventDoc`, `CampaignMetaDoc`, `ComputedCharacterStats`).

Create `src/domain/constants.ts` containing verbatim data from `Правила Позамежні світи.md` and `Специфікація проєкту Позамежні світи.md`:
- `LEVEL_THRESHOLDS = [0, 250, 500, 850, 1250, 1750, 2500, 3500, 5000, 7000, 10000] as const`
- All 8 main skills & 19 sub-skills mapped to parent main skill IDs
- All 11 traits (7 positive: `tough_nut`, `brilliant_mind`, `agile`, `incredibly_resilient`, `shrewd`, `lucky`, `impenetrable`; 4 negative: `loudmouth`, `fool`, `oblivious`, `sickly`) with exact Ukrainian names, descriptions, and `polarity: 'positive' | 'negative'`
- All 18 professions with exact Ukrainian names, bonus description, and structured `skillBonus?: { kind: 'main'; id: MainSkillId } | { kind: 'sub'; id: SubSkillId }` or `passiveEffect?: string`
- All 28 example archetypes
- `INJURY_TABLE_D20` (20..1), `CHECK_FAILURE_TABLE`, `MELEE_WEAPONS`, `RANGED_WEAPONS`
- `CORPORATIONS` (`hephaestos`, `halcyon`, `spacers_choice`, `auntie_cleo`, `msi`, `sublight`, `none`)
- `ACCENT_COLORS` (`#2f6df6` Cobalt Blue like Grisha, `#e8966e` Coral Peach like Walter, `#2d8a6e` Halcyon Teal, `#c97b18` Amber Gold, `#9b3a4a` Crimson)

- [ ] **Step 2: Write failing tests in `src/domain/rules.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  calculateLevel,
  calculateMaxHp,
  calculateTotalSkillPoints,
  canIncrementMainSkill,
  canIncrementSubSkill,
  computeCharacterStats,
  createEmptyMainSkills,
  createEmptySubSkills,
  validateTraitsSoft,
} from './rules';
import type { CharacterDoc } from './types';

function makeChar(overrides: Partial<CharacterDoc> = {}): CharacterDoc {
  return {
    id: 'test-1',
    name: 'Тест',
    professionId: 'electrician',
    archetype: 'Розвідник',
    traitIds: [],
    corporation: 'hephaestos',
    accentColor: '#2f6df6',
    biography: '',
    biometrics: '',
    hpCurrent: 15,
    armor: 0,
    xp: 0,
    bits: 0,
    injuries: [],
    inventory: '',
    notes: '',
    lockedMainSkills: createEmptyMainSkills(),
    lockedSubSkills: createEmptySubSkills(),
    blockedMainSkills: [],
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe('Game rules engine', () => {
  it('calculates max HP with base 15, +10 Impenetrable, -5 Sickly', () => {
    expect(calculateMaxHp([])).toBe(15);
    expect(calculateMaxHp(['impenetrable'])).toBe(25);
    expect(calculateMaxHp(['sickly'])).toBe(10);
    expect(calculateMaxHp(['impenetrable', 'sickly'])).toBe(20);
  });

  it('calculates levels 0..10 accurately at exact thresholds', () => {
    expect(calculateLevel(0)).toBe(0);
    expect(calculateLevel(249)).toBe(0);
    expect(calculateLevel(250)).toBe(1);
    expect(calculateLevel(500)).toBe(2);
    expect(calculateLevel(850)).toBe(3);
    expect(calculateLevel(1250)).toBe(4);
    expect(calculateLevel(1750)).toBe(5);
    expect(calculateLevel(2500)).toBe(6);
    expect(calculateLevel(3500)).toBe(7);
    expect(calculateLevel(5000)).toBe(8);
    expect(calculateLevel(7000)).toBe(9);
    expect(calculateLevel(10000)).toBe(10);
    expect(calculateLevel(15000)).toBe(10);
  });

  it('calculates total skill points with and without Brilliant Mind', () => {
    expect(calculateTotalSkillPoints(0, [])).toBe(2);
    expect(calculateTotalSkillPoints(1, [])).toBe(5);
    expect(calculateTotalSkillPoints(3, [])).toBe(11);
    expect(calculateTotalSkillPoints(10, [])).toBe(32);

    expect(calculateTotalSkillPoints(0, ['brilliant_mind'])).toBe(3);
    expect(calculateTotalSkillPoints(2, ['brilliant_mind'])).toBe(9);
    expect(calculateTotalSkillPoints(3, ['brilliant_mind'])).toBe(13);
    expect(calculateTotalSkillPoints(6, ['brilliant_mind'])).toBe(23);
    expect(calculateTotalSkillPoints(7, ['brilliant_mind'])).toBe(26);
    expect(calculateTotalSkillPoints(9, ['brilliant_mind'])).toBe(33);
    expect(calculateTotalSkillPoints(10, ['brilliant_mind'])).toBe(36);
  });

  it('validates Grisha Kovshovyi: Diggers free +1 Strength, 25 HP, Fool blocks 3 skills', () => {
    const grisha = makeChar({
      name: 'Гріша Ковшовий',
      professionId: 'digger',
      traitIds: ['incredibly_resilient', 'impenetrable', 'fool'],
      xp: 0,
      lockedMainSkills: { ...createEmptyMainSkills(), melee: 1, defense: 1 },
      blockedMainSkills: ['stealth', 'speech', 'tech'],
    });
    const stats = computeCharacterStats(grisha);
    expect(stats.maxHp).toBe(25);
    expect(stats.level).toBe(0);
    expect(stats.totalPoints).toBe(2);
    expect(stats.spentPoints).toBe(2);
    expect(stats.unspentPoints).toBe(0);
    expect(stats.effectiveMainSkills.melee).toBe(1);
    expect(stats.effectiveSubSkills.strength).toBe(1); // free profession bonus even when melee < 5
    expect(canIncrementMainSkill(stats, 'stealth')).toBe(false);
    expect(canIncrementSubSkill(stats, 'strength')).toBe(false); // melee < 5 and 0 unspent points
  });

  it('validates Walter Watt: Level 7, Brilliant Mind, 10 HP, 24 spent / 2 unspent, Engineering unlocked at Tech 5', () => {
    const walter = makeChar({
      name: 'Волтер Ватт',
      professionId: 'electrician',
      traitIds: ['brilliant_mind', 'shrewd', 'sickly'],
      xp: 3500,
      lockedMainSkills: {
        ...createEmptyMainSkills(),
        melee: 4,
        ranged: 4,
        perception: 4,
        stealth: 5,
        speech: 1,
        tech: 5,
      },
      lockedSubSkills: { ...createEmptySubSkills(), engineering: 1 },
    });
    const stats = computeCharacterStats(walter);
    expect(stats.maxHp).toBe(10);
    expect(stats.level).toBe(7);
    expect(stats.totalPoints).toBe(26);
    expect(stats.spentPoints).toBe(24);
    expect(stats.unspentPoints).toBe(2);
    expect(canIncrementSubSkill(stats, 'engineering')).toBe(true);
    expect(canIncrementSubSkill(stats, 'strength')).toBe(false); // melee is 4 < 5
  });

  it('caps skill with profession bonus at 5 and provides soft trait warnings', () => {
    const miner = makeChar({
      professionId: 'blaster', // +1 explosives
      xp: 1750,
      lockedMainSkills: { ...createEmptyMainSkills(), explosives: 4 },
    });
    const stats = computeCharacterStats(miner);
    expect(stats.effectiveMainSkills.explosives).toBe(5);
    expect(canIncrementMainSkill(stats, 'explosives')).toBe(false);
    expect(canIncrementSubSkill(stats, 'crafting')).toBe(true);

    expect(validateTraitsSoft(['impenetrable'])).toEqual([]);
    expect(validateTraitsSoft(['impenetrable', 'lucky']).length).toBeGreaterThan(0);
    expect(validateTraitsSoft(['impenetrable', 'lucky', 'sickly'])).toEqual([]);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- src/domain/rules.test.ts`
Expected: FAIL because `src/domain/rules.ts` does not exist yet.

- [ ] **Step 4: Implement `src/domain/rules.ts`**

Implement all pure deterministic calculations cleanly in `src/domain/rules.ts` matching all assertions and edge cases (including draft skill overlays, profession bonus cap at 5, blocked main + child sub-skills from `fool`, and soft warnings for traits & `fool` needing 3 blocked skills).

- [ ] **Step 5: Run tests and commit**

Run: `npm test`
Expected: All tests in `src/domain/rules.test.ts` PASS.

```bash
git add src/domain/
git commit -m "feat(domain): add Outer Worlds rules constants and tested rules engine"
```

---

### Task 3: Client-Side WebP Image Compression & Initial Seed Assets

**Files:**
- Create: `src/utils/imageCompress.ts`
- Test: `src/utils/imageCompress.test.ts`
- Create: `public/assets/portraits/grisha-kovshovyi.webp` (cropped from `аркуш персонажа - Гріша Ковшовий.jpg`)
- Create: `public/assets/signatures/grisha-kovshovyi.png`
- Create: `public/assets/portraits/walter-watt.webp` (extracted/cropped from `Волтер Ватт (персонаж 1).pdf`)
- Create: `public/assets/signatures/walter-watt.png`
- Create: `src/data/seedCharacters.ts`

**Interfaces:**
- Consumes: `CharacterDoc`, `createEmptyMainSkills`, `createEmptySubSkills` from `src/domain/`
- Produces:
  - `compressImageToWebpDataUrl(file: File, options?: { maxDimension?: number; quality?: number }): Promise<string>`
  - `computeScaledDimensions(width: number, height: number, maxDimension: number): { width: number; height: number }`
  - `SEED_CHARACTERS: CharacterDoc[]` (Гріша Ковшовий + Волтер Ватт)

- [ ] **Step 1: Write failing test in `src/utils/imageCompress.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { computeScaledDimensions } from './imageCompress';

describe('computeScaledDimensions', () => {
  it('keeps dimensions unchanged when within maxDimension', () => {
    expect(computeScaledDimensions(300, 200, 480)).toEqual({ width: 300, height: 200 });
  });

  it('scales landscape images proportionally', () => {
    expect(computeScaledDimensions(1000, 500, 400)).toEqual({ width: 400, height: 200 });
  });

  it('scales portrait images proportionally', () => {
    expect(computeScaledDimensions(600, 1200, 480)).toEqual({ width: 240, height: 480 });
  });
});
```

- [ ] **Step 2: Run test to verify failure, then implement `src/utils/imageCompress.ts`**

Run: `npm test -- src/utils/imageCompress.test.ts` -> Expected: FAIL.
Implement `computeScaledDimensions` and `compressImageToWebpDataUrl` (with fallback to JPEG if WebP isn't supported and size validation <= 5 MB source).
Run: `npm test -- src/utils/imageCompress.test.ts` -> Expected: PASS.

- [ ] **Step 3: Extract portrait and signature assets for Grisha and Walter into `public/assets/`**

Use a small Node/PowerShell/Python image-crop helper (checking available tools like Sharp/Python Pillow/System.Drawing) to cleanly crop:
- `public/assets/portraits/grisha-kovshovyi.webp` and `public/assets/signatures/grisha-kovshovyi.png` from `аркуш персонажа - Гріша Ковшовий.jpg`
- `public/assets/portraits/walter-watt.webp` and `public/assets/signatures/walter-watt.png` from `Волтер Ватт (персонаж 1).pdf`

- [ ] **Step 4: Create `src/data/seedCharacters.ts`**

Populate exact records for **Гріша Ковшовий** (`id: 'grisha-kovshovyi'`) and **Волтер Ватт** (`id: 'walter-watt'`) matching both character sheets verbatim.

- [ ] **Step 5: Verify and commit**

Run: `npm test && npm run typecheck`
Expected: PASS.

```bash
git add src/utils/ src/data/ public/assets/
git commit -m "feat(assets): add WebP image compressor and Grisha/Walter seed data"
```

---

### Task 4: Firebase Services Layer (Auth, Firestore Real-time, Events, GM PIN)

**Files:**
- Create: `src/services/firebase/config.ts`
- Create: `src/services/firebase/auth.ts`
- Create: `src/services/firebase/pin.ts`
- Test: `src/services/firebase/pin.test.ts`
- Create: `src/services/firebase/characters.ts`
- Create: `src/services/firebase/events.ts`
- Create: `src/services/firebase/meta.ts`
- Create: `src/hooks/useSessionRole.ts`
- Create: `src/hooks/useDebouncedSave.ts`

**Interfaces:**
- Consumes: `CharacterDoc`, `GameEventDoc`, `GameEventType`, `CampaignMetaDoc` from `src/domain/types.ts`, `SEED_CHARACTERS` from `src/data/seedCharacters.ts`
- Produces:
  - `auth`, `db`, `PARTY_EMAIL`, `isFirebaseConfigured`
  - `loginWithPartyPassword(password: string): Promise<void>`, `logoutParty(): Promise<void>`, `subscribeAuth(cb)`
  - `hashPin(pin: string): Promise<string>`, `verifyPin(pin: string, hash: string): Promise<boolean>`
  - `subscribeCharacters(onData, onError)`, `forceRefreshCharacters(): Promise<CharacterDoc[]>`, `saveCharacter(char: CharacterDoc): Promise<void>`, `patchCharacter(id: string, patch: Partial<CharacterDoc>): Promise<void>`, `deleteCharacter(id: string): Promise<void>`, `seedInitialCharactersIfEmpty(): Promise<number>`
  - `logGameEvent(event: Omit<GameEventDoc, 'id' | 'createdAt'>): Promise<void>`, `subscribeGameEvents(onData, onError)`
  - `subscribeCampaignMeta(onData, onError)`, `updateGmPinHash(hash: string | null): Promise<void>`
  - `useSessionRole()` -> `{ role, characterId, setPlayerSession, setGmSession, clearRoleSession }`
  - `useDebouncedSave(initialValue, onSave, delayMs)` -> `{ value, setValue, status: 'idle' | 'saving' | 'saved' | 'error' }`

- [ ] **Step 1: Write failing test for GM PIN hashing in `src/services/firebase/pin.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { hashPin, verifyPin } from './pin';

describe('GM PIN utilities', () => {
  it('hashes consistently and verifies matching 4-digit PINs', async () => {
    const hash = await hashPin('4242');
    expect(hash).toHaveLength(64);
    expect(await verifyPin('4242', hash)).toBe(true);
    expect(await verifyPin('0000', hash)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify failure, then implement `src/services/firebase/pin.ts`**

Run: `npm test -- src/services/firebase/pin.test.ts` -> Expected: FAIL.
Implement `hashPin` / `verifyPin` using `crypto.subtle.digest('SHA-256', ...)`.
Run: `npm test -- src/services/firebase/pin.test.ts` -> Expected: PASS.

- [ ] **Step 3: Implement Firebase config, Auth, Characters, Events, Meta services & hooks**

Create:
- `src/services/firebase/config.ts` (reads `import.meta.env.VITE_FIREBASE_*`, configures `browserLocalPersistence`)
- `src/services/firebase/auth.ts` (`signInWithEmailAndPassword` using `VITE_PARTY_EMAIL`)
- `src/services/firebase/characters.ts` (`onSnapshot`, `getDocsFromServer` for explicit force-refresh, `setDoc`, `updateDoc`, `deleteDoc`, `seedInitialCharactersIfEmpty`)
- `src/services/firebase/events.ts` (`addDoc`, `query(..., orderBy('createdAt', 'desc'), limit(50))`)
- `src/services/firebase/meta.ts` (`doc(db, 'meta', 'campaign')`)
- `src/hooks/useSessionRole.ts` (localStorage key `ow_session_v1`)
- `src/hooks/useDebouncedSave.ts` (800ms debounce, flushes cleanly, ignores remote echo while focused)

- [ ] **Step 4: Run typecheck + tests and commit**

Run: `npm run typecheck && npm test`
Expected: 0 errors, all tests PASS.

```bash
git add src/services/ src/hooks/
git commit -m "feat(firebase): add Auth, Firestore real-time sync, events, PIN and session hooks"
```

---

### Task 5: Auth Screen, Role Selection, Top Bar & Rules Reference Drawer

**Files:**
- Create: `src/components/sheet/HalcyonStamps.tsx`
- Create: `src/components/layout/TopBar.tsx`
- Create: `src/components/reference/RulesReferenceDrawer.tsx`
- Create: `src/components/gm/GmPinModal.tsx`
- Create: `src/pages/LoginPage.tsx`
- Create: `src/pages/RoleSelectPage.tsx`

**Interfaces:**
- Consumes: `auth.ts`, `characters.ts`, `meta.ts`, `pin.ts`, `constants.ts`, `rules.ts`
- Produces: Повний потік входу, вибору ролі/персонажа (з GM PIN-модалкою), верхньою навігацією та висувним Довідником правил.

- [ ] **Step 1: Create `src/components/sheet/HalcyonStamps.tsx`**

Custom crisp vector SVG components matching the paper character sheet aesthetic:
- `OuterWorldsLogo` (gold Art Deco arched emblem)
- `PaidStamp` (tilted red corporate rubber stamp «СПЛАЧЕНО / УСІ ЗБОРИ»)
- `HalcyonStamp` (distressed circular «HALCYON» stamp)
- `CorporationStamp` (`HEPHAESTOS` mountain seal + variants for other Halcyon corps)

- [ ] **Step 2: Create `src/components/layout/TopBar.tsx` and `src/components/reference/RulesReferenceDrawer.tsx`**

- `TopBar`: Halcyon badge, current mode/character label, **«Оновити дані»** button (calls `onForceRefresh` with loading spinner + subtle confirmation), **«Довідник»** button, **«Змінити персонажа / Вийти»** button.
- `RulesReferenceDrawer`: Accessible right-side slide-over drawer with 4 tabs:
  1. **Травми (к20)** — повна таблиця 20..1 із підсвіткою небезпечних травм (1–5).
  2. **Перевірки (к6)** — механіка `к6 + навичка vs ПС` і таблиця наслідків невдачі + швидкість переміщення.
  3. **Зброя** — таблиці ближньої та дистанційної зброї.
  4. **Професії та Риси** — швидкий пошук усіх 18 професій і 11 рис.

- [ ] **Step 3: Create `LoginPage.tsx`, `GmPinModal.tsx`, and `RoleSelectPage.tsx`**

- `LoginPage`: Halcyon corporate dossier cover with single password field («Пароль доступу компанії»), clear Ukrainian error messages (`auth/invalid-credential` -> «Невірний пароль доступу»), auto-focus.
- `RoleSelectPage`:
  - Prominent **«Панель Ведучого (GM)»** card (opens `GmPinModal` if `meta.gmPinHash` is set).
  - Clean responsive grid of all campaign character cards (portrait, name, profession, archetype, level badge, HP `cur/max`, Armor stars).
  - **«+ Створити анкету персонажа»** button.

- [ ] **Step 4: Verify TypeScript build and commit**

Run: `npm run build`
Expected: Clean build, 0 errors.

```bash
git add src/components/sheet/HalcyonStamps.tsx src/components/layout/ src/components/reference/ src/components/gm/GmPinModal.tsx src/pages/LoginPage.tsx src/pages/RoleSelectPage.tsx
git commit -m "feat(ui): add Login, Role Selection, TopBar, Halcyon stamps and Rules Reference drawer"
```

---

### Task 6: Interactive Halcyon Character Sheet (Desktop + Mobile)

**Files:**
- Create: `src/components/sheet/SkillIcons.tsx`
- Create: `src/components/sheet/HealthCertificate.tsx`
- Create: `src/components/sheet/ArmorStars.tsx`
- Create: `src/components/sheet/LevelXpPanel.tsx`
- Create: `src/components/sheet/SkillMatrix.tsx`
- Create: `src/components/sheet/InjuriesPanel.tsx`
- Create: `src/components/sheet/BioAndNotesPanel.tsx`
- Create: `src/pages/CharacterSheetPage.tsx`

**Interfaces:**
- Consumes: `computeCharacterStats`, `canIncrementMainSkill`, `canIncrementSubSkill`, `CONSTANTS`, `patchCharacter`, `logGameEvent`, `useDebouncedSave`
- Produces: `CharacterSheetPage` (підтримує проп `mode: 'player' | 'gm'`, `onOpenEditModal`, `onBackToGm`)

- [ ] **Step 1: Create `SkillIcons.tsx` (8 authentic skill SVGs)**

Vector SVGs replicating the 8 icons from the paper sheet:
- `melee` (схрещені шаблі)
- `ranged` (приціл-компас)
- `explosives` (граната з вибухом)
- `defense` (щит із рухом)
- `perception` (око з променями)
- `stealth` (силует, що скрадається)
- `speech` (хмарка діалогу з трьома крапками)
- `tech` (гайковий ключ і шестерня/інструменти)

- [ ] **Step 2: Create `HealthCertificate.tsx` and `ArmorStars.tsx`**

- `HealthCertificate`: Tilted paper slip styled like the original «Довідка про здоров’я» (paperclip SVG at top-right, doctor text «Лікар Дж. Острів’яненко», red «СПЛАЧЕНО» stamp). Displays interactive **`hpCurrent / hpMax`** with quick `-5 / -1 / +1 / +5` buttons and direct number edit, HP progress bar, and crimson alert banner when `hpCurrent === 0` («ОЗ впало до 0 — киньте к20 і додайте травму!» with button to open injuries/reference). Logs `hp_change` event on change.
- `ArmorStars`: 5 interactive clickable stars (`0..5`) positioned directly below the corporation seal (`CorporationStamp`). Clicking star `N` sets armor to `N` (clicking currently active highest star `N` lowers it to `N - 1`, allowing setting to `0`). Logs `armor_change`.

- [ ] **Step 3: Create `LevelXpPanel.tsx` and `SkillMatrix.tsx`**

- `LevelXpPanel`: Ornate bordered «Рівень: досвід» table (`1: 250` .. `10: 10000`) highlighting achieved levels and current level, current XP display, quick `+ОД` form (`+50`, `+100`, `+250`, custom numeric input, and in GM mode direct XP override), and bright Halcyon badge showing unspent skill points (`Вільні очки навичок: N`). Logs `xp_change`.
- `SkillMatrix`:
  - Renders all 8 main skills with 5 tall rectangular pips (`w-6 h-10`) and their 2–3 child sub-skills with 5 star/hex pips.
  - Visual states per pip:
    - **Заблоковано («Дурень»):** напівпрозорий рядок + червона рамка й діагональне перекреслення (точно як на бланку Гріші).
    - **Бонус професії (`+1`):** заповнений із золотою міткою/тултипом «Бонус професії».
    - **Зафіксовано:** суцільна заливка кольором `character.accentColor` (не можна зменшити в `player` mode; у `gm` mode можна вільно клікати в обидва боки).
    - **Чернетка (нове прокачування):** штрихована/підсвічена заливка з пульсуючим контуром, можна вільно додавати й знімати до підтвердження.
  - Sticky/inline confirmation bar whenever draft has changes: **«Підтвердити прокачування (+X)»** and **«Скинути чернетку»**. On confirm: merges draft into `lockedMainSkills`/`lockedSubSkills`, saves to Firestore, and logs `level_up_confirm` event listing upgraded skills.

- [ ] **Step 4: Create `InjuriesPanel.tsx` and `BioAndNotesPanel.tsx`**

- `InjuriesPanel`: Displays active injuries as corporate medical tags with `×` (вилікувати/видалити) button + input bar to either pick from the `INJURY_TABLE_D20` dropdown OR type custom injury text and press Enter/Add. Logs `injury_change`.
- `BioAndNotesPanel`:
  - Portrait in ornate frame + ribbon nameplate (`character.name`)
  - Underlined corporate lines: **Професія** (+ passive effect callout chip), **Архетип**, **Риси** (with hover/tap tooltip descriptions)
  - **Біти (валюта)** counter with quick `-10 / +10 / +50` and direct input (logs `bits_change`)
  - Pinned beige lined **«АВТОБІОГРАФІЯ»** card with red pushpin, biometrics footer (`Вік, Зріст...`), circular `HalcyonStamp`, and bottom signature/fingerprint block
  - **Інвентар** (`textarea` with `useDebouncedSave` ~800ms + «Збережено» status badge; NOT logged to GM events)
  - **Особистий нотатник** (`textarea` with `useDebouncedSave` ~800ms; in `gm` mode hidden behind an unobtrusive **«Показати нотатник гравця»** button per spec)

- [ ] **Step 5: Assemble `src/pages/CharacterSheetPage.tsx` (Desktop + Mobile)**

- **Desktop (`lg:`):** Faithful Halcyon paper sheet composition (2-column header with logo/portrait + fields + HealthCertificate; middle grid with SkillMatrix on left and LevelXpPanel + CorporationStamp + ArmorStars + BioCard on right; bottom panels for Active Injuries, Bits, Inventory & Notes).
- **Mobile (`< lg`):** Sticky compact top resource strip (`ОЗ`, `Броня ★`, `Біти`, `Рів. X` + unspent points indicator) + 3 thumb-friendly tabs: **«Профіль»**, **«Навички»**, **«Інвентар і Нотатки»**.

- [ ] **Step 6: Verify build and commit**

Run: `npm run build && npm test`
Expected: Clean build, all tests PASS.

```bash
git add src/components/sheet/ src/pages/CharacterSheetPage.tsx
git commit -m "feat(sheet): implement interactive Halcyon character sheet for desktop and mobile"
```

---

### Task 7: Character Creation & Full Edit Form Modal

**Files:**
- Create: `src/components/sheet/CharacterFormModal.tsx`

**Interfaces:**
- Consumes: `TRAITS`, `PROFESSIONS`, `ARCHETYPES`, `CORPORATIONS`, `MAIN_SKILLS`, `ACCENT_COLORS`, `validateTraitsSoft`, `calculateMaxHp`, `compressImageToWebpDataUrl`, `saveCharacter`, `deleteCharacter`, `logGameEvent`
- Produces: `CharacterFormModal` (`isOpen`, `mode: 'create' | 'edit'`, `isGm: boolean`, `initialCharacter?: CharacterDoc`, `onClose`, `onSaved`)

- [ ] **Step 1: Build `CharacterFormModal.tsx`**

Includes:
- Basic info: Ім’я (обов’язкове), Професія (dropdown із показом бонусу), Архетип (input + `<datalist>` з 28 варіантів), Корпорація, Колір поділок навичок, Біометрія, Автобіографія.
- Traits picker (7 позитивних / 4 негативних) із живим прев’ю **Макс. ОЗ** (`15 / 25 / 10`) та **м’яким банером-попередженням** від `validateTraitsSoft` (попереджає, але не блокує збереження).
- Conditional **«Заблоковані навички (Дурень)»** selector (до 3 з 8 основних навичок) коли обрано рису `fool`.
- Starting/current resources (ОД, ОЗ, Броня 0–5, Біти) — зручно як для старту з 0 рівня, так і для перенесення існуючих персонажів середини кампанії.
- Portrait & signature selector: кнопка **«Завантажити з пристрою»** (стискається в WebP через `compressImageToWebpDataUrl`) АБО вставка URL, із живим прев’ю.
- For GM editing existing character: додаткова кнопка **«Видалити анкету»** з підтвердженням.

- [ ] **Step 2: Verify build and commit**

Run: `npm run build`
Expected: Clean build, 0 errors.

```bash
git add src/components/sheet/CharacterFormModal.tsx
git commit -m "feat(form): add character creation and edit modal with WebP portrait upload"
```

---

### Task 8: GM Dashboard, Event Log & App Routing Integration

**Files:**
- Create: `src/components/gm/EventLogPanel.tsx`
- Create: `src/components/gm/GmSettingsModal.tsx`
- Create: `src/pages/GmDashboardPage.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `CharacterSheetPage`, `CharacterFormModal`, `EventLogPanel`, `GmSettingsModal`, `TopBar`, `RulesReferenceDrawer`, `LoginPage`, `RoleSelectPage`, all Firebase services & hooks
- Produces: Повний зібраний `App.tsx` із маршрутизацією станів (`loading` -> `login` -> `role-select` -> `player-sheet` | `gm-dashboard` | `gm-character-sheet`).

- [ ] **Step 1: Create `EventLogPanel.tsx` and `GmSettingsModal.tsx`**

- `EventLogPanel`: Compact live feed of the latest 50 events with timestamp (`HH:MM`), character name, actor badge (`GM` / `Гравець`), event icon, and summary text.
- `GmSettingsModal`:
  - Set, update, or disable optional 4-digit GM PIN (hashed via `hashPin` and stored in `meta/campaign`).
  - Button **«Завантажити стартових персонажів (Гріша та Волтер)»** (safe idempotent seed — додає лише тих, кого ще немає).

- [ ] **Step 2: Create `GmDashboardPage.tsx`**

- Compact all-party table/grid displaying every character:
  - Portrait thumbnail + Name + Profession + Level/XP
  - **ОЗ** (`hpCurrent / hpMax` with low-HP red highlight)
  - **Броня** (`★ 0..5`)
  - **Біти**
  - **Активні травми** (badges)
  - **Компактна матриця 8 навичок** (`ББ`, `ДБ`, `Виб`, `Зах`, `Спо`, `Пот`, `Роз`, `Тех` із значеннями `0..5` + розкриття вузьких піднавичок по кліку/наведенню)
  - Clean design without cluttered inline edit buttons in the table itself; clicking a character opens their full interactive sheet in **GM Mode** (повне редагування навичок + прихована кнопка «Нотатник гравця»).
- Header actions: **«+ Новий персонаж»**, **«Налаштування GM»**, toggleable/side **«Лог подій»**.

- [ ] **Step 3: Wire everything together in `src/App.tsx`**

- Subscribe to Firebase Auth state on mount.
- Once authenticated, subscribe to `characters`, `events`, and `meta/campaign` via `onSnapshot`.
- Restore last selected role/character from `useSessionRole` automatically (if character still exists).
- Provide `forceRefreshCharacters()` wired to TopBar's **«Оновити дані»** button.
- Render `RulesReferenceDrawer` and `CharacterFormModal` globally accessible from TopBar / RoleSelect / GM Dashboard / Character Sheet.

- [ ] **Step 4: Run full typecheck, tests, and production build**

Run: `npm run typecheck && npm test && npm run build`
Expected: 0 TypeScript errors, all Vitest suites PASS, clean production bundle in `dist/`.

```bash
git add src/components/gm/ src/pages/GmDashboardPage.tsx src/App.tsx
git commit -m "feat(gm): add GM dashboard, live event log, settings and full App integration"
```

---

### Task 9: Live Firebase Provisioning, Browser E2E Verification & Hosting Deploy

**Files:**
- Modify (if needed during verification): any bugfixes discovered during live browser testing.

**Interfaces:**
- Consumes: Firebase MCP (`firebase_deploy`, `firebase_read_resources`, `firebase_get_security_rules`), Playwright/Chrome DevTools MCP.
- Produces: Задеплоєний на **Firebase Hosting** робочий застосунок із налаштованим Auth, розгорнутими `firestore.rules` та завантаженими стартовими анкетами **Гріші Ковшового** й **Волтера Ватта**.

- [ ] **Step 1: Deploy Firestore rules & configure Auth party user**

- Deploy `firestore.rules` via Firebase MCP / CLI.
- Ensure Firestore database (`(default)`) and Email/Password Auth provider are enabled, and create the shared company Auth account (`party@outer-worlds.local` + узгоджений пароль).
- Verify seeding **Гріша Ковшовий** and **Волтер Ватт** into `characters` collection.

- [ ] **Step 2: Run live verification in desktop (`1440×900`) and mobile (`390×844`) viewports**

Start local preview (`npm run preview`) or test deployed Hosting URL with Playwright MCP:
1. Login with shared password -> reload page -> verify auto-login persistence.
2. Select **Гріша Ковшовий** -> verify `25 / 25 ОЗ`, Землекопач free `+1 Сила`, 3 red crossed-out skills (`Потаємність`, `Розмова`, `Техніка`), Armor stars `0 -> 3 -> 2`, HP `25 -> 20`, Bits update.
3. Select **Волтер Ватт** -> verify `10 / 10 ОЗ`, Level 7 (`3500 ОД`), 2 unspent skill points -> draft-click 1 point -> click **«Підтвердити прокачування»** -> verify pip locks and cannot be decreased in player mode.
4. Test **Інвентар** & **Нотатник** autosave (~800ms) + **«Оновити дані»** button + **«Довідник»** drawer.
5. Switch to **Панель GM** -> verify compact party overview, open character in GM edit mode (verify locked skill override & hidden «Нотатник гравця» button), verify **Лог подій** recorded HP/Armor/Bits/XP/Level-up (and did NOT log Inventory/Notes).
6. Test **«+ Створити анкету»** with soft trait warning and WebP portrait compression.
7. Verify Mobile (`390×844`): sticky header + 3 tabs (`Профіль`, `Навички`, `Інвентар і Нотатки`), zero horizontal overflow, zero console errors.

- [ ] **Step 3: Deploy production build to Firebase Hosting**

Run: `npm run build`
Deploy via Firebase MCP `firebase_deploy` (Hosting + Firestore rules).
Verify live `https://<project-id>.web.app` URL loads cleanly with 0 console errors.

- [ ] **Step 4: Final commit**

```bash
git status
git commit -m "chore: verify E2E and deploy Outer Worlds MVP to Firebase Hosting"
```
