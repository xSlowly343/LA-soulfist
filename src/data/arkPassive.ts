import type {
  ArkPassiveBranch,
  ArkPassiveTreeData,
  CoreId,
  SpecId,
} from '@/types/soulfist';

function makeRsEvolution(config: {
  critPts: number;
  swiftPts: number;
  keenSensePts: number;
  limitBreakPts: number;
  summary: string;
}): ArkPassiveBranch {
  return {
    totalPoints: 120,
    summary: config.summary,
    nodes: [
      {
        id: 'evo-specialization',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Мастерство', en: 'Specialization', kr: '특화' },
        iconKey: 'evo-specialization',
        points: 30,
        maxPoints: 30,
        effect:
          '+1500 Мастерства (+50 за очко). Максимальный вклад в урон всех Умений Силы, 3-й ступени Силы и Пробуждения.',
        highlight: true,
      },
      {
        id: 'evo-crit',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Смертоносность', en: 'Crit', kr: '치명' },
        iconKey: 'evo-crit',
        points: config.critPts,
        maxPoints: 30,
        effect: `+${config.critPts * 50} Смертоносности (+${(config.critPts * 50 * 0.03578).toFixed(1)}% базового шанса крита). Балансируется со Сноровкой по уровню камней КД.`,
        critBonusPct: Number((config.critPts * 50 * 0.03578).toFixed(2)),
      },
      ...(config.swiftPts > 0
        ? [
            {
              id: 'evo-swiftness',
              category: 'evolution' as const,
              tier: 1 as const,
              name: { ru: 'Сноровка', en: 'Swiftness', kr: '신속' },
              iconKey: 'evo-swiftness',
              points: config.swiftPts,
              maxPoints: 30,
              effect: `+${config.swiftPts * 50} Сноровки (-${(config.swiftPts * 50 * 0.02147).toFixed(1)}% КД, +${(config.swiftPts * 50 * 0.01717).toFixed(1)}% скорости атаки под Карающую длань).`,
              cdrBonusPct: Number((config.swiftPts * 50 * 0.02147).toFixed(2)),
            },
          ]
        : []),
      ...(config.keenSensePts > 0
        ? [
            {
              id: 'evo-keen-sense',
              category: 'evolution' as const,
              tier: 2 as const,
              name: { ru: 'Отточенные рефлексы', en: 'Keen Sense', kr: '예리한 감각' },
              iconKey: 'evo-keen-sense',
              points: config.keenSensePts,
              maxPoints: 2,
              effect: `Шанс критического удара +${config.keenSensePts * 4}%, экспансивный урон +${config.keenSensePts * 5}%. Помогает уверенно окупать «Моргенштерн».`,
              critBonusPct: config.keenSensePts * 4,
            },
          ]
        : []),
      {
        id: 'evo-limit-break',
        category: 'evolution',
        tier: 2,
        name: { ru: 'Исключительный дар', en: 'Limit Break', kr: '한계 돌파' },
        iconKey: 'evo-limit-break',
        points: config.limitBreakPts,
        maxPoints: 3,
        effect: `Экспансивный урон +${config.limitBreakPts * 10}%. При высокой крит-синергии в пати переливайте очки из Отточенных рефлексов сюда (до 3/3).`,
        highlight: config.limitBreakPts >= 2,
      },
      {
        id: 'evo-strike',
        category: 'evolution',
        tier: 3,
        name: { ru: 'Сокрушительный удар', en: 'Strike', kr: '일격' },
        iconKey: 'evo-strike',
        points: 2,
        maxPoints: 2,
        effect:
          'Повышает шанс критического удара и критический урон в бою. Альтернатива при высоком крите — Яростная кара (Zealous Smite).',
        highlight: true,
      },
      {
        id: 'evo-standing-striker',
        category: 'evolution',
        tier: 4,
        name: {
          ru: 'Непоколебимый боец',
          en: 'Standing Striker',
          kr: '입식 타격',
        },
        iconKey: 'evo-standing-striker',
        points: 2,
        maxPoints: 2,
        effect:
          'Накапливающийся экспансивный урон в бою — стабильный универсальный выбор для RS. При суммарном шансе крита >85% (с 2 крит-синергиями) возможна замена на «Тупой шип» (Blunt Thorn).',
        highlight: true,
      },
    ],
  };
}

function makeRsEnlightenment(variantNote: string): ArkPassiveBranch {
  return {
    totalPoints: 101,
    summary: variantNote,
    nodes: [
      {
        id: 'enl-robust-spirit',
        category: 'enlightenment',
        tier: 1,
        name: {
          ru: 'Воплощение Силы',
          en: 'Robust Spirit',
          slang: 'RS / РС',
          kr: '역천지체',
        },
        iconKey: 'enl-robust-spirit',
        points: 3,
        maxPoints: 3,
        effect:
          'Мгновенно активирует 3-ю ступень Силы с бюджетом 200 сек. Каждое Умение Силы тратит 20 сек длительности, но получает +15% бонусного урона (+5% / +10% / +15%).',
        highlight: true,
      },
      {
        id: 'enl-internal-energy',
        category: 'enlightenment',
        tier: 2,
        name: {
          ru: 'Внутренняя мощь',
          en: 'Focused Ki (Exhaustion Control)',
          kr: '운기행공',
        },
        iconKey: 'enl-internal-energy',
        points: 3,
        maxPoints: 3,
        effect:
          'Даёт +10% шанса критического удара (+3% / +6% / +10%). В фазе Усталости каждое применённое Обычное умение сокращает оставшееся время Усталости на 3.5%.',
        highlight: true,
        critBonusPct: 10,
      },
      {
        id: 'enl-hype-enhancement',
        category: 'enlightenment',
        tier: 3,
        name: {
          ru: 'Усиление Ступени Силы',
          en: 'Hype Enhancement',
          kr: '금강선공 강화',
        },
        iconKey: 'enl-hype-enhancement',
        points: 3,
        maxPoints: 3,
        effect:
          'Усиливает базовый множитель урона в 3-й ступени Силы и масштабирование от Мастерства на Умения Силы.',
        highlight: true,
      },
      {
        id: 'enl-keen-force',
        category: 'enlightenment',
        tier: 3,
        name: {
          ru: 'Острая энергия',
          en: 'Sharp Force',
          kr: '날카로운 기공',
        },
        iconKey: 'enl-keen-force',
        points: 3,
        maxPoints: 3,
        effect:
          'Сайд-узел: повышает критический урон Умений Силы и эффективность бурст-комбо в 3-й ступени Силы.',
      },
      {
        id: 'enl-limit-break',
        category: 'enlightenment',
        tier: 4,
        name: {
          ru: 'Безграничная сила',
          en: 'Limitless Power',
          kr: '한계 돌파',
        },
        iconKey: 'enl-limit-break',
        points: 3,
        maxPoints: 3,
        effect:
          'Финальный узел ветки RS: значительно увеличивает урон Умений Силы и Пробуждения «Абсолютная Сила» под 3-й ступенью Силы.',
        highlight: true,
      },
      {
        id: 'enl-recoil-control',
        category: 'enlightenment',
        tier: 4,
        name: {
          ru: 'Контроль отдачи',
          en: 'Recoil Control',
          kr: '반동 제어',
        },
        iconKey: 'enl-recoil-control',
        points: 2,
        maxPoints: 3,
        effect:
          'Вложение оставшихся очков (до капа 101 с Кармой 6 ранга): дополнительный критический урон и усиление Пробуждения.',
      },
    ],
  };
}

function makeRsLeap(useFinalStrike: boolean, summary: string): ArkPassiveBranch {
  return {
    totalPoints: 70,
    summary,
    nodes: [
      {
        id: 'leap-unleashed-power',
        category: 'leap',
        tier: 1,
        name: {
          ru: 'Несравненная сила',
          en: 'Unleashed Power',
          kr: '풀려난 힘',
        },
        iconKey: 'leap-unleashed-power',
        points: 5,
        maxPoints: 5,
        effect:
          'Урон Архиумения «Спирали Силы» (T) +15% (+3% за уровень, 4 очка за уровень).',
        highlight: true,
      },
      {
        id: 'leap-instant-spell',
        category: 'leap',
        tier: 1,
        name: {
          ru: 'Стремительное восстановление',
          en: 'Instant Spell',
          kr: '즉각적인 주문',
        },
        iconKey: 'leap-instant-spell',
        points: 5,
        maxPoints: 5,
        effect:
          'Перезарядка Архиумения «Спирали Силы» -10% (-2% за уровень) для синхронизации с окном 3-й ступени Силы.',
        cdrBonusPct: 10,
      },
      useFinalStrike
        ? {
            id: 'leap-final-strike',
            category: 'leap',
            tier: 2,
            name: {
              ru: 'Финальный удар',
              en: 'Final Strike',
              kr: '최후의 일격',
            },
            iconKey: 'leap-final-strike',
            points: 3,
            maxPoints: 3,
            effect:
              'Обязательный узел T2 для RS 333: максимизирует взрывной урон «Спиралей Силы». Заменяет «Адаптацию ступени», так как ядро «Упоение мощью» (14P) решает нехватку ки заливом +500 ед.',
            highlight: true,
          }
        : {
            id: 'leap-level-adaptation',
            category: 'leap',
            tier: 2,
            name: {
              ru: 'Адаптация ступени',
              en: 'Level Adaptation',
              kr: '단계 적응',
            },
            iconKey: 'leap-level-adaptation',
            points: 3,
            maxPoints: 3,
            effect:
              'Основной узел T2 для RS Base, 111 и 222: усиливает Архиумение «Спирали Силы» в зависимости от активной 3-й ступени Силы и стабилизирует расход энергии ки.',
            highlight: true,
          },
      {
        id: 'leap-transcendent-power',
        category: 'leap',
        tier: 1,
        name: {
          ru: 'Запредельная мощь',
          en: 'Transcendent Power',
          kr: '초월적인 힘',
        },
        iconKey: 'leap-transcendent-power',
        points: 3,
        maxPoints: 5,
        effect:
          'Увеличивает урон Архипробуждения «Творец звезд» (Alt+V) за счёт свободных очков Кармы Прогресса.',
      },
    ],
  };
}

function makeSaEvolution(config: {
  swiftPts: number;
  critPts: number;
  keenSensePts: number;
  limitBreakPts: number;
  summary: string;
}): ArkPassiveBranch {
  return {
    totalPoints: 120,
    summary: config.summary,
    nodes: [
      {
        id: 'evo-swiftness',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Сноровка', en: 'Swiftness', kr: '신속' },
        iconKey: 'evo-swiftness',
        points: config.swiftPts,
        maxPoints: 30,
        effect: `+${config.swiftPts * 50} Сноровки (-${(config.swiftPts * 50 * 0.02147).toFixed(1)}% КД, +${(config.swiftPts * 50 * 0.01717).toFixed(1)}% скорости атаки и бега). Закрывает 140% скорости под «Неутомимый натиск».`,
        highlight: true,
        cdrBonusPct: Number((config.swiftPts * 50 * 0.02147).toFixed(2)),
      },
      {
        id: 'evo-crit',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Смертоносность', en: 'Crit', kr: '치명' },
        iconKey: 'evo-crit',
        points: config.critPts,
        maxPoints: 30,
        effect: `+${config.critPts * 50} Смертоносности (+${(config.critPts * 50 * 0.03578).toFixed(1)}% базового шанса крита).`,
        critBonusPct: Number((config.critPts * 50 * 0.03578).toFixed(2)),
      },
      ...(config.keenSensePts > 0
        ? [
            {
              id: 'evo-keen-sense',
              category: 'evolution' as const,
              tier: 2 as const,
              name: { ru: 'Отточенные рефлексы', en: 'Keen Sense', kr: '예리한 감각' },
              iconKey: 'evo-keen-sense',
              points: config.keenSensePts,
              maxPoints: 2,
              effect: `Шанс крита +${config.keenSensePts * 4}%, экспансивный урон +${config.keenSensePts * 5}%. Компенсирует невысокую Смертоносность при максимальной Сноровке.`,
              critBonusPct: config.keenSensePts * 4,
            },
          ]
        : []),
      {
        id: 'evo-limit-break',
        category: 'evolution',
        tier: 2,
        name: { ru: 'Исключительный дар', en: 'Limit Break', kr: '한계 돌파' },
        iconKey: 'evo-limit-break',
        points: config.limitBreakPts,
        maxPoints: 3,
        effect: `Экспансивный урон +${config.limitBreakPts * 10}%. В SA 222 берётся на полные 3/3 (+30%!) за счёт перелива Сноровки в Смертоносность.`,
        highlight: config.limitBreakPts === 3,
      },
      {
        id: 'evo-strike',
        category: 'evolution',
        tier: 3,
        name: { ru: 'Сокрушительный удар', en: 'Strike', kr: '일격' },
        iconKey: 'evo-strike',
        points: 2,
        maxPoints: 2,
        effect:
          'Усиливает критический потенциал Обычных умений и ударов Пути Отрешения.',
        highlight: true,
      },
      {
        id: 'evo-supersonic-breakthrough',
        category: 'evolution',
        tier: 4,
        name: {
          ru: 'Ураганная скорость',
          en: 'Supersonic Breakthrough',
          kr: '음속 돌파',
        },
        iconKey: 'evo-supersonic-breakthrough',
        points: 2,
        maxPoints: 2,
        effect:
          'Конвертирует бонусную скорость атаки и передвижения в экспансивный урон (до +24% при оверкапе обеих скоростей). Главный узел T4 для «Пути Отрешения»; при игре с Карающей дланью ниже капа в SA 222 возможна замена на «Непоколебимого бойца».',
        highlight: true,
      },
    ],
  };
}

function makeSaEnlightenment(variantNote: string): ArkPassiveBranch {
  return {
    totalPoints: 101,
    summary: variantNote,
    nodes: [
      {
        id: 'enl-supreme-art',
        category: 'enlightenment',
        tier: 1,
        name: {
          ru: 'Путь Отрешения',
          en: 'Supreme Art',
          slang: 'SA / ex-Медитация',
          kr: '무상신공',
        },
        iconKey: 'enl-supreme-art',
        points: 3,
        maxPoints: 3,
        effect:
          'Отключает Ступени Силы и расход ки. Обычные умения получают +25% / +37% / +50% урона и генерируют энергию шэнь (450% от базового восстановления ки) для 3 звёзд Отрешения.',
        highlight: true,
      },
      {
        id: 'enl-supreme-esoterica',
        category: 'enlightenment',
        tier: 2,
        name: {
          ru: 'Мастерство Отрешения',
          en: 'Supreme Art Mastery',
          kr: '무상진결',
        },
        iconKey: 'enl-supreme-esoterica',
        points: 3,
        maxPoints: 3,
        effect:
          'Повышает шанс критического удара на +10% и сокращает перезарядку Обычных умений при применении ударов «Пути Отрешения».',
        highlight: true,
        critBonusPct: 10,
      },
      {
        id: 'enl-primordial-energy',
        category: 'enlightenment',
        tier: 3,
        name: {
          ru: 'Первозданная энергия',
          en: 'Primordial Ki',
          kr: '혼원진기',
        },
        iconKey: 'enl-primordial-energy',
        points: 3,
        maxPoints: 3,
        effect:
          'Ускоряет набор энергии шэнь с Обычных умений и усиливает базовый урон Обычных умений. Критически важен для 6-секундных циклов SA 333.',
        highlight: true,
      },
      {
        id: 'enl-blooming-convergence',
        category: 'enlightenment',
        tier: 3,
        name: {
          ru: 'Несокрушимость Отрешения',
          en: 'Diamond Tough',
          kr: '삼화취정',
        },
        iconKey: 'enl-blooming-convergence',
        points: 3,
        maxPoints: 3,
        effect:
          'Во время применения Шага, Касания и Венца отступника активирует «Несокрушимость» (-50% получаемого урона) и усиливает удары Отрешения.',
      },
      {
        id: 'enl-quintuple-equilibrium',
        category: 'enlightenment',
        tier: 4,
        name: {
          ru: 'Возврат пяти начал',
          en: 'Five Qi Return',
          kr: '오기조원',
        },
        iconKey: 'enl-quintuple-equilibrium',
        points: 3,
        maxPoints: 3,
        effect:
          'Усиливает урон «Шага отступника» (+10%), «Касания отступника» (+15%) и «Венца отступника» (+20%), ускоряя переход в Z сразу после Обычных умений.',
        highlight: true,
      },
      {
        id: 'enl-core-mastery',
        category: 'enlightenment',
        tier: 4,
        name: {
          ru: 'Мастерство даньтяня',
          en: 'Dantian Mastery',
          kr: '단전대성',
        },
        iconKey: 'enl-core-mastery',
        points: 2,
        maxPoints: 3,
        effect:
          'Сайд-узел за очки Кармы Становления (до 101 очка): дополнительное масштабирование урона ударов Отрешения и связок.',
      },
    ],
  };
}

function makeSaLeap(summary: string): ArkPassiveBranch {
  return {
    totalPoints: 70,
    summary,
    nodes: [
      {
        id: 'leap-unleashed-power',
        category: 'leap',
        tier: 1,
        name: {
          ru: 'Несравненная сила',
          en: 'Unleashed Power',
          kr: '풀려난 힘',
        },
        iconKey: 'leap-unleashed-power',
        points: 5,
        maxPoints: 5,
        effect:
          'Урон Архиумения «Властная поступь» (T) +15% (+3% за уровень).',
        highlight: true,
      },
      {
        id: 'leap-instant-spell',
        category: 'leap',
        tier: 1,
        name: {
          ru: 'Стремительное восстановление',
          en: 'Instant Spell',
          kr: '즉각적인 주문',
        },
        iconKey: 'leap-instant-spell',
        points: 4,
        maxPoints: 5,
        effect:
          'Перезарядка «Властной поступи» -8% (-2% за уровень) для чёткой синхронизации 1 цикл = 1 Т-скилл.',
        cdrBonusPct: 8,
      },
      {
        id: 'leap-sky-walk',
        category: 'leap',
        tier: 2,
        name: {
          ru: 'Поступь пустоты',
          en: 'Sky Walk',
          kr: '허공답보',
        },
        iconKey: 'leap-sky-walk',
        points: 3,
        maxPoints: 3,
        effect:
          'Ключевой узел T2 для «Властной поступи» в «Пути Отрешения»: ускоряет анимацию, усиливает урон и стабилизирует ритм 1 цикл = 1 Архиумение.',
        highlight: true,
      },
      {
        id: 'leap-transcendent-power',
        category: 'leap',
        tier: 1,
        name: {
          ru: 'Запредельная мощь',
          en: 'Transcendent Power',
          kr: '초월적인 힘',
        },
        iconKey: 'leap-transcendent-power',
        points: 4,
        maxPoints: 5,
        effect:
          'Усиливает Архипробуждение «Сметающие потоки» (Alt+V) за счёт свободных очков Прогресса.',
      },
    ],
  };
}

export const ARK_PASSIVE_TREES: Record<`${SpecId}-${CoreId}`, ArkPassiveTreeData> = {
  'rs-base': {
    evolution: makeRsEvolution({
      critPts: 7,
      swiftPts: 3,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Базовая Экспансия RS (120 оч.): максимум Мастерства (30), баланс Смертоносности (7) и Сноровки (3) под 8–9-е камни КД. С 10-ми камнями КД переводите Сноровку в Смертоносность (10/0).',
    }),
    enlightenment: makeRsEnlightenment(
      'Полная ветка «Воплощение Силы» (101 оч.): 200-секундный бюджет 3-й ступени Силы, +10% крита и -3.5% Усталости за каждое Обычное умение.',
    ),
    leap: makeRsLeap(
      false,
      'Стандартный Прогресс RS (70 оч.): урон и КД «Спиралей Силы» через «Адаптацию ступени» 3/3.',
    ),
  },
  'rs-111': {
    evolution: makeRsEvolution({
      critPts: 7,
      swiftPts: 3,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия RS 111 (120 оч.): приоритет шанса крита (чтобы «Абсолютная Сила» стабильно критовала) с сохранением 2–4 оч. в Сноровке, так как ядра 111 не дают среза КД обычных навыков.',
    }),
    enlightenment: makeRsEnlightenment(
      'Становление RS 111 (101 оч.): полная ветка «Воплощение Силы» с максимальным приоритетом узлов усиления 3-й ступени Силы и Пробуждения «Абсолютная Сила».',
    ),
    leap: makeRsLeap(
      false,
      'Прогресс RS 111 (70 оч.): «Адаптация ступени» 3/3 на «Спирали Силы» и вложение остатка очков в «Запредельную мощь» для Архипробуждения «Творец звезд».',
    ),
  },
  'rs-222': {
    evolution: makeRsEvolution({
      critPts: 8,
      swiftPts: 2,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия RS 222 (120 оч.): 30 Мастерства + 8 Смертоносности + 2 Сноровки под 9-е камни КД (6/4 при 8-х, 10/0 при 10-х). Ядро «Излучение ки» дополнительно режет КД трёх лучей на 0.5 сек.',
    }),
    enlightenment: makeRsEnlightenment(
      'Становление RS 222 (101 оч.): полная ветка «Воплощение Силы» — идеальная синергия с 3-цикловым ритмом Сметающей волны, Нити смерти и Кармической бури.',
    ),
    leap: makeRsLeap(
      false,
      'Прогресс RS 222 (70 оч.): «Несравненная сила» 5/5, «Стремительное восстановление» 5/5 и «Адаптация ступени» 3/3 для ровного встраивания Т-скилла в окно Силы.',
    ),
  },
  'rs-333': {
    evolution: makeRsEvolution({
      critPts: 9,
      swiftPts: 1,
      keenSensePts: 1,
      limitBreakPts: 2,
      summary:
        'Экспансия RS 333 (120 оч.): минимальная потребность в Сноровке (0–2 оч.) благодаря срезу -1.5 сек КД Алой хризантемы и -0.4 сек Мерцающего шага. Максимум вложений в Смертоносность и «Исключительный дар».',
    }),
    enlightenment: makeRsEnlightenment(
      'Становление RS 333 (101 оч.): полная ветка «Воплощение Силы» с максимальным упором на критический урон Умений Силы для связки «Алая хризантема» и «Тройная вспышка».',
    ),
    leap: makeRsLeap(
      true,
      'Прогресс RS 333 (70 оч.): ключевое отличие от 111/222 — замена «Адаптации ступени» на «Финальный удар» (Final Strike) 3/3 благодаря профициту +500 ки от ядра «Упоение мощью».',
    ),
  },
  'eo-base': {
    evolution: makeSaEvolution({
      swiftPts: 30,
      critPts: 10,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Базовая Экспансия SA (120 оч.): максимальная Сноровка (30) и Смертоносность (10) для высокого APM, капа «Неутомимого натиска» и оверкапа «Ураганной скорости» (+24%).',
    }),
    enlightenment: makeSaEnlightenment(
      'Полная ветка «Путь Отрешения» (101 оч.): отключение Хайпа и расхода ки, +50% урона Обычных умений, набор энергии шэнь и три последовательных удара Z с защитой «Несокрушимость».',
    ),
    leap: makeSaLeap(
      'Прогресс SA Base (70 оч.): «Несравненная сила» 5/5, «Стремительное восстановление» 4/5 и «Поступь пустоты» 3/3 на «Властную поступь».',
    ),
  },
  'eo-111': {
    evolution: makeSaEvolution({
      swiftPts: 30,
      critPts: 10,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия SA 111 (120 оч.): Сноровка 30 / Смертоносность 10, «Отточенные рефлексы» 2/2 и «Ураганная скорость» 2/2 для компенсации медленного набора энергии шэнь в 111.',
    }),
    enlightenment: makeSaEnlightenment(
      'Становление SA 111 (101 оч.): полная ветка «Путь Отрешения» с акцентом на «Первозданную энергию» ради ускорения заполнения шкалы шэнь.',
    ),
    leap: makeSaLeap(
      'Прогресс SA 111 (70 оч.): «Поступь пустоты» 3/3 обеспечивает стабильное применение «Властной поступи» на каждом цикле.',
    ),
  },
  'eo-222': {
    evolution: makeSaEvolution({
      swiftPts: 25,
      critPts: 15,
      keenSensePts: 0,
      limitBreakPts: 3,
      summary:
        'Оптимизированная Экспансия SA 222 (120 оч.): благодаря срезу -5% КД Обычных умений от Солнца 17P, 4–6 очков Сноровки переливаются в Смертоносность (25/15), а T2 переводится в «Исключительный дар» 3/3 (+30% экспансивного урона)!',
    }),
    enlightenment: makeSaEnlightenment(
      'Становление SA 222 (101 оч.): максимальное усиление всех трёх ударов Отрешения (Шаг, Касание, Венец отступника), формирующих более 50% общего ДПС сборки.',
    ),
    leap: makeSaLeap(
      'Прогресс SA 222 (70 оч.): «Поступь пустоты» 3/3 идеально синхронизирует «Властную поступь» с каждым 14–18-секундным циклом 3 звёзд Отрешения.',
    ),
  },
  'eo-333': {
    evolution: makeSaEvolution({
      swiftPts: 30,
      critPts: 10,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия SA 333 (120 оч.): строго Сноровка 30 / Смертоносность 10 без переливов — 1800+ Сноровки критически необходимы для удержания жёсткого 6-секундного ритма «Печати Двух Начал» и Z.',
    }),
    enlightenment: makeSaEnlightenment(
      'Становление SA 333 (101 оч.): полная ветка «Путь Отрешения» с максимальным приоритетом узла «Первозданная энергия» для своевременного набора 1, 2 и 3 звёзд в 6-секундных окнах.',
    ),
    leap: makeSaLeap(
      'Прогресс SA 333 (70 оч.): «Поступь пустоты» 3/3 позволяет быстро вплетать «Властную поступь» между окнами 2 и 3 звёзд без срыва 6-секундного цикла.',
    ),
  },
};

export function getArkPassiveTree(spec: SpecId, core: CoreId): ArkPassiveTreeData {
  return ARK_PASSIVE_TREES[`${spec}-${core}`];
}
