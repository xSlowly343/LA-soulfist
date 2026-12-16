import type {
  ArdopinWindow,
  BossArdopinTiming,
  BossGatePlan,
  BuildKey,
  CoreId,
  HypeLevel,
  RaidBossGuide,
  RaidBossId,
  RotationContext,
  RotationScenario,
  RotationStep,
} from '@/types/soulfist';

const ARDOPIN_LABEL = 'Ардопин-Х · 10 с (+30% АТК, +20% скор.)';

const SKILL_RU: Record<string, string> = {
  'ardopin-x': 'Ардопин-Х',
  'hype-3': '3-я ступень Силы',
  'end-hype': 'Досрочная отмена Силы',
  'world-decimation': 'Абсолютная Сила',
  'decimation-ray': 'Призрак Силы',
  'sky-slash': 'Спирали Силы',
  'heavenly-spiral-palm': 'Кармическая буря',
  'force-orb': 'Алая хризантема',
  'energy-blast': 'Сметающая волна',
  'tempest-blast': 'Нить смерти',
  'energy-bullet': 'Тройная вспышка',
  'skysplitting-fist': 'Взмах богомола',
  'yin-yang-palm': 'Печать Двух Начал',
  'flash-step': 'Мерцающий шаг',
  'lightning-palm': 'Дыхание смерти',
  'bolting-crash': 'Нокаутирующий прием',
  'celestial-palm': 'Длань судьбы',
  'illusion-strike': 'Запретное святилище',
  'merciless-pummel': 'Пламенный танец',
  'shadowbreaker': 'Грозовые раскаты',
  'rule-the-world': 'Властная поступь',
  'supreme-technique': 'Шаг отступника',
  'supreme-palm': 'Касание отступника',
  'supreme-godfist': 'Венец отступника',
  'supernova-purgation-ray': 'Сметающие потоки',
};

interface StepBlueprint {
  t: number;
  dur: number;
  skillId: string;
  label?: string;
  phase?: string;
  hype?: HypeLevel;
  destiny?: string;
  note: string;
  buff?: boolean;
  key?: boolean;
  excluded?: boolean;
  cancel?: string;
  hypeDelta?: number;
  hypeBudget?: number;
  shenStars?: 0 | 1 | 2 | 3;
  shenValue?: number;
}

interface ScenarioMeta {
  id: string;
  title: string;
  context: RotationContext;
  summary: string;
  coreDifferences?: string;
  trailingCancelNote?: string;
  preHyperNote?: string;
}

const r1 = (v: number): number => Math.round(v * 10) / 10;

function makeArdopinWindow(startSec: number): ArdopinWindow {
  return { startSec: r1(startSec), durationSec: 10, label: ARDOPIN_LABEL };
}

function makePreHyperStep(note: string, shenStars: 0 | 1 | 2 | 3, shenValue: number): StepBlueprint {
  return {
    t: 0.0,
    dur: 5.2,
    skillId: 'supernova-purgation-ray',
    phase: 'Архипробуждение',
    hype: 0,
    shenStars,
    shenValue,
    destiny: 'Подготовка',
    buff: false,
    excluded: true,
    note,
  };
}

function createScenario(
  meta: ScenarioMeta,
  core: CoreId,
  ardopinStartSec: number,
  totalDurationSec: number,
  buffWindow: { start: number; end: number; label: string },
  defaults: { hype: HypeLevel; destiny: string },
  list: StepBlueprint[],
): RotationScenario {
  const steps: RotationStep[] = list.map((s, idx) => {
    const order = idx + 1;
    return {
      id: `${meta.id}-s${order}`,
      order,
      timestampSec: r1(s.t),
      durationSec: r1(s.dur),
      phaseLabel: s.phase ?? 'Ардопин-Х',
      skillId: s.skillId,
      skillName: { ru: s.label ?? SKILL_RU[s.skillId] ?? s.skillId },
      iconKey: s.skillId,
      hypeLevel: s.hype ?? defaults.hype,
      adrenalineStacks: 6,
      destinyState: s.destiny ?? defaults.destiny,
      isBuffWindow: s.buff ?? true,
      isKeyBurst: s.key,
      ardopinExcluded: s.excluded,
      cancelHint: s.cancel,
      hypeTimeDeltaSec: s.hypeDelta,
      hypeBudgetSec: s.hypeBudget,
      shenStars: s.shenStars,
      shenValue: s.shenValue,
      note: s.note,
    };
  });

  return {
    id: meta.id,
    title: meta.title,
    context: meta.context,
    applicableCores: [core],
    totalDurationSec: r1(totalDurationSec),
    buffWindowSec: buffWindow,
    ardopinWindow: makeArdopinWindow(ardopinStartSec),
    summary: meta.summary,
    coreDifferences: meta.coreDifferences,
    steps,
  };
}

/* ============================================================================
   Фабрики компактных сценариев под 10-секундный «Ардопин-Х» для всех 6 сборок
   ============================================================================ */

function buildRs111Scenario(meta: ScenarioMeta, mode: 'bomb' | 'cycle'): RotationScenario {
  const def = { hype: 3 as HypeLevel, destiny: 'Активно: Небесное дао' };
  if (mode === 'cycle') {
    const steps: StepBlueprint[] = [
      { t: 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', hype: 0, destiny: 'Подготовка', buff: false, note: 'Синергия +6% и продление 6/6 Адреналина.' },
      { t: 0.7, dur: 0.4, skillId: 'hype-3', phase: '3-я ступень', hypeBudget: 200, destiny: 'Запуск: Небесное дао', excluded: true, note: 'Вход в 3-ю ступень Силы без траты стаков.' },
      { t: 1.3, dur: 0.4, skillId: 'ardopin-x', hypeBudget: 199, note: 'Активация 10-секундного окна под усиления поддержки.' },
      { t: 1.9, dur: 1.0, skillId: 'sky-slash', hypeDelta: -20, hypeBudget: 178, key: true, note: 'Главное Архиумение под полным +30% АТК.' },
      { t: 3.1, dur: 0.9, skillId: 'heavenly-spiral-palm', hypeDelta: -20, hypeBudget: 157, key: true, note: 'Удар Силы с бонусом «Небесного дао».' },
      { t: 4.2, dur: 0.8, skillId: 'tempest-blast', hypeDelta: -20, hypeBudget: 136, key: true, note: 'Дальний выстрел Умения Силы.' },
      { t: 5.2, dur: 0.7, skillId: 'skysplitting-fist', hypeBudget: 135, note: 'Обычное умение: восполняет ки и накладывает кровотечение.' },
      { t: 6.1, dur: 0.7, skillId: 'force-orb', hypeDelta: -20, hypeBudget: 114, note: 'Быстрый запуск Хризантемы до повторного отката.' },
      { t: 7.0, dur: 0.6, skillId: 'yin-yang-palm', hypeBudget: 113, note: 'Восстановление ки перед потоковым лучом.' },
      { t: 7.8, dur: 2.3, skillId: 'energy-blast', hypeDelta: -20, hypeBudget: 92, key: true, note: 'Полный поток Волны ускорен +20% скоростью зелья.' },
      { t: 10.3, dur: 0.5, skillId: 'flash-step', hypeBudget: 90, note: 'Обновление синергии +6% перед финальным ударом.' },
      { t: 11.0, dur: 0.7, skillId: 'force-orb', label: 'Алая хризантема #2', phase: 'Завершение', hypeDelta: -20, hypeBudget: 69, note: 'Повторная Хризантема на излёте 10 с зелья.' },
    ];
    if (meta.trailingCancelNote) {
      steps.push({ t: 12.0, dur: 0.4, skillId: 'end-hype', phase: 'Сброс Силы', hype: 'exhaustion', hypeBudget: 0, destiny: 'Переход в усталость', buff: false, excluded: true, note: meta.trailingCancelNote });
    }
    return createScenario(meta, '111', 1.3, 13.0, { start: 0.7, end: 11.8, label: 'Небесное дао (+20% урона)' }, def, steps);
  }

  const steps: StepBlueprint[] = [
    { t: 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', hype: 0, destiny: 'Подготовка', buff: false, note: 'Сближение и синергия +6% при готовых 6/6 Адреналина.' },
    { t: 0.7, dur: 0.4, skillId: 'hype-3', phase: '3-я ступень', hypeBudget: 200, destiny: 'Запуск: Небесное дао (−28% КД)', excluded: true, note: 'Включает 3-ю ступень и срез КД «Абсолютной Силы».' },
    { t: 1.3, dur: 3.6, skillId: 'world-decimation', phase: 'Пробуждение', hypeBudget: 199, key: true, cancel: 'Пейте «Ардопин-Х» под конец прокаста сферы (за 0,6 с до взрыва)', note: 'Урон считается при взрыве (~4,9 с): зелье за 0,6 с до взрыва экономит 3 с окна.' },
    { t: 4.3, dur: 0.4, skillId: 'ardopin-x', hypeBudget: 196, destiny: 'Пик: Небесное дао', note: 'Выпивается под конец прокаста сферы (за 0,6 с до взрыва) — усиливает и сферу, и 7 умений.' },
    { t: 5.1, dur: 1.0, skillId: 'sky-slash', hypeDelta: -20, hypeBudget: 176, key: true, note: 'Сразу после прилёта сферы под полным +30% АТК.' },
    { t: 6.3, dur: 0.9, skillId: 'heavenly-spiral-palm', hypeDelta: -20, hypeBudget: 155, key: true, note: 'Основной удар Силы с бонусом «Небесного дао».' },
    { t: 7.4, dur: 0.8, skillId: 'tempest-blast', hypeDelta: -20, hypeBudget: 134, key: true, note: 'Быстрый дальний залп Силы.' },
    { t: 8.4, dur: 0.7, skillId: 'skysplitting-fist', hypeBudget: 133, note: 'Залив ки и кровотечение между умениями Силы.' },
    { t: 9.3, dur: 0.7, skillId: 'force-orb', hypeDelta: -20, hypeBudget: 112, note: 'Короткий залп под усиление.' },
    { t: 10.2, dur: 0.5, skillId: 'flash-step', hypeBudget: 111, note: 'Обновление синергии +6% и срабатывание руны.' },
    { t: 10.9, dur: 0.6, skillId: 'yin-yang-palm', hypeBudget: 110, note: 'Быстрый залив ки перед потоком Волны.' },
    { t: 11.7, dur: 2.3, skillId: 'energy-blast', hypeDelta: -20, hypeBudget: 89, key: true, note: 'Завершает 10-секундное окно мощным лучом.' },
  ];
  if (meta.trailingCancelNote) {
    steps.push({ t: 14.5, dur: 0.4, skillId: 'end-hype', phase: 'Сброс Силы', hype: 'exhaustion', hypeBudget: 0, destiny: 'Переход в усталость', buff: false, excluded: true, note: meta.trailingCancelNote });
  }
  return createScenario(meta, '111', 4.3, 15.5, { start: 0.7, end: 14.3, label: 'Небесное дао + взрыв сферы' }, def, steps);
}

function buildRs222Scenario(meta: ScenarioMeta, mode: 'bomb' | 'cycle'): RotationScenario {
  const def = { hype: 3 as HypeLevel, destiny: 'Активно: Излучение ки' };
  if (mode === 'cycle') {
    const steps: StepBlueprint[] = [
      { t: 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', hype: 0, destiny: 'Подготовка', buff: false, note: 'Синергия +6% и продление 6/6 Адреналина.' },
      { t: 0.7, dur: 0.4, skillId: 'hype-3', phase: '3-я ступень', hypeBudget: 200, destiny: 'Запуск: Излучение ки', excluded: true, note: 'Включает +10% скорости тройке лучей и срез −0,5 с КД.' },
      { t: 1.3, dur: 0.4, skillId: 'ardopin-x', hypeBudget: 199, note: 'Зелье ускоряет 2,9-секундную Волну до капа 140%.' },
      { t: 1.9, dur: 0.9, skillId: 'heavenly-spiral-palm', hypeDelta: -20, hypeBudget: 178, key: true, note: 'Открывает связку лучей и уходит на откат первой.' },
      { t: 3.0, dur: 0.7, skillId: 'force-orb', hypeDelta: -20, hypeBudget: 157, note: 'Быстрый удар между Бурей и Нитью.' },
      { t: 3.9, dur: 0.8, skillId: 'tempest-blast', hypeDelta: -20, hypeBudget: 136, key: true, note: 'Второй луч с бонусом Звезды.' },
      { t: 4.9, dur: 1.0, skillId: 'sky-slash', hypeDelta: -20, hypeBudget: 115, key: true, note: 'Архиумение на пике усилений поддержки.' },
      { t: 6.1, dur: 0.7, skillId: 'skysplitting-fist', phase: 'Срез КД', hypeBudget: 114, destiny: 'Активно: Излучение ки (−0,5 с)', note: 'Обычное умение режет КД Бури, Волны и Нити на 0,5 с.' },
      { t: 7.0, dur: 0.6, skillId: 'yin-yang-palm', phase: 'Срез КД', hypeBudget: 113, destiny: 'Активно: Излучение ки (−0,5 с)', note: 'Второй срез КД и залив ки перед долгим потоком.' },
      { t: 7.8, dur: 2.9, skillId: 'energy-blast', label: 'Сметающая волна (поток 2,9 с)', hypeDelta: -20, hypeBudget: 92, destiny: 'Пик: Излучение ки', key: true, note: 'Полный поток 3-3-1 (2,9 с) — главный удар 222-й сборки.' },
      { t: 10.9, dur: 0.5, skillId: 'flash-step', phase: 'Срез КД', hypeBudget: 89, note: 'Обновление синергии и добор среза КД.' },
      { t: 11.6, dur: 0.4, skillId: 'end-hype', phase: 'Сброс Силы', hype: 'exhaustion', hypeBudget: 0, destiny: 'Переход в усталость', buff: false, excluded: true, note: meta.trailingCancelNote ?? 'Плановая ручная отмена Силы каждые 17–18 с ради свежего цикла.' },
    ];
    return createScenario(meta, '222', 1.3, 13.0, { start: 0.7, end: 11.4, label: 'Излучение ки (+10% скор. лучей)' }, def, steps);
  }

  const steps: StepBlueprint[] = [
    { t: 0.0, dur: 0.5, skillId: 'bolting-crash', phase: 'Подготовка', hype: 0, destiny: 'Подготовка', buff: false, note: 'Быстрый выпад при 6/6 Адреналина и проверка контратаки.' },
    { t: 0.7, dur: 0.4, skillId: 'hype-3', phase: '3-я ступень', hypeBudget: 200, destiny: 'Запуск: Излучение ки', excluded: true, note: 'Включает 3-ю ступень и ускорение тройки лучей.' },
    { t: 1.3, dur: 4.2, skillId: 'world-decimation', phase: 'Пробуждение', hypeBudget: 199, key: true, cancel: 'Пейте «Ардопин-Х» через 3,6 с после броска сферы', note: 'В 222 сфера падает ~4,2 с — зелье пьётся перед самым взрывом.' },
    { t: 4.9, dur: 0.4, skillId: 'ardopin-x', hypeBudget: 195, destiny: 'Пик: Излучение ки', note: 'Накрывает взрыв сферы, Бурю, Хризантему, 2,9 с Волну и Спирали.' },
    { t: 5.7, dur: 0.9, skillId: 'heavenly-spiral-palm', hypeDelta: -20, hypeBudget: 175, key: true, note: 'Первый луч сразу после падения сферы.' },
    { t: 6.8, dur: 0.7, skillId: 'force-orb', hypeDelta: -20, hypeBudget: 154, note: 'Короткий удар Силы перед потоковой Волной.' },
    { t: 7.7, dur: 2.9, skillId: 'energy-blast', label: 'Сметающая волна (поток 2,9 с)', hypeDelta: -20, hypeBudget: 133, destiny: 'Пик: Излучение ки', key: true, note: 'Поток 3-3-1 держите до конца ради +12% бонуса Звезды.' },
    { t: 10.8, dur: 1.0, skillId: 'sky-slash', hypeDelta: -20, hypeBudget: 110, key: true, note: 'Спирали Силы сразу после завершения потока.' },
    { t: 12.0, dur: 0.6, skillId: 'yin-yang-palm', phase: 'Срез КД', hypeBudget: 109, destiny: 'Активно: Излучение ки (−0,5 с)', note: 'Обычное умение режет КД лучам и восполняет ки.' },
    { t: 12.8, dur: 0.8, skillId: 'tempest-blast', hypeDelta: -20, hypeBudget: 88, key: true, note: 'Третий луч успевает лечь внутри 10 с «Ардопина-Х».' },
    { t: 13.8, dur: 0.7, skillId: 'skysplitting-fist', phase: 'Срез КД', hypeBudget: 87, destiny: 'Активно: Излучение ки (−0,5 с)', note: 'Срез КД и кровотечение на излёте окна.' },
    { t: 14.7, dur: 0.5, skillId: 'flash-step', phase: 'Срез КД', hypeBudget: 86, note: 'Синергия +6% и завершение 10-секундного отрезка.' },
  ];
  if (meta.trailingCancelNote) {
    steps.push({ t: 15.4, dur: 0.4, skillId: 'end-hype', phase: 'Сброс Силы', hype: 'exhaustion', hypeBudget: 0, destiny: 'Переход в усталость', buff: false, excluded: true, note: meta.trailingCancelNote });
  }
  return createScenario(meta, '222', 4.9, 16.5, { start: 0.7, end: 15.0, label: 'Излучение ки + взрыв сферы' }, def, steps);
}

function buildRs333Scenario(meta: ScenarioMeta, mode: 'bomb' | 'barrage'): RotationScenario {
  const def = { hype: 3 as HypeLevel, destiny: 'Активно: Упоение мощью' };
  if (mode === 'barrage') {
    const steps: StepBlueprint[] = [
      { t: 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', hype: 0, destiny: 'Подготовка', buff: false, note: 'Синергия +6% и продление 6/6 Адреналина.' },
      { t: 0.7, dur: 0.4, skillId: 'hype-3', phase: '3-я ступень', hypeBudget: 200, excluded: true, note: 'Вход в 3-ю ступень без задержек.' },
      { t: 1.3, dur: 0.4, skillId: 'ardopin-x', hypeBudget: 199, note: 'Пулемётный залп: 9 боевых умений за 10 с.' },
      { t: 1.9, dur: 0.6, skillId: 'force-orb', label: 'Алая хризантема #1', hypeDelta: -20, hypeBudget: 178, destiny: 'Счётчик 1/2', key: true, note: 'Ставьте Хризантему на КД первой ради среза −1,5 с.' },
      { t: 2.7, dur: 1.0, skillId: 'sky-slash', hypeDelta: -20, hypeBudget: 157, destiny: 'Предназначение: 2/2 (−1,5 с КД)', key: true, note: 'Архиумение активирует «Упоение мощью» и режет КД Хризантемы.' },
      { t: 3.9, dur: 0.6, skillId: 'energy-bullet', label: 'Тройная вспышка #1', hypeDelta: 3, hypeBudget: 159, destiny: 'Счётчик 1/2 (+3 с бюджета)', note: 'Возвращает +3 с бюджета Силы и держит высокий темп.' },
      { t: 4.7, dur: 0.9, skillId: 'heavenly-spiral-palm', hypeDelta: -20, hypeBudget: 138, destiny: 'Предназначение: 2/2 (−1,5 с КД)', key: true, note: 'Мощный удар Силы и второй срез КД.' },
      { t: 5.8, dur: 0.8, skillId: 'tempest-blast', hypeDelta: -20, hypeBudget: 117, destiny: 'Счётчик 1/2', key: true, note: 'Быстрый дальний залп Силы.' },
      { t: 6.8, dur: 0.6, skillId: 'energy-bullet', label: 'Тройная вспышка #2', hypeDelta: 3, hypeBudget: 119, destiny: 'Предназначение: 2/2 (−1,5 с КД)', note: 'Возврат +3 с и моментальный откат второй Хризантемы.' },
      { t: 7.6, dur: 0.6, skillId: 'force-orb', label: 'Алая хризантема #2', hypeDelta: -20, hypeBudget: 98, destiny: 'Счётчик 1/2', key: true, note: 'Повторная Хризантема сразу после среза КД.' },
      { t: 8.4, dur: 1.0, skillId: 'energy-blast', label: 'Сметающая волна (мгнов.)', hypeDelta: -20, hypeBudget: 77, destiny: 'Предназначение: 2/2 (−1,5 с КД)', key: true, note: 'Мгновенный удар 3-1-2 за 1,0 с (без удержания).' },
      { t: 9.6, dur: 0.7, skillId: 'skysplitting-fist', hypeBudget: 76, note: 'Кровотечение и поддержка ритма.' },
      { t: 10.5, dur: 0.6, skillId: 'energy-bullet', label: 'Тройная вспышка #3', hypeDelta: 3, hypeBudget: 78, destiny: 'Счётчик 1/2 (+3 с бюджета)', note: 'Девятое умение в 10 с окне возвращает +3 с бюджета.' },
    ];
    if (meta.trailingCancelNote) {
      steps.push({ t: 11.4, dur: 0.4, skillId: 'end-hype', phase: 'Сброс Силы', hype: 'exhaustion', hypeBudget: 0, destiny: 'Переход в усталость', buff: false, excluded: true, note: meta.trailingCancelNote });
    }
    return createScenario(meta, '333', 1.3, 12.5, { start: 0.7, end: 11.3, label: 'Упоение мощью (пулемёт 9 умений)' }, def, steps);
  }

  const steps: StepBlueprint[] = [
    { t: 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', hype: 0, destiny: 'Подготовка', buff: false, note: 'Синергия +6% при предпульных 6/6 Адреналина.' },
    { t: 0.7, dur: 0.4, skillId: 'hype-3', phase: '3-я ступень', hypeBudget: 200, excluded: true, note: 'Мгновенный вход в 3-ю ступень Силы.' },
    { t: 1.3, dur: 0.6, skillId: 'force-orb', label: 'Алая хризантема #1', phase: 'Прекаст', hypeDelta: -20, hypeBudget: 179, destiny: 'Счётчик 1/2', note: 'Ставится на КД до броска сферы ради отката после взрыва.' },
    { t: 2.1, dur: 0.6, skillId: 'energy-bullet', label: 'Тройная вспышка #1', phase: 'Прекаст', hypeDelta: 3, hypeBudget: 181, destiny: 'Предназначение: 2/2 (−1,5 с КД)', note: 'Возвращает +3 с бюджета и срезает КД Хризантемы.' },
    { t: 2.9, dur: 4.2, skillId: 'world-decimation', phase: 'Пробуждение', hypeBudget: 180, key: true, cancel: 'Пейте «Ардопин-Х» через 3,6 с после броска сферы', note: 'Сфера летит ~4,2 с — зелье пьётся перед самым прилётом.' },
    { t: 6.5, dur: 0.4, skillId: 'ardopin-x', hypeBudget: 176, destiny: 'Пик: Упоение мощью', note: 'Накрывает взрыв «Абсолютной Силы» и 8 быстрых умений.' },
    { t: 7.3, dur: 1.0, skillId: 'sky-slash', hypeDelta: -20, hypeBudget: 155, destiny: 'Счётчик 1/2', key: true, note: 'Архиумение мгновенно после падения сферы.' },
    { t: 8.5, dur: 0.6, skillId: 'energy-bullet', label: 'Тройная вспышка #2', hypeDelta: 3, hypeBudget: 157, destiny: 'Предназначение: 2/2 (−1,5 с КД)', note: 'Возврат +3 с бюджета и ускорение цикла.' },
    { t: 9.3, dur: 0.6, skillId: 'force-orb', label: 'Алая хризантема #2', hypeDelta: -20, hypeBudget: 136, destiny: 'Счётчик 1/2', key: true, note: 'Свежая Хризантема под +30% АТК.' },
    { t: 10.1, dur: 0.9, skillId: 'heavenly-spiral-palm', hypeDelta: -20, hypeBudget: 115, destiny: 'Предназначение: 2/2 (−1,5 с КД)', key: true, note: 'Буря запускает очередной срез КД.' },
    { t: 11.2, dur: 0.6, skillId: 'energy-bullet', label: 'Тройная вспышка #3', hypeDelta: 3, hypeBudget: 117, destiny: 'Счётчик 1/2 (+3 с бюджета)', note: 'Поддержка бюджета и урона в плотном окне.' },
    { t: 12.0, dur: 0.8, skillId: 'tempest-blast', hypeDelta: -20, hypeBudget: 96, destiny: 'Предназначение: 2/2 (−1,5 с КД)', key: true, note: 'Дальний выстрел Нитью смерти.' },
    { t: 13.0, dur: 1.0, skillId: 'energy-blast', label: 'Сметающая волна (мгнов.)', hypeDelta: -20, hypeBudget: 75, destiny: 'Счётчик 1/2', key: true, note: 'Мгновенная Волна 3-1-2 за 1,0 с внутри 10 с окна.' },
  ];
  steps.push(
    meta.trailingCancelNote
      ? { t: 14.5, dur: 0.4, skillId: 'end-hype', phase: 'Сброс Силы', hype: 'exhaustion', hypeBudget: 0, destiny: 'Переход в усталость', buff: false, excluded: true, note: meta.trailingCancelNote }
      : { t: 14.2, dur: 0.7, skillId: 'skysplitting-fist', hypeBudget: 74, note: 'Взмах закрывает серию на границе 10 с зелья.' },
  );
  return createScenario(meta, '333', 6.5, 17.5, { start: 0.7, end: 16.5, label: 'Упоение мощью + взрыв сферы' }, def, steps);
}

function buildEo111Scenario(meta: ScenarioMeta): RotationScenario {
  const t0 = meta.preHyperNote ? 5.6 : 0.0;
  const steps: StepBlueprint[] = meta.preHyperNote ? [makePreHyperStep(meta.preHyperNote, 1, 14000)] : [];
  steps.push(
    { t: t0 + 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', shenStars: 1, shenValue: 15200, destiny: 'Подготовка', buff: false, note: 'Синергия +6% при готовых 6/6 Адреналина («Призрак Силы» отложен).' },
    { t: t0 + 0.7, dur: 0.4, skillId: 'ardopin-x', shenStars: 1, shenValue: 15200, note: '10-секундное окно под две усиленные «Длани судьбы» и 3-ю ступень.' },
    { t: t0 + 1.3, dur: 0.6, skillId: 'celestial-palm', label: 'Длань судьбы #1', shenStars: 1, shenValue: 17100, destiny: 'Активно: Величие пустоты (+22%)', key: true, note: 'Главное обычное умение сборки (+22% от «Мудры гибели»).' },
    { t: t0 + 2.1, dur: 0.7, skillId: 'skysplitting-fist', shenStars: 1, shenValue: 19300, destiny: 'Активно: Величие пустоты (+10%)', key: true, note: 'Крупный набор шэнь и усиленный урон ядра.' },
    { t: t0 + 3.0, dur: 1.2, skillId: 'rule-the-world', shenStars: 2, shenValue: 22400, key: true, note: 'Архиумение под полным +30% АТК.' },
    { t: t0 + 4.4, dur: 0.6, skillId: 'yin-yang-palm', shenStars: 2, shenValue: 24500, note: 'Быстрый добор шэнь к 3-му сегменту.' },
    { t: t0 + 5.2, dur: 0.7, skillId: 'merciless-pummel', shenStars: 2, shenValue: 26400, note: 'Серия ударов под усилением обычных умений.' },
    { t: t0 + 6.1, dur: 0.7, skillId: 'supreme-palm', label: 'Касание отступника (2-я ст.)', phase: 'Серия Отрешения', hype: 3, shenStars: 2, shenValue: 27150, destiny: 'Обновление: Величие пустоты', key: true, note: 'Возвращает +750 шэнь и режет КД обычных умений на 3,0 с.' },
    { t: t0 + 7.0, dur: 1.0, skillId: 'supreme-godfist', label: 'Венец отступника (3-я ст.)', phase: 'Серия Отрешения', hype: 3, shenStars: 0, shenValue: 0, destiny: 'Пик: Мудра гибели (+38,5%)', key: true, note: 'Главный удар Отрешения, сбрасывает шкалу шэнь в 0.' },
    { t: t0 + 8.2, dur: 0.6, skillId: 'celestial-palm', label: 'Длань судьбы #2', shenStars: 0, shenValue: 1900, destiny: 'Активно: Величие пустоты (+22%)', key: true, note: 'Повторная «Длань судьбы» после среза КД внутри 10 с окна.' },
    { t: t0 + 9.0, dur: 0.6, skillId: 'illusion-strike', shenStars: 0, shenValue: 3500, note: 'Кровотечение и быстрый набор нового цикла.' },
    { t: t0 + 9.8, dur: 0.7, skillId: 'shadowbreaker', shenStars: 0, shenValue: 5100, note: 'Закрывает 10-секундное окно («Призрак Силы» позже вне зелья).' },
  );
  return createScenario(meta, '111', t0 + 0.7, t0 + 11.5, { start: t0 + 0.7, end: t0 + 10.7, label: 'Величие пустоты + Длань ×2' }, { hype: 0, destiny: 'Активно: Величие пустоты' }, steps);
}

function buildEo222Scenario(meta: ScenarioMeta, mode: 'trio-first' | 'z-first'): RotationScenario {
  const t0 = meta.preHyperNote ? 5.6 : 0.0;
  const steps: StepBlueprint[] = meta.preHyperNote ? [makePreHyperStep(meta.preHyperNote, 3, 30000)] : [];
  if (mode === 'z-first') {
    steps.push(
      { t: t0 + 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', shenStars: 3, shenValue: 30000, destiny: 'Готовы 3 сегмента шэнь', buff: false, note: 'Синергия +6% при предзаряженных 30 000 шэнь («Призрак Силы» отложен).' },
      { t: t0 + 0.7, dur: 0.4, skillId: 'ardopin-x', shenStars: 3, shenValue: 30000, destiny: 'Готовы 3 сегмента шэнь', note: 'Тройная серия Отрешения даёт свыше 60% урона окна.' },
      { t: t0 + 1.3, dur: 0.6, skillId: 'celestial-palm', shenStars: 3, shenValue: 30000, destiny: 'Готовы 3 сегмента шэнь', note: 'Короткий удар на вход в усиления поддержки.' },
      { t: t0 + 2.1, dur: 0.6, skillId: 'supreme-technique', label: 'Шаг отступника (залп #1)', phase: 'Серия Отрешения', hype: 3, shenStars: 3, shenValue: 30000, destiny: 'Сокровище отрёкшихся 1/3 (+6%)', key: true, note: 'Без пауз и вставок обычных умений между ударами серии.' },
      { t: t0 + 2.9, dur: 0.6, skillId: 'supreme-palm', label: 'Касание отступника (залп #2)', phase: 'Серия Отрешения', hype: 3, shenStars: 3, shenValue: 30000, destiny: 'Сокровище отрёкшихся 2/3 (+12%)', key: true, note: 'Мгновенное продолжение связки под щитом стойки.' },
      { t: t0 + 3.7, dur: 1.0, skillId: 'supreme-godfist', label: 'Венец отступника (залп #3)', phase: 'Серия Отрешения', hype: 3, shenStars: 0, shenValue: 0, destiny: 'Пик: Сокровище 3/3 (+18%)', key: true, note: 'Срезает −9 с КД обычным умениям и −12 с «Властной поступи».' },
      { t: t0 + 4.9, dur: 0.5, skillId: 'bolting-crash', shenStars: 0, shenValue: 2200, note: 'Быстрый старт нового оборота после сброса КД.' },
      { t: t0 + 5.6, dur: 0.7, skillId: 'skysplitting-fist', shenStars: 0, shenValue: 5400, key: true, note: 'Тяжёлое трио #1 сразу после отката.' },
      { t: t0 + 6.5, dur: 0.6, skillId: 'yin-yang-palm', shenStars: 0, shenValue: 8200, key: true, note: 'Тяжёлое трио #2 под полным зельем.' },
      { t: t0 + 7.3, dur: 0.7, skillId: 'merciless-pummel', shenStars: 1, shenValue: 11200, note: 'Тяжёлое трио #3 пробивает 1-й сегмент.' },
      { t: t0 + 8.2, dur: 1.2, skillId: 'rule-the-world', shenStars: 1, shenValue: 14500, key: true, note: '«Властная поступь» внутри 10 с окна после среза КД.' },
      { t: t0 + 9.6, dur: 0.6, skillId: 'illusion-strike', shenStars: 1, shenValue: 16800, note: 'Закрывает окно («Призрак Силы» сдаётся на 13–19 с без зелья).' },
    );
  } else {
    steps.push(
      { t: t0 + 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', shenStars: 2, shenValue: 20500, destiny: 'Подготовка', buff: false, note: 'Синергия +6% на входе в окно.' },
      { t: t0 + 0.7, dur: 0.4, skillId: 'ardopin-x', shenStars: 2, shenValue: 20500, destiny: 'Подготовка', note: 'Сжимает тяжёлое трио, «Поступь» и 3 удара Отрешения в одно окно.' },
      { t: t0 + 1.3, dur: 0.7, skillId: 'skysplitting-fist', label: 'Взмах богомола #1', shenStars: 2, shenValue: 23500, key: true, note: 'Тяжёлое трио #1 до сброса КД Венцом.' },
      { t: t0 + 2.1, dur: 0.6, skillId: 'yin-yang-palm', label: 'Печать Двух Начал #1', shenStars: 2, shenValue: 26100, key: true, note: 'Тяжёлое трио #2.' },
      { t: t0 + 2.9, dur: 0.7, skillId: 'merciless-pummel', shenStars: 2, shenValue: 28600, note: 'Тяжёлое трио #3 подводит шкалу к максимуму.' },
      { t: t0 + 3.8, dur: 0.5, skillId: 'bolting-crash', shenStars: 3, shenValue: 30000, destiny: 'Готовы 3 сегмента шэнь', note: 'Закрывает полные 30 000 шэнь.' },
      { t: t0 + 4.5, dur: 1.2, skillId: 'rule-the-world', shenStars: 3, shenValue: 30000, destiny: 'Готовы 3 сегмента шэнь', key: true, note: 'Ставится на КД строго ДО Венца ради среза −12 с.' },
      { t: t0 + 5.9, dur: 0.6, skillId: 'supreme-technique', label: 'Шаг отступника (залп #1)', phase: 'Серия Отрешения', hype: 3, shenStars: 3, shenValue: 30000, destiny: 'Сокровище отрёкшихся 1/3 (+6%)', key: true, note: 'Начало непрерывной серии 1→2→3.' },
      { t: t0 + 6.7, dur: 0.6, skillId: 'supreme-palm', label: 'Касание отступника (залп #2)', phase: 'Серия Отрешения', hype: 3, shenStars: 3, shenValue: 30000, destiny: 'Сокровище отрёкшихся 2/3 (+12%)', key: true, note: 'Ноль вставок между ударами Отрешения.' },
      { t: t0 + 7.5, dur: 1.0, skillId: 'supreme-godfist', label: 'Венец отступника (залп #3)', phase: 'Серия Отрешения', hype: 3, shenStars: 0, shenValue: 0, destiny: 'Пик: Сокровище 3/3 (+18%)', key: true, note: 'Мгновенно откатывает тяжёлое трио (−9 с КД) и Поступь (−12 с).' },
      { t: t0 + 8.7, dur: 0.7, skillId: 'skysplitting-fist', label: 'Взмах богомола #2', shenStars: 0, shenValue: 3000, destiny: 'Старт нового оборота', note: 'Повторный Взмах сразу после сброса внутри 10 с.' },
      { t: t0 + 9.6, dur: 0.6, skillId: 'yin-yang-palm', label: 'Печать Двух Начал #2', shenStars: 0, shenValue: 5600, destiny: 'Старт нового оборота', note: 'Финальный удар под завершение зелья.' },
    );
  }
  return createScenario(meta, '222', t0 + 0.7, t0 + 11.5, { start: t0 + 0.7, end: t0 + 10.7, label: 'Сокровище отрёкшихся + сброс КД' }, { hype: 0, destiny: 'Набор шэнь' }, steps);
}

function buildEo333Scenario(meta: ScenarioMeta): RotationScenario {
  const t0 = meta.preHyperNote ? 5.6 : 0.0;
  const steps: StepBlueprint[] = meta.preHyperNote ? [makePreHyperStep(meta.preHyperNote, 2, 23000)] : [];
  steps.push(
    { t: t0 + 0.0, dur: 0.5, skillId: 'flash-step', phase: 'Подготовка', shenStars: 2, shenValue: 23500, destiny: 'Священное равновесие готово', buff: false, note: 'Синергия +6% при 6/6 Адреналина («Призрак Силы» отложен на 13–19 с).' },
    { t: t0 + 0.7, dur: 0.4, skillId: 'ardopin-x', shenStars: 2, shenValue: 23500, destiny: 'Священное равновесие', note: 'Пиковая плотность: двойная «Печать Двух Начал», 3 ступени и «Поступь».' },
    { t: t0 + 1.3, dur: 0.7, skillId: 'supreme-technique', label: 'Шаг отступника (1-я ст.)', phase: 'Серия Отрешения', hype: 3, shenStars: 2, shenValue: 24500, destiny: 'Заряд Печати +35%', key: true, note: 'Заряжает первую Печать на +35% от «Баланса энергий».' },
    { t: t0 + 2.2, dur: 0.6, skillId: 'yin-yang-palm', label: 'Печать Двух Начал #1', shenStars: 2, shenValue: 27000, destiny: 'Новая гармония (+17% отступнику)', key: true, note: 'Ставится строго ДО «Касания» — уходит на КД и усиливает серию.' },
    { t: t0 + 3.0, dur: 0.7, skillId: 'supreme-palm', label: 'Касание отступника (2-я ст.)', phase: 'Серия Отрешения', hype: 3, shenStars: 3, shenValue: 30000, destiny: 'Двойной срез КД · Печать +52,5%', key: true, note: 'Режет КД Печати на −50% и заряжает вторую Печать на +52,5%.' },
    { t: t0 + 3.9, dur: 1.0, skillId: 'supreme-godfist', label: 'Венец отступника (3-я ст.)', phase: 'Серия Отрешения', hype: 3, shenStars: 0, shenValue: 0, destiny: 'Двойной срез КД Печати', key: true, note: 'Второй срез −50% КД Печати; сброс шкалы шэнь в 0.' },
    { t: t0 + 5.1, dur: 0.5, skillId: 'bolting-crash', phase: 'Быстрые умения', shenStars: 0, shenValue: 2200, destiny: 'Заряд Печати +52,5%', note: 'Быстрое умение #1 (КД 12 с) заполняет паузу до отката Печати.' },
    { t: t0 + 5.8, dur: 0.6, skillId: 'illusion-strike', phase: 'Быстрые умения', shenStars: 0, shenValue: 4100, destiny: 'Заряд Печати +52,5%', note: 'Быстрое умение #2 накладывает кровотечение.' },
    { t: t0 + 6.6, dur: 0.6, skillId: 'yin-yang-palm', label: 'Печать Двух Начал #2', shenStars: 0, shenValue: 6600, destiny: 'Пик: двойная Печать (+52,5%)', key: true, note: 'Двойная Печать за 4,4 с — главный источник урона 333-й сборки.' },
    { t: t0 + 7.4, dur: 1.2, skillId: 'rule-the-world', shenStars: 1, shenValue: 10200, destiny: 'Активно: Точка равновесия', key: true, note: '«Властная поступь» под +30% АТК добивает окно.' },
    { t: t0 + 8.8, dur: 0.7, skillId: 'skysplitting-fist', shenStars: 1, shenValue: 13200, note: 'Разгон следующего оборота шэнь под усилением.' },
    { t: t0 + 9.7, dur: 0.7, skillId: 'merciless-pummel', shenStars: 1, shenValue: 15800, note: 'Закрывает 10-секундный отрезок перед «Призраком Силы».' },
  );
  return createScenario(meta, '333', t0 + 0.7, t0 + 11.5, { start: t0 + 0.7, end: t0 + 10.7, label: 'Точка равновесия · двойная Печать' }, { hype: 0, destiny: 'Набор шэнь' }, steps);
}

/* ============================================================================
   Сборка всех 6 билдов × 3 окна «Ардопина-Х» для каждых врат без дублирования
   ============================================================================ */

interface WindowSlotSpec {
  key: 'start' | 'mid' | 'fin';
  context: RotationContext;
  slot: string;
  when: string;
  note: string;
  rsSlot?: string;
  rsWhen?: string;
  rsNote?: string;
  eoSlot?: string;
  eoWhen?: string;
  eoNote?: string;
  rs111Mode?: 'bomb' | 'cycle';
  rs222Mode?: 'bomb' | 'cycle';
  rs333Mode?: 'bomb' | 'barrage';
  eo222Mode?: 'trio-first' | 'z-first';
  rsTrailingCancelNote?: string;
  eoPreHyperNote?: string;
}

const KEY_SKILLS: Record<BuildKey, { primary: string[]; alt: string[] }> = {
  'rs-111': {
    primary: ['world-decimation', 'sky-slash', 'heavenly-spiral-palm', 'tempest-blast', 'force-orb', 'energy-blast'],
    alt: ['sky-slash', 'heavenly-spiral-palm', 'tempest-blast', 'force-orb', 'energy-blast'],
  },
  'rs-222': {
    primary: ['world-decimation', 'heavenly-spiral-palm', 'force-orb', 'energy-blast', 'sky-slash', 'tempest-blast'],
    alt: ['heavenly-spiral-palm', 'force-orb', 'tempest-blast', 'sky-slash', 'energy-blast'],
  },
  'rs-333': {
    primary: ['world-decimation', 'sky-slash', 'force-orb', 'energy-bullet', 'heavenly-spiral-palm', 'tempest-blast', 'energy-blast'],
    alt: ['force-orb', 'sky-slash', 'energy-bullet', 'heavenly-spiral-palm', 'tempest-blast', 'energy-blast'],
  },
  'eo-111': {
    primary: ['celestial-palm', 'skysplitting-fist', 'rule-the-world', 'supreme-palm', 'supreme-godfist'],
    alt: ['celestial-palm', 'skysplitting-fist', 'rule-the-world', 'supreme-palm', 'supreme-godfist'],
  },
  'eo-222': {
    primary: ['skysplitting-fist', 'yin-yang-palm', 'merciless-pummel', 'rule-the-world', 'supreme-technique', 'supreme-palm', 'supreme-godfist'],
    alt: ['supreme-technique', 'supreme-palm', 'supreme-godfist', 'skysplitting-fist', 'yin-yang-palm', 'rule-the-world'],
  },
  'eo-333': {
    primary: ['supreme-technique', 'yin-yang-palm', 'supreme-palm', 'supreme-godfist', 'rule-the-world'],
    alt: ['supreme-technique', 'yin-yang-palm', 'supreme-palm', 'supreme-godfist', 'rule-the-world'],
  },
};

const ALL_BUILD_KEYS: BuildKey[] = ['rs-111', 'rs-222', 'rs-333', 'eo-111', 'eo-222', 'eo-333'];

function makeGateWindows(
  gatePrefix: string,
  gateShortName: string,
  slots: [WindowSlotSpec, WindowSlotSpec, WindowSlotSpec],
): Record<BuildKey, BossArdopinTiming[]> {
  const result = {} as Record<BuildKey, BossArdopinTiming[]>;
  for (const bk of ALL_BUILD_KEYS) {
    const isRs = bk.startsWith('rs-');
    result[bk] = slots.map((spec) => {
      const slot = (isRs ? spec.rsSlot : spec.eoSlot) ?? spec.slot;
      const when = (isRs ? spec.rsWhen : spec.eoWhen) ?? spec.when;
      const note = (isRs ? spec.rsNote : spec.eoNote) ?? spec.note;
      const meta: ScenarioMeta = {
        id: `${gatePrefix}-${bk}-${spec.key}`,
        title: `${gateShortName}: ${slot}`,
        context: spec.context,
        summary: `${when}. ${note}`,
        coreDifferences: isRs
          ? 'Зелье «Ардопин-Х» при броске «Абсолютной Силы» пьётся под конец прокаста сферы (за 0,6 с до взрыва), чтобы захватить и взрыв, и последующие умения.'
          : '«Призрак Силы» не нажимается внутри «Ардопина-Х» — отдаётся позже (на 13–19 с) как батарейка шэнь.',
        trailingCancelNote: isRs ? spec.rsTrailingCancelNote : undefined,
        preHyperNote: !isRs ? spec.eoPreHyperNote : undefined,
      };
      const modes = {
        'rs-111': spec.rs111Mode ?? 'bomb',
        'rs-222': spec.rs222Mode ?? 'bomb',
        'rs-333': spec.rs333Mode ?? 'bomb',
        'eo-222': spec.eo222Mode ?? 'trio-first',
      };
      const scenario =
        bk === 'rs-111' ? buildRs111Scenario(meta, modes['rs-111'])
        : bk === 'rs-222' ? buildRs222Scenario(meta, modes['rs-222'])
        : bk === 'rs-333' ? buildRs333Scenario(meta, modes['rs-333'])
        : bk === 'eo-111' ? buildEo111Scenario(meta)
        : bk === 'eo-222' ? buildEo222Scenario(meta, modes['eo-222'])
        : buildEo333Scenario(meta);
      const useAlt =
        (bk === 'rs-111' && modes['rs-111'] === 'cycle') ||
        (bk === 'rs-222' && modes['rs-222'] === 'cycle') ||
        (bk === 'rs-333' && modes['rs-333'] === 'barrage') ||
        (bk === 'eo-222' && modes['eo-222'] === 'z-first');
      return { slot, when, note, skillIds: useAlt ? KEY_SKILLS[bk].alt : KEY_SKILLS[bk].primary, scenario };
    });
  }
  return result;
}

/* ============================================================================
   Главный каталог: 3 последних рейда × 2 врат × 2 сложности × 6 сборок
   ============================================================================ */

const SERCA_GATES: [BossGatePlan, BossGatePlan] = [
  {
    gateId: 'g1',
    gateLabel: 'Врата 1 · Ведьма агонии (х300)',
    difficultyNote: {
      heroic: 'В Героическом пауза х90 срабатывает почти всегда — держите третье зелье до полного выхода из неё.',
      nightmare: 'Сильные группы пробивают ведьму до ~х84 за первые 90 с и полностью пропускают фазу х90.',
    },
    phases: {
      heroic: [
        { trigger: 'х180 · ≥91 с', duration: '36 с пауза', action: 'Отменить 3-ю ступень Силы при входе и свести откаты к возврату', emphasis: 'phase' },
        { trigger: 'х160–х170', duration: 'Окно 10 с', action: 'Второй «Ардопин-Х» сразу после 36 с фазы х180 под усиления поддержки', emphasis: 'window' },
        { trigger: 'х90', duration: '30 с пауза', action: 'Внутри ложная щель 1–3 с — НЕ жать 3-ю ступень Силы и «Ардопин-Х»!', emphasis: 'warning' },
        { trigger: 'х40–х70', duration: 'Финал', action: 'Третий «Ардопин-Х» строго после полного выхода из фазы х90', emphasis: 'window' },
      ],
      nightmare: [
        { trigger: 'х180 · ≥91 с', duration: '36 с (пропуск х90!)', action: 'Фаза не начинается раньше 91 с — сильный отряд пробивает до ~х84 и пропускает х90', emphasis: 'phase' },
        { trigger: 'х160–х170', duration: 'Окно 10 с', action: 'Второй «Ардопин-Х» сразу после 36 с паузы х180 — главный пик урона', emphasis: 'window' },
        { trigger: 'х90', duration: '30 с (если без пропуска)', action: 'Ложная щель 1–3 с в середине: мгновенно отменить Силу, зелье не пить!', emphasis: 'warning' },
        { trigger: 'х40–х70', duration: 'Финал', action: 'Третий «Ардопин-Х» в добивание после выхода из фазы х90 (или сразу после 36 с)', emphasis: 'window' },
      ],
    },
    hyperRule: {
      rs: '«Творец звезд» не усиливается зельем и поддержкой — в Кошмарном его не нажимают (0%), отдавая приоритет «Абсолютной Силе».',
      eo: '«Сметающие потоки» не получают бонусов «Ардопина-Х»: на сильном убийстве пропускайте или сдавайте на х20–х40 вне зелья под Архиумение поддержки.',
    },
    windowsByBuild: makeGateWindows('serca-g1', 'Серка В1', [
      {
        key: 'start',
        context: 'opener',
        slot: 'Старт · х300',
        when: 'На 1–3 с боя сразу под стартовые усиления поддержки',
        note: 'Воплощение Силы входит с предпульными 6/6; Путь Отрешения откладывает «Призрак Силы» на 13–19 с.',
        rsNote: 'Вход с предпульными 6/6 Адреналина и броском «Абсолютной Силы» с зельем под конец прокаста.',
        eoNote: 'Предзаряд шэнь до боя, «Призрак Силы» убран на 13–19 с после 10 с окна.',
        eo222Mode: 'z-first',
      },
      {
        key: 'mid',
        context: 'standard-cycle',
        slot: 'Середина · х160–х170',
        when: 'Сразу на выходе из 36-секундной фазы х180',
        note: 'Все откаты и усиления поддержки сведены — главный синхронный пик боя.',
        rsNote: 'Обязательно отменяйте 3-ю ступень на входе в х180, чтобы выйти со свежей 3-й ступенью и второй сферой.',
        eoNote: 'Накопите 2–3 сегмента шэнь заранее и открывайте двойную Печать / тройную серию в первую секунду возврата.',
      },
      {
        key: 'fin',
        context: 'short-window',
        slot: 'Финал · х40–х70',
        when: 'Строго после полного выхода из 30-секундной фазы х90',
        note: 'Игнорируйте ложную щель 1–3 с в середине фазы х90 — не отдавайте туда 3-ю ступень и зелье.',
        rsNote: 'Срочно отмените Силу при входе в х90 (даже спустя 3–8 с); 222/333 добивают пулемётом, 111 — 3-й сферой.',
        rs222Mode: 'cycle',
        rs333Mode: 'barrage',
      },
    ]),
  },
  {
    gateId: 'g2',
    gateLabel: 'Врата 2 · Корвус (х300)',
    difficultyNote: {
      heroic: '«Печать» режет макс. ХП на −50%, «Оковы» пугают с 10 стаков. Главный сброс откатов — после фазы х120.',
      nightmare: 'ОПАСНО: «Печать» режет макс. ХП на −70%, «Оковы» стакают страх уже с 5 стаков! Пейте «Ардопин-Х» (−25% ХП) только под щитами поддержки.',
    },
    phases: {
      heroic: [
        { trigger: 'х270 · 15–25 с', duration: '7–9 с', action: 'Успеть отдать старт до х270 и отменить 3-ю ступень на паузе', emphasis: 'phase' },
        { trigger: 'х240', duration: '18–21 с', action: 'Обязательный сброс 3-й ступени; опциональное 2-е зелье на выходе', emphasis: 'phase' },
        { trigger: 'х120', duration: '13–17 с', action: 'Главный сброс цикла — лучшее окно для второго «Ардопина-Х» на х105–х115', emphasis: 'window' },
        { trigger: 'х50', duration: '7–8 с', action: 'Короткая пауза — третье зелье в добивание на х40–х65', emphasis: 'window' },
      ],
      nightmare: [
        { trigger: 'х270 · 15–25 с', duration: '7–9 с', action: 'Отдать старт до паузы; при «Печати» (−70% макс. ХП) пить зелье строго под щитом!', emphasis: 'warning' },
        { trigger: 'х240', duration: '18–21 с', action: 'Сбросить 3-ю ступень; беречься «Оков» (страх уже с 5 стаков!)', emphasis: 'warning' },
        { trigger: 'х120', duration: '13–17 с', action: 'Главный сброс: сразу после выхода открывается окно второго «Ардопина-Х» (х105–х115)', emphasis: 'window' },
        { trigger: 'х50 и х35', duration: '8–16 с', action: 'Кошмарная пауза х35 — подгадывайте третье зелье на х40–х65 под щитами поддержки', emphasis: 'warning' },
      ],
    },
    hyperRule: {
      rs: '«Творец звезд» не используется (0%): частые короткие паузы на х270, х240, х120 и х35 срывают длинное применение.',
      eo: 'В Кошмарном «Сметающие потоки» обычно пропускают (урон ниже обычного цикла); в Героическом сдавайте на х50–х105 без зелья под Архиумение поддержки.',
    },
    windowsByBuild: makeGateWindows('serca-g2', 'Серка В2', [
      {
        key: 'start',
        context: 'opener',
        slot: 'Старт · х300',
        when: 'В первые секунды боя строго до фазы х270 (15–25 с)',
        note: 'В Кошмарном проверяйте щит поддержки из-за штрафа −25% ХП и «Печати» (−70% макс. ХП).',
        rsNote: 'Успейте закрыть окно до х270 и сразу нажмите отмену Силы на 15–18 с.',
        rsTrailingCancelNote: 'Досрочная отмена Силы при входе Корвуса в фазу х270.',
        eo222Mode: 'z-first',
      },
      {
        key: 'mid',
        context: 'standard-cycle',
        slot: 'Середина · х105–х115',
        when: 'Сразу после 15-секундной фазы х120 (либо после х240)',
        note: 'Главный сброс механик — в Кошмарном пить «Ардопин-Х» только под щитом и без 5 стаков «Оков».',
        rsNote: 'Отмена Силы на х240 и х120 гарантирует свежую 3-ю ступень и вторую «Абсолютную Силу».',
      },
      {
        key: 'fin',
        context: 'short-window',
        slot: 'Финал · х40–х65',
        when: 'На добивании х40–х65 (в Кошмарном обойти паузу х35)',
        note: 'Пейте «Ардопин-Х» строго под щитами поддержки, если на персонаже висит «Печать».',
        rsNote: 'Отмена Силы на х50 или х35 при затяжке; 111 закрывает 3-й сферой, 222/333 — скоростным циклом.',
        rs222Mode: 'cycle',
        rs333Mode: 'barrage',
      },
    ]),
  },
];

const CATHEDRAL_GATES: [BossGatePlan, BossGatePlan] = [
  {
    gateId: 'g1',
    gateLabel: 'Врата 1 · Архиепископ Аркенос (х200)',
    difficultyNote: {
      heroic: 'В Ур. 2 бой длится 4–5 мин — Путь Отрешения успевает сдать «Сметающие потоки» на х30–х38 после паузы х50 (вне зелья).',
      nightmare: 'В Ур. 3 быстрые убийства (2–3 мин) проходят без Архипробуждений — главный пик боя наступает сразу после отхила +12 полос.',
    },
    phases: {
      heroic: [
        { trigger: 'х155–х160', duration: '5–8 с + блок', action: 'Идеальный блок и сброс 3-й ступени при пустом запасе; 2-е зелье приберечь', emphasis: 'phase' },
        { trigger: 'х80–х100', duration: '7–12 с → отхил +12 полос', action: 'ОБЯЗАТЕЛЬНЫЙ ОТХИЛ +12 полос при возвращении — не пить зелье ДО него!', emphasis: 'warning' },
        { trigger: 'х90–х110', duration: 'Окно 10 с', action: 'Второй «Ардопин-Х» строго СРАЗУ после отхила +12 полос под все усиления', emphasis: 'window' },
        { trigger: 'х45–х50', duration: '5–10 с + блок', action: 'Идеальный блок и сброс Силы; третий «Ардопин-Х» на выходе (х25–х40)', emphasis: 'window' },
      ],
      nightmare: [
        { trigger: 'х155–х160', duration: '5–8 с + блок', action: 'Идеальный блок; при высоком темпе отряд переходит к х100 уже на 65–75 с', emphasis: 'phase' },
        { trigger: 'х80–х100', duration: '7–12 с → отхил +12 полос', action: 'Гарантированная неуязвимость с отхилом +12 полос — строго ждать возвращения!', emphasis: 'warning' },
        { trigger: 'х90–х110', duration: 'Окно 10 с', action: 'Главный пик: второй «Ардопин-Х» мгновенно после отхила +12 полос', emphasis: 'window' },
        { trigger: 'х45–х50', duration: '5–10 с + блок', action: 'Отменить Силу при входе; третий «Ардопин-Х» на добивании х25–х40', emphasis: 'window' },
      ],
    },
    hyperRule: {
      rs: '«Творец звезд» не используется ни в Ур. 2, ни в Ур. 3 (0%): две «Абсолютные Силы» под зельем дают максимальный вклад.',
      eo: 'В Ур. 3 бой завершается до зарядки Архипробуждения; в Ур. 2 жмите «Сметающие потоки» на х30–х38 после паузы х50 строго без «Ардопина-Х».',
    },
    windowsByBuild: makeGateWindows('cathedral-g1', 'Собор В1', [
      {
        key: 'start',
        context: 'opener',
        slot: 'Старт · х200',
        when: 'В начале боя до первого идеального блока на х160',
        note: 'Набор 6/6 до входа; не затягивайте старт, чтобы не упереться в паузу х155–х160.',
        rsNote: 'Быстрая 3-я ступень и «Абсолютная Сила» с зельем под конец прокаста до первого блока.',
        eo222Mode: 'z-first',
      },
      {
        key: 'mid',
        context: 'standard-cycle',
        slot: 'Середина · х90–х110',
        when: 'Строго СРАЗУ после обязательного отхила +12 полос (выход из фазы х80–х100)',
        note: 'Никогда не пейте зелье ДО отхила +12 полос — босс уйдёт в 7–12 с неуязвимости и восстановит полосы.',
        rsNote: 'Отмена 3-й ступени на ~х95 выводит в идеальное окно сразу после отхила.',
      },
      {
        key: 'fin',
        context: 'short-window',
        slot: 'Финал · х25–х40',
        when: 'Сразу после паузы и идеального блока на х45–х50',
        note: 'Чистое добивание на х25–х40 после финального блока.',
        rsNote: 'Отмена Силы на х45–х50 возвращает 3-ю ступень к финалу; 111 и 333 бросают свежую сферу.',
        rs222Mode: 'cycle',
      },
    ]),
  },
  {
    gateId: 'g2',
    gateLabel: 'Врата 2 · Авангард фанатизма (х200)',
    difficultyNote: {
      heroic: 'В Ур. 2 таймерная неуязвимость 3:10 (24 с) срабатывает почти всегда — держите третье зелье строго до выхода на 3:34 (214 с).',
      nightmare: 'Убийство быстрее 3:09 (189 с) полностью пропускает 24 с неуязвимость на 3:10! Если бой длиннее — строго ждать 3:34.',
    },
    phases: {
      heroic: [
        { trigger: 'х140', duration: '3–5 с', action: 'Короткий паттерн — 3-ю ступень не отменять', emphasis: 'phase' },
        { trigger: '1:40–1:55 · ~х120', duration: '5–14 с', action: 'Промежуточная пауза — второе зелье на х90–х120 после неё', emphasis: 'phase' },
        { trigger: '3:10 по таймеру (188–193 с)', duration: '24 с неуязв.', action: 'НЕ зависит от полос ХП! Воплощению Силы отменить 3-ю ступень на 3:24–3:28 (204–208 с) внутри паузы', emphasis: 'warning' },
        { trigger: '3:34 (214 с) · выход', duration: 'Окно 10 с', action: 'Третий «Ардопин-Х» строго сразу при выходе из 24 с неуязвимости', emphasis: 'window' },
        { trigger: 'х45', duration: '3–6 с', action: 'Поздний паттерн — НЕ отдавать «Ардопин-Х» прямо в порог х45!', emphasis: 'warning' },
      ],
      nightmare: [
        { trigger: 'х140', duration: '3–5 с', action: 'Короткий паттерн — сберечь 3-ю ступень на 111 и 333', emphasis: 'phase' },
        { trigger: '1:40–1:55 · ~х120', duration: '5–14 с', action: 'Второе зелье на х90–х120 (на быстром убийстве уже на 0:50–1:05)', emphasis: 'window' },
        { trigger: '3:10 по таймеру (188–193 с)', duration: '24 с (пропуск <3:09!)', action: 'НЕ зависит от полос ХП! Быстрое убийство <189 с пропускает паузу; иначе отмена Силы на 204–208 с', emphasis: 'warning' },
        { trigger: 'х45', duration: '3–6 с', action: 'НЕ отдавать «Ардопин-Х» прямо в порог х45 — переждать 3–6 с паузу', emphasis: 'warning' },
        { trigger: 'х30 или 3:34 (214 с)', duration: 'Финал', action: 'Третий «Ардопин-Х» на х30 (<3:09) либо ровно на 3:34 сразу после 24 с паузы', emphasis: 'window' },
      ],
    },
    hyperRule: {
      rs: '«Творец звезд» не используется (0%): в быстром Ур. 3 «Абсолютная Сила» под зельем обеспечивает свыше 50% урона 111-й сборки.',
      eo: 'В быстром Ур. 3 Архипробуждение не успевает зарядиться; в боях длиннее 4 мин сдавайте «Сметающие потоки» на х40–х65 вне зелья.',
    },
    windowsByBuild: makeGateWindows('cathedral-g2', 'Собор В2', [
      {
        key: 'start',
        context: 'opener',
        slot: 'Старт · х200',
        when: 'В начале боя до короткого паттерна х140',
        note: 'Чистейший старт под все усиления поддержки без ранних неуязвимостей.',
        rsNote: 'Ранний вход в 3-ю ступень и «Абсолютная Сила» с зельем под конец прокаста.',
        eo222Mode: 'z-first',
      },
      {
        key: 'mid',
        context: 'standard-cycle',
        slot: 'Середина · х90–х120',
        when: 'На 1:40–1:55 (~х120) после паузы (в Кошм. на быстром убийстве уже на 0:50–1:05)',
        note: 'Не сливайте зелье прямо перед 3:10 (188 с), если отряд не успевает убить до 3:09.',
        rsNote: 'В быстром бою (<3:09) 111 и 333 бьют без задержек; на 222 отмена Силы строго по таймеру каждые 17–18 с.',
        rs111Mode: 'cycle',
        rs222Mode: 'cycle',
        rs333Mode: 'barrage',
      },
      {
        key: 'fin',
        context: 'short-window',
        slot: 'Финал · х30 / 3:34',
        when: 'На х30 (быстрый бой <3:09) либо ровно на 3:34 (214 с) после 24 с неуязвимости',
        note: 'Обходите 3–6 с задержку на х45; после 3:10 пейте зелье ровно в 3:34.',
        rsNote: 'Если сработала фаза 3:10 — отмените 3-ю ступень на 3:24–3:28 (204–208 с) внутри паузы ради свежей Силы и сферы на 3:34!',
      },
    ]),
  },
];

const BELGARDIN_GATES: [BossGatePlan, BossGatePlan] = [
  {
    gateId: 'g1',
    gateLabel: 'Врата 1 · Вершитель смерти (х300)',
    difficultyNote: {
      heroic: 'В Героическом 44 с неуязвимость почти всегда срабатывает на х65–х75 — держите третье зелье на выход либо на уверенный прожог.',
      nightmare: 'ГЛАВНАЯ ЦЕЛЬ: прожечь босса с х75 до х0 ради полного пропуска 44 с неуязвимости! Недожжённые 3–12 полос караются 44 с простоем.',
    },
    phases: {
      heroic: [
        { trigger: 'х240', duration: '6–9 с', action: 'НЕ пить «Ардопин-Х» на х210–х240 (даже под вторую сферу 111)!', emphasis: 'warning' },
        { trigger: 'х190', duration: '11 с переход', action: 'Главная смена фазы: отмена Силы при входе → второй «Ардопин-Х» сразу на х180–х190', emphasis: 'window' },
        { trigger: 'х120', duration: '5–12 с', action: 'Короткий паттерн — сохранить откаты к порогу х75', emphasis: 'phase' },
        { trigger: 'х65–х75', duration: '44 с неуязв. (Гер.)', action: 'В Героическом почти всегда пауза 44 с — отмена Силы при входе, 3-е зелье на выход', emphasis: 'warning' },
      ],
      nightmare: [
        { trigger: 'х240', duration: '6–9 с', action: 'НЕ тратить «Ардопин-Х» на х210–х240 и ранние переходы на х265!', emphasis: 'warning' },
        { trigger: 'х190', duration: '11 с переход', action: 'Главная смена фазы: отмена 3-й ступени → второй «Ардопин-Х» мгновенно на х180–х190', emphasis: 'window' },
        { trigger: 'х120', duration: '5–12 с', action: 'Сохранить откаты; Воплощению Силы принудительно отменить 3-ю ступень на ~х75 ради свежей сферы', emphasis: 'phase' },
        { trigger: 'х75 → х0', duration: 'Прожог (пропуск 44 с!)', action: 'Путь Отрешения сдаёт «Сметающие потоки» на х58–х66 за 6 с ДО зелья → вся группа сжигает до х0!', emphasis: 'window' },
      ],
    },
    hyperRule: {
      rs: '«Творец звезд» не используется в Кошмарном (0%): принудительная отмена Силы на ~х75 даёт свежую 3-ю ступень и 4-ю «Абсолютную Силу» в прожог.',
      eo: 'Эталон Кошмара: сдавайте «Сметающие потоки» на х58–х66 за 6 с ДО «Ардопина-Х» под Архиумение поддержки, затем сразу входите в 10 с зелье.',
    },
    windowsByBuild: makeGateWindows('belgardin-g1', 'Белгардин В1', [
      {
        key: 'start',
        context: 'opener',
        slot: 'Старт · х300',
        when: 'В начале боя до малых перебежек на х265 и х240',
        note: 'Второе зелье на х210–х240 НЕ тратить — оно строго идёт на выход из фазы х190.',
        rsNote: 'Быстрый вход с предпульными 6/6 и «Абсолютной Силой» с зельем под конец прокаста.',
        eo222Mode: 'z-first',
      },
      {
        key: 'mid',
        context: 'standard-cycle',
        slot: 'Середина · х180–х190',
        when: 'Сразу после 11-секундной смены фазы на х190',
        note: 'Откаты сведены за 11 с перехода — главный синхронный отрезок середины боя.',
        rsNote: 'Обязательная отмена 3-й ступени при входе в х190 гарантирует свежую 3-ю ступень и сферу на х180–х190.',
      },
      {
        key: 'fin',
        context: 'hyper-awakening',
        slot: 'Финал · х65–х75',
        when: 'Кошмар: прожог х75 → х0 (пропуск 44 с неуязвимости); Гер.: на выходе из 44 с паузы',
        note: 'Ключевое окно боя — недожжённые 3–12 полос в Кошмарном караются 44-секундным простоем.',
        rsNote: 'Принудительная отмена 3-й ступени на ~х75 даёт свежую 3-ю ступень и «Абсолютную Силу» прямо в прожог!',
        eoNote: 'Кошмар: сдавайте «Сметающие потоки» на х58–х66 за 6 с ДО «Ардопина-Х», затем сразу пейте зелье!',
        eoPreHyperNote: 'Сдаётся на х58–х66 за 6 с ДО «Ардопина-Х» под Архиумение поддержки (зелье на Архипробуждение не работает).',
      },
    ]),
  },
  {
    gateId: 'g2',
    gateLabel: 'Врата 2 · Фетус Ан Крагма (х400)',
    difficultyNote: {
      heroic: 'ГЛАВНОЕ ОТЛИЧИЕ: в Героическом на х90 идёт 15 с простой — держите третий «Ардопин-Х» до выхода на х35–х55!',
      nightmare: 'ГЛАВНОЕ ОТЛИЧИЕ: в Кошмарном на х90 простоя НЕТ — сразу после идеального блока открывается главное окно финала (х80–х90)!',
    },
    phases: {
      heroic: [
        { trigger: 'х355', duration: '74 с интермиссия', action: 'Воплощению Силы отменить Силу 2–3 раза внутри 74 с; Путь Отрешения пьёт 2-е зелье на выходе (х340–х355)!', emphasis: 'window' },
        { trigger: 'х315', duration: '30 с пауза', action: 'После 30 с паузы Воплощение Силы отдаёт второй «Ардопин-Х» и свежую сферу (х290–х305)', emphasis: 'window' },
        { trigger: 'х90', duration: '15 с простой (Гер.)', action: 'В Героическом здесь 15 с неуязвимости — ДЕРЖАТЬ третье зелье до х35–х55!', emphasis: 'warning' },
        { trigger: 'х25', duration: '9–18 с', action: 'Поздняя пауза — НЕ нажимать Архипробуждение ниже х25 (риск нулевого попадания)', emphasis: 'warning' },
      ],
      nightmare: [
        { trigger: 'х355', duration: '74 с интермиссия', action: 'Окно уязвимости сразу на выходе! Путь Отрешения бьёт 2-м зельем (х340–х355); Воплощение Силы отменяет Силу внутри 74 с', emphasis: 'window' },
        { trigger: 'х315', duration: '30 с пауза', action: 'Воплощение Силы отдаёт второй «Ардопин-Х» + сферу сразу после выхода (х290–х305)', emphasis: 'window' },
        { trigger: 'х90 · идеал. блок', duration: 'Без простоя (Кошм.)', action: 'ГЛАВНОЕ ОКНО ФИНАЛА: отменить Силу на х95–х110, поймать идеальный блок и выдать 3-е зелье на х80–х90!', emphasis: 'window' },
        { trigger: 'х25', duration: '9–18 с', action: 'Опасная зона промахов — НЕ жать Архипробуждение ниже х25!', emphasis: 'warning' },
      ],
    },
    hyperRule: {
      rs: '«Творец звезд» почти всегда пропускают (риск промаха на поздних фазах) — принудительная отмена Силы на х95–х110 даёт свежую «Абсолютную Силу» под х80–х90 Кошмара.',
      eo: 'Сдавайте «Сметающие потоки» строго вне «Ардопина-Х» под Архиумение поддержки на х185–х255 или х35–х65 — никогда ниже х25!',
    },
    windowsByBuild: makeGateWindows('belgardin-g2', 'Белгардин В2', [
      {
        key: 'start',
        context: 'opener',
        slot: 'Старт · х400',
        when: 'В начале боя до ухода босса в 74-секундную интермиссию на х355',
        note: 'Отдайте полное 10-секундное окно до х355 — затем идёт 74 с интермиссия.',
        rsNote: 'Отмените 3-ю ступень при входе в х355, а затем ещё 1–2 раза внутри 74 с интермиссии.',
        rsTrailingCancelNote: 'Отмена 3-й ступени при входе в 74-секундную интермиссию х355.',
        eo222Mode: 'z-first',
      },
      {
        key: 'mid',
        context: 'standard-cycle',
        slot: 'Середина',
        when: 'Второе окно зависит от специализации (выход из х355 или выход из х315)',
        note: 'Согласуйте второе зелье с усилениями поддержки.',
        rsSlot: 'Середина · х290–х305',
        rsWhen: 'Сразу после 30-секундной паузы х315 (после 2-й/3-й отмены Силы внутри 74 с интермиссии)',
        rsNote: 'Откаты 3-й ступени и 2-й «Абсолютной Силы» сведены к выходу из х315 — идеальное окно середины боя с зельем под конец прокаста.',
        eoSlot: 'Середина · х340–х355',
        eoWhen: 'Сразу на выходе из 74-секундной интермиссии х355 в окно уязвимости',
        eoNote: 'Путь Отрешения мгновенно ловит окно уязвимости после 74 с интермиссии двойной Печатью / серией 1→2→3.',
      },
      {
        key: 'fin',
        context: 'short-window',
        slot: 'Финал · х80–х90 (Кошм.) / х35–х55 (Гер.)',
        when: 'Кошмар: х80–х90 сразу после идеального блока; Гер.: х35–х55 строго после 15 с простоя на х90',
        note: 'Не жмите Архипробуждение ниже х25 из-за поздней паузы 9–18 с.',
        rsNote: 'В Кошмарном принудительно отмените 3-ю ступень на х95–х110, чтобы зайти в х80–х90 со свежей Силой и сферой!',
        eoNote: 'В Кошмарном открывайте серию сразу после идеального блока на х90; в Героическом ждите выход из 15 с простоя (х35–х55).',
      },
    ]),
  },
];

export const RAID_BOSS_GUIDES: RaidBossGuide[] = [
  {
    id: 'serca',
    name: 'Серка',
    subtitle: 'Теневой рейд',
    difficultyLabels: { heroic: 'Героический', nightmare: 'Кошмарный' },
    gates: SERCA_GATES,
  },
  {
    id: 'cathedral',
    name: 'Собор Горизонта',
    subtitle: 'Подземелье Бездны',
    difficultyLabels: { heroic: 'Ур. 2 (Гер.)', nightmare: 'Ур. 3 (Кошм.)' },
    gates: CATHEDRAL_GATES,
  },
  {
    id: 'belgardin',
    name: 'Белгардин',
    subtitle: 'Теневой рейд',
    difficultyLabels: { heroic: 'Героический', nightmare: 'Кошмарный' },
    gates: BELGARDIN_GATES,
  },
];

export function getBossGuide(bossId: RaidBossId): RaidBossGuide {
  return RAID_BOSS_GUIDES.find((guide) => guide.id === bossId) ?? RAID_BOSS_GUIDES[0];
}
