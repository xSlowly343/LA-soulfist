import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  BuildConfig,
  HypeLevel,
  RotationScenario,
  RotationStep,
  SpecId,
} from '@/types/soulfist';
import { GameIcon } from './GameIcon';

export interface RotationTimelinePlayerProps {
  build: BuildConfig;
  headingId?: string;
}

const SPEED_OPTIONS = [
  { value: 0.5, label: '×0,5' },
  { value: 1, label: '×1' },
  { value: 1.5, label: '×1,5' },
] as const;

type PlaybackSpeed = (typeof SPEED_OPTIONS)[number]['value'];

/** Переключения стойки Силы и завершение окна: стаки Адреналина не добавляют (+0). */
const STANCE_ONLY_SKILL_IDS = new Set([
  'hype-1',
  'hype-2',
  'hype-3',
  'hype',
  'hype-level-1',
  'hype-level-2',
  'hype-level-3',
  'end-hype',
  'hype-cancel',
]);

/** Удары Отрешения классовой механики: бьют под готовыми 6/6, набор с нуля не ведут (+0). */
const SA_Z_STRIKE_IDS = new Set(['supreme-technique', 'supreme-palm', 'supreme-godfist']);

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function formatRuInt(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

function formatRuDec(value: number, digits = 1): string {
  return value.toFixed(digits).replace('.', ',');
}

function formatHypeOrShenState(
  level: HypeLevel,
  spec: SpecId,
  shenStars?: 0 | 1 | 2 | 3,
): {
  label: string;
  colorVar: string;
} {
  if (spec === 'eo') {
    const resolvedRank = shenStars ?? (level === 3 ? 3 : 0);
    if (resolvedRank === 3) {
      return { label: 'Шэнь: 3-я ступень', colorVar: 'var(--color-accent)' };
    }
    if (resolvedRank === 2) {
      return { label: 'Шэнь: 2-я ступень', colorVar: 'var(--color-seal)' };
    }
    if (resolvedRank === 1) {
      return { label: 'Шэнь: 1-я ступень', colorVar: 'var(--status-info)' };
    }
    if (level === 'exhaustion') {
      return { label: 'Сброс цикла шэнь', colorVar: 'var(--color-muted)' };
    }
    return { label: 'Набор шэнь', colorVar: 'var(--color-ink-2)' };
  }

  switch (level) {
    case 3:
      return { label: '3-я ступень Силы', colorVar: 'var(--hype-3)' };
    case 'exhaustion':
      return { label: 'Усталость', colorVar: 'var(--hype-exhaustion)' };
    case 0:
    default:
      return { label: 'Обычное состояние', colorVar: 'var(--hype-0)' };
  }
}

interface DestinyMeta {
  active: boolean;
  isProc: boolean;
  shortLabel: string;
  fullLabel: string;
}

function parseDestinyState(rawState?: string): DestinyMeta {
  const fullLabel = (rawState ?? '').trim() || 'Подготовка';
  const lower = fullLabel.toLowerCase();

  const isCounterOnly = lower.startsWith('счётчик') || lower.startsWith('счетчик');
  const isNeutral =
    isCounterOnly ||
    lower === 'нет' ||
    lower.startsWith('нет ') ||
    lower.startsWith('нет(') ||
    lower.startsWith('подготовка') ||
    lower.startsWith('ожидание') ||
    lower.startsWith('восстановлен') ||
    lower.startsWith('переход в усталость') ||
    lower.startsWith('выход из серии') ||
    lower.startsWith('старт нового') ||
    lower.startsWith('набор шэнь');

  const isProc =
    !isNeutral &&
    (lower.startsWith('предназначение:') ||
      lower.startsWith('запуск:') ||
      lower.startsWith('обновление:') ||
      lower.startsWith('пик:') ||
      lower.includes('активац') ||
      lower.includes('срабатыв') ||
      lower.includes('готовы 3 сегмента') ||
      lower.includes('готовы 3 звезды') ||
      lower.includes('заряд печати') ||
      lower.includes('двойной срез') ||
      /[1-3]\/3/.test(fullLabel) ||
      /#\d/.test(fullLabel));

  const active = !isNeutral;

  let shortLabel = 'Подготовка';
  if (isCounterOnly) {
    const countMatch = fullLabel.match(/\d+\/\d+/);
    shortLabel = countMatch ? `Счётчик ${countMatch[0]}` : 'Счётчик';
  } else if (lower.startsWith('восстановлен') || lower.startsWith('переход в усталость')) {
    shortLabel = 'Усталость';
  } else if (lower.startsWith('набор шэнь')) {
    const segMatch = fullLabel.match(/1 сегмент|2 сегмента|3 сегмента/i);
    shortLabel = segMatch ? segMatch[0] : 'Набор шэнь';
  } else if (lower.startsWith('выход из серии') || lower.startsWith('старт нового')) {
    shortLabel = 'Новый цикл';
  } else if (!isNeutral) {
    if (lower.includes('небесное дао')) {
      shortLabel = 'Небесное дао';
    } else if (lower.includes('излучение ки')) {
      shortLabel = 'Излучение ки';
    } else if (lower.includes('упоение мощью')) {
      const procNum = fullLabel.match(/#\d(?:–#\d)?/);
      shortLabel = procNum ? `Упоение ${procNum[0]}` : 'Упоение мощью';
    } else if (lower.includes('величие пустоты')) {
      shortLabel = 'Величие пустоты';
    } else if (lower.includes('сокровище отр')) {
      const stageMatch = fullLabel.match(/[1-3]\/3/);
      shortLabel = stageMatch ? `Сокровище ${stageMatch[0]}` : 'Сокровище';
    } else if (lower.includes('новая гармония')) {
      if (lower.includes('52,5%')) shortLabel = 'Гармония +52,5%';
      else if (lower.includes('35%')) shortLabel = 'Гармония +35%';
      else if (lower.includes('двойной срез')) shortLabel = 'Срез КД Печати';
      else shortLabel = 'Новая гармония';
    } else if (lower.includes('священное равновесие') || lower.includes('точка равновесия')) {
      if (lower.includes('35%')) shortLabel = 'Равновесие +35%';
      else shortLabel = 'Равновесие';
    } else if (lower.includes('готовы 3 сегмента') || lower.includes('3 сегмента')) {
      shortLabel = '3 сегмента';
    } else if (lower.includes('готовы 3 звезды') || lower.includes('3 звезды')) {
      shortLabel = '3 звезды';
    } else if (lower.includes('сила') || lower.includes('силы')) {
      shortLabel = 'Сила';
    } else {
      shortLabel = fullLabel.length > 16 ? `${fullLabel.slice(0, 15)}…` : fullLabel;
    }
  } else {
    const countMatch = fullLabel.match(/\d+\/\d+/);
    shortLabel = countMatch ? countMatch[0] : 'Подготовка';
  }

  return { active, isProc, shortLabel, fullLabel };
}

interface AdrenalineStepInfo {
  stacks: number;
  isMax: boolean;
  isJustCapped: boolean;
  kind: 'gain' | 'refresh' | 'stance' | 'z-strike' | 'neutral';
  tileBadgeDelta: string | null;
  inspectorNote: string;
}

function describeAdrenalineStep(
  step: RotationStep,
  prevStep?: RotationStep,
): AdrenalineStepInfo {
  const stacks = clamp(Math.round(step.adrenalineStacks ?? 0), 0, 6);
  const prevStacks = prevStep ? clamp(Math.round(prevStep.adrenalineStacks ?? 0), 0, 6) : 0;
  const isMax = stacks >= 6;

  if (STANCE_ONLY_SKILL_IDS.has(step.skillId)) {
    return {
      stacks,
      isMax,
      isJustCapped: false,
      kind: 'stance',
      tileBadgeDelta: null,
      inspectorNote: 'Переключение стойки стаков не добавляет (+0).',
    };
  }

  if (SA_Z_STRIKE_IDS.has(step.skillId)) {
    return {
      stacks,
      isMax,
      isJustCapped: false,
      kind: 'z-strike',
      tileBadgeDelta: null,
      inspectorNote: 'Удар Отрешения стаки с нуля не набирает (+0), бьёт под готовыми 6/6.',
    };
  }

  if (stacks > prevStacks) {
    if (!prevStep) {
      if (stacks === 1) {
        return {
          stacks,
          isMax: false,
          isJustCapped: false,
          kind: 'gain',
          tileBadgeDelta: '+1',
          inspectorNote: 'Прирост +1 стак за применение (1 из 6).',
        };
      }
      if (isMax) {
        return {
          stacks,
          isMax: true,
          isJustCapped: false,
          kind: 'refresh',
          tileBadgeDelta: null,
          inspectorNote: 'Вход в цикл при готовых 6/6: применение продлевает таймер на 6 с.',
        };
      }
      return {
        stacks,
        isMax: false,
        isJustCapped: false,
        kind: 'neutral',
        tileBadgeDelta: null,
        inspectorNote: 'Начальное состояние стаков в этом сценарии.',
      };
    }

    if (stacks === prevStacks + 1) {
      return {
        stacks,
        isMax,
        isJustCapped: stacks === 6,
        kind: 'gain',
        tileBadgeDelta: '+1',
        inspectorNote:
          stacks === 6
            ? 'Набран шестой стак: полный бонус шанса крита и силы атаки.'
            : `Прирост +1 стак за применение (${stacks} из 6).`,
      };
    }
  }

  if (isMax) {
    return {
      stacks,
      isMax: true,
      isJustCapped: false,
      kind: 'refresh',
      tileBadgeDelta: null,
      inspectorNote: 'Продлевает 6/6 Адреналина на следующие 6 с.',
    };
  }

  return {
    stacks,
    isMax: false,
    isJustCapped: false,
    kind: 'neutral',
    tileBadgeDelta: null,
    inspectorNote: 'Подготовка стаков перед основным окном урона.',
  };
}

interface PhaseGroup {
  id: string;
  label: string;
  accentColorVar: string;
  entries: Array<{ step: RotationStep; index: number }>;
  startSec: number;
  endSec: number;
}

function getPhaseAccentColor(label: string): string {
  const lower = label.toLowerCase();
  if (
    lower.includes('разгон') ||
    lower.includes('адреналин') ||
    lower.includes('подготовк') ||
    lower.includes('прекаст')
  ) {
    return 'var(--color-seal)';
  }
  if (lower.includes('усталост') || lower.includes('завершен')) {
    return 'var(--hype-exhaustion)';
  }
  if (
    lower.includes('отрешен') ||
    lower.includes('залп') ||
    lower.includes('звено') ||
    lower.includes('окно') ||
    lower.includes('взрыв') ||
    lower.includes('финал')
  ) {
    return 'var(--color-accent)';
  }
  return 'var(--status-info)';
}

function groupStepsByPhase(steps: RotationStep[]): {
  groups: PhaseGroup[];
  hasExplicitPhases: boolean;
} {
  const hasExplicitPhases = steps.some((st) => Boolean(st.phaseLabel?.trim()));
  if (!hasExplicitPhases) {
    const startSec = steps[0]?.timestampSec ?? 0;
    const last = steps[steps.length - 1];
    const endSec = last ? last.timestampSec + Math.max(0.4, last.durationSec) : 0;
    return {
      hasExplicitPhases: false,
      groups: [
        {
          id: 'phase-all',
          label: 'Последовательность умений',
          accentColorVar: 'var(--color-accent)',
          entries: steps.map((step, index) => ({ step, index })),
          startSec,
          endSec,
        },
      ],
    };
  }

  const groups: PhaseGroup[] = [];
  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    const label = step.phaseLabel?.trim() || 'Основной цикл';
    const current = groups[groups.length - 1];
    const stepEnd = step.timestampSec + Math.max(0.4, step.durationSec);

    if (current && current.label === label) {
      current.entries.push({ step, index: i });
      current.endSec = Math.max(current.endSec, stepEnd);
    } else {
      groups.push({
        id: `phase-${groups.length}-${step.id}`,
        label,
        accentColorVar: getPhaseAccentColor(label),
        entries: [{ step, index: i }],
        startSec: step.timestampSec,
        endSec: stepEnd,
      });
    }
  }

  return { groups, hasExplicitPhases: true };
}

interface PositionedStep {
  step: RotationStep;
  index: number;
  leftPct: number;
  widthPct: number;
  lane: number;
}

function buildRulerTicks(totalDurationSec: number): number[] {
  const safeDuration = Math.max(4, Math.ceil(totalDurationSec));
  const stepSec = safeDuration <= 14 ? 2 : safeDuration <= 30 ? 3 : 5;
  const ticks: number[] = [];
  for (let t = 0; t <= safeDuration; t += stepSec) {
    ticks.push(t);
  }
  if (ticks[ticks.length - 1] !== safeDuration) {
    ticks.push(safeDuration);
  }
  return ticks;
}

function computeTimelineLayout(
  steps: RotationStep[],
  totalDurationSec: number,
): { items: PositionedStep[]; laneCount: number } {
  const safeTotal = Math.max(1, totalDurationSec);
  const laneEnds: number[] = [];

  const items: PositionedStep[] = steps.map((step, index) => {
    const minVisualWidthPct = Math.min(11, 100 / Math.max(steps.length, 6));
    const proportionalWidthPct = (Math.max(0.4, step.durationSec) / safeTotal) * 100;
    const rawLeftPct = clamp((step.timestampSec / safeTotal) * 100, 0, 100 - minVisualWidthPct);
    const widthPct = Math.min(100 - rawLeftPct, Math.max(minVisualWidthPct, proportionalWidthPct));

    let lane = laneEnds.findIndex((endPct) => rawLeftPct >= endPct + 0.8);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(rawLeftPct + widthPct);
    } else {
      laneEnds[lane] = rawLeftPct + widthPct;
    }

    return {
      step,
      index,
      leftPct: rawLeftPct,
      widthPct,
      lane,
    };
  });

  return { items, laneCount: Math.max(1, laneEnds.length) };
}

function findStepIndexForTime(steps: RotationStep[], currentSec: number): number {
  if (steps.length === 0) return 0;
  let active = 0;
  for (let i = 0; i < steps.length; i += 1) {
    if (steps[i].timestampSec <= currentSec + 0.04) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

export function RotationTimelinePlayer({
  build,
  headingId = 'rotations-heading',
}: RotationTimelinePlayerProps) {
  const prefersReducedMotion = useReducedMotion();

  const scenarios = build.rotations;
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);

  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const scenarioTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeScenario: RotationScenario | undefined = scenarios[scenarioIndex] ?? scenarios[0];

  const sortedSteps = useMemo(() => {
    if (!activeScenario) return [];
    return [...activeScenario.steps].sort((a, b) => a.order - b.order);
  }, [activeScenario]);

  const totalDurationSec = useMemo(() => {
    if (!activeScenario) return 10;
    const maxStepEnd = sortedSteps.reduce(
      (maxEnd, st) => Math.max(maxEnd, st.timestampSec + Math.max(0.5, st.durationSec)),
      0,
    );
    return Math.max(activeScenario.totalDurationSec || 10, maxStepEnd);
  }, [activeScenario, sortedSteps]);

  useEffect(() => {
    setScenarioIndex(0);
    setActiveStepIndex(0);
    setPlayheadSec(build.rotations[0]?.steps[0]?.timestampSec ?? 0);
    setIsPlaying(false);
  }, [build.id, build.rotations]);

  const handleSelectScenario = useCallback(
    (nextIndex: number) => {
      const clampedIdx = clamp(nextIndex, 0, Math.max(0, scenarios.length - 1));
      setIsPlaying(false);
      setScenarioIndex(clampedIdx);
      setActiveStepIndex(0);
      const nextScenario = scenarios[clampedIdx];
      const firstStep = nextScenario
        ? [...nextScenario.steps].sort((a, b) => a.order - b.order)[0]
        : undefined;
      setPlayheadSec(firstStep?.timestampSec ?? 0);
    },
    [scenarios],
  );

  const handleScenarioTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (scenarios.length <= 1) return;
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIdx = (scenarioIndex + 1) % scenarios.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (scenarioIndex - 1 + scenarios.length) % scenarios.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = scenarios.length - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      handleSelectScenario(nextIdx);
      scenarioTabRefs.current[nextIdx]?.focus();
    }
  };

  const selectStep = useCallback(
    (nextIndex: number, pausePlayback = true) => {
      if (sortedSteps.length === 0) return;
      const clampedIdx = clamp(nextIndex, 0, sortedSteps.length - 1);
      if (pausePlayback) {
        setIsPlaying(false);
      }
      setActiveStepIndex(clampedIdx);
      setPlayheadSec(sortedSteps[clampedIdx].timestampSec);
    },
    [sortedSteps],
  );

  const handleTogglePlay = () => {
    if (sortedSteps.length === 0) return;
    if (!isPlaying && playheadSec >= totalDurationSec - 0.08) {
      setPlayheadSec(sortedSteps[0].timestampSec);
      setActiveStepIndex(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setActiveStepIndex(0);
    setPlayheadSec(sortedSteps[0]?.timestampSec ?? 0);
  };

  useEffect(() => {
    if (!isPlaying || sortedSteps.length === 0) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameTimeRef.current = null;
      return;
    }

    if (prefersReducedMotion) {
      const intervalMs = Math.round(1200 / playbackSpeed);
      const timer = window.setInterval(() => {
        setActiveStepIndex((prev) => {
          const next = prev + 1;
          if (next >= sortedSteps.length) {
            setIsPlaying(false);
            return prev;
          }
          setPlayheadSec(sortedSteps[next].timestampSec);
          return next;
        });
      }, intervalMs);

      return () => window.clearInterval(timer);
    }

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const deltaSec = ((now - lastFrameTimeRef.current) / 1000) * playbackSpeed;
      lastFrameTimeRef.current = now;

      setPlayheadSec((prev) => {
        const nextSec = prev + deltaSec;
        if (nextSec >= totalDurationSec) {
          setIsPlaying(false);
          setActiveStepIndex(sortedSteps.length - 1);
          return totalDurationSec;
        }
        const matchedIdx = findStepIndexForTime(sortedSteps, nextSec);
        setActiveStepIndex(matchedIdx);
        return nextSec;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameTimeRef.current = null;
    };
  }, [isPlaying, playbackSpeed, prefersReducedMotion, sortedSteps, totalDurationSec]);

  const handleTimelineKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (sortedSteps.length === 0) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectStep(activeStepIndex + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectStep(activeStepIndex - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectStep(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectStep(sortedSteps.length - 1, true);
    } else if (event.key === ' ') {
      event.preventDefault();
      handleTogglePlay();
    }
  };

  const { groups: phaseGroups } = useMemo(() => groupStepsByPhase(sortedSteps), [sortedSteps]);
  const rulerTicks = useMemo(() => buildRulerTicks(totalDurationSec), [totalDurationSec]);
  const { items: timelineItems, laneCount } = useMemo(
    () => computeTimelineLayout(sortedSteps, totalDurationSec),
    [sortedSteps, totalDurationSec],
  );

  if (!activeScenario || sortedSteps.length === 0) {
    return (
      <div>
        <h2
          id={headingId}
          className="font-display-anikka mb-3 text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
        >
          Ротация в рейде
        </h2>
        <div className="anikka-panel p-5 text-sm text-[var(--color-ink-2)]">
          Для выбранной сборки сценарий ротации пока не задан.
        </div>
      </div>
    );
  }

  const safeStepIndex = clamp(activeStepIndex, 0, sortedSteps.length - 1);
  const activeStep = sortedSteps[safeStepIndex] ?? sortedSteps[0];
  const prevActiveStep = safeStepIndex > 0 ? sortedSteps[safeStepIndex - 1] : undefined;
  const playheadPct = clamp((playheadSec / totalDurationSec) * 100, 0, 100);
  const stateBadge = formatHypeOrShenState(activeStep.hypeLevel, build.spec, activeStep.shenStars);
  const activeStepTitle = activeStep.skillName.ru;
  const activeIconKey = activeStep.iconKey || activeStep.skillId;
  const activeAdr = describeAdrenalineStep(activeStep, prevActiveStep);
  const activeDestiny = parseDestinyState(activeStep.destinyState);
  const minTrackWidthPx = Math.max(660, sortedSteps.length * 74);

  return (
    <div>
      {/* 1. Compact Minimalist Header: Title, Scenario Switcher Row, 1-Line Summary */}
      <div className="mb-4 space-y-2.5">
        <h2
          id={headingId}
          className="font-display-anikka text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
        >
          Ротация в рейде
        </h2>

        {scenarios.length > 1 && (
          <div
            role="tablist"
            aria-label="Сценарии ротации"
            onKeyDown={handleScenarioTabKeyDown}
            className="flex flex-wrap gap-1.5"
          >
            {scenarios.map((scenario, idx) => {
              const isSelected = idx === scenarioIndex;
              return (
                <button
                  key={scenario.id}
                  ref={(el) => {
                    scenarioTabRefs.current[idx] = el;
                  }}
                  id={`rotation-tab-${scenario.id}`}
                  type="button"
                  role="tab"
                  tabIndex={isSelected ? 0 : -1}
                  aria-selected={isSelected}
                  aria-controls={`rotation-panel-${scenario.id}`}
                  title={scenario.title}
                  onClick={() => handleSelectScenario(idx)}
                  className={`inline-flex h-11 max-w-full items-center overflow-hidden rounded-[var(--radius-sm)] border px-3.5 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px sm:text-sm ${
                    isSelected
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                      : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span className="truncate">{scenario.title}</span>
                </button>
              );
            })}
          </div>
        )}

        <p className="prose-measure text-sm leading-relaxed text-[var(--color-ink-2)]">
          {activeScenario.summary}
        </p>
      </div>

      {/* Unified Dark Anikka Panel (Zero nested cards) */}
      <div
        id={`rotation-panel-${activeScenario.id}`}
        role={scenarios.length > 1 ? 'tabpanel' : undefined}
        aria-labelledby={scenarios.length > 1 ? `rotation-tab-${activeScenario.id}` : undefined}
        className="anikka-panel overflow-hidden"
      >
        {/* 2. HERO FEATURE: At-a-Glance Visual Cast Sequence Grouped by Phase */}
        <div className="p-4 sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display-anikka text-base font-semibold text-[var(--color-ink)] sm:text-lg">
              Последовательность умений
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <GameIcon
                  iconKey="adrenaline"
                  label="Адреналин"
                  category="engravings"
                  size={16}
                  rounded="xs"
                />
                <span>+1 стак за умение, ульту и Т-умение</span>
              </span>
              <span className="font-tabular text-[var(--color-ink-2)]">
                {sortedSteps.length} шагов
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Выбор шага ротации со стаками Адреналина и Предназначением"
            className="divide-y divide-[var(--border-subtle)]"
          >
            {phaseGroups.map((group, groupIdx) => {
              const firstOrder = group.entries[0]?.step.order ?? 1;
              const lastOrder = group.entries[group.entries.length - 1]?.step.order ?? firstOrder;
              const rangeLabel =
                firstOrder === lastOrder ? `#${firstOrder}` : `#${firstOrder}–#${lastOrder}`;

              return (
                <div
                  key={group.id}
                  className={groupIdx === 0 ? 'pb-3.5 last:pb-0' : 'py-3.5 first:pt-0 last:pb-0'}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: group.accentColorVar }}
                      />
                      <span className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                        {group.label}
                      </span>
                    </div>
                    <span className="font-tabular text-xs text-[var(--color-muted)]">
                      {rangeLabel} ({formatRuDec(group.startSec, 1)}–{formatRuDec(group.endSec, 1)} с)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {group.entries.map(({ step, index }) => {
                      const isActive = index === safeStepIndex;
                      const stepTitle = step.skillName.ru;
                      const iconKey = step.iconKey || step.skillId;
                      const prevStep = index > 0 ? sortedSteps[index - 1] : undefined;
                      const adr = describeAdrenalineStep(step, prevStep);
                      const destiny = parseDestinyState(step.destinyState);
                      const highlightIconBorder = step.isKeyBurst
                        ? 'var(--color-accent)'
                        : destiny.isProc
                          ? 'var(--color-seal)'
                          : undefined;

                      return (
                        <button
                          key={`tile-${step.id}`}
                          type="button"
                          aria-pressed={isActive}
                          aria-label={`Шаг ${step.order}: ${stepTitle}, ${formatRuDec(step.timestampSec, 1)} с, Адреналин ${adr.stacks} из 6, Предназначение: ${destiny.fullLabel}`}
                          title={`#${step.order} ${stepTitle} (${formatRuDec(step.timestampSec, 1)} с) — Адреналин ${adr.stacks}/6, Предназначение: ${destiny.fullLabel}`}
                          onClick={() => selectStep(index, true)}
                          className={`group relative flex min-h-[86px] flex-col justify-start gap-2 overflow-hidden rounded-[var(--radius-sm)] border p-2.5 text-left transition-colors duration-200 active:translate-y-px ${
                            isActive
                              ? 'border-[var(--color-accent)] bg-[var(--accent-muted)]'
                              : step.isKeyBurst
                                ? 'border-[var(--color-seal)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-3)]'
                                : destiny.isProc
                                  ? 'border-[var(--accent-border)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-3)]'
                                  : 'border-[var(--color-rule)] bg-[var(--color-paper)] hover:border-[var(--border-strong)] hover:bg-[var(--color-paper-3)]'
                          }`}
                        >
                          {(isActive || step.isKeyBurst) && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 h-0.5"
                              style={{
                                backgroundColor: isActive
                                  ? 'var(--color-accent)'
                                  : 'var(--color-seal)',
                              }}
                            />
                          )}

                          {/* Top row: Order + Timestamp + Adrenaline Stack Pill */}
                          <div className="flex w-full items-center justify-between gap-1.5">
                            <div className="font-tabular flex min-w-0 items-baseline gap-1.5">
                              <span className="text-xs font-semibold text-[var(--color-seal)]">
                                #{step.order}
                              </span>
                              <span className="text-[11px] text-[var(--color-muted)]">
                                {formatRuDec(step.timestampSec, 1)} с
                              </span>
                            </div>

                            <span
                              className={`font-tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-xs)] border px-1.5 py-0.5 text-[11px] leading-none font-semibold ${
                                adr.kind === 'stance' || adr.kind === 'z-strike'
                                  ? 'border-[var(--border-subtle)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
                                  : adr.isMax
                                    ? 'border-[var(--color-seal)] bg-[var(--color-paper-2)] text-[var(--color-seal)]'
                                    : 'border-[var(--accent-border)] bg-[var(--color-paper-2)] text-[var(--color-ink)]'
                              }`}
                            >
                              {adr.tileBadgeDelta && (
                                <span className="text-[var(--color-seal)]">
                                  {adr.tileBadgeDelta}
                                </span>
                              )}
                              <span>{adr.stacks}/6</span>
                            </span>
                          </div>

                          {/* Center row: Crisp 36x36 Skill Icon + Skill Name */}
                          <div className="flex w-full items-center gap-2">
                            <GameIcon
                              iconKey={iconKey}
                              label={stepTitle}
                              size={36}
                              borderColor={highlightIconBorder}
                            />
                            <span className="min-w-0 flex-1 text-xs leading-snug font-medium text-[var(--color-ink)] line-clamp-2">
                              {stepTitle}
                            </span>
                          </div>

                          {/* Subtle Burst / Destiny Marker Row */}
                          {(step.isKeyBurst || destiny.active) && (
                            <div className="mt-auto flex w-full items-center justify-between gap-1 border-t border-[var(--border-subtle)] pt-1.5">
                              <span
                                className={`min-w-0 truncate text-[11px] leading-tight font-medium ${
                                  isActive
                                    ? 'text-[var(--color-ink)]'
                                    : destiny.isProc
                                      ? 'text-[var(--color-accent)]'
                                      : destiny.active
                                        ? 'text-[var(--color-ink-2)]'
                                        : 'text-[var(--color-seal)]'
                                }`}
                              >
                                {destiny.active ? destiny.shortLabel : 'Ключевой удар'}
                              </span>
                              {step.isKeyBurst && (
                                <Flame
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                                />
                              )}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Interactive Multi-Lane Playback Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3.5 text-xs leading-7 font-semibold whitespace-nowrap text-[var(--color-accent-ink)] transition-opacity duration-200 hover:opacity-90 active:translate-y-px sm:text-sm"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Запуск</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => selectStep(safeStepIndex - 1, true)}
              disabled={safeStepIndex <= 0}
              aria-label="Предыдущий шаг ротации"
              className="inline-flex h-11 items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Назад</span>
            </button>

            <button
              type="button"
              onClick={() => selectStep(safeStepIndex + 1, true)}
              disabled={safeStepIndex >= sortedSteps.length - 1}
              aria-label="Следующий шаг ротации"
              className="inline-flex h-11 items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              <span className="hidden sm:inline">Вперёд</span>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Сбросить ротацию к началу"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:text-[var(--color-ink)] active:translate-y-px sm:text-sm"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Сброс</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1"
              role="group"
              aria-label="Скорость воспроизведения"
            >
              {SPEED_OPTIONS.map((spd) => {
                const isCurrent = playbackSpeed === spd.value;
                return (
                  <button
                    key={spd.value}
                    type="button"
                    aria-pressed={isCurrent}
                    onClick={() => setPlaybackSpeed(spd.value)}
                    className={`font-tabular inline-flex h-11 items-center justify-center rounded-[var(--radius-sm)] border px-2.5 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 ${
                      isCurrent
                        ? 'border-[var(--accent-border)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                        : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {spd.label}
                  </button>
                );
              })}
            </div>

            <div className="font-tabular inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs text-[var(--color-ink)] sm:text-sm">
              <Clock className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
              <span>
                {formatRuDec(playheadSec, 1)} с / {formatRuDec(totalDurationSec, 1)} с
              </span>
            </div>
          </div>
        </div>

        {/* 4. Proportional Multi-Lane Cast Track (Zero-Overlap Dynamic Lanes + GPU Playhead) */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Шкала ротации. Используйте стрелки влево и вправо для выбора шага или пробел для воспроизведения."
          onKeyDown={handleTimelineKeyDown}
          onMouseEnter={() => {
            if (isPlaying) setIsPlaying(false);
          }}
          onFocus={() => {
            if (isPlaying) setIsPlaying(false);
          }}
          className="overflow-x-auto border-t border-[var(--border-subtle)] bg-[var(--color-paper)] px-4 py-3.5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus)] sm:px-5"
        >
          <div className="relative" style={{ minWidth: `${minTrackWidthPx}px` }}>
            {/* Seconds Ruler */}
            <div className="relative h-5 border-b border-[var(--color-rule)]">
              {rulerTicks.map((sec) => {
                const pct = clamp((sec / totalDurationSec) * 100, 0, 100);
                const isLast = pct >= 98;
                return (
                  <div key={sec} className="absolute top-0 bottom-0" style={{ left: `${pct}%` }}>
                    <div className="h-2 w-px bg-[var(--color-rule)]" />
                    <span
                      className={`font-tabular absolute top-2 text-[11px] text-[var(--color-muted)] ${
                        isLast ? '-translate-x-full' : ''
                      }`}
                    >
                      {sec}с
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Active Buff Window Strip */}
            {activeScenario.buffWindowSec && (
              <div className="relative mt-2 h-6 w-full">
                <div
                  className="absolute inset-y-0 flex items-center overflow-hidden rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2"
                  style={{
                    left: `${clamp((activeScenario.buffWindowSec.start / totalDurationSec) * 100, 0, 100)}%`,
                    width: `${clamp(
                      ((activeScenario.buffWindowSec.end - activeScenario.buffWindowSec.start) /
                        totalDurationSec) *
                        100,
                      6,
                      100,
                    )}%`,
                  }}
                >
                  <span className="truncate text-xs font-medium text-[var(--color-ink-2)]">
                    {activeScenario.buffWindowSec.label}
                  </span>
                </div>
              </div>
            )}

            {/* Multi-Lane Cast Bars + GPU Playhead */}
            <div className="relative mt-2.5" style={{ height: `${laneCount * 48 + 4}px` }}>
              {rulerTicks.map((sec) => (
                <div
                  key={`grid-${sec}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-[var(--border-subtle)] opacity-45"
                  style={{ left: `${clamp((sec / totalDurationSec) * 100, 0, 100)}%` }}
                />
              ))}

              {timelineItems.map(({ step, index, leftPct, widthPct, lane }) => {
                const isActive = index === safeStepIndex;
                const stepTitle = step.skillName.ru;
                const iconKey = step.iconKey || step.skillId;
                const stepAdr = clamp(Math.round(step.adrenalineStacks ?? 0), 0, 6);
                const stepDestiny = parseDestinyState(step.destinyState);

                return (
                  <button
                    key={step.id}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`Шаг ${step.order}: ${stepTitle}, ${formatRuDec(step.timestampSec, 1)} с, Адреналин ${stepAdr} из 6, Предназначение: ${stepDestiny.fullLabel}`}
                    title={`#${step.order} ${stepTitle} (${formatRuDec(step.timestampSec, 1)} с) — Адреналин ${stepAdr}/6, Предназначение: ${stepDestiny.fullLabel}`}
                    onClick={() => selectStep(index, true)}
                    className={`absolute flex h-11 items-center gap-1.5 overflow-hidden rounded-[var(--radius-sm)] border px-2 text-left text-xs leading-7 whitespace-nowrap transition-colors duration-200 ${
                      isActive
                        ? 'z-20 border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                        : step.isKeyBurst
                          ? 'z-10 border-[var(--color-seal)] bg-[var(--color-paper-2)] text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]'
                          : 'z-10 border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
                    }`}
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                      top: `${lane * 48 + 2}px`,
                    }}
                  >
                    <GameIcon iconKey={iconKey} label={stepTitle} size={24} rounded="xs" />
                    <span className="font-tabular shrink-0 font-semibold text-[var(--color-seal)]">
                      {step.order}
                    </span>
                    <span className="min-w-0 truncate font-medium">{stepTitle}</span>
                  </button>
                );
              })}

              {/* GPU-only Playhead Cursor */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
              >
                <div
                  className="h-full w-full will-change-transform"
                  style={{ transform: `translateX(${clamp(playheadPct, 0, 99.6)}%)` }}
                >
                  <div className="relative h-full w-0.5 bg-[var(--color-accent)]">
                    <div className="absolute -top-1.5 -left-[3px] h-2 w-2 rotate-45 bg-[var(--color-accent)]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Synchronized Step Inspector */}
        <div className="border-t border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 sm:p-5">
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left: Identity (44x44 Icon), 6-Segment Adrenaline Meter, Предназначение Chip, Tactical Note */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-start gap-3">
                <GameIcon iconKey={activeIconKey} label={activeStepTitle} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-tabular rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-semibold text-[var(--color-seal)]">
                      Шаг {activeStep.order} из {sortedSteps.length}
                    </span>
                    {activeStep.phaseLabel && (
                      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-1 rounded-full"
                          style={{ backgroundColor: getPhaseAccentColor(activeStep.phaseLabel) }}
                        />
                        <span>{activeStep.phaseLabel}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink-2)]">
                      <Layers
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: stateBadge.colorVar }}
                      />
                      <span>{stateBadge.label}</span>
                    </span>
                    {activeStep.isKeyBurst && (
                      <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
                        <Flame
                          className="h-3.5 w-3.5 text-[var(--color-accent)]"
                          aria-hidden="true"
                        />
                        <span>Ключевой удар</span>
                      </span>
                    )}
                    {activeStep.isBuffWindow && (
                      <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink-2)]">
                        <Sparkles
                          className="h-3.5 w-3.5 text-[var(--color-seal)]"
                          aria-hidden="true"
                        />
                        <span>Окно усиления</span>
                      </span>
                    )}
                  </div>

                  <h3 className="font-display-anikka mt-1 text-lg font-semibold text-[var(--color-ink)] sm:text-xl">
                    {activeStepTitle}
                  </h3>
                </div>
              </div>

              {/* Dedicated 6-Segment Adrenaline Meter & Предназначение State Chip */}
              <div className="grid gap-3 border-y border-[var(--border-subtle)] py-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-2)]">
                      <GameIcon
                        iconKey="adrenaline"
                        label="Адреналин"
                        category="engravings"
                        size={18}
                        rounded="xs"
                      />
                      <span>Стаки Адреналина</span>
                    </span>
                    <span className="font-tabular font-semibold text-[var(--color-ink)]">
                      {activeAdr.stacks} / 6
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-6 gap-1"
                    role="img"
                    aria-label={`Стаки Адреналина: ${activeAdr.stacks} из 6`}
                  >
                    {[1, 2, 3, 4, 5, 6].map((slot) => {
                      const filled = slot <= activeAdr.stacks;
                      return (
                        <div
                          key={slot}
                          className="h-2 rounded-[2px] border"
                          style={{
                            borderColor: filled ? 'var(--color-seal)' : 'var(--color-rule)',
                            backgroundColor: filled
                              ? activeAdr.isMax
                                ? 'var(--color-seal)'
                                : 'var(--color-accent)'
                              : 'var(--color-paper)',
                          }}
                        />
                      );
                    })}
                  </div>

                  <p className="text-xs leading-snug text-[var(--color-muted)]">
                    {activeAdr.inspectorNote} Правило: +1 стак за каждое умение, ульту и Т-умение.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-2)]">
                    <GameIcon
                      iconKey="order-sun"
                      label="Предназначение"
                      category="ark"
                      size={18}
                      rounded="xs"
                    />
                    <span>Предназначение</span>
                  </span>
                  <div>
                    <span
                      className={`inline-flex max-w-full items-center rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs leading-snug font-medium ${
                        activeDestiny.isProc
                          ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                          : activeDestiny.active
                            ? 'border-[var(--accent-border)] bg-[var(--color-paper)] text-[var(--color-ink)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-muted)]'
                      }`}
                    >
                      {activeDestiny.fullLabel}
                    </span>
                  </div>
                </div>
              </div>

              <p className="prose-measure text-sm leading-relaxed text-[var(--color-ink-2)]">
                {activeStep.note}
              </p>
            </div>

            {/* Right: Timing, Resource & Tactical Cues */}
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3.5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs text-[var(--color-muted)]">Метка времени</dt>
                  <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                    {formatRuDec(activeStep.timestampSec, 1)} с
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--color-muted)]">Длительность</dt>
                  <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                    {formatRuDec(activeStep.durationSec, 1)} с
                  </dd>
                </div>
                {build.spec === 'rs' &&
                  (typeof activeStep.hypeBudgetSec === 'number' ||
                    (typeof activeStep.hypeTimeDeltaSec === 'number' &&
                      activeStep.hypeTimeDeltaSec !== 0)) && (
                    <div className="col-span-2">
                      <dt className="text-xs text-[var(--color-muted)]">
                        Бюджет 3-й ступени Силы
                      </dt>
                      <dd className="font-tabular mt-0.5 flex flex-wrap items-baseline gap-2 text-base font-semibold text-[var(--color-ink)]">
                        {typeof activeStep.hypeBudgetSec === 'number' && (
                          <span>{formatRuDec(activeStep.hypeBudgetSec, 1)} с</span>
                        )}
                        {typeof activeStep.hypeTimeDeltaSec === 'number' &&
                          activeStep.hypeTimeDeltaSec !== 0 && (
                            <span
                              className="text-sm"
                              style={{
                                color:
                                  activeStep.hypeTimeDeltaSec > 0
                                    ? 'var(--status-success)'
                                    : 'var(--color-accent)',
                              }}
                            >
                              {activeStep.hypeTimeDeltaSec > 0
                                ? `+${activeStep.hypeTimeDeltaSec} с`
                                : `−${Math.abs(activeStep.hypeTimeDeltaSec)} с`}
                            </span>
                          )}
                      </dd>
                    </div>
                  )}
                {build.spec === 'eo' && typeof activeStep.shenValue === 'number' && (
                  <div className="col-span-2">
                    <dt className="text-xs text-[var(--color-muted)]">Энергия шэнь</dt>
                    <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-accent)]">
                      {formatRuInt(activeStep.shenValue)} / 30 000
                    </dd>
                  </div>
                )}
              </dl>

              {activeStep.cancelHint && (
                <div className="flex items-start gap-2 border-l-2 border-[var(--color-seal)] bg-[var(--color-paper)] py-2 pr-3 pl-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                  <Zap
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-seal)]"
                    aria-hidden="true"
                  />
                  <div>
                    <strong className="font-semibold text-[var(--color-ink)]">
                      Отмена анимации:{' '}
                    </strong>
                    {activeStep.cancelHint}
                  </div>
                </div>
              )}

              {activeScenario.coreDifferences && (
                <div className="flex items-start gap-2 border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3 pl-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                    aria-hidden="true"
                  />
                  <div>
                    <strong className="font-semibold text-[var(--color-ink)]">
                      Ключевое правило комплекта {build.core}:{' '}
                    </strong>
                    {activeScenario.coreDifferences}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
