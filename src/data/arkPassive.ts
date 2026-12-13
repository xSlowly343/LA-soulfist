import type {
  ArkPassiveBranch,
  ArkPassiveNode,
  ArkPassiveTreeData,
  CoreId,
  EvolutionT5Id,
  SpecId,
} from '@/types/soulfist';

export const EVO_T5_WAR_FLAME_NODE: ArkPassiveNode = {
  id: 'evo-war-flame',
  category: 'evolution',
  tier: 5,
  name: { ru: 'Пламя войны' },
  iconKey: 'evo-war-flame',
  points: 2,
  maxPoints: 2,
  pointCostPerRank: 15,
  spentPoints: 30,
  effect:
    'Экспансивный урон повышается на 12,0%, а эффективность стигмы – на 8,0%. В начале боя на вашего персонажа накладывается максимальный уровень эффекта «Пламя войны II». Три уровня эффекта теряются, если персонажа собьют с ног. Каждые две секунды один уровень эффекта восстанавливается. «Пламя войны II»: каждый уровень эффекта повышает экспансивный урон на 1,5%, а эффективность стигмы – на 2,0% (суммируется до 6 раз).',
  highlight: true,
};

export const EVO_T5_BOUNDLESS_POWER_NODE: ArkPassiveNode = {
  id: 'evo-boundless-power',
  category: 'evolution',
  tier: 5,
  name: { ru: 'Безграничная мощь' },
  iconKey: 'evo-boundless-power',
  points: 2,
  maxPoints: 2,
  pointCostPerRank: 15,
  spentPoints: 30,
  effect:
    'Экспансивный урон повышается на 15,0%. Вероятность критического удара ограничивается до 80,0%, и экспансивный урон дополнительно повышается на 150,0% от превышения этого значения (вплоть до +75,0%).',
  highlight: true,
};

type EvolutionTier4NodeId = 'master-strike' | 'exultation' | 'crushing';

interface EvolutionConfig {
  spec: SpecId;
  specPts: number;
  critPts: number;
  swiftPts: number;
  keenSensePts: number;
  limitBreakPts: number;
  optimizedTrainingPts: number;
  tier4Nodes: readonly [EvolutionTier4NodeId, EvolutionTier4NodeId];
  tier5?: EvolutionT5Id;
  summary: string;
}

function makeEvolution(cfg: EvolutionConfig): ArkPassiveBranch {
  const nodes: ArkPassiveNode[] = [];

  if (cfg.specPts > 0) {
    nodes.push({
      id: 'evo-specialization',
      category: 'evolution',
      tier: 1,
      name: { ru: 'Мастерство' },
      iconKey: 'evo-specialization',
      points: cfg.specPts,
      maxPoints: 30,
      pointCostPerRank: 1,
      spentPoints: cfg.specPts,
      effect: `+${cfg.specPts * 50} ед. Мастерства (+50 за уровень). Усиливает 3-ю ступень Силы, урон Пробуждения и напрямую сокращает длительность Усталости.`,
      highlight: cfg.spec === 'rs',
    });
  }

  if (cfg.swiftPts > 0 && cfg.spec === 'eo') {
    const swiftNote =
      cfg.swiftPts >= 25
        ? 'Вместе с поддержкой (+9%) и пиром (+5%) закрывает 140% скорости бега под «Неутомимый натиск».'
        : 'Ускоряет откат умений и набор шэнь; для 140% скорости бега под «Неутомимый натиск» помогает линия скорости на браслете.';
    nodes.push({
      id: 'evo-swiftness',
      category: 'evolution',
      tier: 1,
      name: { ru: 'Сноровка' },
      iconKey: 'evo-swiftness',
      points: cfg.swiftPts,
      maxPoints: 30,
      pointCostPerRank: 1,
      spentPoints: cfg.swiftPts,
      effect: `+${cfg.swiftPts * 50} ед. Сноровки (−${(cfg.swiftPts * 50 * 0.021473).toFixed(1)}% КД, +${(cfg.swiftPts * 50 * 0.01717).toFixed(1)}% скорости атаки и передвижения). ${swiftNote}`,
      highlight: true,
      cdrBonusPct: Number((cfg.swiftPts * 50 * 0.021473).toFixed(2)),
    });
  }

  if (cfg.critPts > 0) {
    const critNote =
      cfg.spec === 'eo' && cfg.tier5 === 'boundless-power'
        ? ' Разгоняет собственный КШ под конвертацию превышения в «Безграничной мощи».'
        : '';
    nodes.push({
      id: 'evo-crit',
      category: 'evolution',
      tier: 1,
      name: { ru: 'Смертоносность' },
      iconKey: 'evo-crit',
      points: cfg.critPts,
      maxPoints: 30,
      pointCostPerRank: 1,
      spentPoints: cfg.critPts,
      effect: `+${cfg.critPts * 50} ед. Смертоносности (+${(cfg.critPts * 50 * 0.03578).toFixed(1)}% базового КШ).${critNote}`,
      highlight: cfg.spec === 'eo' && cfg.critPts >= 15,
      critBonusPct: Number((cfg.critPts * 50 * 0.03578).toFixed(2)),
    });
  }

  if (cfg.swiftPts > 0 && cfg.spec === 'rs') {
    nodes.push({
      id: 'evo-swiftness',
      category: 'evolution',
      tier: 1,
      name: { ru: 'Сноровка' },
      iconKey: 'evo-swiftness',
      points: cfg.swiftPts,
      maxPoints: 30,
      pointCostPerRank: 1,
      spentPoints: cfg.swiftPts,
      effect: `+${cfg.swiftPts * 50} ед. Сноровки (−${(cfg.swiftPts * 50 * 0.021473).toFixed(1)}% КД, +${(cfg.swiftPts * 50 * 0.01717).toFixed(1)}% скорости атаки и бега). Ускоряет ритм умений и перекрывает штраф «Карающей длани».`,
      cdrBonusPct: Number((cfg.swiftPts * 50 * 0.021473).toFixed(2)),
    });
  }

  if (cfg.keenSensePts > 0) {
    nodes.push({
      id: 'evo-keen-sense',
      category: 'evolution',
      tier: 2,
      name: { ru: 'Отточенные рефлексы' },
      iconKey: 'evo-keen-sense',
      points: cfg.keenSensePts,
      maxPoints: 2,
      pointCostPerRank: 10,
      spentPoints: cfg.keenSensePts * 10,
      effect: `Вероятность критического удара +${cfg.keenSensePts * 4}%, экспансивный урон +${cfg.keenSensePts * 5}%. Помогает стабильно окупать «Моргенштерн» (+52% КУ).`,
      critBonusPct: cfg.keenSensePts * 4,
    });
  }

  if (cfg.limitBreakPts > 0) {
    nodes.push({
      id: 'evo-limit-break',
      category: 'evolution',
      tier: 2,
      name: { ru: 'Исключительный дар' },
      iconKey: 'evo-limit-break',
      points: cfg.limitBreakPts,
      maxPoints: 3,
      pointCostPerRank: 10,
      spentPoints: cfg.limitBreakPts * 10,
      effect: `Экспансивный урон повышается на ${cfg.limitBreakPts * 10}% (+10% за уровень). При сильной групповой синергии на шанс крита очки из «Отточенных рефлексов» переводят сюда.`,
      highlight: cfg.limitBreakPts >= 2,
    });
  }

  if (cfg.optimizedTrainingPts > 0) {
    nodes.push({
      id: 'evo-optimized-training',
      category: 'evolution',
      tier: 2,
      name: { ru: 'Изнурительные тренировки' },
      iconKey: 'evo-optimized-training',
      points: cfg.optimizedTrainingPts,
      maxPoints: 2,
      pointCostPerRank: 10,
      spentPoints: cfg.optimizedTrainingPts * 10,
      effect: `Время восстановления всех умений (кроме Пробуждения, «Подъема!» и маневра) сокращается на ${cfg.optimizedTrainingPts * 4}%, экспансивный урон повышается на ${cfg.optimizedTrainingPts * 5}%.`,
      highlight: cfg.optimizedTrainingPts >= 2,
      cdrBonusPct: cfg.optimizedTrainingPts * 4,
    });
  }

  nodes.push({
    id: 'evo-explosive-rush',
    category: 'evolution',
    tier: 3,
    name: { ru: 'Взрывной натиск' },
    iconKey: 'evo-explosive-rush',
    points: 2,
    maxPoints: 2,
    pointCostPerRank: 10,
    spentPoints: 20,
    effect:
      'Вероятность критического удара повышается на 24,0%, экспансивный урон — на 4,0%. Альтернатива при избытке КШ в группе — «Машина для убийства» (+24% экспансивного урона и +8% скорости атаки).',
    highlight: true,
    critBonusPct: 24,
  });

  for (const tier4Id of cfg.tier4Nodes) {
    if (tier4Id === 'master-strike') {
      nodes.push({
        id: 'evo-master-strike',
        category: 'evolution',
        tier: 4,
        name: { ru: 'Мастерский удар' },
        iconKey: 'evo-master-strike',
        points: 1,
        maxPoints: 1,
        pointCostPerRank: 10,
        spentPoints: 10,
        effect:
          cfg.tier5 === 'boundless-power'
            ? 'Получаемый урон снижается на 4,0%. При применении умений на 10 сек накладывается до 5 уровней эффекта: суммарно +7,0% КШ и +8,5% доп. урона — напрямую добирает КШ для бонуса «Безграничной мощи».'
            : 'Получаемый урон снижается на 4,0%. При применении умений (кроме маневра и «Подъема!») на 10 сек накладывается до 5 уровней эффекта: суммарно +7,0% КШ и +8,5% доп. урона. Альтернатива при высоком КШ — «Ликование».',
        highlight: true,
        critBonusPct: 7,
      });
    } else if (tier4Id === 'exultation') {
      nodes.push({
        id: 'evo-exultation',
        category: 'evolution',
        tier: 4,
        name: { ru: 'Ликование' },
        iconKey: 'evo-exultation',
        points: 1,
        maxPoints: 1,
        pointCostPerRank: 10,
        spentPoints: 10,
        effect:
          'При нанесении критического удара урон дополнительно повышается на 12,0%, а получаемый урон снижается на 4,0%. Отлично раскрывается при высоком КШ в «Пути Отрешения».',
        highlight: true,
      });
    } else {
      nodes.push({
        id: 'evo-crushing',
        category: 'evolution',
        tier: 4,
        name: { ru: 'Сокрушение' },
        iconKey: 'evo-crushing',
        points: 1,
        maxPoints: 1,
        pointCostPerRank: 10,
        spentPoints: 10,
        effect: 'Экспансивный урон повышается на 20,0%, а получаемый урон снижается на 4,0%.',
        highlight: true,
      });
    }
  }

  nodes.push(
    cfg.tier5 === 'boundless-power' ? EVO_T5_BOUNDLESS_POWER_NODE : EVO_T5_WAR_FLAME_NODE,
  );

  return {
    totalPoints: 140,
    maxBudget: 140,
    summary: cfg.summary,
    nodes,
  };
}

function makeRsEnlightenment(summary: string): ArkPassiveBranch {
  return {
    totalPoints: 100,
    maxBudget: 101,
    summary,
    nodes: [
      {
        id: 'enl-robust-spirit',
        category: 'enlightenment',
        tier: 1,
        name: { ru: 'Воплощение Силы' },
        iconKey: 'enl-robust-spirit',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 8,
        spentPoints: 24,
        effect:
          'Остаётся только 3-я ступень Силы с бюджетом 200 сек. Применение Умений Силы расходует 20 сек длительности, но повышает их урон на 15,0%.',
        highlight: true,
      },
      {
        id: 'enl-second-wind',
        category: 'enlightenment',
        tier: 2,
        name: { ru: 'Второе дыхание ки' },
        iconKey: 'enl-second-wind',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 8,
        spentPoints: 24,
        effect:
          'Шанс критического удара повышается на 10,0%. В состоянии Усталости каждое обычное умение сокращает длительность Усталости на 3,5%.',
        highlight: true,
        critBonusPct: 10,
      },
      {
        id: 'enl-inner-might',
        category: 'enlightenment',
        tier: 3,
        name: { ru: 'Внутренняя мощь' },
        iconKey: 'enl-inner-might',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 8,
        spentPoints: 24,
        effect:
          'Увеличение урона в состоянии Силы дополнительно возрастает на 24,0%. Урон умений Пробуждения повышается на 40,0%.',
        highlight: true,
      },
      {
        id: 'enl-precise-strikes',
        category: 'enlightenment',
        tier: 3,
        name: { ru: 'Точечные удары' },
        iconKey: 'enl-precise-strikes',
        points: 2,
        maxPoints: 5,
        pointCostPerRank: 2,
        spentPoints: 4,
        effect:
          'Побочный узел (4 оч. из свободных 5 оч., остаток 1 очко): в состоянии Силы КУ повышается на 6,4% (+3,2% за уровень). Вариант с ускорением: 1/5 сюда и 1/5 в «Неустанность» (+5% скорости атаки и +1% урона Умений Силы).',
      },
      {
        id: 'enl-limit-break',
        category: 'enlightenment',
        tier: 4,
        name: { ru: 'Безграничная Сила' },
        iconKey: 'enl-limit-break',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 8,
        spentPoints: 24,
        effect:
          'Все эффекты состояния Силы усиливаются на 33,0% (снижение КД растёт до 33,25%, скорость атаки — до +20%). Вне Силы и в Усталости КД обычных умений и Умений Силы (кроме Архиумений) режется на 50% при снижении их урона на 50%. Пробуждение полностью восстанавливает энергию ки.',
        highlight: true,
      },
    ],
  };
}

function makeSaEnlightenment(
  sideNode: 'inner-source' | 'three-stages',
  summary: string,
): ArkPassiveBranch {
  return {
    totalPoints: 100,
    maxBudget: 101,
    summary,
    nodes: [
      {
        id: 'enl-supreme-art',
        category: 'enlightenment',
        tier: 1,
        name: { ru: 'Путь Отрешения' },
        iconKey: 'enl-supreme-art',
        points: 1,
        maxPoints: 1,
        pointCostPerRank: 24,
        spentPoints: 24,
        effect:
          'Отключает Ступени Силы и расход энергии ки; шкала заменяется на шкалу Отрешения (30 000 шэнь). Урон обычных умений +40,0%, набор шэнь — 450% от базового восстановления ки. Открывает «Шаг», «Касание» и «Венец отступника» (последний обнуляет шкалу).',
        highlight: true,
      },
      {
        id: 'enl-shen-cycle',
        category: 'enlightenment',
        tier: 2,
        name: { ru: 'Круговорот шэнь' },
        iconKey: 'enl-shen-cycle',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 8,
        spentPoints: 24,
        effect:
          'Шанс критического удара +15,0%. Применение умений отступника мгновенно сокращает время восстановления обычных умений (кроме Архиумений) на 3,0 сек.',
        highlight: true,
        critBonusPct: 15,
      },
      {
        id: 'enl-sacred-balance',
        category: 'enlightenment',
        tier: 3,
        name: { ru: 'Сакральное равновесие' },
        iconKey: 'enl-sacred-balance',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 8,
        spentPoints: 24,
        effect:
          'Урон обычных умений +50,0%. Во время применения умений отступника накладывается «Сакральный щит», снижающий получаемый урон на 50,0%.',
        highlight: true,
      },
      ...(sideNode === 'inner-source'
        ? [
            {
              id: 'enl-inner-source',
              category: 'enlightenment' as const,
              tier: 3 as const,
              name: { ru: 'Внутренний источник' },
              iconKey: 'enl-inner-source',
              points: 2,
              maxPoints: 5,
              pointCostPerRank: 2,
              spentPoints: 4,
              effect:
                'Побочный узел (4 оч., остаток 1 очко): наносимый урон +1,6% (+0,8% за уровень), а обычные умения восстанавливают на 2,0% больше энергии шэнь.',
            },
          ]
        : [
            {
              id: 'enl-three-stages',
              category: 'enlightenment' as const,
              tier: 4 as const,
              name: { ru: 'Три ступени Отрешения' },
              iconKey: 'enl-three-stages',
              points: 2,
              maxPoints: 5,
              pointCostPerRank: 2,
              spentPoints: 4,
              effect:
                'Побочный узел (4 оч., остаток 1 очко): 1-й сегмент шэнь даёт +1,2% урона обычных умений, 2-й снижает получаемый урон на 5,0%, 3-й усиливает умения отступника на +4,0%. Альтернатива — «Внутренний источник» 2/5.',
            },
          ]),
      {
        id: 'enl-absolute-free-will',
        category: 'enlightenment',
        tier: 4,
        name: { ru: 'Абсолют свободной воли' },
        iconKey: 'enl-absolute-free-will',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 8,
        spentPoints: 24,
        effect:
          'Наносимый урон +15,0%. Урон «Шага отступника» +10,0%, «Касания отступника» +15,0%, «Венца отступника» +20,0%. Ускоряет переходы в умения отступника после обычных умений и маневра.',
        highlight: true,
      },
    ],
  };
}

function makeRsLeap(
  variant: 'peak-potential' | 'rapid-5' | 'rapid-4-divine',
  summary: string,
): ArkPassiveBranch {
  const tier1Nodes: ArkPassiveNode[] = [
    {
      id: 'leap-unleashed-power',
      category: 'leap',
      tier: 1,
      name: { ru: 'Несравненная сила' },
      iconKey: 'leap-unleashed-power',
      points: 5,
      maxPoints: 5,
      pointCostPerRank: 4,
      spentPoints: 20,
      effect: 'Урон Архиумения «Спирали Силы» повышается на 15,0% (+3,0% за уровень).',
      highlight: true,
    },
  ];

  if (variant === 'peak-potential') {
    tier1Nodes.push(
      {
        id: 'leap-peak-potential',
        category: 'leap',
        tier: 1,
        name: { ru: 'На пике возможностей' },
        iconKey: 'leap-peak-potential',
        points: 4,
        maxPoints: 5,
        pointCostPerRank: 4,
        spentPoints: 16,
        effect:
          'При заполнении шкалы Архипробуждения на максимум время восстановления уже применённого Пробуждения сокращается на 40,0% (−10,0% за уровень). Альтернатива — «Стремительное восстановление» 4/5.',
        highlight: true,
      },
      {
        id: 'leap-divine-inspiration',
        category: 'leap',
        tier: 1,
        name: { ru: 'Божественное вдохновение' },
        iconKey: 'leap-divine-inspiration',
        points: 2,
        maxPoints: 5,
        pointCostPerRank: 2,
        spentPoints: 4,
        effect:
          'Время применения Архиумений сокращается на 8,0% (−4,0% за уровень), а их изнуряющий урон повышается на 20,0% (+10,0% за уровень).',
      },
    );
  } else if (variant === 'rapid-5') {
    tier1Nodes.push({
      id: 'leap-rapid-recovery',
      category: 'leap',
      tier: 1,
      name: { ru: 'Стремительное восстановление' },
      iconKey: 'leap-rapid-recovery',
      points: 5,
      maxPoints: 5,
      pointCostPerRank: 4,
      spentPoints: 20,
      effect:
        'Время восстановления Архиумения «Спирали Силы» сокращается на 10,0% (−2,0% за уровень: с 50 до 45 сек до Сноровки и Силы). Вариант для ускорения анимации: 4/5 и «Божественное вдохновение» 2/5.',
      cdrBonusPct: 10,
    });
  } else {
    tier1Nodes.push(
      {
        id: 'leap-rapid-recovery',
        category: 'leap',
        tier: 1,
        name: { ru: 'Стремительное восстановление' },
        iconKey: 'leap-rapid-recovery',
        points: 4,
        maxPoints: 5,
        pointCostPerRank: 4,
        spentPoints: 16,
        effect:
          'Время восстановления Архиумения «Спирали Силы» сокращается на 8,0% (−2,0% за уровень).',
        cdrBonusPct: 8,
      },
      {
        id: 'leap-divine-inspiration',
        category: 'leap',
        tier: 1,
        name: { ru: 'Божественное вдохновение' },
        iconKey: 'leap-divine-inspiration',
        points: 2,
        maxPoints: 5,
        pointCostPerRank: 2,
        spentPoints: 4,
        effect:
          'Ускоряет применение «Спиралей Силы» на 8,0% и повышает их изнурение на 20,0%, упрощая встраивание в быстрый цикл 333.',
      },
    );
  }

  return {
    totalPoints: 70,
    maxBudget: 70,
    summary,
    nodes: [
      ...tier1Nodes,
      {
        id: 'leap-blazing-stars',
        category: 'leap',
        tier: 2,
        name: { ru: 'Пылающие звезды' },
        iconKey: 'leap-blazing-stars',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 10,
        spentPoints: 30,
        effect:
          '«Спирали Силы» расходуют на 50,0% меньше энергии ки и применяются на 20,0% быстрее. В 3-й ступени Силы урон умения повышается на 75,0%.',
        highlight: true,
      },
    ],
  };
}

function makeSaLeap(summary: string, showOfMightAltNote: boolean): ArkPassiveBranch {
  return {
    totalPoints: 70,
    maxBudget: 70,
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
        pointCostPerRank: 4,
        spentPoints: 20,
        effect: 'Урон Архиумения «Властная поступь» повышается на 15,0% (+3,0% за уровень).',
        highlight: true,
      },
      {
        id: 'leap-rapid-recovery',
        category: 'leap',
        tier: 1,
        name: { ru: 'Стремительное восстановление' },
        iconKey: 'leap-rapid-recovery',
        points: 4,
        maxPoints: 5,
        pointCostPerRank: 4,
        spentPoints: 16,
        effect:
          'Время восстановления «Властной поступи» сокращается на 8,0% (−2,0% за уровень). Вариант без ускорения анимации: 5/5 вместо «Божественного вдохновения».',
        cdrBonusPct: 8,
      },
      {
        id: 'leap-divine-inspiration',
        category: 'leap',
        tier: 1,
        name: { ru: 'Божественное вдохновение' },
        iconKey: 'leap-divine-inspiration',
        points: 2,
        maxPoints: 5,
        pointCostPerRank: 2,
        spentPoints: 4,
        effect:
          'Время применения «Властной поступи» сокращается на 8,0% (−4,0% за уровень), а её изнуряющий урон повышается на 20,0% (+10,0% за уровень).',
      },
      {
        id: 'leap-sky-walk',
        category: 'leap',
        tier: 2,
        name: { ru: 'Небесный шаг' },
        iconKey: 'leap-sky-walk',
        points: 3,
        maxPoints: 3,
        pointCostPerRank: 10,
        spentPoints: 30,
        effect: showOfMightAltNote
          ? '«Властная поступь» становится направленным прыжком сквозь цели на 8 м (+60,0% урона второго удара), а каждое умение отступника режет её КД на 4,0 сек (−12 сек за серию). Альтернатива — «Демонстрация могущества» 3/3 (+75% урона и +1 500 шэнь).'
          : '«Властная поступь» становится направленным прыжком сквозь цели на 8 м (+60,0% урона второго удара), а «Шаг», «Касание» и «Венец отступника» сокращают её КД на 4,0 сек каждый.',
        highlight: true,
      },
    ],
  };
}

export const SA_222_EVOLUTION_BRANCHES: Record<EvolutionT5Id, ArkPassiveBranch> = {
  'war-flame': makeEvolution({
    spec: 'eo',
    specPts: 0,
    critPts: 10,
    swiftPts: 30,
    keenSensePts: 2,
    limitBreakPts: 0,
    optimizedTrainingPts: 1,
    tier4Nodes: ['exultation', 'crushing'],
    tier5: 'war-flame',
    summary:
      '140 / 140 оч. (Ст.1–Ст.5): 30 Сноровки и 10 Смертоносности, «Отточенные рефлексы» 2/2 + «Изнурительные тренировки» 1/2, «Ликование» 1/1 + «Сокрушение» 1/1 и «Пламя войны» 2/2.',
  }),
  'boundless-power': makeEvolution({
    spec: 'eo',
    specPts: 0,
    critPts: 20,
    swiftPts: 20,
    keenSensePts: 2,
    limitBreakPts: 0,
    optimizedTrainingPts: 1,
    tier4Nodes: ['exultation', 'master-strike'],
    tier5: 'boundless-power',
    summary:
      '140 / 140 оч. (Ст.1–Ст.5): полукрит 20 Сноровки и 20 Смертоносности, «Отточенные рефлексы» 2/2 + «Изнурительные тренировки» 1/2, «Ликование» 1/1 + «Мастерский удар» 1/1 и «Безграничная мощь» 2/2.',
  }),
};

export const SA_333_EVOLUTION_BRANCHES: Record<EvolutionT5Id, ArkPassiveBranch> = {
  'war-flame': makeEvolution({
    spec: 'eo',
    specPts: 0,
    critPts: 10,
    swiftPts: 30,
    keenSensePts: 2,
    limitBreakPts: 0,
    optimizedTrainingPts: 1,
    tier4Nodes: ['exultation', 'crushing'],
    tier5: 'war-flame',
    summary:
      '140 / 140 оч. (Ст.1–Ст.5): 30 Сноровки и 10 Смертоносности, «Отточенные рефлексы» 2/2 + «Изнурительные тренировки» 1/2, «Ликование» 1/1 + «Сокрушение» 1/1 и «Пламя войны» 2/2.',
  }),
  'boundless-power': makeEvolution({
    spec: 'eo',
    specPts: 0,
    critPts: 15,
    swiftPts: 25,
    keenSensePts: 1,
    limitBreakPts: 0,
    optimizedTrainingPts: 2,
    tier4Nodes: ['master-strike', 'crushing'],
    tier5: 'boundless-power',
    summary:
      '140 / 140 оч. (Ст.1–Ст.5): 25 Сноровки и 15 Смертоносности, «Отточенные рефлексы» 1/2 + «Изнурительные тренировки» 2/2, «Мастерский удар» 1/1 + «Сокрушение» 1/1 и «Безграничная мощь» 2/2.',
  }),
};

export const ARK_PASSIVE_TREES: Record<`${SpecId}-${CoreId}`, ArkPassiveTreeData> = {
  'rs-111': {
    evolution: makeEvolution({
      spec: 'rs',
      specPts: 30,
      critPts: 6,
      swiftPts: 4,
      keenSensePts: 2,
      limitBreakPts: 1,
      optimizedTrainingPts: 0,
      tier4Nodes: ['master-strike', 'crushing'],
      summary:
        '140 / 140 оч. (Ст.1: 40, Ст.2: 30, Ст.3: 20, Ст.4: 20, Ст.5: 30): 30 Мастерства, 6 Смертоносности и 4 Сноровки (при 10-х камнях КД можно сместить к 9/1) с упором на надёжный крит «Абсолютной Силы».',
    }),
    enlightenment: makeRsEnlightenment(
      '100 / 101 оч. (остаток 1 очко): полная ветка «Воплощение Силы» (96 оч.) и 2 уровня «Точечных ударов» (4 оч.) ради максимального урона «Абсолютной Силы» и быстрого выхода из Усталости.',
    ),
    leap: makeRsLeap(
      'peak-potential',
      '70 / 70 оч.: «На пике возможностей» 4/5 (−40% КД Пробуждения при заполнении Архипробуждения), «Божественное вдохновение» 2/5 и «Пылающие звезды» 3/3.',
    ),
  },
  'rs-222': {
    evolution: makeEvolution({
      spec: 'rs',
      specPts: 30,
      critPts: 8,
      swiftPts: 2,
      keenSensePts: 1,
      limitBreakPts: 2,
      optimizedTrainingPts: 0,
      tier4Nodes: ['master-strike', 'crushing'],
      summary:
        '140 / 140 оч. (Ст.1–Ст.5): 30 Мастерства, 8 Смертоносности и 2 Сноровки под 9-е самоцветы КД. «Исключительный дар» 2/3 и «Мастерский удар» усиливают всю тройку Умений Силы.',
    }),
    enlightenment: makeRsEnlightenment(
      '100 / 101 оч. (остаток 1 очко): базовая ветка «Воплощение Силы» (96 оч.) и «Точечные удары» 2/5 (+6,4% КУ) для ровного двухзалпового цикла «Излучения ки».',
    ),
    leap: makeRsLeap(
      'rapid-5',
      '70 / 70 оч.: «Несравненная сила» 5/5, «Стремительное восстановление» 5/5 (−10% КД) и «Пылающие звезды» 3/3 (+75% урона «Спиралей Силы» в 3-й ступени).',
    ),
  },
  'rs-333': {
    evolution: makeEvolution({
      spec: 'rs',
      specPts: 30,
      critPts: 0,
      swiftPts: 10,
      keenSensePts: 2,
      limitBreakPts: 0,
      optimizedTrainingPts: 1,
      tier4Nodes: ['master-strike', 'crushing'],
      summary:
        '140 / 140 оч. (Ст.1–Ст.5): 30 Мастерства и 10 Сноровки плюс «Изнурительные тренировки» 1/2 ради сверхбыстрых откатов Хризантемы и вспышек; шанс крита закрывают «Взрывной натиск», «Отточенные рефлексы» и «Мастерский удар».',
    }),
    enlightenment: makeRsEnlightenment(
      '100 / 101 оч. (остаток 1 очко): полная ветка «Воплощение Силы» (96 оч.) и «Точечные удары» 2/5 (+6,4% КУ) под постоянный спам «Алой хризантемы» и «Тройной вспышки».',
    ),
    leap: makeRsLeap(
      'rapid-4-divine',
      '70 / 70 оч.: «Несравненная сила» 5/5, «Стремительное восстановление» 4/5, «Божественное вдохновение» 2/5 (−8% времени применения) и «Пылающие звезды» 3/3.',
    ),
  },
  'eo-111': {
    evolution: makeEvolution({
      spec: 'eo',
      specPts: 0,
      critPts: 10,
      swiftPts: 30,
      keenSensePts: 1,
      limitBreakPts: 2,
      optimizedTrainingPts: 0,
      tier4Nodes: ['exultation', 'crushing'],
      summary:
        '140 / 140 оч. (Ст.1–Ст.5): 30 Сноровки и 10 Смертоносности с «Ликованием» 1/1 и «Сокрушением» 1/1 для стабильного урона обычных умений и быстрого набора шэнь.',
    }),
    enlightenment: makeSaEnlightenment(
      'inner-source',
      '100 / 101 оч. (остаток 1 очко): «Путь Отрешения» 1/1, «Круговорот шэнь» 3/3 (−3,0 сек КД обычных умений), «Сакральное равновесие» 3/3, «Абсолют свободной воли» 3/3 и «Внутренний источник» 2/5.',
    ),
    leap: makeSaLeap(
      '70 / 70 оч.: «Несравненная сила» 5/5 (20), «Стремительное восстановление» 4/5 (16), «Божественное вдохновение» 2/5 (4) и «Небесный шаг» 3/3 (30).',
      true,
    ),
  },
  'eo-222': {
    evolution: SA_222_EVOLUTION_BRANCHES['war-flame'],
    enlightenment: makeSaEnlightenment(
      'three-stages',
      '100 / 101 оч. (остаток 1 очко): полная ветка «Путь Отрешения» (96 оч.) и «Три ступени Отрешения» 2/5 (+4,0% урона умений отступника на 3 сегментах шэнь).',
    ),
    leap: makeSaLeap(
      '70 / 70 оч.: «Несравненная сила» 5/5 (20), «Стремительное восстановление» 4/5 (16), «Божественное вдохновение» 2/5 (4) и «Небесный шаг» 3/3 (30).',
      true,
    ),
  },
  'eo-333': {
    evolution: SA_333_EVOLUTION_BRANCHES['war-flame'],
    enlightenment: makeSaEnlightenment(
      'inner-source',
      '100 / 101 оч. (остаток 1 очко): полная ветка «Путь Отрешения» (96 оч.) и «Внутренний источник» 2/5 (+1,6% урона и +2,0% набора шэнь) для быстрого выхода на 10 000 / 20 000 / 30 000 шэнь.',
    ),
    leap: makeSaLeap(
      '70 / 70 оч.: «Несравненная сила» 5/5 (20), «Стремительное восстановление» 4/5 (16), «Божественное вдохновение» 2/5 (4) и «Небесный шаг» 3/3 (30).',
      false,
    ),
  },
};

export function getArkPassiveTree(spec: SpecId, core: CoreId): ArkPassiveTreeData {
  return ARK_PASSIVE_TREES[`${spec}-${core}`];
}
