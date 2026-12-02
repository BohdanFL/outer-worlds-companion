import type {
  CorporationId,
  MainSkillDef,
  MainSkillId,
  ProfessionDef,
  ProfessionId,
  SubSkillDef,
  SubSkillId,
  TraitDef,
  TraitId,
} from './types';

export const BASE_HP = 15;
export const IMPENETRABLE_HP_BONUS = 10;
export const SICKLY_HP_PENALTY = 5;
export const MAX_SKILL_LEVEL = 5;
export const MAX_ARMOR = 5;
export const MAX_LEVEL = 10;
export const FOOL_BLOCKED_COUNT = 3;

export const LEVEL_THRESHOLDS: readonly number[] = [
  0,     // 0
  250,   // 1
  500,   // 2
  850,   // 3
  1250,  // 4
  1750,  // 5
  2500,  // 6
  3500,  // 7
  5000,  // 8
  7000,  // 9
  10000, // 10
];

export const MAIN_SKILLS: readonly MainSkillDef[] = [
  { id: 'melee', name: 'Ближній бій', shortName: 'ББ', subSkills: ['strength', 'meleeAccuracy'] },
  { id: 'ranged', name: 'Дистанційний бій', shortName: 'ДБ', subSkills: ['rangedAccuracy', 'damage'] },
  { id: 'explosives', name: 'Вибухівка', shortName: 'Виб', subSkills: ['crafting', 'throwing'] },
  { id: 'defense', name: 'Захист', shortName: 'Зах', subSkills: ['dodge', 'block'] },
  { id: 'perception', name: 'Спостережливість', shortName: 'Спо', subSkills: ['sight', 'hearing'] },
  { id: 'stealth', name: 'Потаємність', shortName: 'Пот', subSkills: ['sneak', 'lockpick', 'hacking'] },
  { id: 'speech', name: 'Розмова', shortName: 'Роз', subSkills: ['persuasion', 'lie', 'intimidation'] },
  { id: 'tech', name: 'Техніка', shortName: 'Тех', subSkills: ['engineering', 'medicine', 'science'] },
];

export const SUB_SKILLS: readonly SubSkillDef[] = [
  { id: 'strength', name: 'Сила', parentId: 'melee' },
  { id: 'meleeAccuracy', name: 'Влучання', parentId: 'melee' },
  { id: 'rangedAccuracy', name: 'Влучання', parentId: 'ranged' },
  { id: 'damage', name: 'Шкода', parentId: 'ranged' },
  { id: 'crafting', name: 'Складання', parentId: 'explosives' },
  { id: 'throwing', name: 'Метання', parentId: 'explosives' },
  { id: 'dodge', name: 'Ухилення', parentId: 'defense' },
  { id: 'block', name: 'Блок', parentId: 'defense' },
  { id: 'sight', name: 'Зір', parentId: 'perception' },
  { id: 'hearing', name: 'Слух', parentId: 'perception' },
  { id: 'sneak', name: 'Скрадання', parentId: 'stealth' },
  { id: 'lockpick', name: 'Злам', parentId: 'stealth' },
  { id: 'hacking', name: 'Хакерство', parentId: 'stealth' },
  { id: 'persuasion', name: 'Переконання', parentId: 'speech' },
  { id: 'lie', name: 'Брехня', parentId: 'speech' },
  { id: 'intimidation', name: 'Погрози', parentId: 'speech' },
  { id: 'engineering', name: 'Інженерія', parentId: 'tech' },
  { id: 'medicine', name: 'Медицина', parentId: 'tech' },
  { id: 'science', name: 'Наука', parentId: 'tech' },
];

export const MAIN_SKILL_MAP: Record<MainSkillId, MainSkillDef> = Object.fromEntries(
  MAIN_SKILLS.map((s) => [s.id, s]),
) as Record<MainSkillId, MainSkillDef>;

export const SUB_SKILL_MAP: Record<SubSkillId, SubSkillDef> = Object.fromEntries(
  SUB_SKILLS.map((s) => [s.id, s]),
) as Record<SubSkillId, SubSkillDef>;

export const TRAITS: readonly TraitDef[] = [
  {
    id: 'tough_nut',
    name: 'Міцний горішок',
    description: 'Надзвичайні силові перевірки + нова атака — підкат',
    polarity: 'positive',
  },
  {
    id: 'brilliant_mind',
    name: 'Визначний ум',
    description: '+1 очко навичок на старті та додатково +1 на 3, 6 і 9 рівнях',
    polarity: 'positive',
  },
  {
    id: 'agile',
    name: 'Спритник',
    description: '+25% до швидкості навприсядки та стоячи',
    polarity: 'positive',
  },
  {
    id: 'incredibly_resilient',
    name: 'Неймовірно стійкий',
    description: 'Помирає не з першого разу у кожному бою',
    polarity: 'positive',
  },
  {
    id: 'shrewd',
    name: 'Метикуватий',
    description: 'Відносини із фракціями не можуть бути нижчими ніж нейтральні',
    polarity: 'positive',
  },
  {
    id: 'lucky',
    name: 'Щасливець',
    description: 'Інколи може пощастити виконати дію, яка вимагає знання певної навички',
    polarity: 'positive',
  },
  {
    id: 'impenetrable',
    name: 'Непробивний',
    description: '+10 до максимуму ОЗ',
    polarity: 'positive',
  },
  {
    id: 'loudmouth',
    name: 'Язикатий',
    description: 'Відносини не можуть піднятися вище нейтрального',
    polarity: 'negative',
  },
  {
    id: 'fool',
    name: 'Дурень',
    description: 'Три обрані основні навички (та їхні вузькі) ніколи не можуть бути розвинені',
    polarity: 'negative',
  },
  {
    id: 'oblivious',
    name: 'Неуважний',
    description: 'Ви ніколи не знаєте напевне ПС перевірки',
    polarity: 'negative',
  },
  {
    id: 'sickly',
    name: 'Хворобливий',
    description: '-5 до максимуму ОЗ',
    polarity: 'negative',
  },
];

export const TRAIT_MAP: Record<TraitId, TraitDef> = Object.fromEntries(
  TRAITS.map((t) => [t.id, t]),
) as Record<TraitId, TraitDef>;

export const PROFESSIONS: readonly ProfessionDef[] = [
  { id: 'bureaucrat', name: 'Бюрократ', bonusText: '+1 до Брехні', skillBonus: { kind: 'sub', id: 'lie' } },
  { id: 'gravedigger', name: 'Грабар', bonusText: '-10% шкоди від N-променів', passiveEffect: '-10% шкоди від N-променів' },
  { id: 'electrician', name: 'Електрик', bonusText: '-10% шкоди електрикою', passiveEffect: '-10% шкоди електрикою' },
  {
    id: 'safety_inspector_assistant',
    name: 'Помічник інспектора з безпеки',
    bonusText: '+1 до Спостережливості',
    skillBonus: { kind: 'main', id: 'perception' },
  },
  { id: 'storekeeper', name: 'Комірник', bonusText: '+1 до Зламу', skillBonus: { kind: 'sub', id: 'lockpick' } },
  { id: 'cook', name: 'Кухар', bonusText: '+10% позитивного ефекту їжі', passiveEffect: '+10% позитивного ефекту їжі' },
  { id: 'nurse', name: 'Медсестра / Медбрат', bonusText: '+1 до Медицини', skillBonus: { kind: 'sub', id: 'medicine' } },
  { id: 'guard_recruit', name: 'Новобранець-вартовий', bonusText: '+1 до Погроз', skillBonus: { kind: 'sub', id: 'intimidation' } },
  { id: 'automaton_operator', name: 'Оператор автоматонів', bonusText: '+1 до Хакерства', skillBonus: { kind: 'sub', id: 'hacking' } },
  { id: 'drill_operator', name: 'Оператор бурильних установок', bonusText: '+1 до Інженерії', skillBonus: { kind: 'sub', id: 'engineering' } },
  { id: 'blaster', name: 'Підривач породи', bonusText: '+1 до Вибухівки', skillBonus: { kind: 'main', id: 'explosives' } },
  { id: 'welder', name: 'Зварювальник', bonusText: '-10% від плазмової шкоди', passiveEffect: '-10% від плазмової шкоди' },
  { id: 'junior_hr', name: 'Молодший кадровик', bonusText: '+1 до Скрадання', skillBonus: { kind: 'sub', id: 'sneak' } },
  { id: 'geologist_assistant', name: 'Помічник геолога', bonusText: '+1 до Науки', skillBonus: { kind: 'sub', id: 'science' } },
  { id: 'janitor', name: 'Прибиральник', bonusText: '-10% кислотної шкоди', passiveEffect: '-10% кислотної шкоди' },
  { id: 'handyman', name: 'Різнороб', bonusText: '+1 до Ухилення', skillBonus: { kind: 'sub', id: 'dodge' } },
  { id: 'board_governor', name: 'Намісник ОНП', bonusText: '+1 до Переконання', skillBonus: { kind: 'sub', id: 'persuasion' } },
  { id: 'digger', name: 'Землекопач', bonusText: '+1 до Сили', skillBonus: { kind: 'sub', id: 'strength' } },
];

export const PROFESSION_MAP: Record<ProfessionId, ProfessionDef> = Object.fromEntries(
  PROFESSIONS.map((p) => [p.id, p]),
) as Record<ProfessionId, ProfessionDef>;

export const ARCHETYPES: readonly string[] = [
  'Піхота',
  'Камікадзе',
  'Тосболіст',
  'Колектор',
  'Кинджальник',
  'Конкістадор',
  'Інженер / Хірург',
  'Сапер',
  'Морпіх',
  'Ковбой',
  'Снайпер',
  'Розвідник',
  'Інженер-зброяр / Бойовий медик',
  'Гренадер',
  'Полтавський палій',
  'Диверсант',
  'Розміновувач',
  'Інженер-вибухотехнік',
  'Пацифіст',
  'Крадій',
  'Куколд',
  'Інженер-випробовувач',
  'Харизмат',
  'Філософ',
  'Професор',
  'Лара Крофт',
  'Злий геній',
  'Винахідник',
  'Продажний геній',
];

export const CORPORATIONS: readonly { id: CorporationId; name: string }[] = [
  { id: 'hephaestos', name: 'Hephaestos Mining Co.' },
  { id: 'halcyon', name: 'Halcyon Holdings (Рада)' },
  { id: 'spacers_choice', name: "Spacer's Choice" },
  { id: 'auntie_cleo', name: 'Auntie Cleo' },
  { id: 'msi', name: 'Monarch Stellar Industries' },
  { id: 'sublight', name: 'SubLight Salvage' },
  { id: 'none', name: 'Без печатки корпорації' },
];

export const ACCENT_COLORS: readonly { label: string; value: string }[] = [
  { label: 'Кобальт (Гріша)', value: '#2f6df6' },
  { label: 'Персик (Волтер)', value: '#eb9d75' },
  { label: 'Аврора', value: '#2b7a69' },
  { label: 'Бурштин', value: '#d98a16' },
  { label: 'Кармін', value: '#b83842' },
  { label: 'Графіт', value: '#454851' },
];

export const INJURY_TABLE_D20: readonly { roll: number; name: string; critical?: boolean }[] = [
  { roll: 20, name: 'Численні синяки' },
  { roll: 19, name: 'Забиття' },
  { roll: 18, name: 'Шрам на обличчі' },
  { roll: 17, name: 'Втрата вуха' },
  { roll: 16, name: 'Незначний опік / отруєння' },
  { roll: 15, name: 'Перелом пальця' },
  { roll: 14, name: 'Подряпини' },
  { roll: 13, name: 'Перелом кінцівки' },
  { roll: 12, name: 'Неглибока рана' },
  { roll: 11, name: 'Опік кінцівки' },
  { roll: 10, name: 'Опік обличчя' },
  { roll: 9, name: 'Сильне отруєння' },
  { roll: 8, name: 'Обпалення половини тіла' },
  { roll: 7, name: 'Травма черепа' },
  { roll: 6, name: 'Забиття внутрішніх органів' },
  { roll: 5, name: 'Пошкодження вени', critical: true },
  { roll: 4, name: 'Пробиття артерії', critical: true },
  { roll: 3, name: 'Ампутація кінцівки нижче коліна / ліктя', critical: true },
  { roll: 2, name: 'Ампутація кінцівки вище ліктя / коліна', critical: true },
  { roll: 1, name: 'Ампутація голови', critical: true },
];

export const CHECK_FAILURE_TABLE: readonly { diff: string; result: string }[] = [
  { diff: '1–2', result: 'Невдача' },
  { diff: '3–4', result: 'Знищення інструментів / Шум' },
  { diff: '5–6', result: 'Шкода' },
  { diff: '7–8', result: 'Травма / Вибух' },
  { diff: '9–10', result: 'Якщо була небезпека — смерть' },
];

export const MELEE_WEAPONS: readonly { name: string; damage: string }[] = [
  { name: 'Мала лопатка / блокатор для тосболу', damage: '2' },
  { name: 'Лопата / Ключка для тосболу', damage: '3' },
  { name: 'Кайло / Електрична битка', damage: '5' },
  { name: 'Молот', damage: '6' },
  { name: 'Спис вартового / Шабля космічника / Відкидна коса', damage: '7' },
  { name: 'Коса Інферно / Плазмовий різак', damage: '9' },
];

export const RANGED_WEAPONS: readonly { name: string; damage: string }[] = [
  { name: 'Пістолет космічника', damage: '2' },
  { name: 'Револьвер космічника', damage: '3' },
  { name: 'Автопістолет T&L / Легка штурмова гвинтівка', damage: '4' },
  { name: 'Револьвер HS / Плазмовий пістолет', damage: '5' },
  { name: 'Легкий кулемет / Плазмова гвинтівка / Електрична гармата', damage: '8' },
  { name: 'Плазмовий карабін / Важка штурмова гвинтівка', damage: '9 (уточн. у GM)' },
  { name: 'Снайперські гвинтівки / Дробовик', damage: '10' },
  { name: 'Важкий гранатомет / Плазмовий гранатомет', damage: '15' },
];
