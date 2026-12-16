import type {
  BuildConfig,
  CoreId,
  EngravingEntry,
  EvolutionT5Id,
  EvolutionT5VariantData,
  GemEntry,
  RuneEntry,
  SkillEntry,
  SpecId,
  StatAllocation,
  TripodEntry,
} from '@/types/soulfist';
import { ARK_GRID_BUILDS } from './arkGrid';
import {
  ARK_PASSIVE_TREES,
  EVO_T5_BOUNDLESS_POWER_NODE,
  EVO_T5_WAR_FLAME_NODE,
  SA_222_EVOLUTION_BRANCHES,
  SA_333_EVOLUTION_BRANCHES,
} from './arkPassive';
import {
  BUILD_CODE_RS_111,
  BUILD_CODE_RS_222,
  BUILD_CODE_RS_333,
  BUILD_CODE_SA_222_BOUNDLESS_POWER,
  BUILD_CODE_SA_222_WAR_FLAME,
  BUILD_CODE_SA_333_BOUNDLESS_POWER,
  BUILD_CODE_SA_333_WAR_FLAME,
  SA_111_UNAVAILABLE_NOTE,
  SA_T5_CHOICE_GUIDE_LABEL,
  SA_T5_CHOICE_GUIDE_URL,
} from './codesAndLinks';
import { ROTATIONS_BY_BUILD } from './rotations';

const PATCH_VERSION = 'Декабрь 2026 (патч «Повелитель времени»)';

/* ==========================================================================
   Актуальные линии полировки бижутерии Т4 (без боевых характеристик!)
   ========================================================================== */

const T4_NECKLACE_POLISH = 'Урон по врагам +2,0% и Доп. урон +2,6% (выс.)';
const T4_EARRINGS_POLISH = 'Сила оружия +3,0% и Сила атаки +1,55% (выс.)';
const T4_RINGS_POLISH = 'Шанс крит. удара +1,55% и Крит. урон +4,0% (выс.)';

/* ==========================================================================
   Официальные руны русской версии
   ========================================================================== */

const RUNES = {
  galewindLeg: (reason: string): RuneEntry => ({
    id: 'galewind',
    name: { ru: 'Агель', slang: 'Легендарная' },
    rarity: 'legendary',
    iconKey: 'galewind',
    reason,
  }),
  galewindEpic: (reason: string): RuneEntry => ({
    id: 'galewind',
    name: { ru: 'Агель', slang: 'Эпическая' },
    rarity: 'epic',
    iconKey: 'galewind',
    reason,
  }),
  quickRechargeLeg: (reason: string): RuneEntry => ({
    id: 'quick-recharge',
    name: { ru: 'Рейде', slang: 'Легендарная' },
    rarity: 'legendary',
    iconKey: 'quick-recharge',
    reason,
  }),
  quickRechargeEpic: (reason: string): RuneEntry => ({
    id: 'quick-recharge',
    name: { ru: 'Рейде', slang: 'Эпическая' },
    rarity: 'epic',
    iconKey: 'quick-recharge',
    reason,
  }),
  bleedLeg: (reason: string): RuneEntry => ({
    id: 'bleed',
    name: { ru: 'Джар', slang: 'Легендарная' },
    rarity: 'legendary',
    iconKey: 'bleed',
    reason,
  }),
  poisonLeg: (reason: string): RuneEntry => ({
    id: 'poison',
    name: { ru: 'Эйтур', slang: 'Легендарная' },
    rarity: 'legendary',
    iconKey: 'poison',
    reason,
  }),
  swiftOverwhelm: (reason: string): RuneEntry => ({
    id: 'swift-overwhelm',
    name: { ru: 'Ульд', slang: 'Гибридная Т4' },
    rarity: 'legendary',
    iconKey: 'swift-overwhelm',
    reason,
  }),
  protectionLeg: (reason: string): RuneEntry => ({
    id: 'protection',
    name: { ru: 'Квен', slang: 'Легендарная' },
    rarity: 'legendary',
    iconKey: 'protection',
    reason,
  }),
};

/* ==========================================================================
   Т4 Гравировки — строго Реликт 4/4 (20/20 книг, без бонуса фетранита)
   ========================================================================== */

const RS_ENGRAVINGS: EngravingEntry[] = [
  {
    id: 'grudge',
    name: { ru: 'Титаноборец' },
    iconKey: 'grudge',
    priority: 'mandatory',
    relicBonus: '+21% урона по боссам',
    relicPenalty: 'Получаемый урон +20%',
    levelNote: 'Реликт',
    summary:
      'Базовый обязательный множитель урона по боссам и выше (+21% на полном Реликте).',
  },
  {
    id: 'keen-blunt-weapon',
    name: { ru: 'Моргенштерн' },
    iconKey: 'keen-blunt-weapon',
    priority: 'mandatory',
    relicBonus: '+52% КУ',
    relicPenalty: '10% шанс нанести −20% урона (выгодно от 70%+ КШ)',
    levelNote: 'Реликт',
    summary:
      'Главный источник критического урона (+52% КУ); уверенно окупается за счёт КШ от «Второго дыхания ки», «Взрывного натиска» и «Адреналина».',
  },
  {
    id: 'adrenaline',
    name: { ru: 'Адреналин' },
    iconKey: 'adrenaline',
    priority: 'mandatory',
    relicBonus: '+20% КШ и +5,4% силы атаки',
    relicPenalty: '6 стаков по 6 сек (+1 за каждое умение, Пробуждение или Т-умение)',
    levelNote: 'Реликт',
    critBonusPct: 20,
    summary:
      'Приоритет №1 для реликтовых книг Т4: +20% КШ и +5,4% силы атаки на 6 стаках. Всегда добирайте 6/6 до входа в 3-ю ступень Силы.',
  },
  {
    id: 'cursed-doll',
    name: { ru: 'Голем' },
    iconKey: 'cursed-doll',
    priority: 'core',
    relicBonus: '+17% урона по врагам',
    relicPenalty: 'Эффективность входящего исцеления −25%',
    levelNote: 'Реликт',
    summary:
      'Прямой множитель +17% урона по врагам, усиливающий и Умения Силы, и Пробуждение. Замены: «Бравада» (+17% при здоровье от 65%) или «Побоище» (+17% — только в 222 и 333, не брать в 111 из-за Пробуждения).',
  },
  {
    id: 'mass-increase',
    name: { ru: 'Карающая длань' },
    iconKey: 'mass-increase',
    priority: 'core',
    relicBonus: '+19% урона по врагам',
    relicPenalty: 'Скорость атаки −10%',
    levelNote: 'Реликт',
    summary:
      'Прямой множитель +19% урона по врагам. Штраф −10% скорости атаки с запасом перекрывается +20% скорости 3-й ступени Силы, поддержкой (+9%) и пиром (+5%).',
  },
];

const SA_BASE_ENGRAVINGS: EngravingEntry[] = [
  {
    id: 'grudge',
    name: { ru: 'Титаноборец' },
    iconKey: 'grudge',
    priority: 'mandatory',
    relicBonus: '+21% урона по боссам',
    relicPenalty: 'Получаемый урон +20%',
    levelNote: 'Реликт',
    summary:
      'Базовый обязательный множитель урона по боссам (+21% на полном Реликте) для обычных умений, ударов отступника и Пробуждения.',
  },
  {
    id: 'adrenaline',
    name: { ru: 'Адреналин' },
    iconKey: 'adrenaline',
    priority: 'mandatory',
    relicBonus: '+20% КШ и +5,4% силы атаки',
    relicPenalty: '6 стаков по 6 сек (непрерывное поддержание в бою)',
    levelNote: 'Реликт',
    critBonusPct: 20,
    summary:
      'Приоритет №1 для реликтовых книг Т4: +20% КШ и +5,4% силы атаки на 6 стаках. В «Пути Отрешения» поддерживается без перерыва благодаря быстрому темпу обычных умений.',
  },
  {
    id: 'raid-captain',
    name: { ru: 'Неутомимый натиск' },
    iconKey: 'raid-captain',
    priority: 'core',
    relicBonus: 'до +19,2% урона',
    relicPenalty: '48% от бонуса скорости бега (полный бонус при 140% скорости)',
    levelNote: 'Реликт',
    summary:
      'Профильная гравировка «Пути Отрешения»: до +19,2% урона при 140% скорости передвижения (со Сноровкой, поддержкой +9% и пиром +5%) без каких-либо штрафов.',
  },
  {
    id: 'keen-blunt-weapon',
    name: { ru: 'Моргенштерн' },
    iconKey: 'keen-blunt-weapon',
    priority: 'mandatory',
    relicBonus: '+52% КУ',
    relicPenalty: '10% шанс нанести −20% урона (выгодно от 70%+ КШ)',
    levelNote: 'Реликт',
    summary:
      'Крупный прирост критического урона (+52% КУ); отлично сочетается с +15% КШ от «Круговорота шэнь», +24% от «Взрывного натиска» и +20% от «Адреналина». Сохраняется и в «Безграничной мощи».',
  },
];

const SA_ENGRAVINGS: EngravingEntry[] = [
  ...SA_BASE_ENGRAVINGS,
  {
    id: 'mass-increase',
    name: { ru: 'Карающая длань' },
    iconKey: 'mass-increase',
    priority: 'flex',
    relicBonus: '+19% урона по врагам',
    relicPenalty: 'Скорость атаки −10%',
    levelNote: 'Реликт',
    summary:
      'Максимум прямого урона (+19% по врагам) при высокой Сноровке. Удобные замены: «Голем» (+17% урона по врагам, −25% входящего исцеления) или «Бравада» (+17% при здоровье от 65%).',
  },
];

const SA_222_BOUNDLESS_ENGRAVINGS: EngravingEntry[] = [
  ...SA_BASE_ENGRAVINGS,
  {
    id: 'cursed-doll',
    name: { ru: 'Голем' },
    iconKey: 'cursed-doll',
    priority: 'core',
    relicBonus: '+17% урона по врагам',
    relicPenalty: 'Эффективность входящего исцеления −25%',
    levelNote: 'Реликт',
    summary:
      'Заменяет «Карающую длань» в полукрит-варианте SA 222 «Безграничная мощь»: при ~1 350 Сноровки снимает штраф −10% скорости атаки, сохраняя плавные анимации обычных умений. При линии скорости на браслете можно оставить «Карающую длань» (+19%).',
  },
];

/* ==========================================================================
   Экспансия Ст. 5: полные сборки «Пламя войны» и «Безграничная мощь» (SA 222 и SA 333)
   ========================================================================== */

const SA_222_STATS_WAR_FLAME: StatAllocation = {
  crit: 660,
  specialization: 70,
  swiftness: 1810,
  necklace: T4_NECKLACE_POLISH,
  earrings: T4_EARRINGS_POLISH,
  rings: T4_RINGS_POLISH,
  braceletTips: [
    'Сноровка + Смертоносность (30/10), КШ (+1,5% крит.)',
    'Линии урона: КШ (+1,5% крит.), КУ (+1,5% крит.), сила оружия и доп. урон; питомец на Сноровку',
    'При замене «Карающей длани» на «Голема» (+17%) анимации обычных умений ощущаются плавнее',
  ],
  summary:
    'Экспансия Ст. 1: 30 Сноровки и 10 Смертоносности (~1 810 Сноровки / 660 Смертоносности с браслетом и питомцем на Сноровку). В Становлении Ст. 4 — «Три ступени Отрешения» 2/5. На бижутерии Т4 только линии полировки.',
};

const SA_222_STATS_BOUNDLESS: StatAllocation = {
  crit: 1180,
  specialization: 70,
  swiftness: 1350,
  necklace: T4_NECKLACE_POLISH,
  earrings: T4_EARRINGS_POLISH,
  rings: T4_RINGS_POLISH,
  braceletTips: [
    'Сноровка + Смертоносность (20/20), КШ (+1,5% крит.)',
    'Линии браслета: КШ (+1,5% крит.) усиливает конвертацию «Безграничной мощи», а скорость атаки/бега +4–6% закрывает 140% под «Неутомимый натиск»',
    'Диапазон полукрита 19–21 / 21–19 под 112–120% собственного КШ; вариант 15/25 берут только с питомцем на Смертоносность или двойным браслетом на КШ',
  ],
  summary:
    'Экспансия Ст. 1: полукрит 20 Сноровки и 20 Смертоносности (диапазон 19–21 / 21–19, ~1 350 Сноровки / 1 180 Смертоносности) для выхода на 112–120% собственного КШ и полного бонуса +75% экспансивного урона. В Ст. 4 — «Ликование» и «Мастерский удар».',
};

const SA_222_BREAKPOINTS_WAR_FLAME: string[] = [
  'Никогда не вставляйте обычные умения между «Шагом», «Касанием» и «Венцом отступника» — «Сокровище отрёкшихся» режет их урон на 80% до сдачи «Венца»',
  'Всегда копите полные 30 000 шэнь (3 сегмента), чтобы «Воля на кончиках пальцев» (17 оч.) дала +12,5% урона всей серии',
  'Сдавайте «Шаг — Касание — Венец» единым залпом за 1,5 сек под защитой от контроля («Корона для монаха») и «Сакральным щитом» (−50% урона)',
  'В Ст. 1 Экспансии держите 30 Сноровки / 10 Смертоносности, 7-й самоцвет Огня ставьте на «Мерцающий шаг», а в Становлении Ст. 4 берите «Три ступени Отрешения» 2/5',
];

const SA_222_BREAKPOINTS_BOUNDLESS: string[] = [
  'Держите полукрит 20 Сноровки / 20 Смертоносности (диапазон 19–21 / 21–19) и Ст. 4 «Ликование» + «Мастерский удар» — это выводит собственный КШ на 112–120% для капа +75% экспансивного урона',
  'При ~1 350 Сноровки ставьте 5-й гравировкой «Голема» (+17%) вместо «Карающей длани» ради комфортной скорости атаки; линия скорости на браслете закрывает 140% бега под «Неутомимый натиск»',
  'Никогда не вставляйте обычные умения между «Шагом», «Касанием» и «Венцом отступника» — «Сокровище отрёкшихся» режет их урон на 80% до сдачи «Венца»',
  'Всегда копите полные 30 000 шэнь (3 сегмента) и держите 7-й самоцвет Огня на «Мерцающем шаге» для быстрого оборота шкалы',
];

const SA_333_STATS_WAR_FLAME: StatAllocation = {
  crit: 650,
  specialization: 70,
  swiftness: 1850,
  necklace: T4_NECKLACE_POLISH,
  earrings: T4_EARRINGS_POLISH,
  rings: T4_RINGS_POLISH,
  braceletTips: [
    'Сноровка + Смертоносность (30/10), КШ и КУ (+1,5%)',
    'Характеристики: максимум Сноровки (1 810–1 850+) и Смертоносность, питомец на Сноровку; линии КШ, КУ и силы оружия под «Печать Двух Начал» (+30% КУ от Звезды)',
  ],
  summary:
    'Экспансия Ст. 1: 30 Сноровки и 10 Смертоносности (~1 850 Сноровки / 650 Смертоносности), Ст. 2 — «Отточенные рефлексы» 2/2 и «Изнурительные тренировки» 1/2 (при 8-х камнях КД допустимо 1/2 и 2/2). На бижутерии Т4 только линии полировки.',
};

const SA_333_STATS_BOUNDLESS: StatAllocation = {
  crit: 920,
  specialization: 70,
  swiftness: 1550,
  necklace: T4_NECKLACE_POLISH,
  earrings: T4_EARRINGS_POLISH,
  rings: T4_RINGS_POLISH,
  braceletTips: [
    'Сноровка (≥1 510) + Смертоносность, 1–2 линии КШ',
    'Характеристики: Сноровка и Смертоносность (Ст. 1: 25/15, питомец на Сноровку); 1–2 линии КШ (+3,4–5% и +1,5% крит.) выводят на кап 120% с 1 крит-синергией',
  ],
  summary:
    'Экспансия Ст. 1: 25 Сноровки и 15 Смертоносности (~1 550 Сноровки / 920 Смертоносности — держите не ниже 1 510 Сноровки под 6,75-секундный ритм Печати и 140% бега). В Ст. 2 — «Изнурительные тренировки» 2/2, в Ст. 4 — «Мастерский удар» и «Сокрушение».',
};

const SA_333_BREAKPOINTS_WAR_FLAME: string[] = [
  'Сдавайте каждый удар отступника через 0,7 сек ПОСЛЕ «Печати Двух Начал» — так вы успеваете 3 Печати за один оборот 30 000 шэнь',
  'Не переходите в 333 без 17 оч. «Точки равновесия» и «Баланса энергий», 1 800+ Сноровки и 6-го самоцвета Рока на «Запретное святилище»',
  'На неуязвимости босса набивайте в воздух 30 000 шэнь и 5 обычных умений — на открытии босса связка «Шаг — Печать — Касание — Венец» откатывает вторую Печать за 3,5 сек',
  'В отличие от 222, здесь нет защиты от контроля на ударах отступника — внимательнее следите за атаками босса',
];

const SA_333_BREAKPOINTS_BOUNDLESS: string[] = [
  'Держите не ниже 1 510 Сноровки (Ст. 1: 25/15) и «Изнурительные тренировки» 2/2 — это сохраняет 140% скорости бега под «Неутомимый натиск» и 6,75-секундный ритм Печати',
  'Связка Ст. 4 «Мастерский удар» + «Сокрушение» даёт 105–109% собственного КШ и выходит на кап 120% с одной крит-синергией в группе',
  'Сдавайте каждый удар отступника через 0,7 сек ПОСЛЕ «Печати Двух Начал», чтобы успевать 3 Печати за один оборот 30 000 шэнь',
  'Отсутствие стаков «Пламени войны II» снимает штраф при сбитии с ног на боссах, где у 333 нет защиты от контроля',
];

const SA_222_EVO_T5_VARIANTS: Record<EvolutionT5Id, EvolutionT5VariantData> = {
  'war-flame': {
    id: 'war-flame',
    label: 'Пламя войны',
    node: EVO_T5_WAR_FLAME_NODE,
    evolutionBranch: SA_222_EVOLUTION_BRANCHES['war-flame'],
    stats: SA_222_STATS_WAR_FLAME,
    engravings: SA_ENGRAVINGS,
    keyBreakpoints: SA_222_BREAKPOINTS_WAR_FLAME,
    whenToPick:
      'Основной вариант SA 222 с 30 Сноровки: максимальная скорость откатов, 140% бега с запасом и стабильные криты «Венца отступника» при 0–1 крит-синергии.',
    statNote:
      '1 810 Сноровки / 660 Смертоносности (Ст. 1: 30/10), Ст. 4 «Ликование» + «Сокрушение»; 5-я гравировка — «Карающая длань».',
    critNote:
      '89–95% собственного КШ без капа; защита от контроля «Короны для монаха» помогает сохранять 6 стаков «Пламени войны II».',
  },
  'boundless-power': {
    id: 'boundless-power',
    label: 'Безграничная мощь',
    node: EVO_T5_BOUNDLESS_POWER_NODE,
    evolutionBranch: SA_222_EVOLUTION_BRANCHES['boundless-power'],
    stats: SA_222_STATS_BOUNDLESS,
    engravings: SA_222_BOUNDLESS_ENGRAVINGS,
    keyBreakpoints: SA_222_BREAKPOINTS_BOUNDLESS,
    whenToPick:
      'Полукрит-вариант SA 222 без потери стаков при сбитии с ног: полный бонус +75% экспансивного урона при 112–120% собственного КШ.',
    statNote:
      '1 350 Сноровки / 1 180 Смертоносности (Ст. 1: 20/20, диапазон 19–21 / 21–19), Ст. 4 «Ликование» + «Мастерский удар»; 5-я гравировка — «Голем» (+17%).',
    critNote:
      'Жёсткий кап 80% КШ с конвертацией 150% превышения в экспансивный урон (максимум на 120% КШ); «Моргенштерн» и «Неутомимый натиск» сохраняются.',
  },
};

const SA_333_EVO_T5_VARIANTS: Record<EvolutionT5Id, EvolutionT5VariantData> = {
  'war-flame': {
    id: 'war-flame',
    label: 'Пламя войны',
    node: EVO_T5_WAR_FLAME_NODE,
    evolutionBranch: SA_333_EVOLUTION_BRANCHES['war-flame'],
    stats: SA_333_STATS_WAR_FLAME,
    engravings: SA_ENGRAVINGS,
    keyBreakpoints: SA_333_BREAKPOINTS_WAR_FLAME,
    whenToPick:
      'Основной вариант SA 333 с 30 Сноровки: безотказный 6,75-секундный ритм «Печати Двух Начал» и стабильные криты без ограничения КШ.',
    statNote:
      '1 850 Сноровки / 650 Смертоносности (Ст. 1: 30/10), Ст. 2 «Отточенные рефлексы» 2/2 + «Изнурительные тренировки» 1/2, Ст. 4 «Ликование» + «Сокрушение».',
    critNote:
      '88–94% собственного КШ без капа; +30% КУ Звезды «Спираль тьмы и света» и «Моргенштерн» работают почти на каждом ударе.',
  },
  'boundless-power': {
    id: 'boundless-power',
    label: 'Безграничная мощь',
    node: EVO_T5_BOUNDLESS_POWER_NODE,
    evolutionBranch: SA_333_EVOLUTION_BRANCHES['boundless-power'],
    stats: SA_333_STATS_BOUNDLESS,
    engravings: SA_ENGRAVINGS,
    keyBreakpoints: SA_333_BREAKPOINTS_BOUNDLESS,
    whenToPick:
      'Вариант SA 333 под 1–2 крит-синергии и боссов с частыми сбитиями с ног, где у 333 нет защиты от контроля на ударах отступника.',
    statNote:
      '1 550 Сноровки / 920 Смертоносности (Ст. 1: 25/15, не ниже 1 510 Сноровки), Ст. 2 «Отточенные рефлексы» 1/2 + «Изнурительные тренировки» 2/2, Ст. 4 «Мастерский удар» + «Сокрушение».',
    critNote:
      '105–109% собственного КШ (с 1 крит-синергией — 115–119%); 30/10 допустимо только с двойным браслетом на КШ.',
  },
};

/* ==========================================================================
   Фабрики умений (сверено по Mokitoki.ru и Lost Ark Codex RU)
   ========================================================================== */

function skillHeavenlySpiralPalm(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'heavenly-spiral-palm',
    name: { ru: 'Кармическая буря' },
    iconKey: 'heavenly-spiral-palm',
    category: 'normal',
    skillSchool: 'force',
    skillRole: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '3-1-2',
    tripods: [
      {
        tier: 1,
        slot: 3,
        name: { ru: 'Контроль Силы' },
        effect: 'Оптимизирует расход энергии ки и ускоряет подготовку в 3-й ступени Силы.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Собранность' },
        effect: 'Заметно повышает урон основного вихря и скорость ударов.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Отголоски бури' },
        effect: 'Выпускает усиленную кармическую волну для высокого взрывного урона и разрушения 2 ур.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 30,
    kiCost: 240,
    stagger: 'mid',
    destruction: 2,
    superArmor: 'paralysis',
    tags: ['burst', 'destruction', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Главное Умение Силы (базовый КД 30 сек, разрушение 2 ур.), пришедшее на смену удалённой «Мантре спасения».',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24360/',
  };
}

function skillEnergyBlast(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  is333?: boolean;
  coreDeltaNote?: string;
}): SkillEntry {
  const tripods: TripodEntry[] = opts.is333
    ? [
        {
          tier: 1,
          slot: 3,
          name: { ru: 'Контроль дыхания' },
          effect: 'Стабилизирует расход энергии ки в длинном окне 3-й ступени Силы.',
        },
        {
          tier: 2,
          slot: 1,
          name: { ru: 'Усиление потока' },
          effect:
            'Переводит «Сметающую волну» из потокового луча (~2,9 с в 222) в мгновенный удар за ~1,0 с без привязки к «Высвобождению ки».',
        },
        {
          tier: 3,
          slot: 2,
          name: { ru: 'Грозовая волна' },
          effect: 'Усиливает взрывной урон, область удара и вклад в изнурение и разрушение.',
        },
      ]
    : [
        {
          tier: 1,
          slot: 3,
          name: { ru: 'Контроль дыхания' },
          effect: 'Снижает затраты энергии ки и делает поток стабильным в затяжных циклах.',
        },
        {
          tier: 2,
          slot: 3,
          name: { ru: 'Высвобождение ки' },
          effect:
            'Обязательный трипод урона — в сборке 222 напрямую включает бонус +12,0% от Звезды «Человек-стихия» (14 оч.).',
        },
        {
          tier: 3,
          slot: 1,
          name: { ru: 'Грозовая волна' },
          effect: 'Усиливает урон, ширину луча и вклад в изнурение и разрушение.',
        },
      ];

  return {
    id: 'energy-blast',
    name: { ru: 'Сметающая волна' },
    iconKey: 'energy-blast',
    category: 'normal',
    skillSchool: 'force',
    skillRole: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: opts.is333 ? '3-1-2' : '3-3-1',
    tripods,
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 30,
    kiCost: 260,
    stagger: 'high',
    destruction: 2,
    superArmor: 'paralysis',
    tags: ['burst', 'stagger', 'destruction', 'paralysis-immune', 'hit-master'],
    roleSummary: opts.is333
      ? 'Мгновенный удар «Воплощения Силы» за ~1,0 с (3-1-2, базовый КД 30 сек, разрушение 2 ур.) — в отличие от потокового луча 3-3-1 (~2,9 с) в 222, не привязывает к месту.'
      : 'Потоковый луч «Воплощения Силы» (~2,9 с, базовый КД 30 сек) с высоким изнурением и разрушением 2 ур.; требует чистого окна, пока босс стоит на месте.',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24040/',
  };
}

function skillTempestBlast(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'tempest-blast',
    name: { ru: 'Нить смерти' },
    iconKey: 'tempest-blast',
    category: 'normal',
    skillSchool: 'force',
    skillRole: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '2-3-2',
    tripods: [
      {
        tier: 1,
        slot: 2,
        name: { ru: 'Мощь посвященного' },
        effect: 'Повышает точность, дальность и удобство стрельбы с безопасной дистанции.',
      },
      {
        tier: 2,
        slot: 3,
        name: { ru: 'Тактическое превосходство' },
        effect: 'Увеличивает прямой взрывной урон выстрела по боссу.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Грозовая волна' },
        effect: 'Превращает выстрел в пробивной сфокусированный удар с высоким изнурением.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 24,
    kiCost: 220,
    stagger: 'mid-high',
    destruction: 1,
    superArmor: 'paralysis',
    tags: ['burst', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Дальний выстрел Умения Силы (базовый КД 24 сек) с высоким изнурением; удобно ложится в связку с «Кармической бурей» и «Сметающей волной».',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24190/',
  };
}

function skillForceOrb(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  is333?: boolean;
  coreDeltaNote?: string;
}): SkillEntry {
  const tier1Slot: 2 | 3 = opts.is333 ? 3 : 2;
  return {
    id: 'force-orb',
    name: { ru: 'Алая хризантема' },
    iconKey: 'force-orb',
    category: 'normal',
    skillSchool: 'force',
    skillRole: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: opts.is333 ? '3-3-1' : '2-3-1',
    tripods: [
      {
        tier: 1,
        slot: tier1Slot,
        name: { ru: 'Быстрая подготовка' },
        effect: 'Снижает базовый откат на 6,0 сек (с 24 до 18 сек) — ключевой ускоритель цикла 333.',
      },
      {
        tier: 2,
        slot: 3,
        name: { ru: 'Безудержный гнев' },
        effect: 'Существенно наращивает итоговый урон и критический удар навыка.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Белая хризантема' },
        effect: 'Выпускает плотный залп сфер ки с максимальным уроном по одиночной цели.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 24,
    tripodCdDeltaSec: -6,
    kiCost: 180,
    stagger: 'mid',
    destruction: 1,
    superArmor: 'none',
    tags: ['burst', 'sustain', 'destruction', 'stagger', 'hit-master'],
    roleSummary:
      'Умение Силы с базовым КД 24 сек (18 сек с Т1 «Быстрая подготовка» −6 сек); главный источник урона в сборке 333.',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24230/',
  };
}

function skillEnergyBullet(opts: {
  level: number;
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'energy-bullet',
    name: { ru: 'Тройная вспышка' },
    iconKey: 'energy-bullet',
    category: 'normal',
    skillSchool: 'force',
    skillRole: 'force',
    hypeTimeCostSec: 20,
    level: opts.level,
    tripodCode: '1-1-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Молниеносные рефлексы' },
        effect: 'Ускоряет выпуск снарядов и позволяет быстро разряжать оба заряда.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Нарастающая мощь' },
        effect: 'Усиливает урон серии выстрелов по боссу.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Транс' },
        effect:
          'Обязателен в сборке 333: включает эффект Звезды «Три всполоха» (10 оч.) — 2 заряда, защита от оглушения и +20,0% урона.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 8,
    kiCost: 140,
    stagger: 'low',
    destruction: 0,
    superArmor: 'paralysis',
    tags: ['sustain', 'burst', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Быстрый снаряд Умения Силы (КД 8 сек); в сборке 333 продлевает 3-ю ступень на +3 сек за попадание и запускает «Предназначение».',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24090/',
  };
}

function skillSkysplittingFist(opts: {
  level: number;
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  roleSummary: string;
  coreDeltaNote?: string;
  shenGain?: number;
  tier1Variant?: 'power' | 'shield';
}): SkillEntry {
  const isPower = opts.tier1Variant === 'power';
  const tier1Tripod: TripodEntry = isPower
    ? {
        tier: 1,
        slot: 1,
        name: { ru: 'Разрушительная мощь' },
        effect: 'Усиливает прямой урон и пробивную силу удара в цикле набора шэнь.',
        alternative: {
          slot: 3,
          name: { ru: 'Мантра защиты' },
          reason: 'Даёт защитный щит при разменах на опасных механиках босса.',
        },
      }
    : {
        tier: 1,
        slot: 3,
        name: { ru: 'Мантра защиты' },
        effect: 'Накладывает защитный щит при применении — надёжный выбор для разменов вплотную к боссу.',
        alternative: {
          slot: 1,
          name: { ru: 'Разрушительная мощь' },
          reason: 'Повышает прямой урон при уверенном уклонении от атак.',
        },
      };

  return {
    id: 'skysplitting-fist',
    name: { ru: 'Взмах богомола' },
    iconKey: 'skysplitting-fist',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: opts.shenGain,
    level: opts.level,
    tripodCode: isPower ? '1-1-2' : '3-1-2',
    tripods: [
      tier1Tripod,
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Летящая волна' },
        effect: 'Усиливает волну удара, дальность попадания и урон по боссу.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Слабое место' },
        effect: 'Максимизирует урон по боссам, разрушение 2 ур. и восстановление ресурса.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 36,
    kiCost: -480,
    stagger: 'mid',
    destruction: 2,
    superArmor: 'paralysis',
    tags: ['burst', 'sustain', 'destruction', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary: opts.roleSummary,
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24350/',
  };
}

function skillYinYangPalm(opts: {
  level: number;
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  roleSummary: string;
  coreDeltaNote?: string;
  shenGain?: number;
}): SkillEntry {
  return {
    id: 'yin-yang-palm',
    name: { ru: 'Печать Двух Начал' },
    iconKey: 'yin-yang-palm',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: opts.shenGain,
    level: opts.level,
    tripodCode: '3-1-1',
    tripods: [
      {
        tier: 1,
        slot: 3,
        name: { ru: 'Быстрые руки' },
        effect: 'Ускоряет применение, помогая попадать в плотные 6-секундные окна сборки 333.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Слабое место' },
        effect: 'Повышает прямой урон по боссам.',
        alternative: {
          slot: 2,
          name: { ru: 'Разделение энергий' },
          reason: 'Альтернатива для более широкой зоны попадания по подвижным боссам.',
        },
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Завихрение' },
        effect: 'Сводит обе фазы удара в сокрушительный взрыв максимального урона.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 36,
    kiCost: -450,
    stagger: 'mid',
    destruction: 1,
    superArmor: 'paralysis',
    tags: ['burst', 'sustain', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary: opts.roleSummary,
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24340/',
  };
}

function skillMercilessPummel(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'merciless-pummel',
    name: { ru: 'Пламенный танец' },
    iconKey: 'merciless-pummel',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: 1384,
    level: 14,
    tripodCode: '2-1-2',
    tripods: [
      {
        tier: 1,
        slot: 2,
        name: { ru: 'Лицом к лицу' },
        effect: 'Убирает штраф дистанции и ускоряет выход на финальный удар серии.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Удар с разворота' },
        effect: 'Повышает урон серии (+145%) ценой +10,0 сек к базовому КД.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Силовые вихри' },
        effect: 'Дополнительно усиливает урон (+144% при +5,0 сек КД) и набор энергии шэнь (+1 384 ед.).',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 30,
    tripodCdDeltaSec: 15,
    kiCost: -293,
    stagger: 'mid',
    destruction: 1,
    superArmor: 'paralysis',
    tags: ['sustain', 'burst', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Один из трёх главных боевых навыков «Пути Отрешения» (база 30 сек, +10 сек от Т2 «Удар с разворота» и +5 сек от Т3 «Силовые вихри»; +1 384 шэнь).',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24210/',
  };
}

function skillCelestialPalm(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
  tier1Variant?: 'cd' | 'damage';
}): SkillEntry {
  const isDamage = opts.tier1Variant === 'damage';
  const tier1Tripod: TripodEntry = isDamage
    ? {
        tier: 1,
        slot: 1,
        name: { ru: 'Мощный удар' },
        effect: 'Повышает прямой урон «Длани судьбы» на +60,0% — главный выбор под Самоцвет неумолимого рока.',
      }
    : {
        tier: 1,
        slot: 2,
        name: { ru: 'Контроль дыхания' },
        effect: 'Сокращает базовый откат на 7,0 сек (с 20 до 13 сек) — ускоряет набор 30 000 шэнь и срез −5% КД остальных умений.',
      };

  return {
    id: 'celestial-palm',
    name: { ru: 'Длань судьбы' },
    iconKey: 'celestial-palm',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: 1262,
    level: 14,
    tripodCode: isDamage ? '1-2-1' : '2-2-1',
    tripods: [
      tier1Tripod,
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Молниеносные рефлексы' },
        effect: 'Ускоряет падение ладони и повышает точность попадания.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Широкий замах' },
        effect: 'Расширяет область поражения, даёт разрушение 2 ур. и высокий урон — особенно с «Мудрой гибели» в 111.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 20,
    tripodCdDeltaSec: isDamage ? 0 : -7,
    kiCost: -267,
    stagger: 'mid',
    destruction: 2,
    superArmor: 'none',
    tags: ['sustain', 'destruction', 'stagger', 'hit-master'],
    roleSummary: isDamage
      ? 'Сильный дистанционный удар по области (база 20 сек, +60% урона от Т1 «Мощный удар», разрушение 2 ур., +1 262 шэнь).'
      : 'Быстрый дистанционный удар по области (база 20 сек, 13 сек с Т1 «Контроль дыхания» −7 сек, разрушение 2 ур., +1 262 шэнь).',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24120/',
  };
}

function skillIllusionStrike(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'illusion-strike',
    name: { ru: 'Запретное святилище' },
    iconKey: 'illusion-strike',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: 1588,
    level: 14,
    tripodCode: '1-3-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Боевая медитация' },
        effect: 'Ускоряет выполнение для быстрой прокрутки обычных умений.',
      },
      {
        tier: 2,
        slot: 3,
        name: { ru: 'Воплощенная воля' },
        effect: 'Повышает плотность серии ударов по цели.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Принятие истины' },
        effect: 'Усиливает финальный импульс и ускоряет заполнение шкалы шэнь.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 24,
    kiCost: -336,
    stagger: 'low',
    destruction: 0,
    superArmor: 'none',
    tags: ['sustain', 'hit-master'],
    roleSummary:
      'Быстрое обычное умение 14 ур. (базовый КД 24 сек, +1 588 шэнь) для стабильного урона и быстрого наполнения шкалы Отрешения.',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24290/',
  };
}

function skillShadowbreaker(opts: {
  level?: number;
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'shadowbreaker',
    name: { ru: 'Грозовые раскаты' },
    iconKey: 'shadowbreaker',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: 1191,
    level: opts.level ?? 10,
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Монашеская стойкость' },
        effect: 'Даёт защиту от ошеломления во время применения — выпад не сбивается мелкими ударами босса.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Тактическое превосходство' },
        effect: 'Увеличивает прямой урон ближнего выпада и усиливает вклад в изнурение.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Сокрушительный напор' },
        effect: 'Добавляет завершающий удар без затягивания анимации (на жёстких проверках изнурения заменяется на «Волну увечий»).',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 16,
    kiCost: -252,
    stagger: 'mid',
    destruction: 0,
    superArmor: 'paralysis',
    tags: ['sustain', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Короткий КД 16 сек (+1 191 шэнь) со стойкостью к ошеломлению для среза −5% КД в 222 и счётчика 5 умений в 333. На тяжёлых проверках изнурения заменяется на «Волну увечий».',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24200/',
  };
}

function skillFlashStep(opts: {
  level?: number;
  gems?: ('damage' | 'cooldown')[];
  tier3?: { slot: 1 | 2 | 3; name: string; effect: string };
  roleSummary: string;
  coreDeltaNote?: string;
  shenGain?: number;
}): SkillEntry {
  const tripods: TripodEntry[] = [
    {
      tier: 1,
      slot: 3,
      name: { ru: 'Широкий шаг' },
      effect: 'Увеличивает дистанцию каждого из трёх рывков для быстрого выхода из опасных зон.',
    },
    {
      tier: 2,
      slot: 3,
      name: { ru: 'Мантра помощи' },
      effect:
        'Обязательный трипод: накладывает партийную синергию +6% урона (перенесена сюда после удаления «Мантры спасения»).',
    },
    ...(opts.tier3
      ? [
          {
            tier: 3 as const,
            slot: opts.tier3.slot,
            name: { ru: opts.tier3.name },
            effect: opts.tier3.effect,
          },
        ]
      : []),
  ];

  const gems = opts.gems ?? [];

  return {
    id: 'flash-step',
    name: { ru: 'Мерцающий шаг' },
    iconKey: 'flash-step',
    category: 'synergy',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: opts.shenGain,
    level: opts.level ?? 7,
    tripodCode: opts.tier3 ? `3-3-${opts.tier3.slot}` : '3-3',
    tripods,
    rune: RUNES.quickRechargeLeg(
      'Три рывка дают 3 независимых шанса срабатывания руны «Рейде» (−16% КД всех умений).',
    ),
    gems,
    usesCdGem: gems.includes('cooldown'),
    baseCooldownSec: 12,
    kiCost: -225,
    stagger: 'none',
    destruction: 0,
    superArmor: 'none',
    tags: ['synergy', 'mobility', 'buff'],
    roleSummary: opts.roleSummary,
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: 1,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24240/',
  };
}

function skillBoltingCrash(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  roleSummary: string;
  coreDeltaNote?: string;
  shenGain?: number;
}): SkillEntry {
  return {
    id: 'bolting-crash',
    name: { ru: 'Нокаутирующий прием' },
    iconKey: 'bolting-crash',
    category: 'counter',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: opts.shenGain,
    level: 10,
    tripodCode: '1-1-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Монашеская стойкость' },
        effect: 'Даёт защиту от ошеломления — контратака не сбивается мелкими ударами босса.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Мантра помощи' },
        effect: 'Накладывает партийную синергию +6% силы атаки группы, страхуя окно «Мерцающего шага».',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Нокаутирующий рывок' },
        effect: 'Ускоряет выпад вперёд и расширяет дальность попадания в короткое окно контратаки.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 12,
    kiCost: -180,
    stagger: 'mid',
    destruction: 0,
    superArmor: 'paralysis',
    tags: ['counter', 'stagger', 'paralysis-immune', 'front'],
    roleSummary: opts.roleSummary,
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: 2,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24220/',
  };
}

function skillLightningPalm(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  roleSummary: string;
  coreDeltaNote?: string;
  shenGain?: number;
}): SkillEntry {
  return {
    id: 'lightning-palm',
    name: { ru: 'Дыхание смерти' },
    iconKey: 'lightning-palm',
    category: 'counter',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: opts.shenGain,
    level: 7,
    tripodCode: '1-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Молниеносные рефлексы' },
        effect: 'Ускоряет выпад для мгновенного набора «Адреналина» и быстрой контратаки.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Стремительный натиск' },
        effect: 'Увеличивает дистанцию и удобство попадания в синее окно контратаки.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 16,
    kiCost: -183,
    stagger: 'low',
    destruction: 0,
    superArmor: 'none',
    tags: ['counter', 'mobility', 'front'],
    roleSummary: opts.roleSummary,
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: 2,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24080/',
  };
}

function skillSkySlash(is111: boolean): SkillEntry {
  return {
    id: 'sky-slash',
    name: { ru: 'Спирали Силы' },
    iconKey: 'sky-slash',
    category: 'hyper-skill',
    skillSchool: 'force',
    skillRole: 'tskill',
    hypeTimeCostSec: 20,
    level: 1,
    tripods: [],
    gems: [],
    usesCdGem: false,
    baseCooldownSec: 50,
    kiCost: 200,
    stagger: 'mid-high',
    destruction: 2,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune', 'hit-master'],
    roleSummary:
      'Архиумение «Воплощения Силы» (база 50 сек, камни КД не действуют): с узлом «Пылающие звезды» 3/3 расходует на 50% меньше ки, применяется на 20% быстрее и получает +75% урона в 3-й ступени Силы.',
    coreDeltaNote: is111
      ? 'В Прогрессе Ст. 1 используется «На пике возможностей» 4/5 (−40% КД Пробуждения при заполнении Архипробуждения) и «Божественное вдохновение» 2/5.'
      : 'Во всех трёх сборках «Воплощения Силы» в Ст. 2 Прогресса берётся узел «Пылающие звезды» 3/3.',
    damageSharePct: 13,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24330/',
  };
}

function skillRuleTheWorld(): SkillEntry {
  return {
    id: 'rule-the-world',
    name: { ru: 'Властная поступь' },
    iconKey: 'rule-the-world',
    category: 'hyper-skill',
    skillSchool: 'martial',
    skillRole: 'tskill',
    shenGain: 3492,
    level: 1,
    tripods: [],
    gems: [],
    usesCdGem: false,
    baseCooldownSec: 80,
    kiCost: 0,
    stagger: 'mid-high',
    destruction: 2,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune', 'hit-master'],
    roleSummary:
      'Архиумение «Пути Отрешения» (база 80 сек, 73,6 сек со «Стремительным восстановлением» 4/5 и −8% времени применения от «Божественного вдохновения» 2/5; заливает +3 492 шэнь). «Небесный шаг» режет КД на 4,0 сек за каждый удар отступника.',
    damageSharePct: 10,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24320/',
  };
}

function skillWorldDecimation(is111: boolean): SkillEntry {
  return {
    id: 'world-decimation',
    name: { ru: 'Абсолютная Сила' },
    iconKey: 'world-decimation',
    category: 'awakening',
    skillSchool: 'awakening',
    skillRole: 'awakening',
    level: 1,
    tripods: [],
    gems: [],
    usesCdGem: false,
    baseCooldownSec: 300,
    stagger: 'highest',
    destruction: 3,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Пробуждение №1 (база 300 сек, действует Сноровка): гигантская сфера ки с усилением от Мастерства, «Внутренней мощи» (+40%) и 3-й ступени Силы.',
    coreDeltaNote: is111
      ? 'Центр сборки 111 («Небесное дао»): +5 применений, срез КД −28% (−20% и −10%), +20% скорости, −30% входящего урона, +24% КУ и крупные множители прямого урона.'
      : 'Сдаётся в надёжное стартовое окно в 3-й ступени Силы под баффы поддержки (бюджет 200 сек не тратит).',
    damageSharePct: is111 ? 24 : 8,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24050/',
  };
}

function skillFallingSun(is111: boolean): SkillEntry {
  return {
    id: 'falling-sun',
    name: { ru: 'Творец звезд' },
    iconKey: 'falling-sun',
    category: 'hyper-awakening',
    skillSchool: 'awakening',
    skillRole: 'hyper',
    level: 1,
    tripods: [],
    gems: [],
    usesCdGem: false,
    baseCooldownSec: 300,
    stagger: 'highest',
    destruction: 3,
    superArmor: 'debuff',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Архипробуждение №1 (база 300 сек; Сноровка, самоцветы КД и Сила на откат не влияют): ультимативный удар под пиковые усиления поддержки.',
    coreDeltaNote: is111
      ? 'В 111 Солнце (−20%) и Звезда (−10%) снижают КД до 216 сек — всегда применяйте после входа в 3-ю ступень Силы.'
      : 'Применяется в 3-й ступени Силы под синергию «Мерцающего шага» и сильные баффы поддержки.',
    damageSharePct: is111 ? 12 : 8,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24300/',
  };
}

function skillDecimationRay(): SkillEntry {
  return {
    id: 'decimation-ray',
    name: { ru: 'Призрак Силы' },
    iconKey: 'decimation-ray',
    category: 'awakening',
    skillSchool: 'awakening',
    skillRole: 'awakening',
    shenGain: 5000,
    level: 1,
    tripods: [],
    gems: [],
    usesCdGem: false,
    baseCooldownSec: 300,
    stagger: 'high',
    destruction: 2,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Пробуждение №2 (база 300 сек, действует Сноровка): мгновенно восстанавливает +5 000 энергии шэнь (половину 1-го сегмента) в начале боя.',
    damageSharePct: 4,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24270/',
  };
}

function skillSupernovaPurgationRay(): SkillEntry {
  return {
    id: 'supernova-purgation-ray',
    name: { ru: 'Сметающие потоки' },
    iconKey: 'supernova-purgation-ray',
    category: 'hyper-awakening',
    skillSchool: 'awakening',
    skillRole: 'hyper',
    level: 1,
    tripods: [],
    gems: [],
    usesCdGem: false,
    baseCooldownSec: 300,
    stagger: 'highest',
    destruction: 3,
    superArmor: 'debuff',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Архипробуждение №2 (база 300 сек; Сноровка и самоцветы не действуют): быстрый направленный луч под баффы поддержки.',
    damageSharePct: 7,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24310/',
  };
}

/* ==========================================================================
   Самоцветы Т4 (11 слотов: Самоцвет неумолимого рока и предвечного огня)
   ========================================================================== */

type VerifiedSkillIconKey =
  | 'heavenly-spiral-palm'
  | 'energy-blast'
  | 'tempest-blast'
  | 'force-orb'
  | 'energy-bullet'
  | 'skysplitting-fist'
  | 'yin-yang-palm'
  | 'supreme-godfist'
  | 'celestial-palm'
  | 'merciless-pummel'
  | 'illusion-strike'
  | 'shadowbreaker'
  | 'bolting-crash'
  | 'lightning-palm'
  | 'flash-step'
  | 'world-decimation';

function gem(
  skillId: VerifiedSkillIconKey,
  ru: string,
  type: 'damage' | 'cooldown',
  priority: 'core' | 'high' | 'medium' | 'flex',
  recommendedLevel: number,
  breakpointNote: string,
  skillIconKey: VerifiedSkillIconKey = skillId,
): GemEntry {
  const clampedLv = Math.min(10, Math.max(7, recommendedLevel));
  return {
    skillId,
    skillName: { ru },
    skillIconKey,
    type,
    priority,
    recommendedLevel,
    breakpointNote,
    iconKey: type === 'damage' ? `t4-dmg-${clampedLv}` : `t4-cd-${clampedLv}`,
  };
}

/* ==========================================================================
   Все 6 эндгейм-сборок (Воплощение Силы 111/222/333 и Путь Отрешения 111/222/333)
   ========================================================================== */

export const BUILDS: Record<`${SpecId}-${CoreId}`, BuildConfig> = {
  /* ------------------------------ 1. Воплощение Силы 111 ------------------------------ */
  'rs-111': {
    id: 'rs-111',
    spec: 'rs',
    core: '111',
    title: 'Воплощение Силы — 111 («Небесное дао»)',
    tagline: 'Взрывной урон через «Абсолютную Силу»: +5 зарядов, −28% КД и ускорение анимации',
    overview:
      'Сборка вокруг Пробуждения «Абсолютная Сила» и Архипробуждения «Творец звезд»: ядра 111 дают +5 применений, срез КД −28%, +20% скорости и −30% получаемого урона в полёте.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'burst',
      dpsProfileLabel: 'Взрывной урон Пробуждения',
      burstRating: 10,
      sustainRating: 5,
      difficultyRating: 8,
      timingSensitivity: 10,
      mobilityRating: 7,
      utilityRating: 8,
      recommendedFor: 'Для статичных фаз, пробития щитов Акта 4 и сыгранной поддержки под один сокрушительный удар',
    },
    stats: {
      crit: 350,
      specialization: 1850,
      swiftness: 250,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Характеристики: Мастерство и Смертоносность (чтобы «Абсолютная Сила» стабильно наносила крит)',
        'Линии урона: КШ, КУ, урон по врагам и сила оружия',
      ],
      summary:
        'Экспансия Ст. 1: 30 Мастерства, 6 Смертоносности и 4 Сноровки (при 10-х камнях КД можно сместить к 9/1), Браслет Т4 и Питомец (+10% Мастерства). На бижутерии Т4 боевых статов нет — только линии полировки.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет главный удар Умения Силы под бонус «Небесного дао» (+6%).'),
        damageSharePct: 16,
      }),
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет потоковый луч после падения «Абсолютной Силы».'),
        damageSharePct: 15,
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Быстрый дальний выстрел Умения Силы в окне 3-й ступени.'),
        damageSharePct: 11,
      }),
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Короткий откат (18 сек с Т1 «Быстрая подготовка») для двойного залпа в окне.'),
        damageSharePct: 10,
      }),
      skillYinYangPalm({
        level: 12,
        gems: ['damage', 'cooldown'],
        rune: RUNES.quickRechargeEpic('Восстанавливает ки, добирает 5-й стак «Адреналина» до входа и даёт дополнительный шанс «Рейде».'),
        damageSharePct: 5,
        roleSummary:
          'Обычное умение (база 36 сек): не тратит 200-секундный бюджет Силы, заливает энергию ки и ускоряет выход из Усталости.',
      }),
      skillSkysplittingFist({
        level: 12,
        gems: ['damage'],
        rune: RUNES.bleedLeg('Накладывает кровотечение, заливает ки и снимает 3,5% Усталости.'),
        damageSharePct: 5,
        roleSummary:
          'Обычное умение (база 36 сек, в Усталости −50% остатка КД): разгон «Адреналина» до Пробуждения и возврат энергии ки.',
      }),
      skillFlashStep({
        level: 10,
        tier3: {
          slot: 1,
          name: 'Размеренное дыхание',
          effect: 'Дополнительно восстанавливает энергию ки и облегчает серию рывков в 3-й ступени Силы.',
        },
        roleSummary:
          'Обязательное применение перед «Абсолютной Силой» (база 12 сек, без КД-камня): партийная синергия +6% и 3 шанса «Рейде».',
      }),
      skillLightningPalm({
        gems: [],
        rune: RUNES.swiftOverwhelm('Скоростная контратака и быстрый набор стака «Адреналина» (альтернатива с защитой от ошеломления — «Нокаутирующий прием»).'),
        roleSummary:
          'Быстрая контратака (база 16 сек, без КД-камня) для разгона 6/6 «Адреналина» и сокращения Усталости.',
      }),
      skillSkySlash(true),
      skillWorldDecimation(true),
      skillFallingSun(true),
    ],
    gems: [
      gem('heavenly-spiral-palm', 'Кармическая буря', 'damage', 'core', 9, 'Главный Рок среди обычных навыков (Пробуждение от самоцветов не зависит)'),
      gem('energy-blast', 'Сметающая волна', 'damage', 'core', 9, 'Основной урон между откатами Пробуждения'),
      gem('tempest-blast', 'Нить смерти', 'damage', 'high', 8, 'Сильный дальний удар в 3-й ступени Силы'),
      gem('force-orb', 'Алая хризантема', 'damage', 'high', 8, 'Стабильный урон за счёт 18-секундного отката'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'medium', 8, 'Урон и восстановление ки между залпами'),
      gem('skysplitting-fist', 'Взмах богомола', 'damage', 'flex', 8, '6-й Рок на второе обычное умение'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'cooldown', 'core', 9, 'Обеспечивает 2 применения за одно окно Силы'),
      gem('energy-blast', 'Сметающая волна', 'cooldown', 'core', 9, 'Синхронизирует второй поток луча в окне'),
      gem('tempest-blast', 'Нить смерти', 'cooldown', 'high', 8, 'Удобный ритм между Пробуждениями'),
      gem('force-orb', 'Алая хризантема', 'cooldown', 'high', 8, 'Два залпа Хризантемы за одно окно'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'cooldown', 'medium', 8, 'Ускоряет залив ки и выход из Усталости'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-111'],
    arkGrid: ARK_GRID_BUILDS['rs-111'],
    rotations: ROTATIONS_BY_BUILD['rs-111'],
    keyBreakpoints: [
      'Держите суммарный КШ от 80–85% с группой, чтобы «Абсолютная Сила» стабильно наносила критический удар',
      'Внутри 3-й ступени Силы ядра 111 и узел «На пике возможностей» 4/5 позволяют отдавать «Абсолютную Силу» каждые ~140–165 сек; «Творец звезд» — 216 сек',
      'Всегда набирайте 6/6 «Адреналина» строго до входа в 3-ю ступень Силы — само переключение стойки стаков не даёт',
      'При 1 850 Мастерства Усталость с −50% КД и 5–6 обычными умениями длится около 8,5 сек',
    ],
    buildCodes: [BUILD_CODE_RS_111],
  },

  /* ------------------------------ 2. Воплощение Силы 222 ------------------------------ */
  'rs-222': {
    id: 'rs-222',
    spec: 'rs',
    core: '222',
    title: 'Воплощение Силы — 222 («Излучение ки»)',
    tagline: 'Сбалансированный стандарт: усиленная тройка лучей и −0,5 сек КД с каждого обычного умения',
    overview:
      'Самая надёжная и ровная сборка «Воплощения Силы»: ядра 222 ускоряют (+10%) и усиливают «Сметающую волну», «Кармическую бурю» и «Нить смерти», а 6 обычных умений срезают их КД на 3,0 сек ко второму залпу.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'sustain-burst',
      dpsProfileLabel: 'Стабильный двухзалповый взрыв',
      burstRating: 9,
      sustainRating: 8,
      difficultyRating: 4,
      timingSensitivity: 5,
      mobilityRating: 7,
      utilityRating: 9,
      recommendedFor: 'Для большинства игроков «Воплощения Силы» — лучшее сочетание урона, понятной ротации и стабильности в рейде',
    },
    stats: {
      crit: 450,
      specialization: 1850,
      swiftness: 150,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Характеристики: Мастерство и Смертоносность (при 9–10-х камнях КД хватает 2 очков Сноровки)',
        'При 8-х камнях КД переведите Экспансию Ст. 1 в 6 Смертоносности и 4 Сноровки',
        'Линии урона: КУ, КШ и дополнительный урон по врагам',
      ],
      summary:
        'Экспансия Ст. 1: 30 Мастерства, 8 Смертоносности и 2 Сноровки под 9-е самоцветы КД (6/4 под 8-е, 10/0 под 10-е), Браслет Т4 и Питомец (+10% Мастерства).',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('В паре с +10% скорости от «Сияющих потоков» поток проходит быстро и чисто.'),
        damageSharePct: 24,
        coreDeltaNote:
          'Приоритет №1: +12% от Звезды 14 оч. («Высвобождение ки»), +14% от Солнца и Луны 17 оч., +10% скорости и −0,5 сек КД за каждое обычное умение.',
      }),
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Максимальная скорость применения одного из трёх главных навыков 222.'),
        damageSharePct: 23,
        coreDeltaNote:
          'Приоритет №1: +13% от Звезды 17 оч., +14% от Солнца и Луны 17 оч., +10% скорости и −0,5 сек КД за обычные умения.',
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('С +10% скорости Луны 222 мгновенно ложится в связку с бурей и волной.'),
        damageSharePct: 16,
        coreDeltaNote:
          'Приоритет №1: +8% от Звезды 10 оч., +14% от Солнца и Луны 17 оч., +10% скорости и −0,5 сек КД за обычные умения.',
      }),
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Синхронизируется в связке «Буря — Хризантема — Волна» на обоих залпах окна.'),
        damageSharePct: 10,
      }),
      skillSkysplittingFist({
        level: 14,
        gems: ['damage', 'cooldown'],
        rune: RUNES.bleedLeg('Поддерживает кровотечение, заливает ки и режет КД тройки лучей на 0,5 сек.'),
        damageSharePct: 6,
        roleSummary:
          'Главный генератор ки в 222 (база 36 сек, с КД-камнем): сокращает КД лучей на 0,5 сек и Усталость на 3,5%.',
        coreDeltaNote: 'Снимает 0,5 сек КД тройке лучей от Солнца «Излучение ки» (14 оч.).',
      }),
      skillYinYangPalm({
        level: 12,
        gems: ['damage'],
        rune: RUNES.quickRechargeEpic('Дополнительный шанс «Рейде», залив ки и срез −0,5 сек КД трём лучам.'),
        damageSharePct: 5,
        roleSummary:
          'Вставляется сразу после первого залпа вместе со «Взмахом богомола» ради быстрого среза КД и полного восстановления ки.',
        coreDeltaNote: 'В связке со «Взмахом богомола» и 3 рывками «Мерцающего шага» даёт −3,0 сек КД лучам.',
      }),
      skillFlashStep({
        roleSummary:
          'Партийная синергия +6% (база 12 сек, без КД-камня): каждый из 3 рывков даёт срез −0,5 сек КД лучам (−1,5 сек суммарно).',
        coreDeltaNote: 'Каждый отдельный рывок засчитывается как обычное умение для «Излучения ки».',
      }),
      skillBoltingCrash({
        gems: [],
        rune: RUNES.swiftOverwhelm('Двойная контратака, изнурение и 6-й срез −0,5 сек КД перед вторым залпом.'),
        roleSummary:
          'Надёжная контратака (база 12 сек, без КД-камня) с защитой от ошеломления, срез −0,5 сек КД в 3-й ступени и −3,5% Усталости.',
      }),
      skillSkySlash(false),
      skillWorldDecimation(false),
      skillFallingSun(false),
    ],
    gems: [
      gem('energy-blast', 'Сметающая волна', 'damage', 'core', 10, 'Приоритет №1: главная доля урона сборки 222'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'damage', 'core', 10, 'Приоритет №1: +13% от Звезды «Человек-стихия»'),
      gem('tempest-blast', 'Нить смерти', 'damage', 'core', 9, 'Приоритет №1: третий участник усиленной тройки'),
      gem('force-orb', 'Алая хризантема', 'damage', 'high', 9, 'Четвёртое Умение Силы в двухзалповом окне'),
      gem('skysplitting-fist', 'Взмах богомола', 'damage', 'medium', 8, 'Качается до 14 ур. в сборке 222'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'flex', 8, '6-й Рок на второе обычное умение'),
      gem('energy-blast', 'Сметающая волна', 'cooldown', 'core', 10, 'Возвращает луч ко второму залпу через 11,2 сек'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'cooldown', 'core', 10, 'Синхронизирует второй залп в том же окне Силы'),
      gem('tempest-blast', 'Нить смерти', 'cooldown', 'core', 9, 'Откатывается ровно вместе с бурей и волной'),
      gem('force-orb', 'Алая хризантема', 'cooldown', 'high', 8, 'Идёт строго в паре с «Кармической бурей»'),
      gem('skysplitting-fist', 'Взмах богомола', 'cooldown', 'high', 8, 'Чаще даёт −0,5 сек КД лучам и ускоряет Усталость'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-222'],
    arkGrid: ARK_GRID_BUILDS['rs-222'],
    rotations: ROTATIONS_BY_BUILD['rs-222'],
    keyBreakpoints: [
      'Обязательный трипод 2-го уровня «Высвобождение ки» на «Сметающей волне» (+12% от Звезды 14 оч.)',
      '6 обычных умений между залпами (Печать, Взмах, 3 рывка Шага, Прием) снимают ровно 3,0 сек КД и откатывают тройку за ~11 сек',
      'После второго залпа нажимайте ручную отмену 3-й ступени Силы, чтобы не сидеть с пустыми откатами и пройти Усталость за 8,0 сек',
      '8-е камни КД: 6 Смертоносности / 4 Сноровки; 9-е: 8/2; 10-е: 10/0 в Смертоносность',
    ],
    buildCodes: [BUILD_CODE_RS_222],
  },

  /* ------------------------------ 3. Воплощение Силы 333 ------------------------------ */
  'rs-333': {
    id: 'rs-333',
    spec: 'rs',
    core: '333',
    title: 'Воплощение Силы — 333 («Упоение мощью»)',
    tagline: 'Максимальный урон ветки: 2 заряда «Тройной вспышки», +3 сек Силы и до 4 «Алых хризантем» за окно',
    overview:
      'Самая быстрая и сильная сборка «Воплощения Силы»: каждые 2 Умения Силы дают +500 ки и −1,5 сек КД «Алой хризантеме» (откат ~5,2 сек), а попадания «Тройной вспышки» продлевают окно на +3 сек.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'hybrid-burst',
      dpsProfileLabel: 'Скоростной взрывной урон',
      burstRating: 10,
      sustainRating: 9,
      difficultyRating: 9,
      timingSensitivity: 7,
      mobilityRating: 9,
      utilityRating: 8,
      recommendedFor: 'Опытным игрокам с 9–10-ми самоцветами, готовым держать высокий темп ради максимального урона ветки',
    },
    stats: {
      crit: 300,
      specialization: 1850,
      swiftness: 450,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Мастерство + Смертоносность/Сноровка (3/30/7 в топе; допустимо 4/30/6 или 5/30/5)',
        'КШ закрывают «Взрывной натиск» (+24%), «Отточенные рефлексы» (+8%), «Мастерский удар» (+7%), «Второе дыхание ки» (+10%) и «Адреналин» (+20%)',
        'Линии урона: КШ, КУ и дополнительный урон по врагам',
      ],
      summary:
        'Экспансия Ст. 1: 3/30/7 в топе (3 Смертоносности, 30 Мастерства, 7 Сноровки; допустимо 4/30/6 или 5/30/5) плюс «Изнурительные тренировки» 1/2 ради 4 «Алых хризантем» за окно. На бижутерии Т4 только линии полировки.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillForceOrb({
        is333: true,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Главный ударный навык 333 (~24% общего урона): максимальная скорость выпуска.'),
        damageSharePct: 25,
        coreDeltaNote:
          'Центр сборки (18 сек база с Т1 «Быстрая подготовка»): −1,5 сек КД с каждого «Предназначения» сжимает откат до ~5,2 сек, плюс +20% КУ и +26,5% урона.',
      }),
      skillEnergyBullet({
        level: 14,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет разрядку обоих зарядов (альтернатива — легендарная «Джар»).'),
        damageSharePct: 16,
        coreDeltaNote:
          'Обязательный трипод «Транс» (1-1-1): 2 заряда и защита от оглушения (Звезда 10 оч.), +129% бонусного урона, +3 сек Силы и −0,4 сек «Мерцающего шага» за попадание.',
      }),
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Тяжёлое Умение Силы между связками «Алой хризантемы» и «Тройной вспышки».'),
        damageSharePct: 15,
      }),
      skillEnergyBlast({
        is333: true,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет мгновенный удар 3-1-2 (~1,0 с) и главный вклад в изнурение.'),
        damageSharePct: 11,
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.protectionLeg('Щит на сложных фазах (или «Агель» при уверенном знании босса).'),
        damageSharePct: 10,
      }),
      skillSkysplittingFist({
        level: 10,
        gems: ['damage'],
        rune: RUNES.bleedLeg('Поддерживает кровотечение, 6/6 «Адреналина» и сокращает Усталость (−3,5%).'),
        damageSharePct: 5,
        roleSummary:
          'Обычное умение 10 ур. (база 36 сек, без КД-камня): нехватки ки в 333 нет благодаря заливу +500 ки, используется для кровотечения и выхода из Усталости.',
      }),
      skillFlashStep({
        level: 10,
        tier3: {
          slot: 2,
          name: 'Безудержный гнев',
          effect: 'Усиливает темп и мобильность в связке с постоянным срезом КД −0,4 сек от «Тройной вспышки».',
        },
        roleSummary:
          'Партийная синергия +6% (база 12 сек, без КД-камня) и высочайшая подвижность: попадания «Тройной вспышки» режут откат на 0,4 сек.',
        coreDeltaNote: 'Срез КД от «Блеска Силы» (17 оч.) и 7 очков Сноровки (3/30/7) позволяют держать 100% синергии +6%.',
      }),
      skillLightningPalm({
        gems: [],
        rune: RUNES.swiftOverwhelm('Быстрая контратака и мгновенный стак «Адреналина» (альтернатива с защитой от ошеломления — «Нокаутирующий прием»).'),
        roleSummary:
          'Скоростная контратака (база 16 сек, без КД-камня): молниеносно добирает стаки «Адреналина» на старте и ускоряет выход из Усталости.',
      }),
      skillSkySlash(false),
      skillWorldDecimation(false),
      skillFallingSun(false),
    ],
    gems: [
      gem('force-orb', 'Алая хризантема', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): главный источник урона сборки 333 (~24% боя)'),
      gem('energy-bullet', 'Тройная вспышка', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): +129% бонусного урона от ядер 333'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'damage', 'high', 9, 'Сильный удар Силы под эффект «Упоение мощью»'),
      gem('energy-blast', 'Сметающая волна', 'damage', 'high', 9, 'Мгновенный удар 3-1-2 (~1,0 с) с высоким изнурением'),
      gem('tempest-blast', 'Нить смерти', 'damage', 'medium', 8, 'Пятое Умение Силы для запуска «Предназначения»'),
      gem('skysplitting-fist', 'Взмах богомола', 'damage', 'flex', 8, '6-й Рок на обычное умение'),
      gem('force-orb', 'Алая хризантема', 'cooldown', 'core', 10, 'Приоритет №1: с Т1 −6 сек и срезами −1,5 сек даёт до 4 применений за окно'),
      gem('energy-bullet', 'Тройная вспышка', 'cooldown', 'core', 10, 'Приоритет №1: максимум продлений +3 сек Силы и постоянный расход зарядов'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'cooldown', 'high', 9, 'Ровный ритм между Хризантемами'),
      gem('energy-blast', 'Сметающая волна', 'cooldown', 'high', 8, 'Успевает откатиться на второй круг продлённого окна'),
      gem('tempest-blast', 'Нить смерти', 'cooldown', 'medium', 8, 'Стабильно запускает «Предназначение» каждые 2 Умения Силы'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-333'],
    arkGrid: ARK_GRID_BUILDS['rs-333'],
    rotations: ROTATIONS_BY_BUILD['rs-333'],
    keyBreakpoints: [
      'Оптимум Ст. 1 Экспансии — 3/30/7 (допустимо 4/30/6 или 5/30/5): стабильный КШ и до 4 «Алых хризантем» за продлённое окно Силы',
      'Обязательны Т1 «Быстрая подготовка» (−6 сек) на «Алой хризантеме» и Т3 «Транс» (1-1-1, 2 заряда) на «Тройной вспышке»',
      'Не сидите на 2/2 зарядах «Тройной вспышки» — каждое потерянное попадание стоит +3 сек бюджета Силы и ощутимую долю урона',
      'Всегда ставьте «Алую хризантему» на КД до второго Умения Силы, чтобы срез −1,5 сек не пропадал впустую',
    ],
    buildCodes: [BUILD_CODE_RS_333],
  },

  /* ------------------------------ 4. Путь Отрешения 111 ------------------------------ */
  'eo-111': {
    id: 'eo-111',
    spec: 'eo',
    core: '111',
    title: 'Путь Отрешения — 111 («Величие пустоты»)',
    tagline: 'Переходная сборка: усиленная «Длань судьбы» (+22%), возврат +750 шэнь и −20% КД «Мерцающего шага»',
    overview:
      'Простая линейная сборка вокруг «Длани судьбы» (+22%), «Взмаха богомола» (+10%) и высокой подвижности. По скорости сдачи урона и итоговому результату уступает 222 и 333 — подходит как временный этап.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'high-apm-sustain',
      dpsProfileLabel: 'Ровный смешанный урон',
      burstRating: 5,
      sustainRating: 7,
      difficultyRating: 5,
      timingSensitivity: 5,
      mobilityRating: 10,
      utilityRating: 9,
      recommendedFor: 'Как временный этап, пока не собраны ядра 222 («Сокровище отрёкшихся») или 333 («Точка равновесия»)',
    },
    stats: {
      crit: 650,
      specialization: 70,
      swiftness: 1850,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Характеристики: Сноровка и Смертоносность (держите 1 800+ Сноровки)',
        'Линии урона: КШ и КУ для стабильной работы «Моргенштерна» и «Ликования»',
      ],
      summary:
        'Экспансия Ст. 1: 30 Сноровки и 10 Смертоносности, Браслет Т4 и Питомец (+10% Сноровки). На бижутерии Т4 только линии полировки.',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillCelestialPalm({
        tier1Variant: 'damage',
        gems: ['damage', 'cooldown'],
        rune: RUNES.quickRechargeEpic('Получает +22% от «Мудры гибели» (10 оч.) и +60% от Т1 «Мощный удар» — приоритетный ударный навык 111.'),
        damageSharePct: 16,
        coreDeltaNote: 'Усилена на +22,0% Звездой «Мудра гибели» (10 оч.) — качается до 14 ур.',
      }),
      skillSkysplittingFist({
        level: 14,
        tier1Variant: 'shield',
        shenGain: 2268,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет главный генератор энергии шэнь (+2 268 ед.).'),
        damageSharePct: 15,
        roleSummary: 'Тяжёлый удар и главный обычный генератор шэнь (+2 268 ед., база 36 сек), усилен «Мудрой гибели» (+10%).',
        coreDeltaNote: 'Усилен на +10,0% Звездой «Мудра гибели» (14 оч.).',
      }),
      skillYinYangPalm({
        level: 14,
        shenGain: 2126,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Стабильный урон под 20-секундный бафф +10% обычных умений от «Величия пустоты».'),
        damageSharePct: 13,
        roleSummary: 'Сильный удар и крупный генератор шэнь (+2 126 ед., база 36 сек).',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ровный урон под +10% обычных умений (+1 384 шэнь).'),
        damageSharePct: 12,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.poisonLeg('Поддерживает урон ядом «Эйтур» и заливает +1 588 энергии шэнь.'),
        damageSharePct: 5,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.swiftOverwhelm('Ускоряет ближний выпад, усиливает изнурение и даёт +1 191 шэнь.'),
        damageSharePct: 4,
      }),
      skillFlashStep({
        shenGain: 1063,
        roleSummary:
          'Партийная синергия +6% (база 12 сек, без КД-камня; +354 шэнь за рывок) и −20% КД от «Величия пустоты» (17 оч.).',
        coreDeltaNote: 'Солнце «Величие пустоты» (17 оч.) сокращает КД «Мерцающего шага» на 20,0%.',
      }),
      skillBoltingCrash({
        shenGain: 851,
        gems: [],
        rune: RUNES.quickRechargeEpic('Надёжная контратака 10 ур. с «Мантрой помощи», дополнительным шансом «Рейде» и +851 шэнь.'),
        roleSummary:
          'Контратака 10 ур. (база 12 сек, без КД-камня) со стойкостью к ошеломлению и дублирующей синергией +6%.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('supreme-godfist', 'Путь Отрешения (Шаг, Касание, Венец)', 'damage', 'core', 9, 'Главный Рок (+23% на Венец от «Мудры гибели» 17 оч.)'),
      gem('celestial-palm', 'Длань судьбы', 'damage', 'core', 9, 'Приоритетный Рок в 111 (+22% урона от Звезды 10 оч.)'),
      gem('skysplitting-fist', 'Взмах богомола', 'damage', 'high', 9, '+10% урона от «Мудры гибели» 14 оч.'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'high', 8, 'Усилена +10% баффом обычных умений'),
      gem('merciless-pummel', 'Пламенный танец', 'damage', 'high', 8, 'Стабильный урон в линейной ротации'),
      gem('celestial-palm', 'Длань судьбы', 'cooldown', 'core', 9, 'Чаще отдаёт усиленную «Длань судьбы»'),
      gem('skysplitting-fist', 'Взмах богомола', 'cooldown', 'core', 9, 'Быстрый набор энергии шэнь (+2 268)'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'cooldown', 'high', 8, 'Синхронизирует цикл обычных умений'),
      gem('merciless-pummel', 'Пламенный танец', 'cooldown', 'high', 8, 'Ровный откат с учётом триподов «Удар с разворота» и «Силовые вихри»'),
      gem('illusion-strike', 'Запретное святилище', 'cooldown', 'medium', 8, 'Быстрый добор шэнь (+1 588)'),
      gem('shadowbreaker', 'Грозовые раскаты', 'cooldown', 'medium', 8, 'Поддержание темпа и изнурения'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-111'],
    arkGrid: ARK_GRID_BUILDS['eo-111'],
    rotations: ROTATIONS_BY_BUILD['eo-111'],
    keyBreakpoints: [
      'Не тратьте сундуки выбора на 111 — при первой возможности переходите на 222 или 333',
      'В 111 качайте «Длань судьбы» до 14 ур. и ставьте на неё Самоцвет неумолимого рока',
      '«Шаг» и «Касание отступника» возвращают по 750 ед. шэнь (Луна «Неизведанный путь» 17 оч.) и срезают по 3,0 сек КД обычных умений',
    ],
    buildCodeUnavailableNote: SA_111_UNAVAILABLE_NOTE,
  },

  /* ------------------------------ 5. Путь Отрешения 222 ------------------------------ */
  'eo-222': {
    id: 'eo-222',
    spec: 'eo',
    core: '222',
    title: 'Путь Отрешения — 222 («Сокровище отрёкшихся»)',
    tagline: 'Комфортная и защищённая серия из трёх ударов отступника на 30 000 шэнь с анти-контролем',
    overview:
      'Лучшее сочетание урона, простоты и выживаемости в «Пути Отрешения»: каждое обычное умение срезает 5% оставшегося КД остальных, а залп из трёх ударов отступника даёт почти половину урона под «Сакральным щитом» и защитой от контроля.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'sustain-burst',
      dpsProfileLabel: 'Серия из трёх ударов (30 000 шэнь)',
      burstRating: 9,
      sustainRating: 9,
      difficultyRating: 5,
      timingSensitivity: 5,
      mobilityRating: 9,
      utilityRating: 9,
      recommendedFor: 'Игрокам, ценящим комфорт, анти-контроль и стабильный высокий урон без жёсткой 6-секундной привязки',
    },
    stats: SA_222_STATS_WAR_FLAME,
    engravings: SA_ENGRAVINGS,
    skills: [
      skillSkysplittingFist({
        level: 14,
        tier1Variant: 'power',
        shenGain: 2268,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Мощный старт набора шэнь (+2 268 ед.) и срез −5% оставшегося КД прочим умениям.'),
        damageSharePct: 12,
        roleSummary:
          'Главный обычный генератор шэнь (база 36 сек, +2 268 ед., 1-1-2 с «Разрушительной мощью»): быстро наполняет шкалу и режет КД остальных умений на 5%.',
        coreDeltaNote: 'Каждое применение сокращает оставшийся КД других обычных умений на 5% («Сокровище отрёкшихся» 17 оч.).',
      }),
      skillYinYangPalm({
        level: 14,
        shenGain: 2126,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Второй по силе генератор шэнь (+2 126 ед.) и срез −5% КД.'),
        damageSharePct: 11,
        roleSummary: 'Второй участник стартовой тройки (база 36 сек, +2 126 шэнь) с высоким уроном.',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Третий сильный навык тройки (+1 384 шэнь) для быстрого набора 30 000 шэнь.'),
        damageSharePct: 10,
        coreDeltaNote: 'Сокращает КД прочих обычных умений на 5% и закрывает тройку набора шэнь.',
      }),
      skillCelestialPalm({
        tier1Variant: 'cd',
        gems: ['cooldown'],
        rune: RUNES.quickRechargeEpic('Дополнительный шанс «Рейде» и быстрый добор до 30 000 шэнь (+1 262 ед.) за счёт −7 сек КД от «Контроля дыхания».'),
        damageSharePct: 5,
        coreDeltaNote: 'В схеме 4 урон / 7 КД идёт только с самоцветом Огня и Т1 «Контроль дыхания» (−7 сек КД) ради частых срезов −5% КД.',
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.poisonLeg('Стабильно поддерживает периодический урон ядом «Эйтур», заливает +1 588 шэнь и режет КД остальных умений на 5%.'),
        damageSharePct: 5,
      }),
      skillShadowbreaker({
        level: 10,
        gems: ['cooldown'],
        rune: RUNES.galewindEpic('Ускоряет ближний выпад со стойкостью к ошеломлению (+1 191 шэнь и срез −5% КД); альтернатива — «Ульд».'),
        damageSharePct: 4,
      }),
      skillFlashStep({
        shenGain: 1063,
        gems: ['cooldown'],
        roleSummary:
          'Партийная синергия +6% перед серией отступника (база 12 сек, 7-й самоцвет Огня): каждый из 3 рывков даёт +354 шэнь, шанс «Рейде» и −5% КД обычным умениям.',
        coreDeltaNote: '7-й самоцвет Огня заметно ускоряет набор 30 000 шэнь, так как каждый из трёх рывков включает срез −5% КД.',
      }),
      skillBoltingCrash({
        shenGain: 851,
        gems: [],
        rune: RUNES.quickRechargeEpic('Контратака 10 ур. (1-1-1) с дублирующей синергией +6%, дополнительным шансом «Рейде», +851 шэнь и срезом −5% КД.'),
        roleSummary:
          'Контратака 10 ур. (база 12 сек) со стойкостью к ошеломлению, «Мантрой помощи» (+6% силы атаки) и быстрым добором шэнь.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('supreme-godfist', 'Путь Отрешения (Шаг, Касание, Венец)', 'damage', 'core', 10, 'Главный приоритет №1 (10 ур.): почти половина всего урона сборки 222'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'high', 9, 'Главный Рок среди обычных умений в тройке набора шэнь'),
      gem('skysplitting-fist', 'Взмах богомола', 'damage', 'high', 9, 'Второй Рок среди обычных умений (1-1-2 с «Разрушительной мощью»)'),
      gem('merciless-pummel', 'Пламенный танец', 'damage', 'high', 8, '4-й Рок на третье ключевое обычное умение'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'cooldown', 'core', 9, 'Держит тройку готовой сразу после серии отступника (−9 сек от 3 ударов)'),
      gem('skysplitting-fist', 'Взмах богомола', 'cooldown', 'core', 9, 'Ускоряет набор 30 000 шэнь и срез −5% КД'),
      gem('merciless-pummel', 'Пламенный танец', 'cooldown', 'core', 9, 'Выравнивает оборот с учётом «Удара с разворота» и «Силовых вихрей»'),
      gem('celestial-palm', 'Длань судьбы', 'cooldown', 'high', 8, 'В паре с «Контролем дыхания» (−7 сек) ускоряет добор 30 000 шэнь'),
      gem('illusion-strike', 'Запретное святилище', 'cooldown', 'medium', 8, 'Частые срабатывания −5% КД и поддержка яда от «Эйтур»'),
      gem('shadowbreaker', 'Грозовые раскаты', 'cooldown', 'medium', 8, 'Регулярный короткий откат (+1 191 шэнь) и срез −5% КД'),
      gem('flash-step', 'Мерцающий шаг', 'cooldown', 'high', 8, '7-й Огонь: три рывка чаще запускают −5% КД остальных умений, +1 063 шэнь и 3 шанса «Рейде»'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-222'],
    arkGrid: ARK_GRID_BUILDS['eo-222'],
    rotations: ROTATIONS_BY_BUILD['eo-222'],
    keyBreakpoints: SA_222_BREAKPOINTS_WAR_FLAME,
    buildCodes: [BUILD_CODE_SA_222_WAR_FLAME, BUILD_CODE_SA_222_BOUNDLESS_POWER],
    buildChoiceGuideLabel: SA_T5_CHOICE_GUIDE_LABEL,
    buildChoiceGuideUrl: SA_T5_CHOICE_GUIDE_URL,
    evoT5Variants: SA_222_EVO_T5_VARIANTS,
  },

  /* ------------------------------ 6. Путь Отрешения 333 ------------------------------ */
  'eo-333': {
    id: 'eo-333',
    spec: 'eo',
    core: '333',
    title: 'Путь Отрешения — 333 («Точка равновесия»)',
    tagline: 'Сильнейшая сборка ветки: 3 усиленные «Печати Двух Начал» за один оборот шкалы шэнь',
    overview:
      'Лидер по итоговому урону в «Пути Отрешения»: 5 обычных умений включают «Священное равновесие», а каждый удар отступника, нажатый через 0,7 сек после «Печати Двух Начал», срезает её КД до 6,75 сек и усиливает следующую Печать на +35% и +52,5%.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'hybrid-burst',
      dpsProfileLabel: 'Ритмичная связка Печати и Отрешения',
      burstRating: 10,
      sustainRating: 10,
      difficultyRating: 10,
      timingSensitivity: 9,
      mobilityRating: 9,
      utilityRating: 9,
      recommendedFor: 'Опытным игрокам с 1 800+ Сноровки, 17 оч. Солнца и Луны и высокими самоцветами ради максимального урона ветки',
    },
    stats: SA_333_STATS_WAR_FLAME,
    engravings: SA_ENGRAVINGS,
    skills: [
      skillYinYangPalm({
        level: 14,
        shenGain: 2126,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('С +12% скорости от «Спирали тьмы и света» Печать вылетает мгновенно.'),
        damageSharePct: 27,
        roleSummary:
          'Главный ударный навык 333 (база 36 сек, ~6,75 сек цикл после −3,0 сек и −50% КД от удара отступника; +2 126 шэнь): до +52,5% от Луны, +30% КУ и +18% урона от Звезды.',
        coreDeltaNote:
          'Золотое правило: нажимайте Печать ПЕРЕД ударом отступника (за 0,7 сек), чтобы обновить «Новую гармонию» (+17%) и получить полный срез КД до 6,75 сек.',
      }),
      skillSkysplittingFist({
        level: 14,
        tier1Variant: 'shield',
        shenGain: 2268,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Максимальный набор шэнь (+2 268 ед.) и продвижение счётчика 5 умений с щитом «Мантры защиты».'),
        damageSharePct: 10,
        roleSummary: 'Второй обычный навык по урону (база 36 сек, 3-1-2 с «Мантрой защиты») и главный генератор шэнь (+2 268 ед.).',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет счётчик 5 умений и добор 2-го и 3-го сегментов шэнь (+1 384 ед.).'),
        damageSharePct: 9,
      }),
      skillCelestialPalm({
        tier1Variant: 'damage',
        gems: ['damage', 'cooldown'],
        rune: RUNES.quickRechargeEpic('Высокий урон по области (+60% от Т1 «Мощный удар»), +1 262 шэнь и дополнительный шанс «Рейде».'),
        damageSharePct: 8,
        coreDeltaNote: 'В 333 берут 1-2-1 с Т1 «Мощный удар» (+60% урона) и парный набор самоцветов Рок + Огонь.',
      }),
      skillIllusionStrike({
        gems: ['damage', 'cooldown'],
        rune: RUNES.quickRechargeEpic('Быстрая анимация 14 ур. для счётчика 5 умений, доп. срез КД от «Рейде» и зарядка шэнь в воздух (+1 588).'),
        damageSharePct: 7,
        coreDeltaNote: 'Получает 6-й Самоцвет неумолимого рока в схеме 6 урон / 5 КД.',
      }),
      skillShadowbreaker({
        level: 11,
        gems: [],
        rune: RUNES.swiftOverwhelm('Короткий КД (16 сек, без КД-камня, +1 191 шэнь) с «Ульд» на скорость и изнурение для счётчика 5 умений; альтернатива — «Агель».'),
        damageSharePct: 4,
      }),
      skillFlashStep({
        shenGain: 1063,
        roleSummary:
          'Партийная синергия +6% (база 12 сек, без КД-камня; +354 шэнь за рывок), мобильность и вклад в счётчик 5 умений.',
      }),
      skillBoltingCrash({
        shenGain: 851,
        gems: [],
        rune: RUNES.quickRechargeEpic('Контратака 10 ур. (1-1-1) с «Мантрой помощи», шансом «Рейде» и +851 шэнь (альтернатива — «Дыхание смерти»).'),
        roleSummary: 'Контратака 10 ур. (база 12 сек) со стойкостью к ошеломлению, дублирующей синергией +6% и шагом счётчика 5 умений.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): более четверти всего урона сборки (~27% боя)'),
      gem('supreme-godfist', 'Путь Отрешения (Шаг, Касание, Венец)', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): усилен 12-секундной «Новой гармонией» (+17%)'),
      gem('skysplitting-fist', 'Взмах богомола', 'damage', 'high', 9, 'Сильный вклад в урон на фазе набора шэнь'),
      gem('merciless-pummel', 'Пламенный танец', 'damage', 'high', 9, 'Стабильный урон при доборе 20 000 и 30 000 шэнь'),
      gem('celestial-palm', 'Длань судьбы', 'damage', 'high', 9, '5-й Рок под Т1 «Мощный удар» (+60% урона)'),
      gem('illusion-strike', 'Запретное святилище', 'damage', 'medium', 8, '6-й Рок в схеме 6 урон / 5 КД на «Запретное святилище» 14 ур.'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'cooldown', 'core', 10, 'Приоритет №1 (10 ур.): держит безотказный 6,75-сек цикл Печати'),
      gem('skysplitting-fist', 'Взмах богомола', 'cooldown', 'core', 9, 'Быстрый набор 10 000 / 20 000 / 30 000 шэнь'),
      gem('merciless-pummel', 'Пламенный танец', 'cooldown', 'core', 9, 'Поддерживает темп 5 обычных умений'),
      gem('celestial-palm', 'Длань судьбы', 'cooldown', 'high', 9, 'Ускоряет набор 2-го и 3-го сегментов шэнь'),
      gem('illusion-strike', 'Запретное святилище', 'cooldown', 'high', 8, '5-й Огонь: короткий цикл для подготовки в воздух и счётчика 5 умений'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-333'],
    arkGrid: ARK_GRID_BUILDS['eo-333'],
    rotations: ROTATIONS_BY_BUILD['eo-333'],
    keyBreakpoints: SA_333_BREAKPOINTS_WAR_FLAME,
    buildCodes: [BUILD_CODE_SA_333_WAR_FLAME, BUILD_CODE_SA_333_BOUNDLESS_POWER],
    buildChoiceGuideLabel: SA_T5_CHOICE_GUIDE_LABEL,
    buildChoiceGuideUrl: SA_T5_CHOICE_GUIDE_URL,
    evoT5Variants: SA_333_EVO_T5_VARIANTS,
  },
};

export const BUILD_LIST: BuildConfig[] = [
  BUILDS['rs-111'],
  BUILDS['rs-222'],
  BUILDS['rs-333'],
  BUILDS['eo-111'],
  BUILDS['eo-222'],
  BUILDS['eo-333'],
];

export function getBuild(spec: SpecId, core: CoreId): BuildConfig {
  return BUILDS[`${spec}-${core}`];
}

export function getBuildsBySpec(spec: SpecId): BuildConfig[] {
  return BUILD_LIST.filter((b) => b.spec === spec);
}
