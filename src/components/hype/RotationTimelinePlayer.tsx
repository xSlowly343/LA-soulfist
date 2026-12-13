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
import { clamp, formatRuDec, formatRuInt } from '@/utils/soulfistMath';
import { GameIcon } from './GameIcon';

interface RotationTimelinePlayerProps {
  build: BuildConfig;
}

const SPEED_OPTIONS = [
  { value: 0.5, label: '×0,5' },
  { value: 1, label: '×1' },
  { value: 1.5, label: '×1,5' },
] as const;

type PlaybackSpeed = (typeof SPEED_OPTIONS)[number]['value'];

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
    lower.startsWith('набор шэнь');

  const isProc =
    !isNeutral &&
    (lower.startsWith('предназначение:') ||
      lower.includes('активац') ||
      lower.includes('запуск') ||
      lower.includes('срабатыв') ||
      lower.includes('обновлен') ||
      lower.includes('пик:'));

  const active = !isNeutral;

  let shortLabel = 'Нет';
  if (isCounterOnly) {
    const countMatch = fullLabel.match(/\d+\/\d+/);
    shortLabel = countMatch ? `Набор ${countMatch[0]}` : 'Набор';
  } else if (lower.startsWith('восстановлен')) {
    shortLabel = 'Отдых';
  } else if (lower.startsWith('набор шэнь')) {
    shortLabel = 'Шэнь';
  } else if (!isNeutral) {
    if (lower.includes('круговорот')) shortLabel = 'Круговорот';
    else if (lower.includes('фокус')) shortLabel = 'Фокус';
    else if (lower.includes('высш')) shortLabel = 'Высш. эн.';
    else if (lower.includes('уничтожен')) shortLabel = 'Уничтож.';
    else if (lower.includes('выброс')) shortLabel = 'Выброс ки';
    else if (lower.includes('отрешен')) shortLabel = 'Отрешение';
    else if (lower.includes('осколк')) shortLabel = 'Осколки';
    else if (lower.includes('3 звезды')) shortLabel = '3 звезды';
    else if (lower.includes('сила') || lower.includes('силы')) shortLabel = 'Сила';
    else shortLabel = fullLabel.length > 14 ? `${fullLabel.slice(0, 13)}…` : fullLabel;
  } else {
    const countMatch = fullLabel.match(/\d+\/\d+/);
    shortLabel = countMatch ? countMatch[0] : 'Нет';
  }

  return { active, isProc, shortLabel, fullLabel };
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

    let lane = laneEnds.findIndex((endPct) => rawLeftPct >= endPct + 0.6);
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

export function RotationTimelinePlayer({ build }: RotationTimelinePlayerProps) {
  const prefersReducedMotion = useReducedMotion();

  const scenarios = build.rotations;
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);

  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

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

  const handleSelectScenario = (nextIndex: number) => {
    setIsPlaying(false);
    setScenarioIndex(nextIndex);
    setActiveStepIndex(0);
    const nextScenario = scenarios[nextIndex];
    const firstStep = nextScenario
      ? [...nextScenario.steps].sort((a, b) => a.order - b.order)[0]
      : undefined;
    setPlayheadSec(firstStep?.timestampSec ?? 0);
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

  const rulerTicks = useMemo(() => buildRulerTicks(totalDurationSec), [totalDurationSec]);
  const { items: timelineItems, laneCount } = useMemo(
    () => computeTimelineLayout(sortedSteps, totalDurationSec),
    [sortedSteps, totalDurationSec],
  );

  if (!activeScenario || sortedSteps.length === 0) {
    return (
      <div className="anikka-panel p-5 text-sm text-[var(--color-ink-2)]">
        Для выбранной сборки сценарий ротации пока не задан.
      </div>
    );
  }

  const activeStep = sortedSteps[activeStepIndex] ?? sortedSteps[0];
  const playheadPct = clamp((playheadSec / totalDurationSec) * 100, 0, 100);
  const stateBadge = formatHypeOrShenState(activeStep.hypeLevel, build.spec, activeStep.shenStars);
  const activeStepTitle = activeStep.skillName.ru;
  const activeIconKey = activeStep.iconKey || activeStep.skillId;
  const activeAdrenaline = clamp(Math.round(activeStep.adrenalineStacks ?? 0), 0, 6);
  const activeDestiny = parseDestinyState(activeStep.destinyState);
  const minTrackWidthPx = Math.max(660, sortedSteps.length * 74);

  return (
    <div className="anikka-panel overflow-hidden">
      {/* Compact Header & Scenario Tabs */}
      <div className="flex flex-col gap-2.5 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h3 className="font-display-anikka text-lg font-semibold text-[var(--color-ink)] sm:text-xl">
            Ротация по шагам
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-ink-2)] sm:text-sm">
            {activeScenario.summary}
          </p>
        </div>

        {scenarios.length > 1 && (
          <div
            role="tablist"
            aria-label="Сценарии ротации"
            className="flex flex-wrap gap-1.5"
          >
            {scenarios.map((scenario, idx) => {
              const isSelected = idx === scenarioIndex;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectScenario(idx)}
                  className={`inline-flex h-11 max-w-full items-center overflow-hidden rounded-[var(--radius-sm)] border px-3 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px sm:text-sm ${
                    isSelected
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                      : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span className="truncate">{scenario.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5 sm:px-5">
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
            onClick={() => selectStep(activeStepIndex - 1, true)}
            disabled={activeStepIndex <= 0}
            aria-label="Предыдущий шаг ротации"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => selectStep(activeStepIndex + 1, true)}
            disabled={activeStepIndex >= sortedSteps.length - 1}
            aria-label="Следующий шаг ротации"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Сбросить ротацию к началу"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:text-[var(--color-ink)] active:translate-y-px"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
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
            <Clock className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
            <span>
              {formatRuDec(playheadSec, 1)} с / {formatRuDec(totalDurationSec, 1)} с
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Horizontal Timeline Track */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Шкала ротации. Используйте стрелки влево и вправо для выбора шага или пробел для воспроизведения."
        onKeyDown={handleTimelineKeyDown}
        onMouseEnter={() => {
          if (isPlaying) setIsPlaying(false);
        }}
        className="overflow-x-auto bg-[var(--color-paper)] px-4 py-3.5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus)] sm:px-5"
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

          {/* Buff Window Strip */}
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

          {/* Cast Blocks Lanes + GPU-Only Playhead */}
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
              const isActive = index === activeStepIndex;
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
                  title={`${step.order}. ${stepTitle} (${formatRuDec(step.timestampSec, 1)} с) — Адреналин ${stepAdr}/6, Предназначение: ${stepDestiny.fullLabel}`}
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
                  <GameIcon iconKey={iconKey} label={stepTitle} size={24} />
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
                style={{ transform: `translateX(${playheadPct}%)` }}
              >
                <div className="relative h-full w-0.5 bg-[var(--color-accent)]">
                  <div className="absolute -top-1.5 -left-[3px] h-2 w-2 rotate-45 bg-[var(--color-accent)]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step Selector Pills Strip: Skill Icon + Adrenaline (0/6..6/6) + Предназначение on EVERY pill */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--color-paper-2)] px-4 py-2.5 sm:px-5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Выбор шага ротации со стаками Адреналина и Предназначением"
        >
          {sortedSteps.map((step, idx) => {
            const isActive = idx === activeStepIndex;
            const stepTitle = step.skillName.ru;
            const iconKey = step.iconKey || step.skillId;
            const stepAdr = clamp(Math.round(step.adrenalineStacks ?? 0), 0, 6);
            const destiny = parseDestinyState(step.destinyState);

            return (
              <button
                key={`pill-${step.id}`}
                type="button"
                aria-pressed={isActive}
                aria-label={`Шаг ${step.order}: ${stepTitle}, Адреналин ${stepAdr} из 6, Предназначение: ${destiny.fullLabel}`}
                title={`${step.order}. ${stepTitle} — Адреналин ${stepAdr}/6, Предназначение: ${destiny.fullLabel}`}
                onClick={() => selectStep(idx, true)}
                className={`inline-flex h-11 max-w-full items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 ${
                  isActive
                    ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                    : step.isKeyBurst
                      ? 'border-[var(--color-seal)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]'
                      : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
                }`}
              >
                <GameIcon iconKey={iconKey} label={stepTitle} size={22} />
                <span className="font-tabular font-semibold text-[var(--color-ink)]">
                  {step.order}
                </span>
                <span
                  className={`font-tabular rounded-[var(--radius-xs)] border px-1.5 py-0.5 text-[11px] leading-none font-semibold ${
                    stepAdr >= 6
                      ? 'border-[var(--color-seal)] bg-[var(--color-paper-2)] text-[var(--color-seal)]'
                      : 'border-[var(--border-subtle)] bg-[var(--color-paper-2)] text-[var(--color-muted)]'
                  }`}
                >
                  {stepAdr}/6
                </span>
                <span
                  className={`max-w-[92px] truncate rounded-[var(--radius-xs)] border px-1.5 py-0.5 text-[11px] leading-none font-medium ${
                    destiny.isProc
                      ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                      : destiny.active
                        ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--color-ink)]'
                        : 'border-[var(--border-subtle)] bg-[var(--color-paper-2)] text-[var(--color-muted)]'
                  }`}
                >
                  {destiny.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Synchronized Active Step Inspector */}
      <div className="border-t border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: Step Identity, Prominent Adrenaline 0/6..6/6 + Предназначение Bar, Tactical Note */}
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-start gap-3">
              <GameIcon iconKey={activeIconKey} label={activeStepTitle} size={48} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="tabular-nums rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-semibold text-[var(--color-seal)]">
                    Шаг {activeStep.order} из {sortedSteps.length}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
                    <Layers
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: stateBadge.colorVar }}
                    />
                    <span>{stateBadge.label}</span>
                  </span>
                  {activeStep.isKeyBurst && (
                    <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
                      <Flame className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                      <span>Ключевой удар</span>
                    </span>
                  )}
                  {activeStep.isBuffWindow && (
                    <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink-2)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--color-seal)]" aria-hidden="true" />
                      <span>Окно усиления</span>
                    </span>
                  )}
                </div>

                <h4 className="font-display-anikka mt-1 text-lg font-semibold text-[var(--color-ink)] sm:text-xl">
                  {activeStepTitle}
                </h4>
              </div>
            </div>

            {/* Dedicated Adrenaline Stacks (0/6..6/6) & Предназначение Readout */}
            <div className="grid gap-3 border-y border-[var(--border-subtle)] py-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-2)]">
                    <GameIcon
                      iconKey="adrenaline"
                      label="Адреналин"
                      category="engravings"
                      size={18}
                    />
                    <span>Стаки Адреналина</span>
                  </span>
                  <span className="font-tabular font-semibold text-[var(--color-ink)]">
                    {activeAdrenaline} / 6
                  </span>
                </div>
                <div
                  className="grid grid-cols-6 gap-1"
                  role="img"
                  aria-label={`Стаки Адреналина: ${activeAdrenaline} из 6`}
                >
                  {[1, 2, 3, 4, 5, 6].map((slot) => {
                    const filled = slot <= activeAdrenaline;
                    return (
                      <div
                        key={slot}
                        className="h-2 rounded-[2px] border"
                        style={{
                          borderColor: filled ? 'var(--color-seal)' : 'var(--color-rule)',
                          backgroundColor: filled
                            ? activeAdrenaline >= 6
                              ? 'var(--color-seal)'
                              : 'var(--color-accent)'
                            : 'var(--color-paper)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-2)]">
                  <GameIcon
                    iconKey="order-sun"
                    label="Предназначение"
                    category="ark"
                    size={18}
                  />
                  <span>Предназначение</span>
                </span>
                <div>
                  <span
                    className={`inline-flex max-w-full items-center rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-medium ${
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
                <dt className="text-xs text-[var(--color-muted)]">Окно применения</dt>
                <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                  {formatRuDec(activeStep.durationSec, 1)} с
                </dd>
              </div>
              {build.spec === 'rs' &&
                (typeof activeStep.hypeBudgetSec === 'number' ||
                  (typeof activeStep.hypeTimeDeltaSec === 'number' &&
                    activeStep.hypeTimeDeltaSec !== 0)) && (
                  <div className="col-span-2">
                    <dt className="text-xs text-[var(--color-muted)]">Бюджет 3-й ступени Силы</dt>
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
              <div className="flex items-start gap-2 border-l-2 border-[var(--color-seal)] bg-[var(--color-paper)] py-2 pr-3 pl-2.5 text-xs text-[var(--color-ink-2)]">
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
                <div>
                  <strong className="font-semibold text-[var(--color-ink)]">Отмена: </strong>
                  {activeStep.cancelHint}
                </div>
              </div>
            )}

            {activeScenario.coreDifferences && (
              <div className="flex items-start gap-2 border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3 pl-2.5 text-xs text-[var(--color-ink-2)]">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                  aria-hidden="true"
                />
                <div>
                  <strong className="font-semibold text-[var(--color-ink)]">
                    Отличия ядер 111, 222 и 333:{' '}
                  </strong>
                  {activeScenario.coreDifferences}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
