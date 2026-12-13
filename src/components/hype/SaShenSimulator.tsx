import { useEffect, useMemo, useState } from 'react';
import { Check, Info, RotateCcw, Shield } from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import type { BuildConfig, CoreId, SpecProfile } from '@/types/soulfist';
import {
  SA_MARTIAL_DMG_BONUS_MAX_PCT,
  SA_SHEN_BASE_GAIN_PCT,
  SA_SHEN_DR_PCT,
  SA_SHEN_FINISHERS,
  SA_SHEN_MAX,
  calculateShenState,
  clamp,
} from '@/utils/soulfistMath';
import { GameIcon } from './GameIcon';

interface SaShenSimulatorProps {
  specProfile: SpecProfile;
  build: BuildConfig;
}

const MARTIAL_SHEN_PER_CAST = 520;

function getSaCoreIntro(core: CoreId): string {
  switch (core) {
    case '333':
      return 'Сборка SA 333 («Круговорот Тайцзи»): каждые 5 Обычных умений дают «Фокус», а удары Отрешения режут КД «Печати Двух Начал» на 50%.';
    case '222':
      return 'Сборка SA 222 («Воля на кончиках пальцев»): копите полную 3-ю ступень и сдавайте всю цепочку Z под иммунитетом к контролю (Звезда 10P).';
    case '111':
    default:
      return 'Сборка SA 111 («Мудра гибели»): «Истинный восходящий кулак» возвращает +750 шэнь на I и II ступенях, ускоряя выход к Венцу.';
  }
}

export function SaShenSimulator({ build }: SaShenSimulatorProps) {
  const { formatTerm, getSecondaryTerm } = useGuide();

  const [shenGauge, setShenGauge] = useState(1200);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [inspectedRank, setInspectedRank] = useState<1 | 2 | 3>(1);
  const [martialCasts, setMartialCasts] = useState(2);
  const [focusStacks333, setFocusStacks333] = useState(2);
  const [lastEvent, setLastEvent] = useState(() => getSaCoreIntro(build.core));

  useEffect(() => {
    setShenGauge(1200);
    setCompletedSteps(0);
    setInspectedRank(1);
    setMartialCasts(2);
    setFocusStacks333(2);
    setLastEvent(getSaCoreIntro(build.core));
  }, [build.id, build.core]);

  const shenState = useMemo(
    () => calculateShenState(shenGauge, completedSteps),
    [shenGauge, completedSteps],
  );

  const inspectedFinisher =
    SA_SHEN_FINISHERS.find((f) => f.rank === inspectedRank) ?? SA_SHEN_FINISHERS[0];

  const handleCastMartialArt = () => {
    const nextShen = clamp(shenGauge + MARTIAL_SHEN_PER_CAST, 0, SA_SHEN_MAX);
    const nextCasts = martialCasts + 1;
    const nextFocus = (focusStacks333 + 1) % 5;

    setShenGauge(nextShen);
    setMartialCasts(nextCasts);
    setFocusStacks333(nextFocus);

    const nextState = calculateShenState(nextShen, completedSteps);
    if (build.core === '333' && nextFocus === 0) {
      setLastEvent(
        `5-е Обычное умение активировало «Предназначение: Фокус» (12 с). Шкала шэнь: ${nextShen} / ${SA_SHEN_MAX} (доступно ступеней: ${nextState.unlockedRank}).`,
      );
    } else if (build.core === '222') {
      setLastEvent(
        `Обычное умение дало +${MARTIAL_SHEN_PER_CAST} шэнь (${nextShen} / ${SA_SHEN_MAX}) и сократило текущий КД Обычных умений на −5% (Солнце 222).`,
      );
    } else {
      setLastEvent(
        `Обычное умение дало +${MARTIAL_SHEN_PER_CAST} энергии шэнь (${SA_SHEN_BASE_GAIN_PCT}% от базового регена ки). Шкала: ${nextShen} / ${SA_SHEN_MAX}.`,
      );
    }
  };

  const executeFinisher = (targetRank?: 1 | 2 | 3) => {
    const rankToRun = targetRank ?? ((completedSteps + 1) as 1 | 2 | 3);
    const finisher = SA_SHEN_FINISHERS[rankToRun - 1];
    setInspectedRank(rankToRun);

    if (rankToRun !== completedSteps + 1) {
      if (rankToRun <= completedSteps) {
        setLastEvent(
          `«${finisher.ruName}» уже выполнен в этом цикле. Следующий удар: «${SA_SHEN_FINISHERS[completedSteps]?.ruName ?? 'Венец отступника'}».`,
        );
      } else {
        setLastEvent(
          `Удары Отрешения идут последовательно: сначала выполните «${SA_SHEN_FINISHERS[completedSteps].ruName}».`,
        );
      }
      return;
    }

    if (shenGauge < finisher.requiredShen) {
      const missing = finisher.requiredShen - shenGauge;
      setLastEvent(
        `Недостаточно шэнь для «${finisher.ruName}»: нужно ещё ${missing} ед. (каст Обычного умения в воздух тоже копит шэнь).`,
      );
      return;
    }

    if (finisher.resetsGauge) {
      setShenGauge(0);
      setCompletedSteps(0);
      setLastEvent(
        `Применён «${finisher.ruName}» (III ступень, +${finisher.t4EnlightenmentBonusPct}% Т4, −${SA_SHEN_DR_PCT}% урона). Шкала шэнь сброшена в 0 для нового цикла.`,
      );
      return;
    }

    const nextStepCount = completedSteps + 1;
    setCompletedSteps(nextStepCount);

    switch (build.core) {
      case '111': {
        const refunded = clamp(shenGauge + 750, 0, SA_SHEN_MAX);
        setShenGauge(refunded);
        setLastEvent(
          `Применён «${finisher.ruName}» (Несокрушимость −${SA_SHEN_DR_PCT}% урона) + возврат +750 шэнь от ядра 111. Шкала: ${refunded} / ${SA_SHEN_MAX}.`,
        );
        break;
      }
      case '333': {
        const sealBonus = rankToRun === 1 ? '+35%' : '+52.5%';
        setLastEvent(
          `Применён «${finisher.ruName}» (−${SA_SHEN_DR_PCT}% урона): КД «Печати Двух Начал» срезан на −50%, следующая Печать усилена на ${sealBonus}.`,
        );
        break;
      }
      case '222':
      default: {
        setLastEvent(
          `Применён «${finisher.ruName}» (стак «Высшей энергии» ${nextStepCount}/3, Несокрушимость −${SA_SHEN_DR_PCT}% урона и иммунитет к контролю).`,
        );
        break;
      }
    }
  };

  const handleFillFull = () => {
    setShenGauge(SA_SHEN_MAX);
    setCompletedSteps(0);
    setInspectedRank(3);
    setLastEvent(
      'Шкала шэнь заполнена (3000 / 3000): готова полная серия Шаг, Касание и Венец отступника.',
    );
  };

  const handleReset = () => {
    setShenGauge(0);
    setCompletedSteps(0);
    setInspectedRank(1);
    setMartialCasts(0);
    setFocusStacks333(0);
    setLastEvent('Шкала шэнь сброшена в 0. Примените Обычные умения для набора ресурса.');
  };

  const nextActionIconKey = shenState.nextFinisher?.iconKey ?? 'supreme-technique';
  const nextActionIconLabel = shenState.nextFinisher?.ruName ?? 'Шаг отступника';

  return (
    <div className="space-y-4">
      {/* Main Shen Gauge Panel */}
      <div className="anikka-panel overflow-hidden">
        {/* Compact Panel Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <GameIcon iconKey="supreme-godfist" label="Путь Отрешения" size={26} />
            <h3 className="font-display-anikka text-xl font-semibold text-[var(--color-ink)]">
              Симулятор энергии шэнь
            </h3>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm leading-7 font-medium whitespace-nowrap text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--accent-border)] hover:text-[var(--color-ink)] active:translate-y-px"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Сбросить</span>
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Concise Post-Rework Rule Strip */}
          <div className="flex items-start gap-2.5 border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3.5 pl-3 text-xs text-[var(--color-ink-2)] sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
            <p className="leading-relaxed">
              Обычные умения дают <span className="font-tabular font-semibold text-[var(--color-ink)]">{SA_SHEN_BASE_GAIN_PCT}%</span> от базового регена ки (даже в воздух), ки не тратится. Руна «Эйге» (Wealth) на шэнь не влияет.
            </p>
          </div>

          {/* Live Shen Gauge with 1/3, 2/3, 3/3 Ticks */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[var(--color-ink-2)]">
                Накопленная энергия шэнь
              </span>
              <div className="flex items-baseline gap-2.5">
                <span className="font-tabular text-base font-semibold text-[var(--color-ink)] sm:text-lg">
                  {shenState.shenValue} / {SA_SHEN_MAX}
                </span>
                <span className="font-tabular text-sm font-medium text-[var(--color-accent)]">
                  {shenState.shenPct.toFixed(0)}%
                </span>
              </div>
            </div>

            <div
              className="relative mt-2.5 h-3.5 w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
              role="progressbar"
              aria-label="Шкала энергии шэнь"
              aria-valuemin={0}
              aria-valuemax={SA_SHEN_MAX}
              aria-valuenow={shenState.shenValue}
            >
              <div
                className="h-full w-full origin-left bg-[var(--color-accent)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ transform: `scaleX(${clamp(shenState.shenPct / 100, 0, 1)})` }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-[var(--color-paper-2)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-[var(--color-paper-2)]"
              />
            </div>

            <div className="mt-1.5 grid grid-cols-3 text-xs text-[var(--color-muted)]">
              <span className="tabular-nums">I (1000)</span>
              <span className="tabular-nums text-center">II (2000)</span>
              <span className="tabular-nums text-right">III (3000)</span>
            </div>

            {/* Action Trigger Row with Authentic Local Skill Icons */}
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCastMartialArt}
                className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3.5 text-sm leading-7 font-semibold whitespace-nowrap text-[var(--color-accent-ink)] transition-opacity duration-200 hover:opacity-90 active:translate-y-px"
              >
                <GameIcon iconKey="flash-step" label="Мерцающий шаг" size={22} />
                <span>Обычное (+шэнь)</span>
              </button>

              <button
                type="button"
                onClick={() => executeFinisher()}
                disabled={!shenState.nextFinisher}
                className={`inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border px-3.5 text-sm leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px ${
                  shenState.nextFinisher
                    ? 'border-[var(--accent-border)] bg-[var(--accent-muted)] text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]'
                    : 'cursor-not-allowed border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-muted)] opacity-55'
                }`}
              >
                <GameIcon iconKey={nextActionIconKey} label={nextActionIconLabel} size={22} />
                <span>
                  {shenState.nextFinisher
                    ? `Удар Z (${shenState.nextFinisher.romanNumeral})`
                    : 'Накопите шэнь для Z'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleFillFull}
                className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3.5 text-sm leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px"
              >
                <GameIcon iconKey="supreme-godfist" label="Венец отступника" size={22} />
                <span>Полная шкала (III)</span>
              </button>
            </div>
          </div>

          {/* Live Status + Inspected Finisher & Spec Stats */}
          <div className="grid gap-4 border-t border-[var(--color-rule)] pt-4 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-7">
              <div
                role="status"
                aria-live="polite"
                className="border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3.5 pl-3 text-sm text-[var(--color-ink-2)]"
              >
                {lastEvent}
              </div>
              <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                <strong className="font-semibold text-[var(--color-ink)]">
                  {inspectedFinisher.ruName}:{' '}
                </strong>
                {inspectedFinisher.summary}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3 lg:col-span-5 lg:border-l lg:border-[var(--color-rule)] lg:pl-5">
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Обычные умения</dt>
                <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                  +{SA_MARTIAL_DMG_BONUS_MAX_PCT}%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Несокрушимость</dt>
                <dd className="tabular-nums mt-0.5 text-base font-semibold text-[var(--color-accent)]">
                  −{SA_SHEN_DR_PCT}% урона
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Расход ки</dt>
                <dd className="tabular-nums mt-0.5 text-base font-semibold text-[var(--status-success)]">
                  0 (отключён)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">
                  {build.core === '333' ? 'Счётчик «Фокуса» 333' : 'Обычных кастов'}
                </dt>
                <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                  {build.core === '333' ? `${focusStacks333} / 5` : martialCasts}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* 3 Sequential Z-Finisher Cards (sibling cards directly on canvas, zero nesting) */}
      <div className="grid gap-3 md:grid-cols-3">
        {SA_SHEN_FINISHERS.map((finisher) => {
          const isCompleted = finisher.rank <= completedSteps;
          const isNextReady =
            finisher.rank === completedSteps + 1 && shenGauge >= finisher.requiredShen;
          const isSelected = inspectedRank === finisher.rank;
          const localizedLabel = formatTerm({ ru: finisher.ruName, en: finisher.enName });
          const secondaryLabel = getSecondaryTerm({ ru: finisher.ruName, en: finisher.enName });

          return (
            <article
              key={finisher.id}
              className={`flex flex-col justify-between gap-3 rounded-[var(--radius-card)] border p-3.5 transition-colors duration-200 ${
                isNextReady
                  ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)]'
                  : isSelected
                    ? 'border-[var(--border-strong)] bg-[var(--color-paper-3)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <GameIcon iconKey={finisher.iconKey} label={finisher.ruName} size={40} />
                    <div className="min-w-0">
                      <span className="tabular-nums block text-xs font-semibold text-[var(--color-seal)]">
                        Ступень {finisher.romanNumeral} (Z #{finisher.rank})
                      </span>
                      <h4 className="font-display-anikka truncate text-base font-semibold text-[var(--color-ink)] sm:text-lg">
                        {localizedLabel}
                      </h4>
                    </div>
                  </div>
                  {isCompleted ? (
                    <span
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] text-[var(--status-success)]"
                      aria-label="Выполнено в цикле"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="tabular-nums shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink-2)]">
                      +{finisher.t4EnlightenmentBonusPct}% Т4
                    </span>
                  )}
                </div>

                {secondaryLabel && (
                  <p className="text-xs text-[var(--color-muted)]">{secondaryLabel}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--color-ink-2)]">
                    <Shield className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
                    <span>−{finisher.damageReductionPct}% урона</span>
                  </span>
                  <span className="tabular-nums font-medium text-[var(--color-ink)]">
                    {isCompleted
                      ? 'Выполнен'
                      : isNextReady
                        ? 'Доступен'
                        : `Порог ${finisher.requiredShen}`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => executeFinisher(finisher.rank)}
                className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border px-3 text-sm leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px ${
                  isNextReady
                    ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] font-semibold text-[var(--color-accent-ink)] hover:opacity-90'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:border-[var(--accent-border)]'
                }`}
              >
                <GameIcon iconKey={finisher.iconKey} label={finisher.ruName} size={20} />
                <span>
                  {isNextReady ? `Применить Z (${finisher.romanNumeral})` : `Осмотреть (${finisher.romanNumeral})`}
                </span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
