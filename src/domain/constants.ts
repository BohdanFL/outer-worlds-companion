import type {
  CharacterDoc,
  CharacterGender,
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
  350,   // 1
  1000,  // 2
  2500,  // 3
  5000,  // 4
  10000, // 5
  15000, // 6
  20000, // 7
  25000, // 8
  35000, // 9
  50000, // 10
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
    femaleName: 'Міцний горішок',
    description: 'Надзвичайні силові перевірки + нова атака — підкат',
    polarity: 'positive',
  },
  {
    id: 'brilliant_mind',
    name: 'Визначний ум',
    femaleName: 'Визначний ум',
    description: '+1 очко навичок на старті та додатково +1 на 3, 6 і 9 рівнях',
    polarity: 'positive',
  },
  {
    id: 'agile',
    name: 'Спритник',
    femaleName: 'Спритниця',
    description: '+25% до швидкості навприсядки та стоячи (5 клітинок замість 4)',
    polarity: 'positive',
  },
  {
    id: 'incredibly_resilient',
    name: 'Неймовірно стійкий',
    femaleName: 'Неймовірно стійка',
    description:
      'Не помирає з першого разу без беззаперечної загрози смерті. При 0 ОЗ кидає к20 (>6 — опритомніти й продовжити бій; <6 — перекинути 1 раз за бій або застосувати ефект)',
    polarity: 'positive',
  },
  {
    id: 'shrewd',
    name: 'Метикуватий',
    femaleName: 'Метикувата',
    description: 'Відносини із фракціями не можуть бути нижчими ніж нейтральні',
    polarity: 'positive',
  },
  {
    id: 'lucky',
    name: 'Щасливець',
    femaleName: 'Щасливиця',
    description: 'Інколи може пощастити виконати дію, яка вимагає знання певної навички',
    polarity: 'positive',
  },
  {
    id: 'impenetrable',
    name: 'Непробивний',
    femaleName: 'Непробивна',
    description: '+10 до максимуму ОЗ',
    polarity: 'positive',
  },
  {
    id: 'loudmouth',
    name: 'Язикатий',
    femaleName: 'Язиката',
    description: 'Відносини не можуть піднятися вище нейтрального',
    polarity: 'negative',
  },
  {
    id: 'fool',
    name: 'Дурень',
    femaleName: 'Дурна',
    description: 'Три обрані основні навички (та їхні вузькі) ніколи не можуть бути розвинені',
    polarity: 'negative',
  },
  {
    id: 'oblivious',
    name: 'Неуважний',
    femaleName: 'Неуважна',
    description: 'Ви ніколи не знаєте напевне ПС перевірки та вплив ваших дій на репутацію',
    polarity: 'negative',
  },
  {
    id: 'sickly',
    name: 'Хворобливий',
    femaleName: 'Хвороблива',
    description: '-5 до максимуму ОЗ',
    polarity: 'negative',
  },
];

export const TRAIT_MAP: Record<TraitId, TraitDef> = Object.fromEntries(
  TRAITS.map((t) => [t.id, t]),
) as Record<TraitId, TraitDef>;

export const PROFESSIONS: readonly ProfessionDef[] = [
  { id: 'bureaucrat', name: 'Бюрократ', femaleName: 'Бюрократка', bonusText: '+1 до Брехні', skillBonus: { kind: 'sub', id: 'lie' } },
  { id: 'gravedigger', name: 'Грабар', femaleName: 'Грабарка', bonusText: '-10% шкоди від N-променів', passiveEffect: '-10% шкоди від N-променів' },
  { id: 'electrician', name: 'Електрик', femaleName: 'Електрикиня', bonusText: '-10% шкоди електрикою', passiveEffect: '-10% шкоди електрикою' },
  {
    id: 'safety_inspector_assistant',
    name: 'Помічник інспектора з безпеки',
    femaleName: 'Помічниця інспектора з безпеки',
    bonusText: '+1 до Спостережливості',
    skillBonus: { kind: 'main', id: 'perception' },
  },
  { id: 'storekeeper', name: 'Комірник', femaleName: 'Комірниця', bonusText: '+1 до Зламу', skillBonus: { kind: 'sub', id: 'lockpick' } },
  { id: 'cook', name: 'Кухар', femaleName: 'Кухарка', bonusText: '+10% позитивного ефекту їжі', passiveEffect: '+10% позитивного ефекту їжі' },
  { id: 'nurse', name: 'Медбрат', femaleName: 'Медсестра', bonusText: '+1 до Медицини', skillBonus: { kind: 'sub', id: 'medicine' } },
  { id: 'guard_recruit', name: 'Новобранець-вартовий', femaleName: 'Новобранка-вартова', bonusText: '+1 до Погроз', skillBonus: { kind: 'sub', id: 'intimidation' } },
  { id: 'automaton_operator', name: 'Оператор автоматонів', femaleName: 'Операторка автоматонів', bonusText: '+1 до Хакерства', skillBonus: { kind: 'sub', id: 'hacking' } },
  { id: 'drill_operator', name: 'Оператор бурильних установок', femaleName: 'Операторка бурильних установок', bonusText: '+1 до Інженерії', skillBonus: { kind: 'sub', id: 'engineering' } },
  { id: 'blaster', name: 'Підривач породи', femaleName: 'Підривачка породи', bonusText: '+1 до Вибухівки', skillBonus: { kind: 'main', id: 'explosives' } },
  { id: 'welder', name: 'Зварювальник', femaleName: 'Зварювальниця', bonusText: '-10% від плазмової шкоди', passiveEffect: '-10% від плазмової шкоди' },
  { id: 'junior_hr', name: 'Молодший кадровик', femaleName: 'Молодша кадровичка', bonusText: '+1 до Скрадання', skillBonus: { kind: 'sub', id: 'sneak' } },
  { id: 'geologist_assistant', name: 'Помічник геолога', femaleName: 'Помічниця геолога', bonusText: '+1 до Науки', skillBonus: { kind: 'sub', id: 'science' } },
  { id: 'janitor', name: 'Прибиральник', femaleName: 'Прибиральниця', bonusText: '-10% кислотної шкоди', passiveEffect: '-10% кислотної шкоди' },
  { id: 'handyman', name: 'Різнороб', femaleName: 'Різноробка', bonusText: '+1 до Ухилення', skillBonus: { kind: 'sub', id: 'dodge' } },
  { id: 'board_governor', name: 'Намісник ОНП', femaleName: 'Намісниця ОНП', bonusText: '+1 до Переконання', skillBonus: { kind: 'sub', id: 'persuasion' } },
  { id: 'digger', name: 'Землекопач', femaleName: 'Землекопачка', bonusText: '+1 до Сили', skillBonus: { kind: 'sub', id: 'strength' } },
];

export const PROFESSION_MAP: Record<ProfessionId, ProfessionDef> = Object.fromEntries(
  PROFESSIONS.map((p) => [p.id, p]),
) as Record<ProfessionId, ProfessionDef>;

export const ARCHETYPES_FEMALE: readonly string[] = [
  'Піхотинка',
  'Камікадзе',
  'Тосболістка',
  'Колекторка',
  'Кинджальниця',
  'Конкістадорка',
  'Інженерка / Хірургиня',
  'Саперка',
  'Морпіхиня',
  'Ковбойка',
  'Снайперка',
  'Розвідниця',
  'Інженерка-зброярка / Бойова медикиня',
  'Гренадерка',
  'Полтавська палійка',
  'Диверсантка',
  'Розміновувачка',
  'Інженерка-вибухотехнікиня',
  'Пацифістка',
  'Крадійка',
  'Куколдка',
  'Інженерка-випробовувачка',
  'Харизматка',
  'Філософиня',
  'Професорка',
  'Лара Крофт',
  'Зла генійка',
  'Винахідниця',
  'Продажна генійка',
];

const DEFAULT_FEMALE_CHARACTER_IDS = new Set<string>(['darmoslava-stuk']);

export function resolveCharacterGender(
  character: Pick<CharacterDoc, 'id' | 'gender'> | undefined,
): CharacterGender {
  if (character?.gender) return character.gender;
  if (character?.id && DEFAULT_FEMALE_CHARACTER_IDS.has(character.id)) {
    return 'female';
  }
  return 'male';
}

export function getTraitName(
  trait: TraitDef | TraitId,
  gender: CharacterGender = 'male',
): string {
  const def = typeof trait === 'string' ? TRAIT_MAP[trait] : trait;
  if (!def) return String(trait);
  return gender === 'female' ? (def.femaleName ?? def.name) : def.name;
}

export function getProfessionName(
  profession: ProfessionDef | ProfessionId | undefined,
  gender: CharacterGender = 'male',
): string {
  if (!profession) return '';
  const def = typeof profession === 'string' ? PROFESSION_MAP[profession] : profession;
  if (!def) return String(profession);
  return gender === 'female' ? (def.femaleName ?? def.name) : def.name;
}

export function getArchetypesForGender(gender: CharacterGender = 'male'): readonly string[] {
  return gender === 'female' ? ARCHETYPES_FEMALE : ARCHETYPES;
}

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
  { roll: 20, name: 'Численні синяки по тілу (-1 ОЗ)' },
  { roll: 19, name: 'Шрами по всьому тілу (-2 ОЗ)' },
  { roll: 18, name: 'Втрата вух (-3 ОЗ)' },
  { roll: 17, name: 'Забиття внутрішніх органів (-4 ОЗ)' },
  { roll: 16, name: 'Серйозний опік / отруєння (-5 ОЗ)' },
  { roll: 15, name: 'Перелом руки (-6 ОЗ)' },
  { roll: 14, name: 'Понівечення обличчя (-7 ОЗ)' },
  { roll: 13, name: 'Перелом ноги (-8 ОЗ)' },
  { roll: 12, name: 'Глибока рана (-9 ОЗ)' },
  { roll: 11, name: 'Втрата слуху' },
  { roll: 10, name: 'Втрата зору' },
  { roll: 9, name: 'Сильне отруєння (-10 ОЗ)' },
  { roll: 8, name: 'Обпалення половини тіла (-11 ОЗ)' },
  { roll: 7, name: 'Травма черепа (-12 ОЗ)' },
  { roll: 6, name: 'Параліч' },
  { roll: 5, name: 'Пошкодження вени (-3 ОЗ за кожен хід)', critical: true },
  { roll: 4, name: 'Пробиття артерії (-5 ОЗ за кожен хід)', critical: true },
  { roll: 3, name: 'Ампутація кінцівки нижче коліна / ліктя (-6 ОЗ за кожен хід)', critical: true },
  { roll: 2, name: 'Ампутація кінцівки вище ліктя / коліна (-8 ОЗ за кожен хід)', critical: true },
  { roll: 1, name: 'Ампутація голови (миттєва смерть)', critical: true },
];

export const CHECK_FAILURE_TABLE: readonly { diff: string; result: string }[] = [
  { diff: '1–2', result: 'Невдача' },
  { diff: '3–4', result: 'Знищення інструментів / Шум' },
  { diff: '5–6', result: 'Шкода' },
  { diff: '7–8', result: 'Травма / Вибух' },
  { diff: '9–10', result: 'Якщо була небезпека — смерть' },
];

export const CHECK_DIFFICULTY_TABLE: readonly { dc: number; label: string }[] = [
  { dc: 4, label: 'мінімальний' },
  { dc: 6, label: 'легкий' },
  { dc: 8, label: 'середній' },
  { dc: 10, label: 'вище середнього' },
  { dc: 12, label: 'високий' },
  { dc: 14, label: 'зразковий' },
  { dc: 16, label: 'практично неможливий' },
];

export const MELEE_WEAPONS: readonly { name: string; damage: string }[] = [
  { name: 'Мала лопатка / блокатор для тосболу', damage: '4' },
  { name: 'Лопата / Ключка для тосболу', damage: '6' },
  { name: 'Кайло / Електрична битка', damage: '8 / 6 + 2 струмом' },
  { name: 'Шабля космічника / Спис вартового', damage: '10 / 10 + 2 струмом' },
  { name: 'Відкидна коса / Молот', damage: '14' },
  { name: 'Коса Інферно / Плазмовий різак', damage: '6 + 12 плазмою' },
];

export const RANGED_WEAPONS: readonly { name: string; damage: string }[] = [
  { name: 'Пістолет космічника / Револьвер космічника', damage: '9 / 10' },
  { name: 'Автопістолет T&L / Легка штурмова гвинтівка / Дробовик по броні', damage: '12' },
  { name: 'Револьвер HS / Плазмовий пістолет', damage: '14 / 8 + 6ш' },
  { name: 'Легкий кулемет / Важка штурмова гвинтівка', damage: '18' },
  { name: 'Плазмовий карабін / Плазмова гвинтівка / Електрогармата', damage: '12 + 6ш / — / 18ш' },
  { name: 'Снайперські гвинтівки / Дробовик не по обладунку', damage: '20' },
  { name: 'Важкий гранатомет / Плазмовий гранатомет', damage: '24 / 2×8 + 6ш' },
];

export type DamageMultiplier = '×1' | '×2' | '-1/3';

export interface DamageTypeRow {
  target: string;
  physical: DamageMultiplier;
  plasma: DamageMultiplier;
  shock: DamageMultiplier;
  corrosive: DamageMultiplier;
  nRay: DamageMultiplier;
}

export const DAMAGE_TYPES_TABLE: readonly DamageTypeRow[] = [
  { target: 'Людина без обладунку', physical: '×1', plasma: '×2', shock: '×1', corrosive: '×1', nRay: '×2' },
  { target: 'Людина в обл. новобр.', physical: '×1', plasma: '×2', shock: '×1', corrosive: '×1', nRay: '×2' },
  { target: 'Людина в обл. рядов.', physical: '×1', plasma: '×1', shock: '-1/3', corrosive: '×2', nRay: '×1' },
  { target: 'Людина в обл. офіц.', physical: '×1', plasma: '×2', shock: '-1/3', corrosive: '-1/3', nRay: '×1' },
  { target: 'Людина у важк. обл.', physical: '×1', plasma: '×1', shock: '-1/3', corrosive: '×2', nRay: '-1/3' },
  { target: 'Автоматони', physical: '×1', plasma: '×1', shock: '×2', corrosive: '×1', nRay: '×1' },
  { target: 'Богомолозаври', physical: '×1', plasma: '-1/3', shock: '×1', corrosive: '×2', nRay: '×2' },
  { target: 'Первісні', physical: '×1', plasma: '×2', shock: '×1', corrosive: '×2', nRay: '-1/3' },
  { target: 'Раптидони', physical: '×1', plasma: '×2', shock: '×1', corrosive: '-1/3', nRay: '×2' },
  { target: 'Інші тварини', physical: '×1', plasma: '×2', shock: '×1', corrosive: '×1', nRay: '×1' },
];
