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

const PATCH_VERSION = 'Декабрь 2026 (Lost Ark RU, патч «Повелитель времени»)';

/* ==========================================================================
   Verified RU Runes (Astrum fantasy naming)
   ========================================================================== */

const RUNES = {
  galewindLeg: (reason: string): RuneEntry => ({
    id: 'galewind',
    name: { ru: 'Агель', en: 'Galewind', slang: 'Агель (Лег.)' },
    rarity: 'legendary',
    iconKey: 'galewind',
    reason,
  }),
  galewindEpic: (reason: string): RuneEntry => ({
    id: 'galewind',
    name: { ru: 'Агель', en: 'Galewind', slang: 'Агель (Эпик)' },
    rarity: 'epic',
    iconKey: 'galewind',
    reason,
  }),
  quickRechargeLeg: (reason: string): RuneEntry => ({
    id: 'quick-recharge',
    name: { ru: 'Рейде', en: 'Quick Recharge', slang: 'Рейде (Лег.)' },
    rarity: 'legendary',
    iconKey: 'quick-recharge',
    reason,
  }),
  quickRechargeEpic: (reason: string): RuneEntry => ({
    id: 'quick-recharge',
    name: { ru: 'Рейде', en: 'Quick Recharge', slang: 'Рейде (Эпик)' },
    rarity: 'epic',
    iconKey: 'quick-recharge',
    reason,
  }),
  bleedLeg: (reason: string): RuneEntry => ({
    id: 'bleed',
    name: { ru: 'Джар', en: 'Bleed', slang: 'Джар (Лег.)' },
    rarity: 'legendary',
    iconKey: 'bleed',
    reason,
  }),
  rageLeg: (reason: string): RuneEntry => ({
    id: 'rage',
    name: { ru: 'Раш', en: 'Rage', slang: 'Раш (Лег.)' },
    rarity: 'legendary',
    iconKey: 'rage',
    reason,
  }),
  swiftOverwhelm: (reason: string): RuneEntry => ({
    id: 'swift-overwhelm',
    name: { ru: 'Ульд', en: 'Swift Overwhelm (T4)', slang: 'Ульд (гибрид Т4)' },
    rarity: 'legendary',
    iconKey: 'swift-overwhelm',
    reason,
  }),
  protectionLeg: (reason: string): RuneEntry => ({
    id: 'protection',
    name: { ru: 'Квен', en: 'Protection', slang: 'Квен (Лег.)' },
    rarity: 'legendary',
    iconKey: 'protection',
    reason,
  }),
};

/* ==========================================================================
   Verified T4 Engravings (5 combat slots; class nodes live in Ark Passive)
   ========================================================================== */

const RS_ENGRAVINGS: EngravingEntry[] = [
  {
    id: 'grudge',
    name: { ru: 'Титаноборец', en: 'Grudge', slang: 'Титан / Градж', kr: '원한' },
    iconKey: 'grudge',
    priority: 'mandatory',
    levelNote: 'Обязательная №1. Приоритет Реликт-книг: 2-й после Адреналина (+20% до +21% урона).',
    summary:
      'Безусловный максимальный мультипликатор урона по боссам (+20% и выше с Реликт-книгами) ценой +20% входящего урона.',
  },
  {
    id: 'keen-blunt-weapon',
    name: {
      ru: 'Моргенштерн',
      en: 'Keen Blunt Weapon',
      slang: 'Морген / КБВ',
      kr: '예리한 둔기',
    },
    iconKey: 'keen-blunt-weapon',
    priority: 'mandatory',
    levelNote: 'Обязательная. Реликт-книги 3-м приоритетом; оптимально при 75–85% шанса крита.',
    summary:
      'Крупный бонус критического урона — прекрасно работает в RS за счёт узлов крита в Становлении, Экспансии и Адреналина.',
  },
  {
    id: 'adrenaline',
    name: { ru: 'Адреналин', en: 'Adrenaline', slang: 'Адрен', kr: '아드레날린' },
    iconKey: 'adrenaline',
    priority: 'mandatory',
    levelNote: 'Приоритет №1 для Реликт-книг Т4: шанс крита растёт с 14% (0/4) до 20% (4/4).',
    critBonusPct: 14,
    summary:
      'Даёт силу атаки и до 14–20% шанса крита на 6 стаках. Разогревайте до входа в 3-ю ступень Силы Мерцающим шагом и Взмахом.',
  },
  {
    id: 'cursed-doll',
    name: { ru: 'Голем', en: 'Cursed Doll', slang: 'Голем / Кукла', kr: '저주받은 인형' },
    iconKey: 'cursed-doll',
    priority: 'core',
    levelNote: 'BiS слот. Комфортная альтернатива при ХП >65% — «Бравада» (Stabilized Status).',
    summary:
      'Чистая сила атаки, усиливающая все Умения Силы и Пробуждение «Абсолютная Сила» (штраф -25% исцеления).',
  },
  {
    id: 'mass-increase',
    name: {
      ru: 'Карающая длань',
      en: 'Mass Increase',
      slang: 'Карающая / Масса',
      kr: '질량 증가',
    },
    iconKey: 'mass-increase',
    priority: 'core',
    levelNote: 'BiS слот: 3-я ступень Силы (+15% скорости атаки), саппорт (+9%) и пир (+5%) перекрывают штраф -10%.',
    summary:
      'Максимальный прирост силы атаки для RS; не вызывает дискомфорта благодаря бонусу скорости атаки 3-й ступени Силы.',
  },
];

const SA_ENGRAVINGS: EngravingEntry[] = [
  {
    id: 'grudge',
    name: { ru: 'Титаноборец', en: 'Grudge', slang: 'Титан / Градж', kr: '원한' },
    iconKey: 'grudge',
    priority: 'mandatory',
    levelNote: 'Обязательная №1. Реликт-книги 2-м приоритетом.',
    summary:
      'Базовый мультипликатор урона по боссам для всех Обычных умений, ударов Отрешения и Пробуждения.',
  },
  {
    id: 'adrenaline',
    name: { ru: 'Адреналин', en: 'Adrenaline', slang: 'Адрен', kr: '아드레날린' },
    iconKey: 'adrenaline',
    priority: 'mandatory',
    levelNote: 'Приоритет №1 для Реликт-книг Т4: шанс крита растёт от 14% до 20%.',
    critBonusPct: 14,
    summary:
      'В «Пути Отрешения» 6 стаков держатся со 100% аптаймом благодаря высокому темпу Обычных умений.',
  },
  {
    id: 'keen-blunt-weapon',
    name: {
      ru: 'Моргенштерн',
      en: 'Keen Blunt Weapon',
      slang: 'Морген / КБВ',
      kr: '예리한 둔기',
    },
    iconKey: 'keen-blunt-weapon',
    priority: 'mandatory',
    levelNote: 'Обязательная. Особенно сильна в SA 222 после перелива Сноровки в Смертоносность.',
    summary:
      'Высокий прирост критического урона; уверенно окупается при суммарном шансе крита >= 70–75%.',
  },
  {
    id: 'raid-captain',
    name: {
      ru: 'Неутомимый натиск',
      en: 'Raid Captain',
      slang: 'Натиск / РК',
      kr: '돌격 대장',
    },
    iconKey: 'raid-captain',
    priority: 'core',
    levelNote: 'BiS слот для SA: кап 140% скорости бега достигается от ~1515 Сноровки с саппортом (+9%) и пиром (+5%).',
    summary:
      'Конвертирует бонусную скорость передвижения в прямой урон на все навыки и удары Отрешения без каких-либо штрафов.',
  },
  {
    id: 'mass-increase',
    name: {
      ru: 'Карающая длань',
      en: 'Mass Increase',
      slang: 'Карающая / Масса',
      kr: '질량 증가',
    },
    iconKey: 'mass-increase',
    priority: 'flex',
    levelNote: 'BiS при высокой Сноровке. Альтернативы: «Голем» (без потери скорости под Ураганную скорость) или «Бравада».',
    summary:
      'Высокий бонус силы атаки; при 1800+ Сноровки штраф -10% скорости атаки почти не ощущается. В SA 222 при 1550 Сноровки комфортной заменой выступает «Голем».',
  },
];

/* ==========================================================================
   Reusable Skill Factories (100% verified Codex IDs, RU names & manifest keys)
   ========================================================================== */

function skillHeavenlySpiralPalm(opts: {
  gems: ('damage' | 'cooldown')[];
  rune: RuneEntry;
  damageSharePct: number;
  coreDeltaNote?: string;
}): SkillEntry {
  return {
    id: 'heavenly-spiral-palm',
    name: {
      ru: 'Кармическая буря',
      en: 'Heavenly Spiral Palm',
      slang: 'Буря / Замена Мантры',
      kr: '천류나선장',
    },
    iconKey: 'heavenly-spiral-palm',
    category: 'normal',
    skillSchool: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Контроль Силы', en: 'Ki Control' },
        effect: 'Оптимизирует расход энергии ки и стабильность каста в окне 3-й ступени Силы.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Собранность', en: 'Focused Power' },
        effect: 'Значительно повышает урон основного вихря и ускоряет нанесение ударов.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Отголоски бури', en: 'Storm Echoes' },
        effect: 'Высвобождает усиленную кармическую волну для максимального взрывного урона и разрушения.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 24,
    kiCost: 240,
    stagger: 'mid',
    destruction: 2,
    superArmor: 'paralysis',
    tags: ['burst', 'destruction', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Новое флагманское Умение Силы из патча 16.09.2026 (заменило удалённую Мантру воздаяния): огромный урон и разрушение.',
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
    name: {
      ru: 'Сметающая волна',
      en: 'Energy Blast',
      slang: 'Луч / Камехамеха',
      kr: '섬열파',
    },
    iconKey: 'energy-blast',
    category: 'normal',
    skillSchool: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Контроль дыхания', en: 'Breath Control' },
        effect: 'Снижает затраты энергии ки и делает поток стабильным в затяжных циклах.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Высвобождение ки', en: 'Fierce Strike' },
        effect:
          'Обязательный трипод урона — в RS 222 напрямую активирует бонус +12% урона от Звезды «Человек-стихия» (14P)!',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Грозовая волна', en: 'Thunderous Wave' },
        effect: 'Усиливает урон, ширину потока и итоговый вклад в изнурение и разрушение.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 24,
    kiCost: 260,
    stagger: 'high',
    destruction: 2,
    superArmor: 'paralysis',
    tags: ['burst', 'stagger', 'destruction', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Главный потоковый луч RS с высоким изнурением и разрушением; требует чистого окна стояния босса.',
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
    name: {
      ru: 'Нить смерти',
      en: 'Tempest Blast',
      slang: 'Нить / Темпест',
      kr: '풍뢰일광포',
    },
    iconKey: 'tempest-blast',
    category: 'normal',
    skillSchool: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '1-2-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Мощь посвященного', en: 'Initiate Might' },
        effect: 'Повышает точность, дальность и комфорт применения с безопасной дистанции.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Тактическое превосходство', en: 'Tactical Advantage' },
        effect: 'Увеличивает прямой burst-урон выстрела по боссу.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Грозовая волна', en: 'Thunderbolt' },
        effect: 'Превращает выстрел в пробивной сфокусированный удар с высоким изнурением.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 20,
    kiCost: 220,
    stagger: 'mid-high',
    destruction: 1,
    superArmor: 'paralysis',
    tags: ['burst', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Дальний burst-выстрел с отличным изнурением; легко вплетается между Кармической бурей и Сметающей волной.',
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
    name: {
      ru: 'Алая хризантема',
      en: 'Force Orb',
      slang: 'Хризантема / Орб',
      kr: '기공장',
    },
    iconKey: 'force-orb',
    category: 'normal',
    skillSchool: 'force',
    hypeTimeCostSec: 20,
    level: 14,
    tripodCode: '1-2-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Контроль Силы', en: 'Force Control' },
        effect: 'Оптимизирует затраты ки и ускоряет выпуск снаряда.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Безудержный гнев', en: 'Unbridled Fury' },
        effect: 'Существенно наращивает итоговый урон и критический потенциал навыка.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Белая хризантема', en: 'White Chrysanthemum' },
        effect: 'Выпускает мощный сфокусированный поток шаров ки с максимальным уроном в одну цель.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 12,
    kiCost: 180,
    stagger: 'mid',
    destruction: 1,
    superArmor: 'none',
    tags: ['burst', 'sustain', 'destruction', 'stagger', 'hit-master'],
    roleSummary:
      'Короткий по КД Force-снаряд с огромным уроном; абсолютный центр сборки RS 333.',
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
    name: {
      ru: 'Тройная вспышка',
      en: 'Energy Bullet',
      slang: 'Вспышка / Пули',
      kr: '무공탄',
    },
    iconKey: 'energy-bullet',
    category: 'normal',
    skillSchool: 'force',
    hypeTimeCostSec: 20,
    level: opts.level,
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Молниеносные рефлексы', en: 'Quick Prep' },
        effect: 'Сокращает время подготовки и позволяет моментально разряжать заряды.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Нарастающая мощь', en: 'Growing Power' },
        effect: 'Усиливает урон серии выстрелов по боссу.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Транс', en: 'Trance' },
        effect:
          'Обязателен в RS 333: активирует эффект Звезды «Три всполоха» (10P) — 2 заряда, иммунитет к оглушению и +20% урона!',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 8,
    kiCost: 140,
    stagger: 'low',
    destruction: 0,
    superArmor: 'paralysis',
    tags: ['sustain', 'burst', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Быстрый Force-снаряд; в RS 333 превращается в главный двигатель Хайпа (+3 сек/хит) и триггер «Предназначения».',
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
    name: {
      ru: 'Взмах Богомола',
      en: 'Skysplitting Fist',
      slang: 'Богомол / Взмах',
      kr: '단천벽력수',
    },
    iconKey: 'skysplitting-fist',
    category: 'normal',
    skillSchool: 'martial',
    shenGain: opts.shenGain,
    level: opts.level,
    tripodCode: '1-1-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Быстрый удар', en: 'Swift Strike' },
        effect: 'Ускоряет замах для плотного встраивания в тройку Обычных умений.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Уязвимость', en: 'Weak Point Detection' },
        effect: 'Повышает урон по боссам, иммунным к отталкиванию.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Прорыв', en: 'Breakthrough' },
        effect: 'Максимизирует итоговый урон, разрушение и генерацию ресурса.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 18,
    kiCost: -180,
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
    name: {
      ru: 'Печать Двух Начал',
      en: 'Yin Yang Palm',
      slang: 'Печать / Инь-Ян',
      kr: '음양신장',
    },
    iconKey: 'yin-yang-palm',
    category: 'normal',
    skillSchool: 'martial',
    shenGain: opts.shenGain,
    level: opts.level,
    tripodCode: '3-1-1',
    tripods: [
      {
        tier: 1,
        slot: 3,
        name: { ru: 'Быстрые руки', en: 'Quick Hands' },
        effect: 'Ускоряет применение навыка, улучшая попадание в узкие 6-секундные окна SA 333.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Слабое место', en: 'Weak Point' },
        effect: 'Повышает прямой урон по боссам (альтернатива — 2-й слот «Разделение энергий» под стиль игры).',
        alternative: {
          slot: 2,
          name: { ru: 'Разделение энергий', en: 'Split Energy' },
          reason: 'Альтернатива в SA 333 для более широкого хитбокса на подвижных боссах.',
        },
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Завихрение', en: 'Vortex Strike' },
        effect: 'Сводит обе фазы удара в сокрушительный взрыв максимального урона.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 16,
    kiCost: -160,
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
    name: {
      ru: 'Пламенный танец',
      en: 'Merciless Pummel',
      slang: 'Танец / Нанхва',
      kr: '난화격',
    },
    iconKey: 'merciless-pummel',
    category: 'normal',
    skillSchool: 'martial',
    shenGain: 26,
    level: 14,
    tripodCode: '2-1-2',
    tripods: [
      {
        tier: 1,
        slot: 2,
        name: { ru: 'Лицом к лицу', en: 'Face to Face' },
        effect: 'Снимает штраф дистанции и ускоряет выход на финальный удар серии.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Удар с разворота', en: 'Spinning Strike' },
        effect: 'Увеличивает урон и чистоту анимации при высокой Сноровке.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Силовые вихри', en: 'Force Whirlwind' },
        effect: 'Максимизирует урон и набор энергии шэнь в тройке главных Обычных умений SA.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 18,
    kiCost: -180,
    stagger: 'mid',
    destruction: 1,
    superArmor: 'paralysis',
    tags: ['sustain', 'burst', 'stagger', 'paralysis-immune', 'hit-master'],
    roleSummary:
      'Один из трёх главных ДПС-навыков «Пути Отрешения» и мощный генератор энергии шэнь.',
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
    name: {
      ru: 'Длань судьбы',
      en: 'Celestial Palm',
      slang: 'Ладонь с неба',
      kr: '여래신장',
    },
    iconKey: 'celestial-palm',
    category: 'normal',
    skillSchool: 'martial',
    shenGain: 22,
    level: 14,
    tripodCode: '2-2-1',
    tripods: [
      {
        tier: 1,
        slot: 2,
        name: { ru: 'Контроль дыхания', en: 'Breath Control' },
        effect: 'Удобная дальность наведения на босса в движении.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Молниеносные рефлексы', en: 'Quick Reflexes' },
        effect: 'Ускоряет падение ладони и повышает стабильность попадания.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Широкий замах', en: 'Wide Sweep' },
        effect: 'Увеличивает зону поражения, разрушение и урон — особенно сильно с ядром «Мудра гибели» в SA 111.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 16,
    kiCost: -150,
    stagger: 'mid',
    destruction: 2,
    superArmor: 'none',
    tags: ['sustain', 'destruction', 'stagger', 'hit-master'],
    roleSummary:
      'Быстрый дистанционный AoE-удар ладонью с разрушением 2 ур. и стабильным набором энергии шэнь.',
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
    name: {
      ru: 'Запретное святилище',
      en: 'Illusion Strike',
      slang: 'Святилище',
      kr: '환영격',
    },
    iconKey: 'illusion-strike',
    category: 'normal',
    skillSchool: 'martial',
    shenGain: 20,
    level: 10,
    tripodCode: '1-3-2',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Боевая медитация', en: 'Battle Meditation' },
        effect: 'Ускоряет выполнение и упрощает быструю ротацию филеров.',
      },
      {
        tier: 2,
        slot: 3,
        name: { ru: 'Воплощенная воля', en: 'Manifested Will' },
        effect: 'Повышает плотность серии ударов по цели.',
      },
      {
        tier: 3,
        slot: 2,
        name: { ru: 'Принятие истины', en: 'Embracing Truth' },
        effect: 'Усиливает финальный импульс и ускоряет заполнение шкалы шэнь.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 12,
    kiCost: -140,
    stagger: 'low',
    destruction: 0,
    superArmor: 'none',
    tags: ['sustain', 'hit-master'],
    roleSummary:
      'Быстрый Обычный филер с коротким КД (заменил Хлесткую плеть); удобно заряжает шэнь и прок руны Джар.',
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
    name: {
      ru: 'Грозовые раскаты',
      en: 'Shadowbreaker',
      slang: 'Раскаты',
      kr: '낙영장',
    },
    iconKey: 'shadowbreaker',
    category: 'normal',
    skillSchool: 'martial',
    shenGain: 18,
    level: 10,
    tripodCode: '1-2-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Легкая мишень', en: 'Easy Target' },
        effect: 'Делает короткий ближний удар мгновенным в плотном цикле.',
      },
      {
        tier: 2,
        slot: 2,
        name: { ru: 'Неукротимый дух', en: 'Indomitable Spirit' },
        effect: 'Повышает устойчивость и стабильность каста в ближнем бою.',
      },
      {
        tier: 3,
        slot: 1,
        name: { ru: 'Усиление', en: 'Amplification' },
        effect: 'Добавляет финальный урон без замедления анимации (ситуативный свап под чеки изнурения — Волна увечий).',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 10,
    kiCost: -130,
    stagger: 'mid',
    destruction: 0,
    superArmor: 'none',
    tags: ['sustain', 'stagger', 'hit-master'],
    roleSummary:
      'Сверхкороткий КД (10с) для быстрого набора шэнь, прока -5% КД в SA 222 и счётчика 5 кастов в SA 333. На жёстких чеках изнурения меняется на «Волну увечий».',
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
    name: {
      ru: 'Мерцающий шаг',
      en: 'Flash Step',
      slang: 'Дэш / Шаг / Синергия',
      kr: '순보',
    },
    iconKey: 'flash-step',
    category: 'synergy',
    skillSchool: 'martial',
    shenGain: opts.shenGain,
    level: 7,
    tripodCode: '3-3',
    tripods: [
      {
        tier: 1,
        slot: 3,
        name: { ru: 'Широкий шаг', en: 'Wide Step' },
        effect: 'Увеличивает дистанцию каждого из трёх рывков для мгновенного выхода из механик.',
      },
      {
        tier: 2,
        slot: 3,
        name: { ru: 'Мантра помощи', en: 'Support Mantra' },
        effect:
          'Обязательный трипод: накладывает партийную синергию +6% урона (после удаления Мантры спасения 16.09.2026 синергия живёт здесь!).',
      },
    ],
    rune: RUNES.quickRechargeLeg(
      'Три последовательных рывка дают 3 независимых шанса прока руны Рейде (-16% КД всех умений)!',
    ),
    gems: [],
    baseCooldownSec: 12,
    kiCost: -110,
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
    name: {
      ru: 'Нокаутирующий прием',
      en: 'Bolting Crash',
      slang: 'Контра / Нокаут',
      kr: '회선격추',
    },
    iconKey: 'bolting-crash',
    category: 'counter',
    skillSchool: 'martial',
    shenGain: opts.shenGain,
    level: 7,
    tripodCode: '1-1',
    tripods: [
      {
        tier: 1,
        slot: 1,
        name: { ru: 'Быстрые ноги', en: 'Swift Footwork' },
        effect: 'Ускоряет рывок вперёд для надёжного попадания в короткое окно контратаки.',
      },
      {
        tier: 2,
        slot: 1,
        name: { ru: 'Закалка', en: 'Tenacity' },
        effect: 'Даёт иммунитет к ошеломлению — контратака не сбивается мелкими тычками босса.',
      },
    ],
    rune: opts.rune,
    gems: opts.gems,
    baseCooldownSec: 10,
    kiCost: -120,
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

function skillSkySlash(is333: boolean): SkillEntry {
  return {
    id: 'sky-slash',
    name: {
      ru: 'Спирали Силы',
      en: 'Sky Slash',
      slang: 'Т-скилл RS',
      kr: '천공참',
    },
    iconKey: 'sky-slash',
    category: 'hyper-skill',
    skillSchool: 'force',
    hypeTimeCostSec: 20,
    level: 1,
    tripods: [],
    gems: [],
    baseCooldownSec: 32,
    kiCost: 200,
    stagger: 'mid-high',
    destruction: 2,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune', 'hit-master'],
    roleSummary:
      'Архиумение (T) ветки «Воплощение Силы»: мощный Force-бурст с иммунитетом к отталкиванию.',
    coreDeltaNote: is333
      ? 'В RS 333 обязательно переключите узел T2 Прогресса на «Финальный удар» (Final Strike) благодаря заливу +500 ки от «Упоения мощью»!'
      : 'Использует узел T2 Прогресса «Адаптация ступени» (Level Adaptation) 3/3.',
    damageSharePct: 12,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24330/',
  };
}

function skillRuleTheWorld(): SkillEntry {
  return {
    id: 'rule-the-world',
    name: {
      ru: 'Властная поступь',
      en: 'Rule the World',
      slang: 'Т-скилл SA',
      kr: '천하군림보',
    },
    iconKey: 'rule-the-world',
    category: 'hyper-skill',
    skillSchool: 'martial',
    shenGain: 15,
    level: 1,
    tripods: [],
    gems: [],
    baseCooldownSec: 30,
    kiCost: 0,
    stagger: 'mid-high',
    destruction: 2,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune', 'hit-master'],
    roleSummary:
      'Архиумение (T) ветки «Путь Отрешения»: быстрая анимация, высокий урон и синхронизация 1 цикл = 1 Т-скилл через «Поступь пустоты».',
    damageSharePct: 11,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24320/',
  };
}

function skillWorldDecimation(is111: boolean): SkillEntry {
  return {
    id: 'world-decimation',
    name: {
      ru: 'Абсолютная Сила',
      en: 'World Decimation',
      slang: 'Бомба / Спирит-бомба / V',
      kr: '천하섬멸옥',
    },
    iconKey: 'world-decimation',
    category: 'awakening',
    skillSchool: 'awakening',
    level: 1,
    tripods: [],
    gems: [],
    baseCooldownSec: 300,
    stagger: 'highest',
    destruction: 3,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Пробуждение №1 (V): гигантская сфера ки, масштабируемая Мастерством и 3-й ступенью Силы.',
    coreDeltaNote: is111
      ? 'Центр сборки RS 111: +5 зарядов, -30% КД, +20% скорости каста, -30% входящего урона, +62–75% урона и +24–30% крит. урона!'
      : 'Сдаётся в гарантированное окно стояния босса под 3-й ступенью Силы и баффом саппорта.',
    damageSharePct: is111 ? 32 : 10,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24050/',
  };
}

function skillFallingSun(is111: boolean): SkillEntry {
  return {
    id: 'falling-sun',
    name: {
      ru: 'Творец звезд',
      en: 'Falling Sun',
      slang: 'Гипербомба / Alt+V',
      kr: '낙일멸천옥',
    },
    iconKey: 'falling-sun',
    category: 'hyper-awakening',
    skillSchool: 'awakening',
    level: 1,
    tripods: [],
    gems: [],
    baseCooldownSec: 300,
    stagger: 'highest',
    destruction: 3,
    superArmor: 'debuff',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Архипробуждение №1 (Alt+V) для «Воплощения Силы»: ультимативный удар в пиковое окно саппорта.',
    coreDeltaNote: is111
      ? 'В RS 111 получает -30% КД (-20% Солнце + -10% Звезда) — всегда активируйте после входа в Z!'
      : 'Сдаётся в 3-й ступени Силы под синергию Мерцающего шага и ульту саппорта.',
    damageSharePct: is111 ? 14 : 9,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24300/',
  };
}

function skillDecimationRay(): SkillEntry {
  return {
    id: 'decimation-ray',
    name: {
      ru: 'Призрак Силы',
      en: 'Decimation Ray',
      slang: 'Луч / Ульта SA / V',
      kr: '극상마섬광',
    },
    iconKey: 'decimation-ray',
    category: 'awakening',
    skillSchool: 'awakening',
    level: 1,
    tripods: [],
    gems: [],
    baseCooldownSec: 300,
    stagger: 'high',
    destruction: 2,
    superArmor: 'push',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Пробуждение №2 (V) для «Пути Отрешения»: мгновенный луч для быстрого старта боя без потери темпа.',
    damageSharePct: 4,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24270/',
  };
}

function skillSupernovaPurgationRay(): SkillEntry {
  return {
    id: 'supernova-purgation-ray',
    name: {
      ru: 'Сметающие потоки',
      en: 'Supernova Purgation Ray',
      slang: 'Гиперлуч SA / Alt+V',
      kr: '극상마섬광 초각성',
    },
    iconKey: 'supernova-purgation-ray',
    category: 'hyper-awakening',
    skillSchool: 'awakening',
    level: 1,
    tripods: [],
    gems: [],
    baseCooldownSec: 300,
    stagger: 'highest',
    destruction: 3,
    superArmor: 'debuff',
    tags: ['burst', 'stagger', 'destruction', 'push-immune'],
    roleSummary:
      'Архипробуждение №2 (Alt+V) для «Пути Отрешения»: быстрый направленный гипер-луч в окне баффов саппорта.',
    damageSharePct: 7,
    codexUrl: 'https://lostarkcodex.com/ru/skill/24310/',
  };
}

/* ==========================================================================
   Gem Helper (exact 11 T4 gems: Самоцвет неумолимого рока & предвечного огня)
   ========================================================================== */

function gem(
  skillId: string,
  ru: string,
  en: string,
  type: 'damage' | 'cooldown',
  priority: 'core' | 'high' | 'medium' | 'flex',
  recommendedLevel: number,
  breakpointNote: string,
): GemEntry {
  const clampedLv = Math.min(10, Math.max(7, recommendedLevel));
  return {
    skillId,
    skillName: { ru, en },
    type,
    priority,
    recommendedLevel,
    breakpointNote,
    iconKey: type === 'damage' ? `t4-dmg-${clampedLv}` : `t4-cd-${clampedLv}`,
  };
}

/* ==========================================================================
   All 8 Endgame Builds (RS Base/111/222/333 & SA [eo] Base/111/222/333)
   ========================================================================== */

export const BUILDS: Record<`${SpecId}-${CoreId}`, BuildConfig> = {
  /* ------------------------------ 1. RS BASE ------------------------------ */
  'rs-base': {
    id: 'rs-base',
    spec: 'rs',
    core: 'base',
    title: 'Воплощение Силы — База (до ядер)',
    tagline: 'Классический 200-секундный Хайп 3 до сбора Ядер Порядка на 1700+ ГС',
    overview:
      'Стартовая эндгейм-сборка Т4 после реворка 16.09.2026: чередуете 5 Умений Силы (каждое списывает 20 сек бюджета Хайпа за +15% урона) с Обычными умениями для поддержания ки и ускоренного выхода из Усталости (-3.5% за каст).',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'burst',
      dpsProfileLabel: 'Бурст (Хайп 3)',
      burstRating: 8,
      sustainRating: 6,
      difficultyRating: 6,
      timingSensitivity: 8,
      mobilityRating: 8,
      utilityRating: 8,
      recommendedFor: 'Игрокам до 1700 ГС и при освоении новой 200-секундной механики RS перед сбором 222 или 333',
    },
    stats: {
      crit: 450,
      specialization: 1850,
      swiftness: 200,
      necklace: 'Мастерство + Смертоносность (или Сноровка при 8-х камнях КД)',
      earrings: 'Мастерство (x2)',
      rings: 'Мастерство (x2, линии на шанс крита / крит. урон)',
      braceletTips: [
        'Мастерство + Смертоносность или Сноровка (приоритет №1)',
        'Линии на шанс критического удара, критический урон или силу атаки',
        'Урон по врагам с изнурением / Пробитие брони',
      ],
      summary:
        'Максимум Мастерства (30 оч. Экспансии), остаток делится между Смертоносностью и Сноровкой по уровню Самоцветов предвечного огня: 6/4 при 8-х, 8/2 при 9-х, 10/0 при 10-х.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет каст главного Force-умения в окне 3-й ступени Силы.'),
        damageSharePct: 20,
      }),
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Сокращает длительность потокового луча, повышая безопасность в рейде.'),
        damageSharePct: 19,
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет выстрел и выход в следующий скилл цикла.'),
        damageSharePct: 15,
      }),
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Быстрая разрядка снаряда по КД.'),
        damageSharePct: 12,
      }),
      skillEnergyBullet({
        level: 12,
        gems: ['damage', 'cooldown'],
        rune: RUNES.bleedLeg('Стабильное поддержание кровотечения за счёт короткого 8-сек КД.'),
        damageSharePct: 7,
      }),
      skillSkysplittingFist({
        level: 12,
        gems: ['damage'],
        rune: RUNES.quickRechargeEpic('Дополнительный шанс среза КД в перерывах между Умениями Силы.'),
        damageSharePct: 6,
        roleSummary:
          'Обычное умение: восстанавливает ки, набивает Адреналин и срезает 3.5% Усталости за каст.',
      }),
      skillFlashStep({
        roleSummary:
          'Обязательный слот: 3 рывка, партийная синергия +6% урона (трипод 3-3), генерация ки и выход из Усталости.',
      }),
      skillBoltingCrash({
        gems: [],
        rune: RUNES.swiftOverwhelm('Гибрид Т4: скорость + изнурение для надёжной контратаки и чеков.'),
        roleSummary:
          'Главная двойная контратака с иммунитетом к ошеломлению; режет 3.5% Усталости при применении.',
      }),
      skillSkySlash(false),
      skillWorldDecimation(false),
      skillFallingSun(false),
    ],
    gems: [
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'damage', 'core', 9, 'Главный Рок №1 после реворка'),
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'damage', 'core', 9, 'Второй по весу ДПС-навык RS Base'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'damage', 'core', 9, 'Ключевой burst-урон в окне Силы'),
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'damage', 'high', 8, 'Короткий КД, стабильная доля урона'),
      gem('energy-bullet', 'Тройная вспышка', 'Energy Bullet', 'damage', 'medium', 8, 'Филерный урон Силы'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'flex', 8, '6-й Рок (опционально меняется на Огонь на Взмах)'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'cooldown', 'core', 9, 'Синхронизирует 2-й залп в одном Хайпе 3'),
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'cooldown', 'core', 9, 'Критичен для второго потока внутри окна Силы'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'cooldown', 'high', 9, 'Выравнивает КД с Кармической бурей'),
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'cooldown', 'high', 8, 'Даёт 2–3 применения за одно окно'),
      gem('energy-bullet', 'Тройная вспышка', 'Energy Bullet', 'cooldown', 'medium', 8, 'Частые проки руны Джар и стабильный темп'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-base'],
    arkGrid: ARK_GRID_BUILDS['rs-base'],
    rotations: ROTATIONS_BY_BUILD['rs-base'],
    keyBreakpoints: [
      'Сноровка под уровень КД-камней: ~300 при 8-х, ~200 при 9-х, 0–100 при 10-х Самоцветах предвечного огня',
      'Шанс крита >= 75% с синергией и Адреналином для уверенной окупаемости «Моргенштерна»',
      'Скорость атаки в Хайпе 3 >= 135% (Хайп +15%, Саппорт +9%, Пир +5%, Сноровка перекрывают штраф Карающей длани)',
      'Активный спам Обычных умений в Усталости снижает её с 50 сек до 25–30 сек (-3.5% за каст)',
    ],
  },

  /* ------------------------------ 2. RS 111 ------------------------------ */
  'rs-111': {
    id: 'rs-111',
    spec: 'rs',
    core: '111',
    title: 'Воплощение Силы — 111 («Небесное дао»)',
    tagline: 'Ультимативный 1-хит бурст через «Абсолютную Силу» (+5 зарядов, -30% КД, +75% урона)',
    overview:
      'Сборка вокруг культовой Спирит-бомбы: три Ядра Порядка 111 дают +5 применений Пробуждения, ускоряют каст на +20%, снижают входящий урон на -30%, режут КД Бомбы и «Творца звезд» на 30% и разгоняют урон и крит «Абсолютной Силы» до космических цифр.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'burst',
      dpsProfileLabel: 'Экстремальный 1-хит бурст (Ульта)',
      burstRating: 10,
      sustainRating: 5,
      difficultyRating: 8,
      timingSensitivity: 10,
      mobilityRating: 7,
      utilityRating: 8,
      recommendedFor: 'Ценителям рекордных цифр в один удар и игрокам со статичными фазами и сыгранным саппортом',
    },
    stats: {
      crit: 450,
      specialization: 1850,
      swiftness: 200,
      necklace: 'Мастерство + Смертоносность (или Мастерство + Сноровка)',
      earrings: 'Мастерство (x2)',
      rings: 'Мастерство (x2, максимальный приоритет линий на шанс крита!)',
      braceletTips: [
        'Мастерство + Смертоносность (критически важно, чтобы Бомба не «белела»!)',
        'Линии на шанс критического удара (цель 80–85%+ с пати) и критический урон',
        'Увеличение урона Пробуждения / Урон по боссам',
      ],
      summary:
        'Максимум Мастерства (30 оч.) + приоритет шанса крита (75–85%+), сохраняя 2–4 оч. в Сноровке (150–250), так как у RS 111 нет встроенного среза КД обычных умений от ядер.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Максимальная скорость каста под бафф Солнца 17P (+6% урона Умений Силы).'),
        damageSharePct: 14,
      }),
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет потоковый луч после сдачи «Абсолютной Силы».'),
        damageSharePct: 13,
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Быстрый Force-выстрел в окне 3-й ступени Силы.'),
        damageSharePct: 10,
      }),
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Стабильный урон Силы на откате Бомбы.'),
        damageSharePct: 8,
      }),
      skillEnergyBullet({
        level: 12,
        gems: ['damage', 'cooldown'],
        rune: RUNES.bleedLeg('Поддержка кровотечения и добор 20-сек бюджета Хайпа.'),
        damageSharePct: 5,
      }),
      skillSkysplittingFist({
        level: 12,
        gems: ['damage'],
        rune: RUNES.quickRechargeEpic('Доп. прок Рейде и быстрое восстановление энергии ки.'),
        damageSharePct: 4,
        roleSummary:
          'Обычное умение для стака Адреналина до Бомбы, залива ки и сокращения Усталости (-3.5%).',
      }),
      skillFlashStep({
        roleSummary:
          'Обязательный прекаст перед «Абсолютной Силой»: партийная синергия +6% урона и проки Рейде.',
      }),
      skillBoltingCrash({
        gems: [],
        rune: RUNES.swiftOverwhelm('Надёжная контратака и вклад в изнурение.'),
        roleSummary:
          'Двойная контратака с анти-стаггером; позволяет держать позицию и ускорять выход из Усталости.',
      }),
      skillSkySlash(false),
      skillWorldDecimation(true),
      skillFallingSun(true),
    ],
    gems: [
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'damage', 'core', 9, 'Главный Рок среди обычных навыков (Бомба не зависит от камней!)'),
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'damage', 'core', 9, 'Ключевой урон между откатами Пробуждения'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'damage', 'high', 8, 'Сильный Force-бурст в окне Хайпа'),
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'damage', 'high', 8, 'Короткий КД для заполнения бюджета Хайпа'),
      gem('energy-bullet', 'Тройная вспышка', 'Energy Bullet', 'damage', 'medium', 8, 'Дополнительный урон Умений Силы'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'flex', 8, '6-й Рок (легко заменить на Огонь на Взмах для Усталости)'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'cooldown', 'core', 9, 'Обеспечивает 2 каста в окне Силы'),
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'cooldown', 'core', 9, 'Синхронизирует 2-й луч в Хайпе'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'cooldown', 'high', 8, 'Удобный ритм между Бомбами'),
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'cooldown', 'high', 8, 'Стабильное заполнение ротации'),
      gem('energy-bullet', 'Тройная вспышка', 'Energy Bullet', 'cooldown', 'medium', 8, 'Аптайм кровотечения и дожиг окна'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-111'],
    arkGrid: ARK_GRID_BUILDS['rs-111'],
    rotations: ROTATIONS_BY_BUILD['rs-111'],
    keyBreakpoints: [
      'Шанс крита 80–85%+ (с пати) — критический порог, чтобы «Абсолютная Сила» не выпадала белой цифрой',
      'КД «Абсолютной Силы» и «Творца звезд» снижен на 30% суммарно (300с падает до ~216с до Сноровки)',
      'Сдавайте V / Alt+V в начале окна Хайпа сразу после Z и синергии Мерцающего шага',
      'Оставляйте 2–4 очка Экспансии в Сноровке даже на высоких камнях КД',
    ],
  },

  /* ------------------------------ 3. RS 222 ------------------------------ */
  'rs-222': {
    id: 'rs-222',
    spec: 'rs',
    core: '222',
    title: 'Воплощение Силы — 222 («Излучение ки»)',
    tagline: 'Рекомендуемый «золотой стандарт» RS: усиленная тройка лучей и срез -0.5с КД с Обычных',
    overview:
      'Самая надёжная, практичная и популярная сборка «Воплощения Силы» в декабре 2026 года. Ядра 222 ускоряют на +10% и мощно усиливают тройку Force-навыков (Сметающая волна, Кармическая буря, Нить смерти), а каждое Обычное умение в Хайпе режет их КД на 0.5 сек.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'sustain-burst',
      dpsProfileLabel: 'Комфортный 3-цикловый бурст-сустейн',
      burstRating: 9,
      sustainRating: 8,
      difficultyRating: 4,
      timingSensitivity: 5,
      mobilityRating: 7,
      utilityRating: 9,
      recommendedFor: 'Большинству игроков RS — лучший баланс высокого стабильного ДПС, простоты и надёжности в рейдах Казероса',
    },
    stats: {
      crit: 500,
      specialization: 1850,
      swiftness: 150,
      necklace: 'Мастерство + Смертоносность',
      earrings: 'Мастерство (x2)',
      rings: 'Мастерство (x2, крит. шанс / крит. урон)',
      braceletTips: [
        'Мастерство + Смертоносность (при 9–10-х камнях КД Сноровка почти не нужна)',
        'При 8-х камнях КД добавьте Сноровку (~250–300 суммарно через Экспансию 6/4)',
        'Линии на критический урон, шанс крита и силу атаки',
      ],
      summary:
        '30 оч. Мастерства в Экспансии + баланс Смертоносность/Сноровка под уровень КД-камней: 6/4 на 8-х, 8/2 на 9-х, 10/0 на 10-х. Встроенный срез -0.5с с Обычных умений делает цикл предельно гладким.',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('В паре с +10% скорости от Луны 222 поток проходит молниеносно.'),
        damageSharePct: 24,
        coreDeltaNote:
          'Приоритет №1: +12% от Звезды 14P («Высвобождение ки»), +14% от Солнца/Луны 17P, +10% скорости и -0.5с КД за каждое Обычное умение!',
      }),
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Максимальная скорость каста одного из трёх флагманских навыков 222.'),
        damageSharePct: 23,
        coreDeltaNote:
          'Приоритет №1: +13% от Звезды 17P, +14% от Солнца/Луны 17P, +10% скорости и -0.5с КД за Обычные умения!',
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('В связке с +10% скорости Луны 222 мгновенно ложится в цикл.'),
        damageSharePct: 18,
        coreDeltaNote:
          'Приоритет №1: +8% от Звезды 10P, +14% от Солнца/Луны 17P, +10% скорости и -0.5с КД за Обычные умения!',
      }),
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Четвёртое Умение Силы для плавного закрытия 200-сек бюджета.'),
        damageSharePct: 10,
      }),
      skillSkysplittingFist({
        level: 14,
        gems: ['damage', 'cooldown'],
        rune: RUNES.bleedLeg('Частый каст в Хайпе поддерживает 100% кровотечения.'),
        damageSharePct: 6,
        roleSummary:
          'Ключевой Обычный генератор ки в RS 222: каждый каст режет КД тройки лучей на 0.5 сек и Усталость на 3.5%.',
        coreDeltaNote: 'Активирует срез -0.5 сек КД тройки лучей от Солнца «Излучение ки» (14P).',
      }),
      skillYinYangPalm({
        level: 12,
        gems: ['damage'],
        rune: RUNES.quickRechargeEpic('Дополнительные проки Рейде в окне Силы и фазе Усталости.'),
        damageSharePct: 5,
        roleSummary:
          'В RS 222 заменяет Тройную вспышку ради дополнительного быстрого прока -0.5с КД трём главным лучам и залива ки!',
        coreDeltaNote: 'Вставляется вместе с Взмахом после 1-го залпа лучей = суммарно -1.0с КД и +500 ки.',
      }),
      skillFlashStep({
        roleSummary:
          'Партийная синергия +6% урона + 3 рывка дают сразу 3 прока среза -0.5 сек КД главным лучам (суммарно -1.5 сек)!',
        coreDeltaNote: 'Каждый отдельный рывок считается Обычным умением для «Излучения ки» 14P.',
      }),
      skillBoltingCrash({
        gems: [],
        rune: RUNES.swiftOverwhelm('Двойная контратака + изнурение + прок -0.5 сек КД тройке лучей.'),
        roleSummary:
          'Основная контратака с анти-стаггером, срез -0.5с КД в Хайпе и -3.5% Усталости.',
      }),
      skillSkySlash(false),
      skillWorldDecimation(false),
      skillFallingSun(false),
    ],
    gems: [
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'damage', 'core', 10, 'Приоритет №1: главная доля урона RS 222'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'damage', 'core', 10, 'Приоритет №1: +13% от Звезды 17P'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'damage', 'core', 9, 'Приоритет №1: третий участник усиленной тройки'),
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'damage', 'high', 9, 'Четвёртое Умение Силы в цикле'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'medium', 8, 'Качается до 14 ур. в RS 222'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'damage', 'flex', 8, '6-й Рок на второе Обычное умение'),
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'cooldown', 'core', 10, 'Гарантирует 2-й поток в одном Хайпе 3 с -0.5с проками'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'cooldown', 'core', 10, 'Идеальный 2-й залп в цикле'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'cooldown', 'core', 9, 'Синхронизируется с Кармической и Сметающей'),
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'cooldown', 'high', 8, 'Добирает остаток бюджета Хайпа'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'cooldown', 'high', 8, 'Чаще даёт -0.5с КД лучам и -3.5% Усталости'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-222'],
    arkGrid: ARK_GRID_BUILDS['rs-222'],
    rotations: ROTATIONS_BY_BUILD['rs-222'],
    keyBreakpoints: [
      'Обязательный трипод 2-го тира «Высвобождение ки» на «Сметающей волне» (+12% от Звезды 14P)',
      'Каждое Обычное умение (включая отдельные рывки Мерцающего шага) режет КД тройки лучей на 0.5 сек',
      '8-е камни КД = 300 Сноровки (6/4), 9-е = 200 Сноровки (8/2), 10-е = 0 Сноровки (10/0 в Смертоносность)',
      'Отменяйте Хайп вручную (X) перед длинными фазами (>25с), чтобы Усталость прошла на кат-сцене',
    ],
  },

  /* ------------------------------ 4. RS 333 ------------------------------ */
  'rs-333': {
    id: 'rs-333',
    spec: 'rs',
    core: '333',
    title: 'Воплощение Силы — 333 («Упоение мощью»)',
    tagline: 'Высший потолок ДПС в RS: 2 заряда «Тройной вспышки», +3с Хайпа и спам «Алой хризантемы»',
    overview:
      'Динамичный мета-билд для мастеров класса (KR: 백/회/축). Каждые 2 Умения Силы запускают «Предназначение», заливая +500 энергии ки и срезая КД «Алой хризантемы» на 1.5 сек, а попадания «Тройной вспышки» (2 заряда) продлевают Хайп на +3 сек и режут КД «Мерцающего шага».',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'hybrid-burst',
      dpsProfileLabel: 'Гибридный хай-APM бурст (потолок ДПС)',
      burstRating: 10,
      sustainRating: 9,
      difficultyRating: 9,
      timingSensitivity: 7,
      mobilityRating: 9,
      utilityRating: 8,
      recommendedFor: 'Опытным игрокам с 10-ми самоцветами, готовым держать безостановочный темп зарядов ради максимального ДПС',
    },
    stats: {
      crit: 550,
      specialization: 1850,
      swiftness: 100,
      necklace: 'Мастерство + Смертоносность',
      earrings: 'Мастерство (x2)',
      rings: 'Мастерство (x2, крит. урон и шанс крита)',
      braceletTips: [
        'Мастерство + Смертоносность (самая низкая нужда в Сноровке среди всех сборок RS!)',
        'Линии на критический урон, шанс крита и силу атаки',
        'При 10-х камнях КД можно перевести Экспансию T1 в 30 Мастерства / 10 Смертоносности / 0 Сноровки',
      ],
      summary:
        '30 Мастерства + 8–10 Смертоносности + 0–2 Сноровки в Экспансии T1. Встроенные срезы КД (-1.5с Хризантемы и -0.4с Мерцающего шага) позволяют максимизировать крит и «Исключительный дар».',
    },
    engravings: RS_ENGRAVINGS,
    skills: [
      skillForceOrb({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Главный спам-бурст 333: максимальная скорость выпуска шаров.'),
        damageSharePct: 26,
        coreDeltaNote:
          'Центр сборки: -1.5с КД от «Предназначения» (Солнце 17P), +20% крит. урона (Звезда 14P) и до +26.5% суммарного урона!',
      }),
      skillEnergyBullet({
        level: 14,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет выпуск обоих зарядов (альтернатива — Лег. Джар).'),
        damageSharePct: 21,
        coreDeltaNote:
          'Обязательный трипод «Транс»! 2 заряда + анти-стаггер (Звезда 10P), до +129% урона суммарно, +3с Хайпа и -0.4с Мерцающего шага за хит!',
      }),
      skillHeavenlySpiralPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Тяжёлый Force-навык между связками Хризантемы и Вспышки.'),
        damageSharePct: 14,
      }),
      skillEnergyBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Мощный потоковый луч и основной вклад в изнурение.'),
        damageSharePct: 12,
      }),
      skillTempestBlast({
        gems: ['damage', 'cooldown'],
        rune: RUNES.protectionLeg('Щит на освоении рейда (или Агель при идеальном знании паттернов).'),
        damageSharePct: 10,
      }),
      skillSkysplittingFist({
        level: 10,
        gems: ['damage'],
        rune: RUNES.bleedLeg('Кровотечение, стак Адреналина и сокращение Усталости (-3.5%).'),
        damageSharePct: 3,
        roleSummary:
          'Обычное умение 10 ур.: энергия ки теперь решается «Упоением мощью» (+500 ки), поэтому нужен в основном для Адреналина и Усталости.',
      }),
      skillFlashStep({
        roleSummary:
          'Партийная синергия +6% и сверхвысокая мобильность: попадания «Тройной вспышки» режут КД на -0.4 сек!',
        coreDeltaNote: 'Ускоренный откат от Луны «Блеск Силы» (17P) позволяет почти не оставаться без рывка.',
      }),
      skillBoltingCrash({
        gems: [],
        rune: RUNES.swiftOverwhelm('Контратака и изнурение (альтернатива — Раш для скорости атаки).'),
        roleSummary:
          'Основная двойная контратака с иммунитетом к ошеломлению и срез -3.5% Усталости.',
      }),
      skillSkySlash(true),
      skillWorldDecimation(false),
      skillFallingSun(false),
    ],
    gems: [
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): главный источник ДПС RS 333'),
      gem('energy-bullet', 'Тройная вспышка', 'Energy Bullet', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): до +129% бонусов от ядер 333!'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'damage', 'high', 9, 'Сильный Force-урон в прок «Предназначения»'),
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'damage', 'high', 9, 'Тяжёлый потоковый луч'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'damage', 'medium', 8, 'Пятый Force-навык ротации'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'flex', 8, '6-й Рок (или Огонь на Взмах для быстрого сброса Усталости)'),
      gem('force-orb', 'Алая хризантема', 'Force Orb', 'cooldown', 'core', 10, 'Приоритет №1: с -1.5с срезом позволяет 3–4 каста за один Хайп!'),
      gem('energy-bullet', 'Тройная вспышка', 'Energy Bullet', 'cooldown', 'core', 10, 'Приоритет №1: больше зарядов = больше +3с продлений Хайпа'),
      gem('heavenly-spiral-palm', 'Кармическая буря', 'Heavenly Spiral Palm', 'cooldown', 'high', 9, 'Удобный ритм между Хризантемами'),
      gem('energy-blast', 'Сметающая волна', 'Energy Blast', 'cooldown', 'high', 8, 'Стабильное 2-е применение в продлённом окне'),
      gem('tempest-blast', 'Нить смерти', 'Tempest Blast', 'cooldown', 'medium', 8, 'Постоянные триггеры 2 Умений Силы'),
    ],
    arkPassive: ARK_PASSIVE_TREES['rs-333'],
    arkGrid: ARK_GRID_BUILDS['rs-333'],
    rotations: ROTATIONS_BY_BUILD['rs-333'],
    keyBreakpoints: [
      'Обязательная замена узла Прогресса T2 на «Финальный удар» (Final Strike) вместо «Адаптации ступени»',
      'Обязательный трипод 3-го тира «Транс» на «Тройной вспышке» (2 заряда + анти-стаггер + +20% урона от Звезды 10P)',
      'Запрещён оверкап 2/2 зарядов «Тройной вспышки» — каждый простой теряет +3с Хайпа и долю ДПС',
      'Ставьте «Алую хризантему» на КД до 2-го Умения Силы, чтобы срез -1.5 сек всегда работал в цель',
    ],
  },

  /* ------------------------------ 5. SA BASE ------------------------------ */
  'eo-base': {
    id: 'eo-base',
    spec: 'eo',
    core: 'base',
    title: 'Путь Отрешения — База (до ядер)',
    tagline: 'Постоянный темп без Хайпа и Усталости: накопление энергии шэнь и 3 удара Отрешения',
    overview:
      'Стартовая Т4-сборка переработанной 16.09.2026 ветки «Путь Отрешения» (бывш. «Медитация»). Полностью убирает Хайп и расход ки: Обычные умения заряжают энергию шэнь и открывают Шаг, Касание и Венец отступника (Z) со снижением входящего урона на 50%.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'high-apm-sustain',
      dpsProfileLabel: 'Постоянный сустейн (высокий темп)',
      burstRating: 6,
      sustainRating: 8,
      difficultyRating: 4,
      timingSensitivity: 4,
      mobilityRating: 10,
      utilityRating: 9,
      recommendedFor: 'Игрокам до 1700 ГС и всем, кто переходит со старой «Медитации» на обновлённый «Путь Отрешения»',
    },
    stats: {
      crit: 650,
      specialization: 70,
      swiftness: 1800,
      necklace: 'Сноровка + Смертоносность',
      earrings: 'Сноровка (x2)',
      rings: 'Сноровка (x2, линии на шанс крита / крит. урон)',
      braceletTips: [
        'Сноровка + Смертоносность (приоритет №1, Мастерство не нужно!)',
        'Линии на шанс крита, критический урон и силу атаки',
        'Цель скорости бега 140% под «Неутомимый натиск» и «Ураганную скорость»',
      ],
      summary:
        '30 оч. Сноровки и 10 оч. Смертоносности в Экспансии T1 (~1800+ Сноровки): закрывает кап скорости под «Неутомимый натиск» даже без пира и раскрывает T4 «Ураганную скорость».',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillSkysplittingFist({
        level: 14,
        shenGain: 28,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет самый тяжёлый удар стартовой тройки Обычных умений.'),
        damageSharePct: 16,
        roleSummary:
          'Главный тяжёлый Обычный удар и один из лучших генераторов энергии шэнь.',
      }),
      skillYinYangPalm({
        level: 14,
        shenGain: 26,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Молниеносное выполнение в связке Взмах / Печать / Пламенный танец.'),
        damageSharePct: 15,
        roleSummary:
          'Ключевой Обычный навык (заменил удалённую Бушующую энергию); высокий урон и набор шэнь.',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет многоударную серию для поддержания высокого темпа.'),
        damageSharePct: 14,
      }),
      skillCelestialPalm({
        gems: ['cooldown'],
        rune: RUNES.quickRechargeEpic('Шанс сократить КД всей панели (руна Эйге не ускоряет шэнь!).'),
        damageSharePct: 8,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.bleedLeg('Стабильный аптайм кровотечения и быстрый добор энергии шэнь.'),
        damageSharePct: 6,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.rageLeg('Прок +16% скорости атаки и бега помогает закрыть кап «Ураганной скорости» с Карающей дланью.'),
        damageSharePct: 5,
      }),
      skillFlashStep({
        shenGain: 14,
        roleSummary:
          'Обязательная партийная синергия +6% урона (трипод 3-3), три рывка и генерация шэнь.',
      }),
      skillBoltingCrash({
        shenGain: 16,
        gems: ['cooldown'],
        rune: RUNES.swiftOverwhelm('Гибрид Т4: быстрая двойная контратака + изнурение (руна Эйге бесполезна в SA!).'),
        roleSummary:
          'Основная двойная контратака с анти-стаггером; 7-й Огонь позволяет вплетать её в набор шэнь.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('supreme-godfist', 'Путь Отрешения (Шаг / Касание / Венец)', 'Supreme Art (Identity Z)', 'damage', 'core', 10, 'Приоритет №1: один Рок усиливает сразу все 3 удара Отрешения!'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'high', 9, 'Главный ДПС-навык среди Обычных умений'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'damage', 'high', 9, 'Второй по весу Обычный навык'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'damage', 'high', 9, 'Третий ДПС-навык стартовой тройки'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'cooldown', 'core', 9, 'Главный генератор энергии шэнь'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'cooldown', 'core', 9, 'Держит синхронный КД тройки'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'cooldown', 'core', 9, 'Выравнивает цикл с Взмахом и Печатью'),
      gem('celestial-palm', 'Длань судьбы', 'Celestial Palm', 'cooldown', 'high', 8, 'Ускоряет набор 3 звёзд шэнь'),
      gem('illusion-strike', 'Запретное святилище', 'Illusion Strike', 'cooldown', 'medium', 8, 'Быстрый филер для безостановочного цикла'),
      gem('shadowbreaker', 'Грозовые раскаты', 'Shadowbreaker', 'cooldown', 'medium', 8, 'Короткий КД для прока Раш и добора шэнь'),
      gem('bolting-crash', 'Нокаутирующий прием', 'Bolting Crash', 'cooldown', 'flex', 8, '7-й Огонь ускоряет откат контратаки и цикла'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-base'],
    arkGrid: ARK_GRID_BUILDS['eo-base'],
    rotations: ROTATIONS_BY_BUILD['eo-base'],
    keyBreakpoints: [
      'Руна «Эйге» (Wealth) НЕ работает на энергию шэнь (0% пользы) — ставьте Агель, Рейде, Джар, Раш и Ульд',
      'Главный Самоцвет неумолимого рока всегда ставится на «Путь Отрешения» (усиливает Шаг, Касание и Венец)',
      '1805 Сноровки закрывает 140% скорости бега под «Неутомимый натиск» даже без пира (~1515 с пиром и саппортом)',
      'Каст Обычных умений в воздух во время неуязвимости босса всё равно заряжает энергию шэнь',
    ],
  },

  /* ------------------------------ 6. SA 111 ------------------------------ */
  'eo-111': {
    id: 'eo-111',
    spec: 'eo',
    core: '111',
    title: 'Путь Отрешения — 111 («Мудра гибели»)',
    tagline: 'Не рекомендуется в мете: равномерный сустейн и -20% КД «Мерцающего шага» (временная сборка)',
    overview:
      'Смешанный билд вокруг усиления «Длани судьбы» (+22%), «Взмаха Богомола» (+10%) и «Мерцающего шага» (-20% КД). Из-за слабого сжатия урона и медленного набора шэнь уступает SA 222 и SA 333 — собирайте только временно при раннем дропе Древних ядер 111.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'high-apm-sustain',
      dpsProfileLabel: 'Смешанный сустейн (Обычные + Z)',
      burstRating: 5,
      sustainRating: 7,
      difficultyRating: 5,
      timingSensitivity: 5,
      mobilityRating: 10,
      utilityRating: 9,
      recommendedFor: 'Только как временная сборка до сбора 14P/17P ядер SA 222 («Воля на кончиках пальцев»)',
    },
    stats: {
      crit: 650,
      specialization: 70,
      swiftness: 1800,
      necklace: 'Сноровка + Смертоносность',
      earrings: 'Сноровка (x2)',
      rings: 'Сноровка (x2, линии на шанс крита / крит. урон)',
      braceletTips: [
        'Сноровка + Смертоносность (сохраняйте 1800+ Сноровки)',
        'Шанс крита и критический урон для «Моргенштерна»',
      ],
      summary:
        '30 Сноровки / 10 Смертоносности в Экспансии T1, «Отточенные рефлексы» 2/2 и «Ураганная скорость» 2/2 — компенсируют невысокий темп генерации шэнь в 111.',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillCelestialPalm({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('В SA 111 «Длань судьбы» получает +22% от «Мудры гибели» и 5-й камень Рока!'),
        damageSharePct: 16,
        coreDeltaNote: 'Усилена на +22.0% Звездой Порядка «Мудра гибели» (10P) — качается строго до 14 ур.!',
      }),
      skillSkysplittingFist({
        level: 14,
        shenGain: 28,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Ускоряет каст одного из двух главных Обычных умений 111.'),
        damageSharePct: 15,
        roleSummary: 'Тяжёлый удар и генератор шэнь, усиленный Звездой «Мудра гибели» (+10%).',
        coreDeltaNote: 'Усилен на +10.0% Звездой «Мудра гибели» (14P).',
      }),
      skillYinYangPalm({
        level: 14,
        shenGain: 26,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Стабильный урон под 20-секундный бафф +10% Обычных от Солнца 14P.'),
        damageSharePct: 13,
        roleSummary: 'Высокий урон и набор шэнь в линейной ротации 111.',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Сильный сустейн-навык под +10% бафф Обычных умений.'),
        damageSharePct: 12,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.bleedLeg('Аптайм кровотечения и добор энергии шэнь.'),
        damageSharePct: 5,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.rageLeg('Прок скорости атаки под «Ураганную скорость».'),
        damageSharePct: 4,
      }),
      skillFlashStep({
        shenGain: 14,
        roleSummary:
          'Партийная синергия +6% и сверхбыстрый откат (-20% КД от Солнца 17P) — рекордная мобильность.',
        coreDeltaNote: 'Солнце 111 (17P) сокращает КД «Мерцающего шага» на 20.0%.',
      }),
      skillBoltingCrash({
        shenGain: 16,
        gems: [],
        rune: RUNES.swiftOverwhelm('Контратака и изнурение; 7-й слот Огня отдан под 5-й Рок на Длань судьбы.'),
        roleSummary: 'Надёжная двойная контратака с анти-стаггером.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('supreme-godfist', 'Путь Отрешения (Шаг / Касание / Венец)', 'Supreme Art (Identity Z)', 'damage', 'core', 9, 'Главный Рок (+23% на Венец от Мудры гибели 17P)'),
      gem('celestial-palm', 'Длань судьбы', 'Celestial Palm', 'damage', 'core', 9, 'Обязательный 5-й Рок в SA 111 (+22% урона от Звезды 10P)'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'high', 9, '+10% урона от Звезды 14P'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'damage', 'high', 8, 'Усилена +10% баффом Обычных умений'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'damage', 'high', 8, 'Стабильный урон в линейной ротации'),
      gem('celestial-palm', 'Длань судьбы', 'Celestial Palm', 'cooldown', 'core', 9, 'Максимальный аптайм усиленной Длани судьбы'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'cooldown', 'core', 9, 'Высокий набор шэнь'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'cooldown', 'high', 8, 'Синхронизация Обычных умений'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'cooldown', 'high', 8, 'Ровный цикл'),
      gem('illusion-strike', 'Запретное святилище', 'Illusion Strike', 'cooldown', 'medium', 8, 'Быстрый набор шэнь'),
      gem('shadowbreaker', 'Грозовые раскаты', 'Shadowbreaker', 'cooldown', 'medium', 8, 'Поддержание темпа и прока Раш'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-111'],
    arkGrid: ARK_GRID_BUILDS['eo-111'],
    rotations: ROTATIONS_BY_BUILD['eo-111'],
    keyBreakpoints: [
      'Не тратьте селекторы на SA 111 — при первой возможности переходите на SA 222 («Воля на кончиках пальцев»)',
      'При временной игре в 111 обязательно ставьте 5-й Самоцвет неумолимого рока на «Длань судьбы» (14 ур.)',
      'Шаг и Касание отступника возвращают по 750 шэнь (Луна 17P) — не забывайте обновлять бафф +10% Обычных',
    ],
  },

  /* ------------------------------ 7. SA 222 ------------------------------ */
  'eo-222': {
    id: 'eo-222',
    spec: 'eo',
    core: '222',
    title: 'Путь Отрешения — 222 («Воля на кончиках пальцев»)',
    tagline: 'Главный фаворит SA: 15-сек цикл 3 звёзд, -5% КД за каст и иммунитет к контролю на Z',
    overview:
      'Лучший по сочетанию урона, комфорта и выживаемости билд «Пути Отрешения» в декабре 2026 года. Обычные умения режут КД друг друга на 5% (позволяя перелить часть Сноровки в Смертоносность и взять «Исключительный дар» 3/3!), а серия Шаг, Касание и Венец отступника наносит >50% ДПС под -50% DR и иммунитетом к контролю.',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'sustain-burst',
      dpsProfileLabel: 'Сжатый цикл-нюкинг (3 звезды Z)',
      burstRating: 9,
      sustainRating: 9,
      difficultyRating: 5,
      timingSensitivity: 5,
      mobilityRating: 9,
      utilityRating: 9,
      recommendedFor: 'Подавляющему большинству игроков «Пути Отрешения» — мощный, гибкий и безотказный выбор под любой рейд',
    },
    stats: {
      crit: 900,
      specialization: 70,
      swiftness: 1580,
      necklace: 'Сноровка + Смертоносность',
      earrings: 'Сноровка (x2)',
      rings: 'Сноровка + Смертоносность (или 2x Сноровка + перелив Экспансии T1 в 25/15)',
      braceletTips: [
        'Смертоносность + Сноровка (держать >= 1515–1580 Сноровки под 140% скорости бега с саппортом и пиром!)',
        'Линии на критический урон и шанс крита — максимально усиливают «Венец отступника»',
        'При замене «Карающей длани» на «Голема» ещё проще держать кап скорости атаки под «Ураганную скорость»',
      ],
      summary:
        'Главная оптимизация SA 222: из-за среза -5% КД от Солнца 17P снизьте Сноровку до ~1550–1600 (Экспансия 24–26 Сноровки / 14–16 Смертоносности) и возьмите «Исключительный дар» 3/3 в Экспансии T2!',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillSkysplittingFist({
        level: 14,
        shenGain: 28,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Молниеносный старт «тройки богов» + прок -5% КД всем прочим Обычным.'),
        damageSharePct: 12,
        roleSummary:
          'Лидер стартовой тройки Обычных умений: мощный урон, высокий набор шэнь и -5% КД союзным навыкам.',
        coreDeltaNote: 'Каждый каст сокращает КД всех остальных Обычных умений на 5.0% (Солнце 17P).',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Второй тяжёлый навык тройки — быстро разгоняет 3 звезды шэнь.'),
        damageSharePct: 10,
        coreDeltaNote: 'Даёт -5% КД прочим Обычным умениям и помогает закрыть 3 звезды за 5 секунд.',
      }),
      skillYinYangPalm({
        level: 14,
        shenGain: 26,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Замыкает стартовую тройку и срезает КД филерам.'),
        damageSharePct: 10,
        roleSummary: 'Третий участник «тройки» генерации шэнь с высоким уроном и быстрой анимацией.',
      }),
      skillCelestialPalm({
        gems: ['cooldown'],
        rune: RUNES.quickRechargeEpic('Дополнительный срез КД и быстрый добор 3-й звезды.'),
        damageSharePct: 5,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.bleedLeg('Стабильное кровотечение и мгновенный прок -5% КД.'),
        damageSharePct: 4,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.rageLeg('Прок +16% скорости атаки и бега полностью закрывает кап под «Ураганную скорость» даже при 1580 Сноровки!'),
        damageSharePct: 3,
      }),
      skillFlashStep({
        shenGain: 14,
        roleSummary:
          'Партийная синергия +6% перед Z-серией, три рывка с проками Рейде и -5% КД Обычных.',
      }),
      skillBoltingCrash({
        shenGain: 16,
        gems: ['cooldown'],
        rune: RUNES.swiftOverwhelm('Надёжная двойная контратака + изнурение + прок -5% КД.'),
        roleSummary:
          'Контратака с иммунитетом к ошеломлению и 7-й камень Огня для безостановочной прокрутки цикла.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('supreme-godfist', 'Путь Отрешения (Шаг / Касание / Венец)', 'Supreme Art (Identity Z)', 'damage', 'core', 10, 'Абсолютный приоритет №1 (10 ур.): более 50% всего ДПС SA 222!'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'high', 9, 'Главный Рок среди Обычных умений'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'damage', 'high', 9, 'Второй ДПС-навык тройки'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'damage', 'high', 8, '4-й Рок (при желании меняется на 8-й Огонь ради темпа Z)'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'cooldown', 'core', 9, 'Быстрейший набор 3 звёзд и -5% КД'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'cooldown', 'core', 9, 'Синхронизирует тройку на 14–16-сек цикл'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'cooldown', 'core', 9, 'Держит тройку готовой к концу Z-серии'),
      gem('celestial-palm', 'Длань судьбы', 'Celestial Palm', 'cooldown', 'high', 8, 'Ускоряет добор 3 звёзд'),
      gem('illusion-strike', 'Запретное святилище', 'Illusion Strike', 'cooldown', 'medium', 8, 'Частые проки -5% КД и Джар'),
      gem('shadowbreaker', 'Грозовые раскаты', 'Shadowbreaker', 'cooldown', 'medium', 8, 'Высокий аптайм руны Раш'),
      gem('bolting-crash', 'Нокаутирующий прием', 'Bolting Crash', 'cooldown', 'flex', 8, 'Быстрый откат контратаки и дополнительный генератор шэнь'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-222'],
    arkGrid: ARK_GRID_BUILDS['eo-222'],
    rotations: ROTATIONS_BY_BUILD['eo-222'],
    keyBreakpoints: [
      'С 17P Солнца перелейте Экспансию в 24–26 Сноровки / 14–16 Смертоносности и замените T2 на «Исключительный дар» 3/3 (+30%)!',
      'Минимальная Сноровка ~1515–1580 сохраняет 140% скорости бега под «Неутомимый натиск» с саппортом (+9%) и пиром (+5%)',
      'Всегда добирайте полные 3 звезды шэнь перед серией Z, чтобы Луна 17P дала +12.5% ко всем трём ударам',
      'Используйте иммунитет к контролю (Звезда 10P) и -50% DR «Несокрушимости» для танкования средних паттернов во время Z',
    ],
  },

  /* ------------------------------ 8. SA 333 ------------------------------ */
  'eo-333': {
    id: 'eo-333',
    spec: 'eo',
    core: '333',
    title: 'Путь Отрешения — 333 («Круговорот Тайцзи»)',
    tagline: 'Хардкор-потолок ДПС в SA: жёсткий 6-сек цикл «Печати Двух Начал» (-50% КД и +52.5% урона)',
    overview:
      'Самая сложная и одновременно самая сильная по потолку урона сборка «Пути Отрешения» (KR: 축기회류 / 연태극 / 음양결). Каждые 5 Обычных включают «Фокус», а удары Отрешения (Шаг и Касание) режут КД «Печати Двух Начал» на 50% и усиливают её на +35% и +52.5% (+30% крит. урона).',
    patchVersion: PATCH_VERSION,
    metrics: {
      dpsProfile: 'hybrid-burst',
      dpsProfileLabel: 'Экстремальный цикл-нюкинг (Печать + Z)',
      burstRating: 10,
      sustainRating: 10,
      difficultyRating: 10,
      timingSensitivity: 9,
      mobilityRating: 9,
      utilityRating: 9,
      recommendedFor: 'Профи-игрокам с 1800+ Сноровки, 17P Солнцем/Луной и 10-ми камнями, нацеленным на абсолютный потолок SA',
    },
    stats: {
      crit: 650,
      specialization: 70,
      swiftness: 1850,
      necklace: 'Сноровка + Смертоносность',
      earrings: 'Сноровка (x2)',
      rings: 'Сноровка (x2, линии на шанс крита / крит. урон)',
      braceletTips: [
        'Максимум Сноровки + Смертоносность (СТРОГО >= 1800+ Сноровки — без переливов как в 222!)',
        'Линии на шанс крита и критический урон для усиления «Печати Двух Начал» (+30% крит. урона от Звезды)',
      ],
      summary:
        'Строго 30 Сноровки и 10 Смертоносности в Экспансии T1 (1800–1850+ Сноровки): любая нехватка Сноровки ломает 6-секундный ритм «Печати Двух Начал» и прок 5 Обычных умений.',
    },
    engravings: SA_ENGRAVINGS,
    skills: [
      skillYinYangPalm({
        level: 14,
        shenGain: 26,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('В паре с +12% скорости Звезды 10P Печать вылетает мгновенно в 6-сек окне.'),
        damageSharePct: 30,
        roleSummary:
          'Абсолютный центр сборки SA 333: получает -50% КД от Z, до +52.5% урона от Луны, +30% крит. урона и +18% урона от Звезды!',
        coreDeltaNote:
          'Сдаётся строго после «Шага отступника» (+35%) и «Касания отступника» (+52.5%), запуская 12с «Круговорот энергии» на Z-удары!',
      }),
      skillSkysplittingFist({
        level: 14,
        shenGain: 28,
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindLeg('Быстрый набор шэнь и стаков 5 Обычных для прока «Фокуса».'),
        damageSharePct: 12,
        roleSummary: 'Второй Обычный ДПС-навык и надёжный ускоритель шкалы энергии шэнь.',
      }),
      skillMercilessPummel({
        gems: ['damage', 'cooldown'],
        rune: RUNES.galewindEpic('Ускоряет прокрутку 5 Обычных умений и набор 2-й/3-й звёзд.'),
        damageSharePct: 10,
      }),
      skillCelestialPalm({
        gems: ['cooldown'],
        rune: RUNES.quickRechargeEpic('Шанс прока Рейде сглаживает 6-сек окна в динамичных фазах.'),
        damageSharePct: 5,
      }),
      skillIllusionStrike({
        gems: ['cooldown'],
        rune: RUNES.bleedLeg('Быстрая анимация для счётчика 5 Обычных умений и прекаста в воздух.'),
        damageSharePct: 4,
      }),
      skillShadowbreaker({
        gems: ['cooldown'],
        rune: RUNES.rageLeg('Сверхбыстрый филер (10с КД) для добора 2-й звезды и прока скорости.'),
        damageSharePct: 3,
      }),
      skillFlashStep({
        shenGain: 14,
        roleSummary:
          'Партийная синергия +6%, мобильность и быстрый вклад в счётчик 5 Обычных умений.',
      }),
      skillBoltingCrash({
        shenGain: 16,
        gems: ['cooldown'],
        rune: RUNES.swiftOverwhelm('Контратака, изнурение и быстрый набор 2-й звезды с 7-м Огнём.'),
        roleSummary: 'Двойная контратака с анти-стаггером и короткий Обычный навык для ритма 333.',
      }),
      skillRuleTheWorld(),
      skillDecimationRay(),
      skillSupernovaPurgationRay(),
    ],
    gems: [
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): главный ядерный навык SA 333 (~30% ДПС)!'),
      gem('supreme-godfist', 'Путь Отрешения (Шаг / Касание / Венец)', 'Supreme Art (Identity Z)', 'damage', 'core', 10, 'Приоритет №1 (10 ур.): усилен 12с «Круговоротом энергии»'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'damage', 'high', 9, 'Вспомогательный урон в фазе 5 Обычных'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'damage', 'high', 9, 'Стабильный урон при доборе звёзд'),
      gem('yin-yang-palm', 'Печать Двух Начал', 'Yin Yang Palm', 'cooldown', 'core', 10, 'Приоритет №1 (10 ур.): критичен для 6-сек связки с -50% срезом КД!'),
      gem('skysplitting-fist', 'Взмах Богомола', 'Skysplitting Fist', 'cooldown', 'core', 9, 'Быстрый набор 1/2/3 звёзд в сжатые окна'),
      gem('merciless-pummel', 'Пламенный танец', 'Merciless Pummel', 'cooldown', 'core', 9, 'Держит темп 5 Обычных умений'),
      gem('celestial-palm', 'Длань судьбы', 'Celestial Palm', 'cooldown', 'high', 9, 'Стабильная генерация шэнь'),
      gem('illusion-strike', 'Запретное святилище', 'Illusion Strike', 'cooldown', 'high', 8, 'Короткий КД для прекаста и счётчика 5 кастов'),
      gem('shadowbreaker', 'Грозовые раскаты', 'Shadowbreaker', 'cooldown', 'high', 8, 'Самый быстрый набиватель звёзд между Печатями'),
      gem('bolting-crash', 'Нокаутирующий прием', 'Bolting Crash', 'cooldown', 'medium', 8, '7-й Огонь для идеального 6-сек ритма'),
    ],
    arkPassive: ARK_PASSIVE_TREES['eo-333'],
    arkGrid: ARK_GRID_BUILDS['eo-333'],
    rotations: ROTATIONS_BY_BUILD['eo-333'],
    keyBreakpoints: [
      'Не переходите в SA 333 без 17P Солнца + Луны, >= 1800 Сноровки и 9–10-х камней на «Печать Двух Начал»',
      'Никогда не сдавайте «Печать Двух Начал» без баффа «Шага» (+35%) или «Касания отступника» (+52.5%)',
      'На фазах неуязвимости босса кастуйте быстрые Обычные умения в воздух для набора шэнь и счётчика 5 умений',
      'В отличие от SA 222, здесь нет иммунитета к контролю во время Z-ударов — строже читайте паттерны босса',
    ],
  },
};

export const BUILD_LIST: BuildConfig[] = [
  BUILDS['rs-base'],
  BUILDS['rs-111'],
  BUILDS['rs-222'],
  BUILDS['rs-333'],
  BUILDS['eo-base'],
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
