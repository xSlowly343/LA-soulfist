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
    totalPoints: 140,
    summary: config.summary,
    nodes: [
      {
        id: 'evo-specialization',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Мастерство' },
        iconKey: 'evo-specialization',
        points: 30,
        maxPoints: 30,
        effect:
          '+1 500 Мастерства (+50 за очко). Максимальный прирост урона Умений Силы, 3-й ступени Силы, Пробуждения и прямое сокращение длительности Усталости.',
        highlight: true,
      },
      {
        id: 'evo-crit',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Смертоносность' },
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
              name: { ru: 'Сноровка' },
              iconKey: 'evo-swiftness',
              points: config.swiftPts,
              maxPoints: 30,
              effect: `+${config.swiftPts * 50} Сноровки (−${(config.swiftPts * 50 * 0.021473).toFixed(1)}% КД, +${(config.swiftPts * 50 * 0.01717).toFixed(1)}% скорости атаки под «Карающую длань»).`,
              cdrBonusPct: Number((config.swiftPts * 50 * 0.021473).toFixed(2)),
            },
          ]
        : []),
      ...(config.keenSensePts > 0
        ? [
            {
              id: 'evo-keen-sense',
              category: 'evolution' as const,
              tier: 2 as const,
              name: { ru: 'Отточенные рефлексы' },
              iconKey: 'evo-keen-sense',
              points: config.keenSensePts,
              maxPoints: 2,
              effect: `Шанс критического удара +${config.keenSensePts * 4}%, экспансивный урон +${config.keenSensePts * 5}%. Помогает уверенно окупать реликтовый «Моргенштерн» (+52% крит. урона).`,
              critBonusPct: config.keenSensePts * 4,
            },
          ]
        : []),
      {
        id: 'evo-limit-break',
        category: 'evolution',
        tier: 2,
        name: { ru: 'Исключительный дар' },
        iconKey: 'evo-limit-break',
        points: config.limitBreakPts,
        maxPoints: 3,
        effect: `Экспансивный урон +${config.limitBreakPts * 10}%. При высокой крит-синергии в группе переводите очки из «Отточенных рефлексов» сюда (до 3/3).`,
        highlight: config.limitBreakPts >= 2,
      },
      {
        id: 'evo-strike',
        category: 'evolution',
        tier: 3,
        name: { ru: 'Сокрушительный удар' },
        iconKey: 'evo-strike',
        points: 2,
        maxPoints: 2,
        effect:
          'Повышает шанс критического удара и критический урон в бою (40 оч. Экспансии). Альтернатива при избытке крита — «Яростная кара».',
        highlight: true,
      },
      {
        id: 'evo-standing-striker',
        category: 'evolution',
        tier: 4,
        name: { ru: 'Непоколебимый боец' },
        iconKey: 'evo-standing-striker',
        points: 2,
        maxPoints: 2,
        effect:
          'Накапливающийся экспансивный урон (30 оч. Экспансии) — стабильный универсальный выбор для «Воплощения Силы». При суммарном шансе крита свыше 85% возможна замена на «Тупой шип».',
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
        name: { ru: 'Воплощение Силы' },
        iconKey: 'enl-robust-spirit',
        points: 3,
        maxPoints: 3,
        effect:
          'Отключает 1-ю и 2-ю ступени Силы: мгновенно включает 3-ю ступень с бюджетом 200 сек. Каждое Умение Силы тратит 20 сек длительности за +5% / +10% / +15% бонусного урона.',
        highlight: true,
      },
      {
        id: 'enl-internal-energy',
        category: 'enlightenment',
        tier: 2,
        name: { ru: 'Внутренняя мощь' },
        iconKey: 'enl-internal-energy',
        points: 3,
        maxPoints: 3,
        effect:
          'Шанс критического удара +3% / +6% / +10%. В состоянии Усталости каждое применённое Боевое искусство сокращает длительность Усталости на 3,5%.',
        highlight: true,
        critBonusPct: 10,
      },
      {
        id: 'enl-hype-enhancement',
        category: 'enlightenment',
        tier: 3,
        name: { ru: 'Усиление Ступени Силы' },
        iconKey: 'enl-hype-enhancement',
        points: 3,
        maxPoints: 3,
        effect:
          'Дополнительный бонус урона 3-й ступени Силы +4% / +14% / +24% и урон Пробуждения +40%.',
        highlight: true,
      },
      {
        id: 'enl-keen-force',
        category: 'enlightenment',
        tier: 3,
        name: { ru: 'Острая энергия' },
        iconKey: 'enl-keen-force',
        points: 3,
        maxPoints: 5,
        effect:
          'Дополнительный узел: повышает критический урон Умений Силы в окне 3-й ступени (добирается очками Кармы).',
      },
      {
        id: 'enl-limit-break',
        category: 'enlightenment',
        tier: 4,
        name: { ru: 'Безграничная сила' },
        iconKey: 'enl-limit-break',
        points: 3,
        maxPoints: 3,
        effect:
          'Усиливает все эффекты Ступени Силы на +11% / +22% / +33% (снижение КД растёт с 25% до 33,25%, скорость атаки — до +20%). В Усталости и Обычном состоянии оставшийся КД всех Обычных умений и Умений Силы (кроме Архиумения) сокращается на 50% при снижении их урона на 50%.',
        highlight: true,
      },
      {
        id: 'enl-recoil-control',
        category: 'enlightenment',
        tier: 4,
        name: { ru: 'Контроль отдачи' },
        iconKey: 'enl-recoil-control',
        points: 2,
        maxPoints: 5,
        effect:
          'Свободные очки Кармы Становления (кап 101 очко): дополнительное усиление урона и частичное сокращение Усталости при досрочной ручной отмене 3-й ступени Силы.',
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
        name: { ru: 'Несравненная сила' },
        iconKey: 'leap-unleashed-power',
        points: 5,
        maxPoints: 5,
        effect:
          'Урон Архиумения «Спирали Силы» +15% (+3% за уровень).',
        highlight: true,
      },
      {
        id: 'leap-release-potential',
        category: 'leap',
        tier: 1,
        name: { ru: 'Раскрытие потенциала' },
        iconKey: 'leap-release-potential',
        points: 5,
        maxPoints: 5,
        effect:
          'Перезарядка Архиумения «Спирали Силы» −10% (−2% за уровень: с 50 сек до 45 сек до Сноровки и Силы).',
        cdrBonusPct: 10,
      },
      useFinalStrike
        ? {
            id: 'leap-final-strike',
            category: 'leap',
            tier: 2,
            name: { ru: 'Финальный удар' },
            iconKey: 'leap-final-strike',
            points: 3,
            maxPoints: 3,
            effect:
              'Обязательный узел Т2 для сборки 333: максимизирует взрывной урон «Спиралей Силы». Заменяет «Адаптацию ступени», так как ядро «Упоение мощью» (14 оч.) закрывает расход ки заливом +500 ед.',
            highlight: true,
          }
        : {
            id: 'leap-level-adaptation',
            category: 'leap',
            tier: 2,
            name: { ru: 'Адаптация ступени' },
            iconKey: 'leap-level-adaptation',
            points: 3,
            maxPoints: 3,
            effect:
              'Основной узел Т2 для сборок 111 и 222: усиливает Архиумение «Спирали Силы» в зависимости от активной 3-й ступени Силы и стабилизирует расход энергии ки.',
            highlight: true,
          },
      {
        id: 'leap-transcendent-power',
        category: 'leap',
        tier: 1,
        name: { ru: 'Запредельная мощь' },
        iconKey: 'leap-transcendent-power',
        points: 3,
        maxPoints: 5,
        effect:
          'Увеличивает урон Архипробуждения «Творец звезд» за счёт свободных очков Кармы Прогресса.',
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
    totalPoints: 140,
    summary: config.summary,
    nodes: [
      {
        id: 'evo-swiftness',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Сноровка' },
        iconKey: 'evo-swiftness',
        points: config.swiftPts,
        maxPoints: 30,
        effect: `+${config.swiftPts * 50} Сноровки (−${(config.swiftPts * 50 * 0.021473).toFixed(1)}% КД, +${(config.swiftPts * 50 * 0.01717).toFixed(1)}% скорости атаки и бега). Закрывает 140% скорости бега под реликтовый «Неутомимый натиск» (до +19,2%).`,
        highlight: true,
        cdrBonusPct: Number((config.swiftPts * 50 * 0.021473).toFixed(2)),
      },
      {
        id: 'evo-crit',
        category: 'evolution',
        tier: 1,
        name: { ru: 'Смертоносность' },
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
              name: { ru: 'Отточенные рефлексы' },
              iconKey: 'evo-keen-sense',
              points: config.keenSensePts,
              maxPoints: 2,
              effect: `Шанс крита +${config.keenSensePts * 4}%, экспансивный урон +${config.keenSensePts * 5}%. Компенсирует умеренную Смертоносность при максимальной Сноровке.`,
              critBonusPct: config.keenSensePts * 4,
            },
          ]
        : []),
      {
        id: 'evo-limit-break',
        category: 'evolution',
        tier: 2,
        name: { ru: 'Исключительный дар' },
        iconKey: 'evo-limit-break',
        points: config.limitBreakPts,
        maxPoints: 3,
        effect: `Экспансивный урон +${config.limitBreakPts * 10}%. В сборке 222 берётся на полные 3/3 (+30%) за счёт перелива Сноровки в Смертоносность.`,
        highlight: config.limitBreakPts === 3,
      },
      {
        id: 'evo-strike',
        category: 'evolution',
        tier: 3,
        name: { ru: 'Сокрушительный удар' },
        iconKey: 'evo-strike',
        points: 2,
        maxPoints: 2,
        effect:
          'Усиливает критический потенциал Боевых искусств и ударов «Пути Отрешения» (40 оч. Экспансии).',
        highlight: true,
      },
      {
        id: 'evo-supersonic-breakthrough',
        category: 'evolution',
        tier: 4,
        name: { ru: 'Ураганная скорость' },
        iconKey: 'evo-supersonic-breakthrough',
        points: 2,
        maxPoints: 2,
        effect:
          'Конвертирует бонусную скорость атаки и передвижения в экспансивный урон (до +24%, 30 оч. Экспансии). Главный узел Т4 для «Пути Отрешения»; при нехватке скорости атаки с «Карающей дланью» в 222 возможна замена на «Непоколебимого бойца».',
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
        name: { ru: 'Путь Отрешения' },
        iconKey: 'enl-supreme-art',
        points: 3,
        maxPoints: 3,
        effect:
          'Отключает Ступени Силы и расход ки. Боевые искусства получают +40% урона и генерируют энергию шэнь в объёме 450% от базового восстановления ки (шкала 30 000, по 10 000 на звезду).',
        highlight: true,
      },
      {
        id: 'enl-supreme-esoterica',
        category: 'enlightenment',
        tier: 2,
        name: { ru: 'Мастерство Отрешения' },
        iconKey: 'enl-supreme-esoterica',
        points: 3,
        maxPoints: 3,
        effect:
          'Шанс критического удара +5% / +10% / +15%. Применение любого удара Отрешения мгновенно сокращает оставшийся откат всех Боевых искусств (кроме Архиумения) на 3,0 сек.',
        highlight: true,
        critBonusPct: 15,
      },
      {
        id: 'enl-primordial-energy',
        category: 'enlightenment',
        tier: 2,
        name: { ru: 'Первозданная энергия' },
        iconKey: 'enl-primordial-energy',
        points: 5,
        maxPoints: 5,
        effect:
          'Урон по врагам +4,0% (+0,8% за ур.) и набор энергии шэнь от Боевых искусств +5,0% (+1,0% за ур., итоговый множитель 472,5% от базового ки). Критически важен для 6-секундных циклов 333.',
        highlight: true,
      },
      {
        id: 'enl-blooming-convergence',
        category: 'enlightenment',
        tier: 3,
        name: { ru: 'Несокрушимость Отрешения' },
        iconKey: 'enl-blooming-convergence',
        points: 3,
        maxPoints: 3,
        effect:
          'Урон Боевых искусств +25% / +37% / +50%. Во время применения «Шага», «Касания» и «Венца отступника» активирует «Несокрушимость» (−50% получаемого урона).',
      },
      {
        id: 'enl-quintuple-equilibrium',
        category: 'enlightenment',
        tier: 4,
        name: { ru: 'Возврат пяти начал' },
        iconKey: 'enl-quintuple-equilibrium',
        points: 3,
        maxPoints: 3,
        effect:
          'Урон по врагам +3% / +9% / +15%. Урон «Шага отступника» +10%, «Касания отступника» +15%, «Венца отступника» +20%. Ускоряет переход в удары Отрешения сразу после Боевых искусств и уклонения.',
        highlight: true,
      },
      {
        id: 'enl-core-mastery',
        category: 'enlightenment',
        tier: 4,
        name: { ru: 'Мастерство даньтяня' },
        iconKey: 'enl-core-mastery',
        points: 5,
        maxPoints: 5,
        effect:
          'Дополнительный узел (до 5/5): от 1 звезды урон Боевых искусств +3,0%; от 2 звёзд получаемый урон −5,0%; на 3 звёздах урон ударов Отрешения +10,0%.',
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
        name: { ru: 'Несравненная сила' },
        iconKey: 'leap-unleashed-power',
        points: 5,
        maxPoints: 5,
        effect:
          'Урон Архиумения «Властная поступь» +15% (+3% за уровень).',
        highlight: true,
      },
      {
        id: 'leap-release-potential',
        category: 'leap',
        tier: 1,
        name: { ru: 'Раскрытие потенциала' },
        iconKey: 'leap-release-potential',
        points: 5,
        maxPoints: 5,
        effect:
          'Перезарядка «Властной поступи» −10% (−2% за уровень: с 80 сек до 72 сек до Сноровки) для синхронизации цикла.',
        cdrBonusPct: 10,
      },
      {
        id: 'leap-sky-walk',
        category: 'leap',
        tier: 2,
        name: { ru: 'Поступь пустоты' },
        iconKey: 'leap-sky-walk',
        points: 3,
        maxPoints: 3,
        effect:
          'Ключевой узел Т2 для «Властной поступи»: каждый удар Отрешения сокращает перезарядку «Властной поступи» на 4,0 сек (−12 сек за серию из 3 ударов), ускоряя анимацию и фиксируя ритм.',
        highlight: true,
      },
      {
        id: 'leap-transcendent-power',
        category: 'leap',
        tier: 1,
        name: { ru: 'Запредельная мощь' },
        iconKey: 'leap-transcendent-power',
        points: 3,
        maxPoints: 5,
        effect:
          'Усиливает Архипробуждение «Сметающие потоки» за счёт свободных очков Прогресса.',
      },
    ],
  };
}

export const ARK_PASSIVE_TREES: Record<`${SpecId}-${CoreId}`, ArkPassiveTreeData> = {
  'rs-111': {
    evolution: makeRsEvolution({
      critPts: 7,
      swiftPts: 3,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия 140 оч. (40 Т1 + 30 Т2 + 40 Т3 + 30 Т4): приоритет шанса крита для стабильного крита «Абсолютной Силы» с сохранением 2–4 оч. в Сноровке, так как ядра 111 не режут КД обычных умений.',
    }),
    enlightenment: makeRsEnlightenment(
      'Становление 101 оч.: полная ветка «Воплощение Силы» с максимальным усилением 3-й ступени Силы, Пробуждения «Абсолютная Сила» (+40% от Т3) и срезом −50% КД в Усталости.',
    ),
    leap: makeRsLeap(
      false,
      'Прогресс 70 оч.: «Раскрытие потенциала» 5/5 (−10% КД), «Адаптация ступени» 3/3 на «Спирали Силы» и остаток очков в «Запредельную мощь» для «Творца звезд».',
    ),
  },
  'rs-222': {
    evolution: makeRsEvolution({
      critPts: 8,
      swiftPts: 2,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия 140 оч. (40 Т1 + 30 Т2 + 40 Т3 + 30 Т4): 30 Мастерства + 8 Смертоносности + 2 Сноровки под 9-е камни КД (6/4 при 8-х, 10/0 при 10-х). Ядро «Излучение ки» дополнительно режет КД трёх лучей на 0,5 сек.',
    }),
    enlightenment: makeRsEnlightenment(
      'Становление 101 оч.: полная ветка «Воплощение Силы» — идеальная синергия с 3-цикловым ритмом «Сметающей волны», «Нити смерти» и «Кармической бури».',
    ),
    leap: makeRsLeap(
      false,
      'Прогресс 70 оч.: «Несравненная сила» 5/5, «Раскрытие потенциала» 5/5 (−10% КД) и «Адаптация ступени» 3/3 для ровного встраивания Архиумения в окно Силы.',
    ),
  },
  'rs-333': {
    evolution: makeRsEvolution({
      critPts: 9,
      swiftPts: 1,
      keenSensePts: 1,
      limitBreakPts: 2,
      summary:
        'Экспансия 140 оч. (40 Т1 + 30 Т2 + 40 Т3 + 30 Т4): минимальная потребность в Сноровке (0–2 оч.) благодаря срезу −1,5 сек КД «Алой хризантемы» и −0,4 сек «Мерцающего шага». Максимум вложений в Смертоносность и «Исключительный дар».',
    }),
    enlightenment: makeRsEnlightenment(
      'Становление 101 оч.: полная ветка «Воплощение Силы» с максимальным упором на критический урон Умений Силы для связки «Алой хризантемы» и «Тройной вспышки».',
    ),
    leap: makeRsLeap(
      true,
      'Прогресс 70 оч.: «Раскрытие потенциала» 5/5 (−10% КД) и замена «Адаптации ступени» на «Финальный удар» 3/3 благодаря профициту +500 ки от ядра «Упоение мощью».',
    ),
  },
  'eo-111': {
    evolution: makeSaEvolution({
      swiftPts: 30,
      critPts: 10,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия 140 оч. (40 Т1 + 30 Т2 + 40 Т3 + 30 Т4): Сноровка 30 / Смертоносность 10, «Отточенные рефлексы» 2/2 и «Ураганная скорость» 2/2 для компенсации темпа набора энергии шэнь в 111.',
    }),
    enlightenment: makeSaEnlightenment(
      'Становление 101 оч.: полная ветка «Путь Отрешения» (+15% крита и −3,0 сек КД Боевых искусств от Т2 «Мастерство Отрешения») с упором на «Первозданную энергию» 5/5.',
    ),
    leap: makeSaLeap(
      'Прогресс 70 оч.: «Раскрытие потенциала» 5/5 (−10% КД) и «Поступь пустоты» 3/3 (−4,0 сек за каждый удар Отрешения) держат «Властную поступь» в каждом цикле.',
    ),
  },
  'eo-222': {
    evolution: makeSaEvolution({
      swiftPts: 25,
      critPts: 15,
      keenSensePts: 0,
      limitBreakPts: 3,
      summary:
        'Экспансия 140 оч. (40 Т1 + 30 Т2 + 40 Т3 + 30 Т4): благодаря срезу −5% КД Боевых искусств от Солнца на 17 оч., 4–6 очков Сноровки переливаются в Смертоносность (25/15), а Т2 переводится в «Исключительный дар» 3/3 (+30% экспансивного урона).',
    }),
    enlightenment: makeSaEnlightenment(
      'Становление 101 оч.: максимальное усиление всех трёх ударов Отрешения («Шаг», «Касание», «Венец отступника»), формирующих более 50% общего урона сборки, плюс +15% крита и −3,0 сек КД от Т2.',
    ),
    leap: makeSaLeap(
      'Прогресс 70 оч.: «Раскрытие потенциала» 5/5 (−10% КД) и «Поступь пустоты» 3/3 (−12 сек за серию из 3 ударов Отрешения) синхронизируют «Властную поступь» с циклом.',
    ),
  },
  'eo-333': {
    evolution: makeSaEvolution({
      swiftPts: 30,
      critPts: 10,
      keenSensePts: 2,
      limitBreakPts: 1,
      summary:
        'Экспансия 140 оч. (40 Т1 + 30 Т2 + 40 Т3 + 30 Т4): строго Сноровка 30 / Смертоносность 10 без переливов — 1 800–1 850+ Сноровки необходимы для жёсткого 6-секундного ритма «Печати Двух Начал» и ударов Отрешения.',
    }),
    enlightenment: makeSaEnlightenment(
      'Становление 101 оч.: полная ветка «Путь Отрешения» (+15% крита и −3,0 сек КД от Т2 «Мастерство Отрешения») и «Первозданная энергия» 5/5 (+5% шэнь) для своевременного набора 10 000 / 20 000 / 30 000 шэнь.',
    ),
    leap: makeSaLeap(
      'Прогресс 70 оч.: «Раскрытие потенциала» 5/5 (−10% КД) и «Поступь пустоты» 3/3 (−4,0 сек за каждый удар Отрешения) позволяют вплетать «Властную поступь» (+3 492 шэнь) между окнами.',
    ),
  },
};

export function getArkPassiveTree(spec: SpecId, core: CoreId): ArkPassiveTreeData {
  return ARK_PASSIVE_TREES[`${spec}-${core}`];
}
