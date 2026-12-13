import type {
  BuildConfig,
  CoreId,
  EngravingEntry,
  GemEntry,
  RuneEntry,
  SkillEntry,
  SpecId,
} from '@/types/soulfist';
import { ARK_GRID_BUILDS } from './arkGrid';
import { ARK_PASSIVE_TREES } from './arkPassive';
import { ROTATIONS_BY_BUILD } from './rotations';

const PATCH_VERSION = 'Декабрь 2026 (патч «Повелитель времени»)';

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
  rageLeg: (reason: string): RuneEntry => ({
    id: 'rage',
    name: { ru: 'Раш', slang: 'Легендарная' },
    rarity: 'legendary',
    iconKey: 'rage',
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
      'Обязательный базовый множитель урона по боссам и выше (+21% на полном Реликте 4/4).',
  },
  {
    id: 'keen-blunt-weapon',
    name: { ru: 'Моргенштерн' },
    iconKey: 'keen-blunt-weapon',
    priority: 'mandatory',
    relicBonus: '+52% крит. урона',
    relicPenalty: '10% шанс нанести −20% урона (выгодно от 70%+ шанса крита)',
    levelNote: 'Реликт',
    summary:
      'Крупнейший прирост критического урона (+52% на Реликте 4/4); уверенно окупается за счёт крита от Становления Т2, Экспансии и Адреналина.',
  },
  {
    id: 'adrenaline',
    name: { ru: 'Адреналин' },
    iconKey: 'adrenaline',
    priority: 'mandatory',
    relicBonus: '+20% крита и +5,4% силы атаки',
    relicPenalty: '6 стаков по 6 сек от применения умений',
    levelNote: 'Реликт',
    critBonusPct: 20,
    summary:
      'Приоритет №1 для реликтовых книг Т4: +0,9% силы атаки за стак (+5,4% на 6 стаках) и +20% шанса крит. удара. Разогревайте до 6/6 перед входом в 3-ю ступень Силы.',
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
      'В Т4 даёт прямой мультипликативный бонус +17% урона по врагам (усиливает все Умения Силы и Пробуждение). Альтернативы: «Бравада» (+17% при ХП от 65%) или «Побоище» (+17% без позиционки — только в 222 и 333, не брать в 111 из-за Пробуждения).',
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
      'В Т4 даёт прямой бонус +19% урона по врагам. Штраф −10% скорости атаки с запасом перекрывается +20% скорости атаки 3-й ступени Силы, аурой поддержки (+9%) и пиром (+5%).',
  },
];

const SA_ENGRAVINGS: EngravingEntry[] = [
  {
    id: 'grudge',
    name: { ru: 'Титаноборец' },
    iconKey: 'grudge',
    priority: 'mandatory',
    relicBonus: '+21% урона по боссам',
    relicPenalty: 'Получаемый урон +20%',
    levelNote: 'Реликт',
    summary:
      'Обязательный базовый множитель урона по боссам (+21% на полном Реликте 4/4) для Боевых искусств, ударов Отрешения и Пробуждения.',
  },
  {
    id: 'adrenaline',
    name: { ru: 'Адреналин' },
    iconKey: 'adrenaline',
    priority: 'mandatory',
    relicBonus: '+20% крита и +5,4% силы атаки',
    relicPenalty: '6 стаков по 6 сек (100% аптайм в цикле)',
    levelNote: 'Реликт',
    critBonusPct: 20,
    summary:
      'Приоритет №1 для реликтовых книг Т4: +20% шанса крит. удара и +5,4% силы атаки на 6 стаках. В «Пути Отрешения» держится непрерывно за счёт высокого темпа Боевых искусств.',
  },
  {
    id: 'keen-blunt-weapon',
    name: { ru: 'Моргенштерн' },
    iconKey: 'keen-blunt-weapon',
    priority: 'mandatory',
    relicBonus: '+52% крит. урона',
    relicPenalty: '10% шанс нанести −20% урона (выгодно от 70%+ шанса крита)',
    levelNote: 'Реликт',
    summary:
      'Огромный прирост критического урона (+52% на Реликте 4/4); отлично работает с +15% крита от Становления Т2 «Мастерство Отрешения» и +20% от Адреналина.',
  },
  {
    id: 'raid-captain',
    name: { ru: 'Неутомимый натиск' },
    iconKey: 'raid-captain',
    priority: 'core',
    relicBonus: 'до +19,2% урона',
    relicPenalty: '48% от бонуса скорости бега (полный бонус на 140% бега)',
    levelNote: 'Реликт',
    summary:
      'Лучший профильный слот «Пути Отрешения»: 48% от бонуса скорости передвижения (до +19,2% урона на 140% скорости бега — от ~1 515 Сноровки с поддержкой +9% и пиром +5%) без каких-либо штрафов.',
  },
  {
    id: 'mass-increase',
    name: { ru: 'Карающая длань' },
    iconKey: 'mass-increase',
    priority: 'flex',
    relicBonus: '+19% урона по врагам',
    relicPenalty: 'Скорость атаки −10%',
    levelNote: 'Реликт',
    summary:
      'Максимальный прямой урон (+19% по врагам) при 1 800+ Сноровки в 333 и 111. В 222 при переливе Сноровки в Смертоносность комфортные замены — «Голем» (+17% урона по врагам, −25% исцеления) или «Бравада» (+17% урона при ХП от 65%). При нехватке крита ситуативно применим «Скальпель» (+21% крита, −6% крит. урона).',
  },
];

/* ==========================================================================
   Актуальные линии полировки бижутерии Т4 (без боевых характеристик!)
   ========================================================================== */

const T4_NECKLACE_POLISH = 'Урон по врагам +2,0% и Доп. урон +2,6% (выс.)';
const T4_EARRINGS_POLISH = 'Сила оружия +3,0% и Сила атаки +1,55% (выс.)';
const T4_RINGS_POLISH = 'Шанс крит. удара +1,55% и Крит. урон +4,0% (выс.)';

/* ==========================================================================
   Фабрики умений (верифицированные базовые КД, триподы и набор шэнь 30 000)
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
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Контроль Силы' },
        effect: 'Оптимизирует расход энергии ки и стабильность применения в окне 3-й ступени Силы.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Собранность' },
        effect: 'Значительно повышает урон основного вихря и ускоряет нанесение ударов.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Отголоски бури' },
        effect: 'Высвобождает усиленную кармическую волну для максимального взрывного урона и разрушения.',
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
      'Флагманское Умение Силы (заменило удалённую «Мантру воздаяния» 16.09.2026): базовый КД 30 сек, огромный взрывной урон и разрушение 2 ур.',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24360/',
  };
}

function skillEnergyBlast(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'energy-blast',
    name: { ru: 'Сметающая волна' },
    iconKey: 'energy-blast',
    category: 'normal',
    skillSchool: 'force',
    skillRole: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Контроль дыхания' },
        effect: 'Снижает затраты энергии ки и делает поток стабильным в затяжных циклах.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Высвобождение ки' },
        effect:
          'Обязательный трипод урона — в сборке 222 напрямую активирует бонус +12% урона от Звезды «Человек-стихия» (14 оч.).',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Грозовая волна' },
        effect: 'Усиливает урон, ширину потока и итоговый вклад в изнурение и разрушение.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 30,
    kiCost: 260,
    stagger: 'high',
    destruction: 2,
    superArmor: 'paralysis',
    tags: ['burst', 'stagger', 'destruction', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Главный потоковый луч «Воплощения Силы» (базовый КД 30 сек) с высоким изнурением и разрушением 2 ур.; требует чистого окна стояния босса.',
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
    tripodCode: '1-2-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Мощь посвященного' },
        effect: 'Повышает точность, дальность и удобство применения с безопасной дистанции.',
      },
      {
        tier: 2,
        slot: 2,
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
      'Дальний взрывной выстрел (базовый КД 24 сек) с высоким изнурением; органично вплетается между «Кармической бурей» и «Сметающей волной».',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24190/',
  };
}

function skillForceOrb(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'force-orb',
    name: { ru: 'Алая хризантема' },
    iconKey: 'force-orb',
    category: 'normal',
    skillSchool: 'force',
    skillRole: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '1-2-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Быстрая подготовка' },
        effect: 'Снижает базовую перезарядку на 6,0 сек (с 24 сек до 18 сек на 5 ур. трипода) — ключевой ускоритель цикла 333.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Безудержный гнев' },
        effect: 'Существенно наращивает итоговый урон и критический потенциал навыка.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Белая хризантема' },
        effect: 'Выпускает сфокусированный залп шаров ки с максимальным уроном по одиночной цели.',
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
      'Умение Силы с базовым КД 24 сек (18 сек с триподом Т1 «Быстрая подготовка» −6 сек); главный источник урона в сборке 333.',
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
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Молниеносные рефлексы' },
        effect: 'Сокращает время подготовки и позволяет моментально разряжать заряды.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Нарастающая мощь' },
        effect: 'Усиливает урон серии выстрелов по боссу.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Транс' },
        effect:
          'Обязателен в сборке 333: активирует эффект Звезды «Три всполоха» (10 оч.) — 2 заряда, иммунитет к ошеломлению и +20% урона.',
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
      'Быстрый снаряд Умений Силы (КД 8 сек); в сборке 333 становится главным двигателем окна (+3 сек бюджета за попадание) и триггером «Предназначения».',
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
}): SkillEntry {
  return {
    id: 'skysplitting-fist',
    name: { ru: 'Взмах Богомола' },
    iconKey: 'skysplitting-fist',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: opts.shenGain,
    level: opts.level,
    tripodCode: '1-1-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Быстрый удар' },
        effect: 'Ускоряет замах для плотного встраивания в цикл Боевых искусств.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Уязвимость' },
        effect: 'Повышает урон по боссам, иммунным к отталкиванию.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Прорыв' },
        effect: 'Максимизирует итоговый урон, разрушение 2 ур. и восстановление ресурса.',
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
        effect: 'Ускоряет применение навыка, улучшая попадание в узкие 6-секундные окна сборки 333.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Слабое место' },
        effect: 'Повышает прямой урон по боссам (альтернатива — 2-й слот «Разделение энергий» под стиль игры).',
        alternative: {
          slot: 2,
          name: { ru: 'Разделение энергий' },
          reason: 'Альтернатива в сборке 333 для более широкой зоны попадания по подвижным боссам.',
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
        effect: 'Снимает штраф дистанции и ускоряет выход на финальный удар серии.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Атака двойником' },
        effect: 'Значительно увеличивает урон серии ценой +5,0 сек к базовому откату (с 30 сек до 35 сек).',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Силовые вихри' },
        effect: 'Максимизирует урон и набор энергии шэнь (+1 384 ед.) в тройке главных Боевых искусств.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 30,
    tripodCdDeltaSec: 5,
    kiCost: -293,
    stagger: 'mid',
    destruction: 1,
    superArmor: 'paralysis',
    tags: ['sustain', 'burst', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Один из трёх главных боевых навыков «Пути Отрешения» (база 30 сек, с триподом Т2 +5 сек = 35 сек; +1 384 шэнь).',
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
}): SkillEntry {
  return {
    id: 'celestial-palm',
    name: { ru: 'Длань судьбы' },
    iconKey: 'celestial-palm',
    category: 'normal',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: 1262,
    level: 14,
    tripodCode: '2-2-1',
    tripods: [
      {
        tier: 1,
        slot: 2,
        name: { ru: 'Контроль дыхания' },
        effect: 'Удобная дальность наведения по движущемуся боссу.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Молниеносные рефлексы' },
        effect: 'Ускоряет падение ладони и повышает стабильность попадания.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Широкий замах' },
        effect: 'Увеличивает зону поражения, разрушение 2 ур. и урон — особенно сильно с ядром «Мудра гибели» в 111.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 20,
    kiCost: -267,
    stagger: 'mid',
    destruction: 2,
    superArmor: 'none',
    tags: ['sustain', 'destruction', 'stagger', 'hit-master'],
    roleSummary:
      'Быстрый дистанционный удар по области (базовый КД 20 сек, разрушение 2 ур., +1 262 шэнь).',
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
    level: 10,
    tripodCode: '1-3-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Боевая медитация' },
        effect: 'Ускоряет выполнение и упрощает быструю прокрутку Боевых искусств.',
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
        effect: 'Усиливает финальный импульс и ускоряет заполнение шкалы энергии шэнь.',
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
      'Быстрое Боевое искусство (базовый КД 24 сек, +1 588 шэнь — 15,9% звезды); удобно держит кровотечение от руны «Джар».',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24290/',
  };
}

function skillShadowbreaker(opts: {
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
    level: 10,
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Легкая мишень' },
        effect: 'Делает короткий ближний удар мгновенным в плотном цикле.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Неукротимый дух' },
        effect: 'Повышает устойчивость и стабильность применения в ближнем бою.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Усиление' },
        effect: 'Добавляет финальный урон без замедления анимации (на чеках изнурения заменяется на «Волну увечий»).',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    usesCdGem: opts.gems.includes('cooldown'),
    baseCooldownSec: 16,
    kiCost: -252,
    stagger: 'mid',
    destruction: 0,
    superArmor: 'none',
    tags: ['sustain', 'stagger', 'hit-master'],
    roleSummary:
      'Короткий КД 16 сек (+1 191 шэнь) для прока −5% КД в сборке 222 и счётчика 5 Боевых искусств в 333. На жёстких чеках изнурения меняется на «Волну увечий».',
    coreDeltaNote: opts.coreDeltaNote,
    damageSharePct: opts.damageSharePct,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24200/',
  };
}

function skillFlashStep(opts: {
  roleSummary: string;
  coreDeltaNote?: string;
  shenGain?: number;
}): SkillEntry {
  return {
    id: 'flash-step',
    name: { ru: 'Мерцающий шаг' },
    iconKey: 'flash-step',
    category: 'synergy',
    skillSchool: 'martial',
    skillRole: 'martial',
    shenGain: opts.shenGain,
    level: 7,
    tripodCode: '3-3',
    tripods: [
      {
        tier: 1,
        slot: 3,
        name: { ru: 'Широкий шаг' },
        effect: 'Увеличивает дистанцию каждого из трёх рывков для мгновенного выхода из опасных зон.',
      },
      {
        tier: 2,
        slot: 3,
        name: { ru: 'Мантра помощи' },
        effect:
          'Обязательный трипод: накладывает партийную синергию +6% урона (после удаления «Мантры спасения» 16.09.2026 синергия находится здесь).',
      },
    ],
    rune: RUNES.quickRechargeLeg(
      'Три последовательных рывка дают 3 независимых шанса срабатывания руны «Рейде» (−16% КД всех умений).',
    ),
    gems: [],
    usesCdGem: false,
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
    level: 7,
    tripodCode: '1-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Быстрые ноги' },
        effect: 'Ускоряет рывок вперёд для надёжного попадания в короткое окно контратаки.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Закалка' },
        effect: 'Даёт иммунитет к ошеломлению — контратака не сбивается мелкими ударами босса.',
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
        effect: 'Ускоряет выпад для моментального разогрева стаков Адреналина и быстрой контратаки.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Стремительный натиск' },
        effect: 'Увеличивает дистанцию и удобство попадания в окно синей контратаки.',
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

function skillSkySlash(is333: boolean): SkillEntry {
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
      'Архиумение ветки «Воплощение Силы» (базовый КД 50 сек, с «Раскрытием потенциала» 5/5 = 45 сек, камни КД не действуют): мощный взрыв с иммунитетом к отталкиванию.',
    coreDeltaNote: is333
      ? 'В сборке 333 обязательно переключите узел Прогресса Т2 на «Финальный удар» 3/3 благодаря заливу +500 ки от «Упоения мощью».'
      : 'Использует узел Прогресса Т2 «Адаптация ступени» 3/3.',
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
      'Архиумение ветки «Путь Отрешения» (база 80 сек, 72 сек с «Раскрытием потенциала» 5/5, камни КД не действуют; даёт +3 492 шэнь). Узел «Поступь пустоты» снимает −4,0 сек КД за каждый удар Отрешения.',
    damageSharePct: 11,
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
      'Пробуждение №1 (базовый КД 300 сек, действует Сноровка): гигантская сфера ки, масштабируемая Мастерством, Т3 Становления (+40%) и 3-й ступенью Силы.',
    coreDeltaNote: is111
      ? 'Центр сборки 111: +5 зарядов, мультипликативный срез КД −28% (−20% и −10%), +20% скорости применения, −30% входящего урона, до +75% урона и +30% крит. урона.'
      : 'Сдаётся в гарантированное стартовое окно под 3-й ступенью Силы и усилениями поддержки (бюджет 200 сек не тратит).',
    damageSharePct: is111 ? 32 : 10,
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
      'Архипробуждение №1 (база 300 сек; Сноровка, самоцветы КД и Сила на откат не влияют): ультимативный удар в пиковое окно поддержки.',
    coreDeltaNote: is111
      ? 'В сборке 111 ядра Солнца (−20%) и Звезды (−10%) снижают КД до 216 сек — всегда применяйте после входа в 3-ю ступень Силы.'
      : 'Применяется в 3-й ступени Силы под синергию «Мерцающего шага» и ультимативное усиление поддержки.',
    damageSharePct: is111 ? 14 : 9,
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
      'Пробуждение №2 (базовый КД 300 сек, действует Сноровка): мгновенно восстанавливает +5 000 энергии шэнь (половину 1-й звезды) для стремительного старта боя.',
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
      'Архипробуждение №2 (база 300 сек; Сноровка и камни не действуют): быстрый направленный гипер-луч в окно усилений поддержки.',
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
    tagline: 'Взрывной урон «Абсолютной Силы»: +5 зарядов, срез КД −28%, +20% скорости применения',
    overview:
      'Самая популярная сборка «Воплощения Силы» (38,7% выбора): ядра 111 дают +5 применений «Абсолютной Силы», мультипликативный срез КД Пробуждения и «Творца звезд» на −28%, +20% скорости, −30% входящего урона в полёте и до +75% урона сферы.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'burst',
      dpsProfileLabel: 'Экстремальный разовый взрыв (Пробуждение)',
      burstRating: 10,
      sustainRating: 5,
      difficultyRating: 8,
      timingSensitivity: 10,
      mobilityRating: 7,
      utilityRating: 8,
      recommendedFor: 'Ценителям рекордных цифр в один удар и игрокам со статичными фазами и сыгранной поддержкой',
    },
    stats: {
      crit: 450,
      specialization: 1850,
      swiftness: 200,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Боевые характеристики: Мастерство + Смертоносность (критически важно, чтобы Пробуждение не ударило без крита)',
        'Боевые линии: шанс критического удара (цель 80–85%+ с группой) и критический урон',
        'Дополнительный урон по врагам и сила оружия / атаки',
      ],
      summary:
        'Боевые характеристики в Т4 поступают строго из Экспансии А.Р.К. (140 оч., Т1: 30 Мастерства + 7 Смертоносности + 3 Сноровки), Браслета Т4 и Питомца (+10% Мастерства) — на ожерелье, серьгах и кольцах Т4 боевых статов нет, только линии полировки.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Максимальная скорость применения под бафф Солнца 17 оч. (+6% урона Умений Силы).'),
        damageSharePct: 14,
      }),
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет потоковый луч после падения «Абсолютной Силы».'),
        damageSharePct: 13,
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Быстрый дальний выстрел Умений Силы в окне 3-й ступени.'),
        damageSharePct: 10,
      }),
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Стабильный урон Силы (18 сек база с Т1 «Быстрая подготовка») на откате Пробуждения.'),
        damageSharePct: 8,
      }),
      skillEnergyBullet({
        level: 12,
        gems: ['damage', 'cooldown'],
        rune: RUNES.bleedLeg('Поддержка кровотечения и дожиг 200-секундного бюджета Силы.'),
        damageSharePct: 5,
      }),
      skillSkysplittingFist({
        level: 12,
        gems: ['damage'],
        rune: RUNES.quickRechargeEpic('Дополнительный прок «Рейде» и восстановление ки; в Усталости КД режется на −50%.'),
        damageSharePct: 4,
        roleSummary:
          'Боевое искусство (база 36 сек, в Усталости и вне Силы −50% остатка КД): стак Адреналина до Пробуждения, залив ки и −3,5% Усталости.',
      }),
      skillFlashStep({
        roleSummary:
          'Обязательный прекаст перед «Абсолютной Силой» (база 12 сек, без КД-камня): партийная синергия +6% урона и 3 шанса прока «Рейде».',
      }),
      skillBoltingCrash({
        gems: [],
        rune: RUNES.swiftOverwhelm('Надёжная двойная контратака и вклад в изнурение.'),
        roleSummary:
          'Двойная контратака (база 12 сек, без КД-камня) с иммунитетом к ошеломлению и быстрым сокращением Усталости.',
      }),
      skillSkySlash(false),
      skillWorldDecimation(true),
      skillFallingSun(true),
    ],
    gems: [
      gem('heavenly-spiral-palm', 'Кармическая буря', 'damage', 'core', 9, 'Главный Рок среди обычных навыков (Пробуждение не зависит от самоцветов)'),
      gem('energy-blast', 'Сметающая волна', 'damage', 'core', 9, 'Ключевой урон между откатами Пробуждения'),
      gem('tempest-blast', 'Нить смерти', 'damage', 'high', 8, 'Сильный взрывной выстрел в окне 3-й ступени'),
      gem('force-orb', 'Алая хризантема', 'damage', 'high', 8, 'Короткий КД (18 сек с Т1) для заполнения бюджета Силы'),
      gem('energy-bullet', 'Тройная вспышка', 'damage', 'medium', 8, 'Дополнительный урон Умений Силы'),
      gem('skysplitting-fist', 'Взмах Богомола', 'damage', 'flex', 8, '6-й Рок (при желании меняется на Огонь на Взмах для Усталости)'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'cooldown', 'core', 9, 'Обеспечивает 2 применения за одно окно Силы'),
      gem('energy-blast', 'Сметающая волна', 'cooldown', 'core', 9, 'Синхронизирует 2-й луч в 3-й ступени'),
      gem('tempest-blast', 'Нить смерти', 'cooldown', 'high', 8, 'Удобный ритм между Пробуждениями'),
      gem('force-orb', 'Алая хризантема', 'cooldown', 'high', 8, 'Стабильное заполнение ротации'),
      gem('energy-bullet', 'Тройная вспышка', 'cooldown', 'medium', 8, 'Аптайм кровотечения и дожиг окна'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-111'],
    arkGrid: ARK_GRID_BUILDS['rs-111'],
    rotations: ROTATIONS_BY_BUILD['rs-111'],
    keyBreakpoints: [
      'Шанс крита 80–85%+ (с группой) — критический порог, чтобы «Абсолютная Сила» стабильно критовала',
      'КД «Абсолютной Силы» с 111 (×0,72) и 200 Сноровки падает с 300 сек до ~206,7 сек; «Творец звезд» — ровно 216,0 сек',
      'Сдавайте Пробуждение сразу в начале окна после 6/6 Адреналина и синергии «Мерцающего шага»',
      'При 1 850 Мастерства Усталость сжимается до ~8,5 сек за счёт скейлинга Мастерства, −50% КД вне Силы и 5–6 Боевых искусств',
    ],
  },

  /* ------------------------------ 2. Воплощение Силы 222 ------------------------------ */
  'rs-222': {
    id: 'rs-222',
    spec: 'rs',
    core: '222',
    title: 'Воплощение Силы — 222 («Излучение ки»)',
    tagline: 'Золотой стандарт ветки: усиленная тройка лучей и −0,5 сек КД с каждого Боевого искусства',
    overview:
      'Самая стабильная эндгейм-сборка «Воплощения Силы» (34,7% выбора): ядра 222 ускоряют (+10%) и усиливают «Сметающую волну», «Кармическую бурю» и «Нить смерти», а каждое Боевое искусство в 3-й ступени срезает их КД на 0,5 сек.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'sustain-burst',
      dpsProfileLabel: 'Стабильный 3-цикловый взрывной урон',
      burstRating: 9,
      sustainRating: 8,
      difficultyRating: 4,
      timingSensitivity: 5,
      mobilityRating: 7,
      utilityRating: 9,
      recommendedFor: 'Большинству игроков «Воплощения Силы» — лучший баланс высокого стабильного урона и простоты в рейдах Казероса',
    },
    stats: {
      crit: 500,
      specialization: 1850,
      swiftness: 150,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Боевые характеристики: Мастерство + Смертоносность (при 9–10-х камнях КД Сноровка почти не нужна)',
        'При 8-х камнях КД добавьте Сноровку через Экспансию Т1 (6 Смертоносности / 4 Сноровки)',
        'Боевые линии: критический урон, шанс крит. удара и дополнительный урон по врагам',
      ],
      summary:
        'Боевые характеристики поступают строго из Экспансии А.Р.К. (140 оч., Т1: 30 Мастерства + 8/2 Смертоносность/Сноровка под 9-е камни КД, 10/0 под 10-е), Браслета Т4 и Питомца (+10% Мастерства). На бижутерии Т4 только линии полировки.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('В паре с +10% скорости от Луны 222 поток проходит молниеносно.'),
        damageSharePct: 24,
        coreDeltaNote:
          'Приоритет №1: +12% от Звезды 14 оч. («Высвобождение ки»), +14% от Солнца и Луны 17 оч., +10% скорости и −0,5 сек КД за каждое Боевое искусство.',
      }),
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Максимальная скорость применения одного из трёх флагманских навыков 222.'),
        damageSharePct: 23,
        coreDeltaNote:
          'Приоритет №1: +13% от Звезды 17 оч., +14% от Солнца и Луны 17 оч., +10% скорости и −0,5 сек КД за Боевые искусства.',
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('В связке с +10% скорости Луны 222 мгновенно ложится в цикл.'),
        damageSharePct: 18,
        coreDeltaNote:
          'Приоритет №1: +8% от Звезды 10 оч., +14% от Солнца и Луны 17 оч., +10% скорости и −0,5 сек КД за Боевые искусства.',
      }),
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Четвёртое Умение Силы (18 сек с Т1 «Быстрая подготовка») для закрытия 200-секундного бюджета.'),
        damageSharePct: 10,
      }),
      skillSkysplittingFist({
        level: 14,
        gems: ['damage', 'cooldown'],
        rune: RUNES.bleedLeg('Поддерживает 100% кровотечения, заливает ки и режет КД тройки лучей.'),
        damageSharePct: 6,
        roleSummary:
          'Главный генератор ки в 222 (база 36 сек, с КД-камнем): каждый каст режет КД тройки лучей на 0,5 сек и Усталость на 3,5%.',
        coreDeltaNote: 'Активирует срез −0,5 сек КД тройки лучей от Солнца «Излучение ки» (14 оч.).',
      }),
      skillYinYangPalm({
        level: 12,
        gems: ['damage'],
        rune: RUNES.quickRechargeEpic('Дополнительные проки «Рейде» в окне Силы и фазе Усталости.'),
        damageSharePct: 5,
        roleSummary:
          'В 222 заменяет «Тройную вспышку» ради дополнительного быстрого прока −0,5 сек КД трём лучам и восстановления ки (база 36 сек).',
        coreDeltaNote: 'Вставляется вместе со «Взмахом Богомола» после 1-го залпа лучей = −1,0 сек КД и полная шкала ки.',
      }),
      skillFlashStep({
        roleSummary:
          'Партийная синергия +6% урона (база 12 сек, без КД-камня) + 3 рывка дают сразу 3 прока среза −0,5 сек КД главным лучам (−1,5 сек суммарно).',
        coreDeltaNote: 'Каждый отдельный рывок считается Боевым искусством для «Излучения ки» (14 оч.).',
      }),
      skillBoltingCrash({
        gems: [],
        rune: RUNES.swiftOverwhelm('Двойная контратака, изнурение и прок −0,5 сек КД тройке лучей.'),
        roleSummary:
          'Основная контратака (база 12 сек, без КД-камня) с иммунитетом к ошеломлению, срез −0,5 сек КД в 3-й ступени и −3,5% Усталости.',
      }),
      skillSkySlash(false),
      skillWorldDecimation(false),
      skillFallingSun(false),
    ],
    gems: [
      gem('energy-blast', 'Сметающая волна', 'damage', 'core', 10, 'Приоритет №1: главная доля урона сборки 222'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'damage', 'core', 10, 'Приоритет №1: +13% от Звезды 17 оч.'),
      gem('tempest-blast', 'Нить смерти', 'damage', 'core', 9, 'Приоритет №1: третий участник усиленной тройки'),
      gem('force-orb', 'Алая хризантема', 'damage', 'high', 9, 'Четвёртое Умение Силы в цикле'),
      gem('skysplitting-fist', 'Взмах Богомола', 'damage', 'medium', 8, 'Качается до 14 ур. в сборке 222'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'flex', 8, '6-й Рок на второе Боевое искусство'),
      gem('energy-blast', 'Сметающая волна', 'cooldown', 'core', 10, 'Гарантирует 2-й поток в одном окне Силы с −0,5 сек проками'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'cooldown', 'core', 10, 'Идеальный 2-й залп в цикле'),
      gem('tempest-blast', 'Нить смерти', 'cooldown', 'core', 9, 'Синхронизируется с «Кармической бурей» и «Сметающей волной»'),
      gem('force-orb', 'Алая хризантема', 'cooldown', 'high', 8, 'Добирает остаток бюджета Силы'),
      gem('skysplitting-fist', 'Взмах Богомола', 'cooldown', 'high', 8, 'Чаще даёт −0,5 сек КД лучам и −3,5% Усталости'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-222'],
    arkGrid: ARK_GRID_BUILDS['rs-222'],
    rotations: ROTATIONS_BY_BUILD['rs-222'],
    keyBreakpoints: [
      'Обязательный трипод 2-го уровня «Высвобождение ки» на «Сметающей волне» (+12% от Звезды 14 оч.)',
      'Каждое Боевое искусство (включая отдельные рывки «Мерцающего шага») режет КД тройки лучей на 0,5 сек',
      '8-е камни КД = 300 Сноровки (6/4), 9-е = 150–200 Сноровки (8/2), 10-е = 0–100 Сноровки (10/0 в Смертоносность)',
      'При 1 850 Мастерства Усталость с −50% КД и спамом Боевых искусств длится всего ~8,5 сек',
    ],
  },

  /* ------------------------------ 3. Воплощение Силы 333 ------------------------------ */
  'rs-333': {
    id: 'rs-333',
    spec: 'rs',
    core: '333',
    title: 'Воплощение Силы — 333 («Упоение мощью»)',
    tagline: 'Потолок урона ветки: 2 заряда «Тройной вспышки», +3 сек Силы и спам «Алой хризантемы»',
    overview:
      'Высокотемповый потолок урона «Воплощения Силы» (22,5% выбора): каждые 2 Умения Силы заливают +500 ки и режут КД «Алой хризантемы» на −1,5 сек (эффективный откат ~4,5–5 сек!), а попадания «Тройной вспышкой» продлевают окно на +3 сек и режут КД «Мерцающего шага».',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'hybrid-burst',
      dpsProfileLabel: 'Высокотемповый взрывной урон (потолок ветки)',
      burstRating: 10,
      sustainRating: 9,
      difficultyRating: 9,
      timingSensitivity: 7,
      mobilityRating: 9,
      utilityRating: 8,
      recommendedFor: 'Опытным игрокам с 10-ми самоцветами, готовым безостановочно разряжать заряды ради максимального урона',
    },
    stats: {
      crit: 550,
      specialization: 1850,
      swiftness: 100,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Боевые характеристики: Мастерство + Смертоносность (самая низкая нужда в Сноровке среди всех сборок ветки)',
        'Боевые линии: шанс крит. удара (+3,4% и выше), критический урон (+8,4% и выше) и сила атаки',
        'При 10-х камнях КД переведите Экспансию Т1 в 30 Мастерства / 9–10 Смертоносности / 0–1 Сноровки',
      ],
      summary:
        'Боевые характеристики поступают строго из Экспансии А.Р.К. (140 оч., Т1: 30 Мастерства + 9 Смертоносности + 1 Сноровка), Браслета Т4 и Питомца (+10% Мастерства) — на бижутерии Т4 боевых статов нет, только линии полировки.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Главный спам-навык 333 (~24% общего урона): максимальная скорость выпуска шаров.'),
        damageSharePct: 26,
        coreDeltaNote:
          'Центр сборки (18 сек база с Т1 «Быстрая подготовка»): −1,5 сек КД с каждого прока «Предназначения» сжимает откат до ~4,5–5 сек, плюс +20% крит. урона и до +26,5% урона.',
      }),
      skillEnergyBullet({
        level: 14,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет выпуск обоих зарядов (альтернатива — легендарная руна «Джар»).'),
        damageSharePct: 21,
        coreDeltaNote:
          'Обязательный трипод «Транс»: 2 заряда и иммунитет к ошеломлению (Звезда 10 оч.), до +129% бонусного урона, +3 сек бюджета Силы и −0,4 сек «Мерцающего шага» за попадание.',
      }),
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Тяжёлое Умение Силы между связками «Алой хризантемы» и «Тройной вспышки».'),
        damageSharePct: 14,
      }),
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Мощный потоковый луч (база 30 сек) и основной вклад в изнурение.'),
        damageSharePct: 12,
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.protectionLeg('Щит на освоении рейда (или «Агель» при уверенном знании паттернов).'),
        damageSharePct: 10,
      }),
      skillSkysplittingFist({
        level: 10,
        gems: ['damage'],
        rune: RUNES.bleedLeg('Поддерживает кровотечение, 6/6 Адреналина и сокращение Усталости (−3,5%).'),
        damageSharePct: 3,
        roleSummary:
          'Боевое искусство 10 ур. (база 36 сек, без КД-камня): расход ки решается «Упоением мощью» (+500 ки), используется для Адреналина, кровотечения и выхода из Усталости.',
      }),
      skillFlashStep({
        roleSummary:
          'Партийная синергия +6% (база 12 сек, без КД-камня) и рекордная мобильность: попадания «Тройной вспышкой» режут КД на −0,4 сек.',
        coreDeltaNote: 'Ускоренный откат от Луны «Блеск Силы» (17 оч.) сжимает реальный откат до ~5,8–6,2 сек.',
      }),
      skillLightningPalm({
        gems: [],
        rune: RUNES.swiftOverwhelm('Быстрая контратака и мгновенный стак Адреналина (альтернатива с анти-ошеломлением — «Нокаутирующий прием», 12 сек).'),
        roleSummary:
          'Скоростная контратака (база 16 сек, без КД-камня) из топовых рейдовых прохождений 333: моментально добирает стаки Адреналина на старте и режет Усталость.',
      }),
      skillSkySlash(true),
      skillWorldDecimation(false),
      skillFallingSun(false),
    ],
    gems: [
      gem('force-orb', 'Алая хризантема', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): главный источник урона сборки 333'),
      gem('energy-bullet', 'Тройная вспышка', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): до +129% бонусов от ядер 333'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'damage', 'high', 9, 'Сильный удар Силы под бафф «Предназначение: Сила»'),
      gem('energy-blast', 'Сметающая волна', 'damage', 'high', 9, 'Тяжёлый потоковый луч'),
      gem('tempest-blast', 'Нить смерти', 'damage', 'medium', 8, 'Пятое Умение Силы ротации'),
      gem('skysplitting-fist', 'Взмах Богомола', 'damage', 'flex', 8, '6-й Рок (или Огонь на Взмах для Усталости)'),
      gem('force-orb', 'Алая хризантема', 'cooldown', 'core', 10, 'Приоритет №1: с Т1 −6 сек и проками −1,5 сек даёт 3 каста за одно 20-секундное окно'),
      gem('energy-bullet', 'Тройная вспышка', 'cooldown', 'core', 10, 'Приоритет №1: ~3,97 сек на заряд в 3-й ступени и максимум +3 сек продлений'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'cooldown', 'high', 9, 'Ровный ритм между Хризантемами'),
      gem('energy-blast', 'Сметающая волна', 'cooldown', 'high', 8, 'Стабильное 2-е применение в продлённом окне'),
      gem('tempest-blast', 'Нить смерти', 'cooldown', 'medium', 8, 'Постоянные триггеры каждых 2 Умений Силы'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-333'],
    arkGrid: ARK_GRID_BUILDS['rs-333'],
    rotations: ROTATIONS_BY_BUILD['rs-333'],
    keyBreakpoints: [
      'Обязательная замена узла Прогресса Т2 на «Финальный удар» 3/3 вместо «Адаптации ступени»',
      'Обязательны трипод Т1 «Быстрая подготовка» (−6 сек) на «Алой хризантеме» и Т3 «Транс» (2 заряда) на «Тройной вспышке»',
      'Запрещён простой на 2/2 зарядах «Тройной вспышки» — каждое потерянное попадание стоит +3 сек Силы и долю урона',
      'Всегда ставьте «Алую хризантему» на КД до 2-го Умения Силы, чтобы срез −1,5 сек срабатывал без потерь',
    ],
  },

  /* ------------------------------ 4. Путь Отрешения 111 ------------------------------ */
  'eo-111': {
    id: 'eo-111',
    spec: 'eo',
    core: '111',
    title: 'Путь Отрешения — 111 («Мудра гибели»)',
    tagline: 'Переходная сборка: усиление «Длани судьбы» (+22%), возврат +7 500 шэнь и −20% КД «Мерцающего шага»',
    overview:
      'Линейный стабильный урон вокруг «Длани судьбы» (+22%), «Взмаха Богомола» (+10%) и высокой мобильности (7,7% выбора). Уступает сборкам 222 и 333 по сжатию урона — используйте временно до сбора ядер 222 или 333.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'high-apm-sustain',
      dpsProfileLabel: 'Смешанный стабильный урон',
      burstRating: 5,
      sustainRating: 7,
      difficultyRating: 5,
      timingSensitivity: 5,
      mobilityRating: 10,
      utilityRating: 9,
      recommendedFor: 'Только как временная переходная сборка до сбора 14–17 оч. на ядра 222 или 333',
    },
    stats: {
      crit: 650,
      specialization: 70,
      swiftness: 1850,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Боевые характеристики: Сноровка + Смертоносность (держите 1 800+ Сноровки)',
        'Боевые линии: шанс крит. удара и критический урон для реликтового «Моргенштерна»',
      ],
      summary:
        'Боевые характеристики в Т4 поступают строго из Экспансии А.Р.К. (140 оч., Т1: 30 Сноровки + 10 Смертоносности), Браслета Т4 и Питомца (+10% Сноровки). На бижутерии Т4 только линии полировки.',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillCelestialPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('В сборке 111 «Длань судьбы» получает +22% от «Мудры гибели» и 5-й камень Рока.'),
        damageSharePct: 16,
        coreDeltaNote: 'Усилена на +22,0% Звездой Порядка «Мудра гибели» (10 оч.) — качается строго до 14 ур.',
      }),
      skillSkysplittingFist({
        level: 14,
        shenGain: 2268,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет применение главного генератора шэнь (+2 268 ед.).'),
        damageSharePct: 15,
        roleSummary: 'Тяжёлый удар и главный обычный генератор шэнь (+2 268 ед., база 36 сек), усилен Звездой 14 оч. (+10%).',
        coreDeltaNote: 'Усилен на +10,0% Звездой «Мудра гибели» (14 оч.).',
      }),
      skillYinYangPalm({
        level: 14,
        shenGain: 2126,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Стабильный урон под 20-секундный бафф +10% Боевых искусств от Солнца 14 оч.'),
        damageSharePct: 13,
        roleSummary: 'Высокий урон и набор шэнь (+2 126 ед., база 36 сек) в линейной ротации 111.',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Стабильный урон под +10% бафф Боевых искусств (+1 384 шэнь).'),
        damageSharePct: 12,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.bleedLeg('Аптайм кровотечения и +1 588 энергии шэнь.'),
        damageSharePct: 5,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.rageLeg('Прок скорости атаки и бега под «Ураганную скорость» (+1 191 шэнь).'),
        damageSharePct: 4,
      }),
      skillFlashStep({
        shenGain: 1063,
        roleSummary:
          'Партийная синергия +6% (база 12 сек, без КД-камня; +354 шэнь за рывок / +1 063 за 3 рывка) и −20% КД от Солнца 17 оч.',
        coreDeltaNote: 'Солнце 111 (17 оч.) сокращает КД «Мерцающего шага» на 20,0%.',
      }),
      skillBoltingCrash({
        shenGain: 851,
        gems: [],
        rune: RUNES.swiftOverwhelm('Надёжная двойная контратака, изнурение и +851 энергии шэнь.'),
        roleSummary:
          'Двойная контратака (база 12 сек, без КД-камня) с иммунитетом к ошеломлению.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('supreme-godfist', 'Путь Отрешения (Шаг, Касание, Венец)', 'damage', 'core', 9, 'Главный Рок (+23% на Венец от «Мудры гибели» 17 оч.)'),
      gem('celestial-palm', 'Длань судьбы', 'damage', 'core', 9, 'Обязательный 5-й Рок в 111 (+22% урона от Звезды 10 оч.)'),
      gem('skysplitting-fist', 'Взмах Богомола', 'damage', 'high', 9, '+10% урона от Звезды 14 оч.'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'high', 8, 'Усилена +10% баффом Боевых искусств'),
      gem('merciless-pummel', 'Пламенный танец', 'damage', 'high', 8, 'Стабильный урон в линейной ротации'),
      gem('celestial-palm', 'Длань судьбы', 'cooldown', 'core', 9, 'Максимальный аптайм усиленной «Длани судьбы»'),
      gem('skysplitting-fist', 'Взмах Богомола', 'cooldown', 'core', 9, 'Высокий набор энергии шэнь (+2 268)'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'cooldown', 'high', 8, 'Синхронизация Боевых искусств'),
      gem('merciless-pummel', 'Пламенный танец', 'cooldown', 'high', 8, 'Ровный цикл (+5 сек трипод учтён)'),
      gem('illusion-strike', 'Запретное святилище', 'cooldown', 'medium', 8, 'Быстрый набор шэнь (+1 588)'),
      gem('shadowbreaker', 'Грозовые раскаты', 'cooldown', 'medium', 8, 'Поддержание темпа и прока «Раш»'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-111'],
    arkGrid: ARK_GRID_BUILDS['eo-111'],
    rotations: ROTATIONS_BY_BUILD['eo-111'],
    keyBreakpoints: [
      'Не тратьте селекторы на 111 — при первой возможности переходите на 222 или 333',
      'При временной игре в 111 обязательно ставьте 5-й Самоцвет неумолимого рока на «Длань судьбы» (14 ур.)',
      '«Шаг» и «Касание отступника» возвращают по +7 500 шэнь (75% звезды, Луна 17 оч.) и снимают по −3,0 сек КД Боевых искусств',
    ],
  },

  /* ------------------------------ 5. Путь Отрешения 222 ------------------------------ */
  'eo-222': {
    id: 'eo-222',
    spec: 'eo',
    core: '222',
    title: 'Путь Отрешения — 222 («Воля на кончиках пальцев»)',
    tagline: 'Самый комфортный цикл ветки: 30 000 шэнь, −5% КД Боевых искусств и иммунитет к контролю',
    overview:
      'Лучший баланс высокого урона, комфорта и выживаемости (21,1% выбора): каждое Боевое искусство режет КД остальных на −5% (позволяя перелить Сноровку в Смертоносность и взять «Исключительный дар» 3/3), а серия 3 ударов Отрешения даёт свыше 50% урона под −50% входящего урона и анти-контролем.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'sustain-burst',
      dpsProfileLabel: 'Сжатый цикл 3 звёзд (серия Отрешения)',
      burstRating: 9,
      sustainRating: 9,
      difficultyRating: 5,
      timingSensitivity: 5,
      mobilityRating: 9,
      utilityRating: 9,
      recommendedFor: 'Игрокам, ценящим комфорт, анти-контроль и стабильный высокий урон без жёсткой 6-секундной привязки',
    },
    stats: {
      crit: 900,
      specialization: 70,
      swiftness: 1580,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Боевые характеристики: Смертоносность + Сноровка (держите от 1 515–1 580 Сноровки под 140% скорости бега с поддержкой +9% и пиром +5%)',
        'Боевые линии: критический урон и шанс крита — максимально усиливают 3-звёздочный «Венец отступника»',
        'При замене «Карающей длани» на «Голема» (+17% урона по врагам) проще держать кап скорости атаки под «Ураганную скорость»',
      ],
      summary:
        'Боевые характеристики в Т4 поступают строго из Экспансии А.Р.К. (140 оч., Т1: 25 Сноровки / 15 Смертоносности после открытия 17 оч. Солнца), Браслета Т4 и Питомца (+10% Сноровки) — на бижутерии Т4 только линии полировки.',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillSkysplittingFist({
        level: 14,
        shenGain: 2268,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Молниеносный старт тройки (+2 268 шэнь) и прок −5% КД всем прочим Боевым искусствам.'),
        damageSharePct: 12,
        roleSummary:
          'Лидер стартовой тройки (база 36 сек, +2 268 шэнь): мощный урон, высокий набор шэнь и −5% КД прочим Боевым искусствам.',
        coreDeltaNote: 'Каждый каст сокращает текущий КД всех остальных Боевых искусств на 5,0% (Солнце 17 оч.).',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Второй тяжёлый навык тройки (+1 384 шэнь) — быстро разгоняет шкалу к 30 000.'),
        damageSharePct: 10,
        coreDeltaNote: 'Даёт −5% КД прочим Боевым искусствам и закрывает тройку генерации шэнь.',
      }),
      skillYinYangPalm({
        level: 14,
        shenGain: 2126,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Второй по силе генератор шэнь (+2 126 ед.) и прок −5% КД филерам.'),
        damageSharePct: 10,
        roleSummary: 'Третий участник стартовой тройки (база 36 сек, +2 126 шэнь) с высоким уроном.',
      }),
      skillCelestialPalm({
        gems: ['cooldown'],
        rune: RUNES.quickRechargeEpic('Дополнительный срез КД и быстрый добор к 30 000 шэнь (+1 262 ед.).'),
        damageSharePct: 5,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.bleedLeg('Стабильное кровотечение, +1 588 шэнь и прок −5% КД.'),
        damageSharePct: 4,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.rageLeg('Прок +16% скорости атаки и бега полностью закрывает кап под «Ураганную скорость» даже при 1 580 Сноровки.'),
        damageSharePct: 3,
      }),
      skillFlashStep({
        shenGain: 1063,
        roleSummary:
          'Партийная синергия +6% перед серией Отрешения (база 12 сек, без КД-камня), 3 прокрутки «Рейде» и −5% КД Боевых искусств.',
      }),
      skillBoltingCrash({
        shenGain: 851,
        gems: ['cooldown'],
        rune: RUNES.swiftOverwhelm('Надёжная двойная контратака, изнурение, +851 шэнь и прок −5% КД.'),
        roleSummary:
          'Контратака (база 12 сек) с иммунитетом к ошеломлению и 7-м Самоцветом предвечного огня для непрерывного цикла.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('supreme-godfist', 'Путь Отрешения (Шаг, Касание, Венец)', 'damage', 'core', 10, 'Абсолютный приоритет №1 (10 ур.): более 50% всего урона сборки 222'),
      gem('skysplitting-fist', 'Взмах Богомола', 'damage', 'high', 9, 'Главный Рок среди Боевых искусств'),
      gem('merciless-pummel', 'Пламенный танец', 'damage', 'high', 9, 'Второй боевой навык тройки'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'high', 8, '4-й Рок в тройку Боевых искусств'),
      gem('skysplitting-fist', 'Взмах Богомола', 'cooldown', 'core', 9, 'Быстрейший набор 30 000 шэнь и −5% КД'),
      gem('merciless-pummel', 'Пламенный танец', 'cooldown', 'core', 9, 'Синхронизирует тройку на 15-секундный цикл'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'cooldown', 'core', 9, 'Держит тройку готовой после серии Отрешения (−9 сек от 3 ударов)'),
      gem('celestial-palm', 'Длань судьбы', 'cooldown', 'high', 8, 'Ускоряет добор 30 000 шэнь'),
      gem('illusion-strike', 'Запретное святилище', 'cooldown', 'medium', 8, 'Частые проки −5% КД и «Джар»'),
      gem('shadowbreaker', 'Грозовые раскаты', 'cooldown', 'medium', 8, 'Высокий аптайм руны «Раш»'),
      gem('bolting-crash', 'Нокаутирующий прием', 'cooldown', 'flex', 8, 'Быстрый откат контратаки и стабильный добор шэнь'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-222'],
    arkGrid: ARK_GRID_BUILDS['eo-222'],
    rotations: ROTATIONS_BY_BUILD['eo-222'],
    keyBreakpoints: [
      'С 17 оч. Солнца перелейте Экспансию Т1 в 24–26 Сноровки / 14–16 Смертоносности и возьмите «Исключительный дар» 3/3 (+30%)',
      '1 515–1 580 Сноровки с поддержкой (+9%) и пиром (+5%) полностью закрывают 140% скорости бега под «Неутомимый натиск» (+19,2%)',
      'Никогда не нажимайте удары Отрешения раньше полных 30 000 шэнь (3 звёзд), чтобы Луна 17 оч. дала +12,5% всей серии',
      'Используйте иммунитет к контролю (Звезда 10 оч.) и −50% входящего урона «Несокрушимости» для продавливания паттернов',
    ],
  },

  /* ------------------------------ 6. Путь Отрешения 333 ------------------------------ */
  'eo-333': {
    id: 'eo-333',
    spec: 'eo',
    core: '333',
    title: 'Путь Отрешения — 333 («Круговорот Тайцзи»)',
    tagline: 'Мета-лидер ветки (67,8% выбора): 6-секундный цикл «Печати Двух Начал» (−50% КД и до +52,5% урона)',
    overview:
      'Главный эндгейм-лидер и потолок урона «Пути Отрешения» (67,8% выбора игроков): каждые 5 Боевых искусств включают «Фокус», «Шаг» и «Касание отступника» снимают −3,0 сек и режут остаток КД «Печати Двух Начал» на −50% (цикл ~6,7 сек), усиливая её на +35% и +52,5% (+30% крит. урона).',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'hybrid-burst',
      dpsProfileLabel: 'Экстремальный 6-секундный цикл (Печать + Отрешение)',
      burstRating: 10,
      sustainRating: 10,
      difficultyRating: 10,
      timingSensitivity: 9,
      mobilityRating: 9,
      utilityRating: 9,
      recommendedFor: 'Опытным игрокам с 1 800–1 850+ Сноровки, 17 оч. Солнца и Луны и 10-ми самоцветами ради абсолютного потолка ветки',
    },
    stats: {
      crit: 650,
      specialization: 70,
      swiftness: 1850,
      necklace: T4_NECKLACE_POLISH,
      earrings: T4_EARRINGS_POLISH,
      rings: T4_RINGS_POLISH,
      braceletTips: [
        'Боевые характеристики: максимум Сноровки + Смертоносность (строго от 1 800–1 850+ Сноровки — без перелива, как в 222)',
        'Боевые линии: шанс крит. удара и критический урон для усиления «Печати Двух Начал» (+30% крит. урона от Звезды)',
      ],
      summary:
        'Боевые характеристики в Т4 поступают строго из Экспансии А.Р.К. (140 оч., Т1: строго 30 Сноровки и 10 Смертоносности), Браслета Т4 и Питомца (+10% Сноровки). На бижутерии Т4 боевых статов нет — только линии полировки.',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillYinYangPalm({
        level: 14,
        shenGain: 2126,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('В паре с +12% скорости Звезды 10 оч. «Печать» вылетает мгновенно в 6-секундном окне.'),
        damageSharePct: 30,
        roleSummary:
          'Абсолютный центр сборки 333 (база 36 сек, ~6,7 сек цикл после −3,0 сек и −50% КД от удара Отрешения; +2 126 шэнь): до +52,5% от Луны, +30% крит. урона и +18% урона от Звезды.',
        coreDeltaNote:
          'Применяется строго после «Шага отступника» (+35%) и «Касания отступника» (+52,5%), запуская 12-секундный «Круговорот энергии» на удары Отрешения.',
      }),
      skillSkysplittingFist({
        level: 14,
        shenGain: 2268,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Максимальный набор шэнь (+2 268 ед.) и продвижение счётчика 5 Боевых искусств.'),
        damageSharePct: 12,
        roleSummary: 'Второй боевой навык по урону (база 36 сек) и главный обычный генератор шэнь (+2 268 ед.).',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет прокрутку 5 Боевых искусств и набор 2-й и 3-й звёзд (+1 384 шэнь).'),
        damageSharePct: 10,
      }),
      skillCelestialPalm({
        gems: ['cooldown'],
        rune: RUNES.quickRechargeEpic('Шанс прока «Рейде» сглаживает 6-секундные окна в подвижных фазах (+1 262 шэнь).'),
        damageSharePct: 5,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.bleedLeg('Быстрая анимация для счётчика 5 умений, кровотечения и прекаста в воздух (+1 588 шэнь).'),
        damageSharePct: 4,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.rageLeg('Быстрый навык (база 16 сек, +1 191 шэнь) для добора 2-й звезды и прока «Раш».'),
        damageSharePct: 3,
      }),
      skillFlashStep({
        shenGain: 1063,
        roleSummary:
          'Партийная синергия +6% (база 12 сек, без КД-камня; +354 шэнь за рывок), мобильность и вклад в счётчик 5 умений.',
      }),
      skillBoltingCrash({
        shenGain: 851,
        gems: ['cooldown'],
        rune: RUNES.swiftOverwhelm('Контратака, изнурение, +851 шэнь и быстрый откат с 7-м Огнём.'),
        roleSummary: 'Двойная контратака (база 12 сек) с иммунитетом к ошеломлению и короткий навык для ритма 333.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('yin-yang-palm', 'Печать Двух Начал', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): главный ядерный удар сборки 333 (~30% урона)'),
      gem('supreme-godfist', 'Путь Отрешения (Шаг, Касание, Венец)', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): усилен 12-секундным «Круговоротом энергии»'),
      gem('skysplitting-fist', 'Взмах Богомола', 'damage', 'high', 9, 'Вспомогательный урон в фазе 5 Боевых искусств'),
      gem('merciless-pummel', 'Пламенный танец', 'damage', 'high', 9, 'Стабильный урон при доборе 20 000 и 30 000 шэнь'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'cooldown', 'core', 10, 'Приоритет №1 (10 ур.): с 1 850 Сноровки, −3 сек и −50% КД даёт точный 6,7-секундный цикл'),
      gem('skysplitting-fist', 'Взмах Богомола', 'cooldown', 'core', 9, 'Быстрый набор 10 000 / 20 000 / 30 000 шэнь'),
      gem('merciless-pummel', 'Пламенный танец', 'cooldown', 'core', 9, 'Держит темп 5 Боевых искусств'),
      gem('celestial-palm', 'Длань судьбы', 'cooldown', 'high', 9, 'Стабильная генерация шэнь (+1 262)'),
      gem('illusion-strike', 'Запретное святилище', 'cooldown', 'high', 8, 'Короткий цикл для прекаста и счётчика 5 умений'),
      gem('shadowbreaker', 'Грозовые раскаты', 'cooldown', 'high', 8, 'Быстрый набиватель звёзд между Печатями'),
      gem('bolting-crash', 'Нокаутирующий прием', 'cooldown', 'medium', 8, '7-й Огонь для идеального 6-секундного ритма'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-333'],
    arkGrid: ARK_GRID_BUILDS['eo-333'],
    rotations: ROTATIONS_BY_BUILD['eo-333'],
    keyBreakpoints: [
      'Не переходите в 333 без 17 оч. Солнца и Луны, 1 800–1 850+ Сноровки и 9–10-х камней на «Печать Двух Начал»',
      'Никогда не сдавайте «Печать Двух Начал» без усиления «Шага отступника» (+35%) или «Касания отступника» (+52,5%)',
      'На фазах неуязвимости босса кастуйте Боевые искусства в воздух: копятся и 30 000 шэнь, и счётчик 5 умений «Фокуса»',
      'В отличие от 222, здесь нет иммунитета к контролю на ударах Отрешения — внимательнее читайте атаки босса',
    ],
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
