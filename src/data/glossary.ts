import type { GlossaryEntry } from '@/types/soulfist';

export const GLOSSARY: GlossaryEntry[] = [
  /* ------------------------------ Specs ------------------------------ */
  {
    id: 'gl-robust-spirit',
    category: 'spec',
    name: {
      ru: 'Воплощение Силы',
      en: 'Robust Spirit',
      slang: 'RS / РС / Хайп-ветка',
      kr: '역천지체',
    },
    iconKey: 'robust-spirit',
    description:
      'Специализация №1 (Codex ID 257). Бурст через Мастерство и мгновенный вход в 3-ю ступень Силы с динамическим бюджетом 200 сек.',
  },
  {
    id: 'gl-supreme-art',
    category: 'spec',
    name: {
      ru: 'Путь Отрешения',
      en: 'Supreme Art (ex-Energy Overflow)',
      slang: 'SA / ex-Медитация / EO',
      kr: '무상신공',
    },
    iconKey: 'supreme-art',
    description:
      'Специализация №2, полностью заменившая прежнюю «Медитацию» (Energy Overflow) в обновлении «Повелитель времени» от 16.09.2026. Отключает Хайп и ки, копит энергию шэнь для 3 ударов Z.',
  },

  /* ------------------------------ Mechanics ------------------------------ */
  {
    id: 'gl-hype-3',
    category: 'mechanic',
    name: {
      ru: '3-я ступень Силы',
      en: 'Hype Stage 3',
      slang: 'Хайп 3 / Зетка',
      kr: '금강선공 3단계',
    },
    iconKey: 'hype-3',
    description:
      'Главное боевое состояние RS: бюджет 200 сек, +60% базового урона, +15% скорости атаки, -20% КД, +300% регена ки. Каждое Умение Силы тратит 20 сек бюджета за +15% бонусного урона.',
  },
  {
    id: 'gl-exhaustion',
    category: 'mechanic',
    name: {
      ru: 'Усталость',
      en: 'Exhaustion / Recovery',
      slang: 'Откат хайпа / Истощение',
      kr: '운기조식',
    },
    iconKey: 'end-hype',
    description:
      'Период восстановления после завершения или ручной отмены (X) 3-й ступени Силы. Длится 50 сек базово и сокращается на 3.5% за каждый каст Обычного умения.',
  },
  {
    id: 'gl-shen-energy',
    category: 'mechanic',
    name: {
      ru: 'Энергия шэнь (Шкала Отрешения)',
      en: 'Inner Force / True Energy (Shen)',
      slang: 'Шэнь / Звёзды Отрешения',
      kr: '진기',
    },
    iconKey: 'supreme-godfist',
    description:
      'Классовый ресурс ветки «Путь Отрешения» (1, 2 и 3 звезды). Копится от базовой генерации Обычных умений (450%); руна «Эйге» не работает, зато касты в воздух шкалу заряжают.',
  },
  {
    id: 'gl-diamond-tough',
    category: 'mechanic',
    name: {
      ru: 'Несокрушимость',
      en: 'Diamond Tough',
      slang: '-50% DR на Z-ударах',
      kr: '삼화취정',
    },
    iconKey: 'enl-blooming-convergence',
    description:
      'Защитный статус во время Шага, Касания и Венца отступника в «Пути Отрешения»: снижает входящий урон на 50%. В SA 222 (Звезда 10P) дополняется иммунитетом к контролю.',
  },
  {
    id: 'gl-destiny',
    category: 'mechanic',
    name: {
      ru: 'Предназначение',
      en: 'Destiny',
      slang: 'Прок ядра / 14P эффект',
      kr: '운명',
    },
    iconKey: 'order-moon-core',
    description:
      'Ключевая синергия Созвездий А.Р.К.: Луна Порядка (14P) задаёт условие активации «Предназначения», а Солнце Порядка (14P/17P) выдаёт мощный билд-образующий бафф.',
  },

  /* ------------------------------ Skills ------------------------------ */
  {
    id: 'gl-heavenly-spiral-palm',
    category: 'skill',
    name: {
      ru: 'Кармическая буря',
      en: 'Heavenly Spiral Palm',
      slang: 'Буря / Замена Мантры',
      kr: '천류나선장',
    },
    iconKey: 'heavenly-spiral-palm',
    description:
      'Умение Силы (Codex 24360), добавленное 16.09.2026 вместо удалённой «Мантры спасения/воздаяния». Главный burst-навык RS Base и RS 222.',
  },
  {
    id: 'gl-energy-blast',
    category: 'skill',
    name: {
      ru: 'Сметающая волна',
      en: 'Energy Blast',
      slang: 'Луч / Камехамеха',
      kr: '섬열파',
    },
    iconKey: 'energy-blast',
    description:
      'Потоковое Умение Силы (Codex 24040) с высоким изнурением и разрушением. В RS 222 получает +12% урона с триподом «Высвобождение ки».',
  },
  {
    id: 'gl-tempest-blast',
    category: 'skill',
    name: {
      ru: 'Нить смерти',
      en: 'Tempest Blast',
      slang: 'Нить / Темпест',
      kr: '풍뢰일광포',
    },
    iconKey: 'tempest-blast',
    description:
      'Дальний burst-выстрел Умения Силы (Codex 24190) с высоким изнурением; один из трёх приоритетных навыков RS 222.',
  },
  {
    id: 'gl-force-orb',
    category: 'skill',
    name: {
      ru: 'Алая хризантема',
      en: 'Force Orb',
      slang: 'Хризантема / Орб',
      kr: '기공장',
    },
    iconKey: 'force-orb',
    description:
      'Снаряд Умения Силы (Codex 24230) с коротким КД 12 сек; главный источник урона RS 333 с -1.5 сек КД от «Предназначения».',
  },
  {
    id: 'gl-energy-bullet',
    category: 'skill',
    name: {
      ru: 'Тройная вспышка',
      en: 'Energy Bullet',
      slang: 'Вспышка / Пули',
      kr: '무공탄',
    },
    iconKey: 'energy-bullet',
    description:
      'Быстрое Умение Силы (Codex 24090). В RS 333 с триподом «Транс» получает 2 заряда, анти-стаггер, +3с Хайпа и -0.4с КД Мерцающего шага за хит.',
  },
  {
    id: 'gl-flash-step',
    category: 'skill',
    name: {
      ru: 'Мерцающий шаг',
      en: 'Flash Step',
      slang: 'Дэш / Синергия +6%',
      kr: '순보',
    },
    iconKey: 'flash-step',
    description:
      'Обязательное Обычное умение обоих спеков (Codex 24240): 3 рывка и партийная синергия +6% урона (трипод «Мантра помощи»).',
  },
  {
    id: 'gl-bolting-crash',
    category: 'skill',
    name: {
      ru: 'Нокаутирующий прием',
      en: 'Bolting Crash',
      slang: 'Контра',
      kr: '회선격추',
    },
    iconKey: 'bolting-crash',
    description:
      'Лучшая контратака Ки-мастера (Codex 24220): оба удара контратакуют, встроенный иммунитет к ошеломлению.',
  },
  {
    id: 'gl-skysplitting-fist',
    category: 'skill',
    name: {
      ru: 'Взмах Богомола',
      en: 'Skysplitting Fist',
      slang: 'Богомол',
      kr: '단천벽력수',
    },
    iconKey: 'skysplitting-fist',
    description:
      'Тяжёлое Обычное умение (Codex 24350): главный генератор шэнь в SA и генератор ки / резатель Усталости в RS.',
  },
  {
    id: 'gl-yin-yang-palm',
    category: 'skill',
    name: {
      ru: 'Печать Двух Начал',
      en: 'Yin Yang Palm',
      slang: 'Печать / Инь-Ян',
      kr: '음양신장',
    },
    iconKey: 'yin-yang-palm',
    description:
      'Ключевое Обычное умение (Codex 24340), заменившее Бушующую энергию. Главный ядерный навык SA 333 (-50% КД от Z и до +52.5% урона).',
  },
  {
    id: 'gl-supreme-z-combo',
    category: 'skill',
    name: {
      ru: 'Шаг / Касание / Венец отступника',
      en: 'Supreme Technique / Palm / Godfist',
      slang: 'Z-комбо Отрешения (1 / 2 / 3 звезды)',
      kr: '무상신각 / 무상신장 / 무상신권',
    },
    iconKey: 'supreme-godfist',
    description:
      'Три последовательных классовых удара ветки «Путь Отрешения» на клавише Z. Все три одновременно усиливаются одним Самоцветом неумолимого рока.',
  },
  {
    id: 'gl-world-decimation',
    category: 'skill',
    name: {
      ru: 'Абсолютная Сила / Творец звезд',
      en: 'World Decimation / Falling Sun',
      slang: 'Бомба / Гипербомба (V / Alt+V)',
      kr: '천하섬멸옥 / 낙일멸천옥',
    },
    iconKey: 'world-decimation',
    description:
      'Пробуждение №1 и Архипробуждение №1 для RS (Codex 24050 / 24300). В RS 111 получают +5 зарядов и -30% КД.',
  },
  {
    id: 'gl-decimation-ray',
    category: 'skill',
    name: {
      ru: 'Призрак Силы / Сметающие потоки',
      en: 'Decimation Ray / Supernova Purgation Ray',
      slang: 'Луч / Гиперлуч SA (V / Alt+V)',
      kr: '극상마섬광',
    },
    iconKey: 'decimation-ray',
    description:
      'Пробуждение №2 и Архипробуждение №2 для «Пути Отрешения» (Codex 24270 / 24310): быстрый луч для разгона и бурст-окон.',
  },
  {
    id: 'gl-hyper-skills',
    category: 'skill',
    name: {
      ru: 'Спирали Силы / Властная поступь',
      en: 'Sky Slash / Rule the World',
      slang: 'Архиумения (Т-скиллы RS и SA)',
      kr: '천공참 / 천하군림보',
    },
    iconKey: 'sky-slash',
    description:
      'Два Архиумения клавиши T: «Спирали Силы» (Умение Силы для RS, Codex 24330) и «Властная поступь» (Обычное умение для SA, Codex 24320).',
  },

  /* ------------------------------ Engravings ------------------------------ */
  {
    id: 'gl-grudge',
    category: 'engraving',
    name: { ru: 'Титаноборец', en: 'Grudge', slang: 'Титан / Градж', kr: '원한' },
    iconKey: 'grudge',
    description: 'Обязательная гравировка Т4 №1 (+20% до +21% урона по боссам, +20% входящего урона).',
  },
  {
    id: 'gl-kbw',
    category: 'engraving',
    name: { ru: 'Моргенштерн', en: 'Keen Blunt Weapon', slang: 'Морген / КБВ', kr: '예리한 둔기' },
    iconKey: 'keen-blunt-weapon',
    description: 'Крупный множитель критического урона; оптимален при >= 70–75% шанса крита.',
  },
  {
    id: 'gl-adrenaline',
    category: 'engraving',
    name: { ru: 'Адреналин', en: 'Adrenaline', slang: 'Адрен', kr: '아드레날린' },
    iconKey: 'adrenaline',
    description: 'Сила атаки + 14–20% шанса крита на 6 стаках. Приоритет №1 для Реликтовых книг Т4.',
  },
  {
    id: 'gl-cursed-doll',
    category: 'engraving',
    name: { ru: 'Голем', en: 'Cursed Doll', slang: 'Голем / Кукла', kr: '저주받은 인형' },
    iconKey: 'cursed-doll',
    description: 'Чистая сила атаки (-25% входящего исцеления); BiS в RS и комфортная альтернатива в SA 222.',
  },
  {
    id: 'gl-mass-increase',
    category: 'engraving',
    name: { ru: 'Карающая длань', en: 'Mass Increase', slang: 'Карающая / Масса', kr: '질량 증가' },
    iconKey: 'mass-increase',
    description: 'Максимальный прирост силы атаки за счёт -10% скорости атаки (перекрывается Хайпом 3 в RS или Сноровкой в SA).',
  },
  {
    id: 'gl-raid-captain',
    category: 'engraving',
    name: { ru: 'Неутомимый натиск', en: 'Raid Captain', slang: 'Натиск / РК', kr: '돌격 대장' },
    iconKey: 'raid-captain',
    description: 'BiS гравировка «Пути Отрешения»: полный бонус урона достигается на 140% скорости передвижения.',
  },
  {
    id: 'gl-stabilized-status',
    category: 'engraving',
    name: { ru: 'Бравада', en: 'Stabilized Status', slang: 'Стаб', kr: '안정된 상태' },
    iconKey: 'stabilized-status',
    description: 'Комфортная альтернатива Голему (Codex 111) при удержании ХП >65% (не путать с «Несокрушимым бойцом» ID 123!).',
  },

  /* ------------------------------ Runes ------------------------------ */
  {
    id: 'gl-galewind',
    category: 'rune',
    name: { ru: 'Агель', en: 'Galewind', slang: 'Руна скорости каста' },
    iconKey: 'galewind',
    description: 'Легендарная: +14% скорости применения умения (Эпик +12%). Главная руна на все основные ДПС-навыки.',
  },
  {
    id: 'gl-quick-recharge',
    category: 'rune',
    name: { ru: 'Рейде', en: 'Quick Recharge', slang: 'Руна КД' },
    iconKey: 'quick-recharge',
    description: 'Шанс сократить перезарядку всех умений на 16% (Лег.). Ставится на Мерцающий шаг (3 рывка = 3 шанса прока!).',
  },
  {
    id: 'gl-swift-overwhelm',
    category: 'rune',
    name: { ru: 'Ульд', en: 'Swift Overwhelm (T4)', slang: 'Гибрид скорость + изнурение' },
    iconKey: 'swift-overwhelm',
    description: 'Гибридная руна Т4 (+8% скорости применения и +16% изнурения) — идеальна на Нокаутирующий прием.',
  },
  {
    id: 'gl-rage',
    category: 'rune',
    name: { ru: 'Раш', en: 'Rage', slang: 'Руна скорости АС/МС' },
    iconKey: 'rage',
    description: 'Шанс получить +16% скорости атаки и передвижения на 6 сек; помогает закрывать «Ураганную скорость» с Карающей дланью.',
  },
  {
    id: 'gl-wealth',
    category: 'rune',
    name: { ru: 'Эйге', en: 'Wealth', slang: 'Руна ресурса (не работает в SA!)' },
    iconKey: 'wealth',
    description: 'Повышает набор классового ресурса (+40% Лег.), НО в «Пути Отрешения» энергия шэнь не масштабируется от Эйге (0% пользы!).',
  },

  /* ------------------------------ Ark Passive & Gems ------------------------------ */
  {
    id: 'gl-ark-passive',
    category: 'ark-passive',
    name: {
      ru: 'Система А.Р.К. (Экспансия / Становление / Прогресс)',
      en: 'Ark Passive (Evolution / Enlightenment / Leap)',
      slang: 'Арк-пассив (120 / 101 / 70)',
      kr: '아크 패시브 (진화 / 깨달음 / 도약)',
    },
    iconKey: 'enl-robust-spirit',
    description:
      'Три ветки прогрессии Т4 с капами 120 очков Экспансии, 101 очка Становления и 70 очков Прогресса (с учётом Кармы 6 ранга).',
  },
  {
    id: 'gl-supersonic',
    category: 'ark-passive',
    name: {
      ru: 'Ураганная скорость',
      en: 'Supersonic Breakthrough',
      slang: 'Сверхзвуковой прорыв (T4 SA)',
      kr: '음속 돌파',
    },
    iconKey: 'evo-supersonic-breakthrough',
    description:
      'Ключевой узел Экспансии T4 для SA: конвертирует избыток скорости атаки и бега до +24% экспансивного урона.',
  },
  {
    id: 'gl-t4-gems',
    category: 'ark-passive',
    name: {
      ru: 'Самоцвет неумолимого рока / предвечного огня',
      en: 'Doomfire Gem (DMG) / Crimson Flame Gem (CD)',
      slang: 'Т4 Рок (урон) и Огонь (КД)',
      kr: '겁화의 보석 / 작열의 보석',
    },
    iconKey: 't4-dmg-10',
    description:
      'Самоцветы 4-го ранга: на 10 ур. Рок даёт +44% урона (и +1.2% базовой силы атаки), Огонь даёт -24% КД.',
  },

  /* ------------------------------ Ark Grid ------------------------------ */
  {
    id: 'gl-ark-grid',
    category: 'ark-grid',
    name: {
      ru: 'Созвездия А.Р.К. (Ядра Порядка, Ядра Хаоса, Руниты)',
      en: 'Ark Grid (Order Cores, Chaos Cores, Astrogems)',
      slang: 'Арк-грид / Сетка 111 / 222 / 333',
      kr: '아크 그리드 (질서 / 혼돈 코어, 젬)',
    },
    iconKey: 'order-sun-core',
    description:
      'Эндгейм-система с 1700 ГС (рейды Казероса Акт IV и Финал). Руниты активируют пороги 10P, 14P («Предназначение»), 17P и 18–20P.',
  },
  {
    id: 'gl-chaos-bis',
    category: 'ark-grid',
    name: {
      ru: 'Решительный натиск / Пламя гордыни / Чистая мощь',
      en: 'Chaos BiS Cores (Sun / Moon / Star)',
      slang: 'BiS Ядра Хаоса',
      kr: '현란한 공격 / 불타는 일격 / 공격',
    },
    iconKey: 'chaos-sun-core',
    description:
      'Универсальный BiS-набор Ядер Хаоса для всех шести ядерных сборок RS и SA: крит-урон, поджог по боссам и чистая сила атаки.',
  },

  /* ------------------------------ Stats ------------------------------ */
  {
    id: 'gl-specialization',
    category: 'stat',
    name: { ru: 'Мастерство', en: 'Specialization', slang: 'Маста / Спец', kr: '특화' },
    iconKey: 'evo-specialization',
    description:
      'Главный стат RS: после реворка 16.09.2026 напрямую усиливает урон всех Умений Силы, 3-й ступени Силы и Пробуждения (больше не режет Усталость).',
  },
  {
    id: 'gl-swiftness',
    category: 'stat',
    name: { ru: 'Сноровка', en: 'Swiftness', slang: 'Свифт', kr: '신속' },
    iconKey: 'evo-swiftness',
    description:
      'Главный стат SA: -0.02147% КД и +0.01717% скорости атаки/бега за 1 ед. (1515 Сноровки с пиром и саппортом = кап 140% скорости бега).',
  },
  {
    id: 'gl-crit',
    category: 'stat',
    name: { ru: 'Смертоносность', en: 'Crit', slang: 'Крит / Смерт', kr: '치명' },
    iconKey: 'evo-crit',
    description:
      'Повышает шанс критического удара (+0.03578% за 1 ед.); вторичный стат RS и SA (особенно важен в RS 111 и SA 222).',
  },
];
