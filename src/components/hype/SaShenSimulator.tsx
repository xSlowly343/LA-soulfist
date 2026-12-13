import { useEffect, useMemo, useState } from 'react';
import { Check, Info, RotateCcw, Shield, Sparkles, Zap } from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import type { BuildConfig, SpecProfile } from '@/types/soulfist';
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

export function SaShenSimulator({ build }: SaShenSimulatorProps) {
  const { formatTerm, getSecondaryTerm } = useGuide();

  const [shenGauge, setShenGauge] = useState(1200);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [inspectedRank, setInspectedRank] = useState<1 | 2 | 3>(1);
  const [martialCasts, setMartialCasts] = useState(2);
  const [focusStacks333, setFocusStacks333] = useState(2);
  const [lastEvent, setLastEvent] = useState(
    'Накоплена 1-я треть шкалы шэнь: доступен «Шаг отступника» (Z) со статусом Несокрушимость (−50% получаемого урона).',
  );

  useEffect(() => {
    setShenGauge(1200);
    setCompletedSteps(0);
    setInspectedRank(1);
    setMartialCasts(2);
    setFocusStacks333(2);
    setLastEvent(
      build.core === '333'
        ? 'Сборка SA 333 («Круговорот Тайцзи»): каждые 5 Обычных умений дают «Фокус», а удары Отрешения режут КД «Печати Двух Начал» на 50%.'
        : build.core === '222'
          ? 'Сборка SA 222 («Воля на кончиках пальцев»): копите полную 3-ю ступень и обрушивайте всю цепочку Z под иммунитетом к контролю (Звезда 10P).'
          : build.core === '111'
            ? 'Сборка SA 111 («Мудра гибели»): «Истинный восходящий кулак» возвращает +750 шэнь на 1-й и 2-й ступени, ускоряя выход к Венцу.'
            : 'Специализация «Путь Отрешения»: Ступени Силы отключены, а Обычные умения заливают энергию шэнь в размере 450% от базового восстановления ки.',
    );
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
    const nextFocus = ((focusStacks333 + 1) % 5) as number;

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
        `Обычное умение дало +${MARTIAL_SHEN_PER_CAST} шэнь (${nextShen} / ${SA_SHEN_MAX}) и сократило текущий КД прочих Обычных умений на −5% (Солнце 222).`,
      );
    } else {
      setLastEvent(
        `Обычное умение восстановило +${MARTIAL_SHEN_PER_CAST} энергии шэнь (${SA_SHEN_BASE_GAIN_PCT}% от базового регена ки). Текущая шкала: ${nextShen} / ${SA_SHEN_MAX}.`,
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
          `«${finisher.ruName}» уже выполнен в этом цикле. Следующий удар серии: «${SA_SHEN_FINISHERS[completedSteps]?.ruName ?? 'Венец отступника'}».`,
        );
      } else {
        setLastEvent(
          `Удары Отрешения применяются строго последовательно: сначала выполните «${SA_SHEN_FINISHERS[completedSteps].ruName}».`,
        );
      }
      return;
    }

    if (shenGauge < finisher.requiredShen) {
      const missing = finisher.requiredShen - shenGauge;
      setLastEvent(
        `Недостаточно энергии шэнь для «${finisher.ruName}»: нужно ещё ${missing} ед. (примените Обычное умение, каст в воздух тоже копит шэнь).`,
      );
      return;
    }

    if (finisher.resetsGauge) {
      setShenGauge(0);
      setCompletedSteps(0);
      setLastEvent(
        `Применён «${finisher.ruName}» (III ступень, +${finisher.t4EnlightenmentBonusPct}% Т4, −${SA_SHEN_DR_PCT}% урона). Шкала шэнь сброшена в 0 для нового цикла!`,
      );
      return;
    }

    const nextStepCount = completedSteps + 1;
    setCompletedSteps(nextStepCount);

    // Core 111 refunds +750 Shen on Tier 1 and Tier 2 finishers
    if (build.core === '111') {
      const refunded = clamp(shenGauge + 750, 0, SA_SHEN_MAX);
      setShenGauge(refunded);
      setLastEvent(
        `Применён «${finisher.ruName}» (Несокрушимость −${SA_SHEN_DR_PCT}% урона) + возврат +750 шэнь от ядра 111. Шкала: ${refunded} / ${SA_SHEN_MAX}.`,
      );
    } else if (build.core === '333') {
      const sealBonus = rankToRun === 1 ? '+35%' : '+52.5%';
      setLastEvent(
        `Применён «${finisher.ruName}» (−${SA_SHEN_DR_PCT}% урона): КД «Печати Двух Начал» срезан на −50%, следующая Печать усилена на ${sealBonus}!`,
      );
    } else if (build.core === '222') {
      setLastEvent(
        `Применён «${finisher.ruName}» (стак «Высшей энергии» ${nextStepCount}/3, Несокрушимость −${SA_SHEN_DR_PCT}% урона и иммунитет к контролю).`,
      );
    } else {
      setLastEvent(
        `Применён «${finisher.ruName}» (+${finisher.t4EnlightenmentBonusPct}% урона Т4, −${SA_SHEN_DR_PCT}% получаемого урона). Открыт переход к следующей ступени.`,
      );
    }
  };

  const handleFillFull = () => {
    setShenGauge(SA_SHEN_MAX);
    setCompletedSteps(0);
    setInspectedRank(3);
    setLastEvent(
      'Шкала шэнь заполнена до максимума (3000 / 3000): готова полная серия Шаг, Касание и Венец отступника.',
    );
  };

  const handleReset = () => {
    setShenGauge(0);
    setCompletedSteps(0);
    setInspectedRank(1);
    setMartialCasts(0);
    setFocusStacks333(0);
    setLastEvent('Шкала энергии шэнь сброшена в 0. Примените Обычные умения для набора ресурса.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h3 className="font-display-anikka text-2xl font-semibold text-[var(--color-ink)] sm:text-[1.75rem]">
            Симулятор энергии шэнь и ступеней Отрешения
          </h3>
          <p className="prose-measure mt-1.5 text-base text-[var(--color-ink-2)]">
            Реворк 16.09.2026 полностью заменил Медитацию и Ступени Силы на шкалу энергии шэнь. Обычные умения не тратят ки и заряжают 3 последовательных удара клавиши Z.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-sm leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px md:self-auto"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Сбросить</span>
        </button>
      </div>

      {/* Main Shen Gauge Panel (single flat surface, no card-in-card nesting) */}
      <div className="anikka-panel space-y-5 p-4 sm:p-6">
        {/* Key Post-Rework Rule Notice */}
        <div className="flex items-start gap-3 border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-3 pr-4 pl-3.5 text-sm text-[var(--color-ink-2)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-[var(--color-ink)]">Правило набора шэнь: </strong>
            Обычные умения дают <span className="font-tabular font-semibold text-[var(--color-ink)]">{SA_SHEN_BASE_GAIN_PCT}%</span> от базового восстановления ки (даже при касте в воздух). Руна «Эйге» (Wealth) и триподы регена ки на шкалу шэнь <strong className="font-semibold text-[var(--color-ink)]">не влияют</strong>.
          </p>
        </div>

        {/* Live Shen Gauge with 1/3, 2/3, 3/3 Ticks */}
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-[var(--color-ink-2)]">
              Накопленная энергия шэнь
            </span>
            <div className="flex items-baseline gap-3">
              <span className="font-tabular text-lg font-semibold text-[var(--color-ink)]">
                {shenState.shenValue} / {SA_SHEN_MAX}
              </span>
              <span className="font-tabular text-sm font-medium text-[var(--color-accent)]">
                {shenState.shenPct.toFixed(0)}%
              </span>
            </div>
          </div>

          <div
            className="relative mt-3 h-4 w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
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

          <div className="mt-2 grid grid-cols-3 text-xs text-[var(--color-muted)]">
            <span>I ступень (1000)</span>
            <span className="text-center">II ступень (2000)</span>
            <span className="text-right">III ступень (3000)</span>
          </div>

          {/* Action Trigger Row */}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCastMartialArt}
              className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-4 text-sm leading-7 font-semibold whitespace-nowrap text-[var(--color-accent-ink)] transition-opacity duration-200 hover:opacity-90 active:translate-y-px"
            >
              <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Обычное (+шэнь)</span>
            </button>

            <button
              type="button"
              onClick={() => executeFinisher()}
              disabled={!shenState.nextFinisher}
              className={`inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border px-4 text-sm leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px ${
                shenState.nextFinisher
                  ? 'border-[var(--accent-border)] bg-[var(--accent-muted)] text-[var(--color-ink)] hover:bg-[var(--color-paper-3)]'
                  : 'cursor-not-allowed border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-muted)] opacity-55'
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
              <span>
                {shenState.nextFinisher
                  ? `Удар Z (${shenState.nextFinisher.romanNumeral})`
                  : 'Накопите шэнь для Z'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleFillFull}
              className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-4 text-sm leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px"
            >
              <span>Полная шкала (III)</span>
            </button>
          </div>
        </div>

        {/* Live Status + Inspected Finisher & Spec Stats */}
        <div className="grid gap-5 border-t border-[var(--color-rule)] pt-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div
              role="status"
              aria-live="polite"
              className="border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2.5 pr-4 pl-3.5 text-sm text-[var(--color-ink-2)]"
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
              <dt className="text-xs text-[var(--color-muted)]">Бонус Обычных умений</dt>
              <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                +{SA_MARTIAL_DMG_BONUS_MAX_PCT}%
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-muted)]">Защита Несокрушимости</dt>
              <dd className="tabular-nums mt-0.5 text-base font-semibold text-[var(--color-accent)]">
                −{SA_SHEN_DR_PCT}% урона
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-muted)]">Расход энергии ки</dt>
              <dd className="tabular-nums mt-0.5 text-base font-semibold text-[var(--status-success)]">
                0 (отключён)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-muted)]">
                {build.core === '333' ? 'Счётчик «Фокуса» 333' : 'Обычных кастов в тесте'}
              </dt>
              <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                {build.core === '333' ? `${focusStacks333} / 5` : martialCasts}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* 3 Sequential Z-Finisher Medallions (sibling cards directly on canvas, zero nesting) */}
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
              className={`flex flex-col justify-between gap-3 rounded-[var(--radius-card)] border p-4 transition-colors duration-200 ${
                isNextReady
                  ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)]'
                  : isSelected
                    ? 'border-[var(--border-strong)] bg-[var(--color-paper-3)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <GameIcon iconKey={finisher.iconKey} label={finisher.ruName} size={44} />
                    <div className="min-w-0">
                      <span className="tabular-nums block text-xs font-semibold text-[var(--color-seal)]">
                        Ступень {finisher.romanNumeral} (Z #{finisher.rank})
                      </span>
                      <h4 className="font-display-anikka truncate text-lg font-semibold text-[var(--color-ink)]">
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

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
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
