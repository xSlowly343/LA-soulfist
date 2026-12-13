import { useEffect, useId, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { BuildConfig, CoreId, HypePhaseSpec, SpecProfile } from '@/types/soulfist';
import {
  RS_333_BULLET_REFUND_SEC,
  RS_EXHAUSTION_BASE_SEC,
  RS_EXHAUSTION_MARTIAL_REDUCTION_PCT,
  RS_FORCE_SKILL_COST_SEC,
  RS_HYPE3_ATK_SPEED_T4_PCT,
  RS_HYPE3_CDR_T4_PCT,
  RS_HYPE3_DMG_BASE_PCT,
  RS_HYPE3_MAX_SEC,
  RS_HYPE3_T3_EXTRA_DMG_PCT,
  RS_KI_POOL_MAX,
  calculateRsHype3Metrics,
  clamp,
  formatRuDec,
  formatRuInt,
  simulateRsExhaustion,
  simulateRsHypeBudget,
} from '@/utils/soulfistMath';
import { GameIcon } from './GameIcon';

interface RsHypeSimulatorProps {
  specProfile: SpecProfile;
  build: BuildConfig;
}

type RsRealPhase = 0 | 3 | 'exhaustion';

interface PhaseMeta {
  level: RsRealPhase;
  shortLabel: string;
  ruName: string;
  iconKey: string;
  accentVar: string;
  kiSummary: string;
  tacticalNote: string;
}

const RS_PHASES: readonly PhaseMeta[] = [
  {
    level: 0,
    shortLabel: 'Обычное состояние',
    ruName: 'Обычное состояние',
    iconKey: 'class-soulfist',
    accentVar: 'var(--hype-0)',
    kiSummary:
      'Пул 1 000 ки. Вне Силы узел «Безграничная сила» режет откат умений вдвое (при −50% урона) для быстрого разгона.',
    tacticalNote:
      'Наберите 6/6 стаков Адреналина и обновите синергию «Мерцающего шага» (+6% урона) прямо перед входом в 3-ю ступень.',
  },
  {
    level: 3,
    shortLabel: '3-я ступень Силы',
    ruName: '3-я ступень Силы',
    iconKey: 'hype-3',
    accentVar: 'var(--hype-3)',
    kiSummary:
      'Регенерация ки +300%. Каждое Умение Силы списывает 20 с из 200-секундного бюджета (8–10 применений за окно).',
    tacticalNote:
      '1-я и 2-я ступени полностью пропускаются. Короткие перебежки почти не тратят бюджет, а боевые искусства восстанавливают ки.',
  },
  {
    level: 'exhaustion',
    shortLabel: 'Усталость',
    ruName: 'Усталость',
    iconKey: 'end-hype',
    accentVar: 'var(--hype-exhaustion)',
    kiSummary:
      'Мастерство снижает базу с 50 с до ~10,4 с (при 1 850), а «Безграничная сила» режет откат боевых искусств вдвое.',
    tacticalNote:
      'Каждое боевое искусство снимает −3,5% остатка Усталости: 5–6 применений за половинным откатом сжимают простой до ~8,5 с.',
  },
] as const;

function getRsCoreIntro(core: CoreId): string {
  switch (core) {
    case '333':
      return 'Ядра 333: каждые 2 Умения Силы дают +500 ки и −1,5 с отката «Алой хризантемы», а попадания «Тройной вспышкой» возвращают +3 с бюджета.';
    case '222':
      return 'Ядра 222: каждое боевое искусство в 3-й ступени Силы срезает −0,5 с отката «Кармической бури», «Нити смерти» и «Сметающей волны».';
    case '111':
    default:
      return 'Ядра 111: вход в 3-ю ступень запускает «Предназначение: Уничтожение» (+20% урона и −28% отката «Абсолютной Силы» с Звездой).';
  }
}

function getRsCoreFeature(core: CoreId): string {
  switch (core) {
    case '333':
      return 'Попадание «Тройной вспышкой» возвращает +3 с бюджета 3-й ступени и снимает −0,4 с с «Мерцающего шага».';
    case '222':
      return 'Чередуйте лучи Силы с боевыми искусствами: 4–5 применений срезают −2,0…−2,5 с отката тройки лучей.';
    case '111':
    default:
      return 'Сдавайте «Абсолютную Силу» сразу после входа в 3-ю ступень под 6/6 Адреналина и усиление поддержки.';
  }
}

function findSpecPhase(phases: HypePhaseSpec[], level: RsRealPhase): HypePhaseSpec | undefined {
  return phases.find((p) => p.level === level);
}

export function RsHypeSimulator({ specProfile, build }: RsHypeSimulatorProps) {
  const uid = useId();
  const isCore333 = build.core === '333';
  const isCore222 = build.core === '222';

  const defaultSpecStat =
    build.stats.specialization || specProfile.calculatorDefaults.specializationStat || 1850;

  const [selectedPhase, setSelectedPhase] = useState<RsRealPhase>(3);
  const [specializationStat, setSpecializationStat] = useState<number>(defaultSpecStat);
  const [forceCasts, setForceCasts] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [bulletHits333, setBulletHits333] = useState(0);
  const [kiPool, setKiPool] = useState(RS_KI_POOL_MAX);
  const [exhaustionMartialCasts, setExhaustionMartialCasts] = useState(0);
  const [lastEvent, setLastEvent] = useState(() => getRsCoreIntro(build.core));

  useEffect(() => {
    setSelectedPhase(3);
    setSpecializationStat(defaultSpecStat);
    setForceCasts(0);
    setElapsedSec(0);
    setBulletHits333(0);
    setKiPool(RS_KI_POOL_MAX);
    setExhaustionMartialCasts(0);
    setLastEvent(getRsCoreIntro(build.core));
  }, [build.id, build.core, defaultSpecStat]);

  const hypeMetrics = useMemo(
    () => calculateRsHype3Metrics(specializationStat),
    [specializationStat],
  );

  const budget = useMemo(
    () =>
      simulateRsHypeBudget({
        elapsedSec,
        forceCasts,
        bulletHits333,
        isCore333,
      }),
    [elapsedSec, forceCasts, bulletHits333, isCore333],
  );

  const exhaustion = useMemo(
    () => simulateRsExhaustion(exhaustionMartialCasts, specializationStat),
    [exhaustionMartialCasts, specializationStat],
  );

  const activeMeta = useMemo(
    () => RS_PHASES.find((p) => p.level === selectedPhase) ?? RS_PHASES[1],
    [selectedPhase],
  );

  const dataPhase = useMemo(
    () => findSpecPhase(specProfile.hypePhases, selectedPhase),
    [specProfile.hypePhases, selectedPhase],
  );

  const handlePhaseChange = (level: RsRealPhase) => {
    setSelectedPhase(level);
    if (level === 3 && budget.isExhausted) {
      setForceCasts(0);
      setElapsedSec(0);
      setBulletHits333(0);
      setKiPool(RS_KI_POOL_MAX);
      setLastEvent('Перезапуск 3-й ступени Силы: восстановлен полный бюджет 200,0 с.');
    } else if (level === 'exhaustion') {
      setLastEvent(
        `Усталость при ${formatRuInt(specializationStat)} Мастерства: ${formatRuDec(exhaustion.effectiveDurationSec, 1)} с (боевые искусства снимают −3,5% при половинном откате).`,
      );
    } else if (level === 0) {
      setLastEvent(
        'Обычное состояние: −50% оставшегося отката умений для разгона 6/6 Адреналина до входа в 3-ю ступень.',
      );
    } else {
      setLastEvent(
        `Активна 3-я ступень Силы: остаток ${formatRuDec(budget.remainingSec, 1)} с, снижение перезарядки ${formatRuDec(RS_HYPE3_CDR_T4_PCT, 2)}%.`,
      );
    }
  };

  const handleCastForceSkill = () => {
    if (selectedPhase !== 3) {
      setSelectedPhase(3);
    }
    if (budget.isExhausted) {
      setSelectedPhase('exhaustion');
      setLastEvent('Бюджет 3-й ступени исчерпан: персонаж перешёл в Усталость.');
      return;
    }

    const nextForceCasts = forceCasts + 1;
    const nextElapsed = elapsedSec + 1.4;
    const nextBudget = simulateRsHypeBudget({
      elapsedSec: nextElapsed,
      forceCasts: nextForceCasts,
      bulletHits333,
      isCore333,
    });

    setForceCasts(nextForceCasts);
    setElapsedSec(nextElapsed);

    const isDestinyProc333 = isCore333 && nextForceCasts % 2 === 0;
    const nextKi = clamp(kiPool - 220 + (isDestinyProc333 ? 500 : 0), 0, RS_KI_POOL_MAX);
    setKiPool(nextKi);

    if (nextBudget.isExhausted) {
      setSelectedPhase('exhaustion');
      setExhaustionMartialCasts(0);
      setLastEvent(
        `Применено ${nextForceCasts}-е Умение Силы (−${RS_FORCE_SKILL_COST_SEC} с): бюджет исчерпан, Усталость ${formatRuDec(exhaustion.specBaseDurationSec, 1)} с.`,
      );
    } else if (isDestinyProc333) {
      setLastEvent(
        `Умение Силы №${nextForceCasts} (−${RS_FORCE_SKILL_COST_SEC} с) и активация «Предназначения: Сила» (+500 ки, −1,5 с отката Хризантемы). Остаток: ${formatRuDec(nextBudget.remainingSec, 1)} с.`,
      );
    } else if (nextKi <= 140) {
      setLastEvent(
        `Умение Силы №${nextForceCasts} (−${RS_FORCE_SKILL_COST_SEC} с). Низкий запас ки (${nextKi}): примените боевое искусство.`,
      );
    } else {
      setLastEvent(
        `Умение Силы №${nextForceCasts} (−${RS_FORCE_SKILL_COST_SEC} с). Остаток бюджета: ${formatRuDec(nextBudget.remainingSec, 1)} с (~${nextBudget.estimatedForceCastsLeft} применений).`,
      );
    }
  };

  const handleCastTripleFlash333 = () => {
    if (!isCore333) return;
    if (selectedPhase !== 3 || budget.isExhausted) {
      setLastEvent('Возврат +3 с от «Тройной вспышки» работает только в 3-й ступени Силы.');
      return;
    }
    const nextHits = bulletHits333 + 1;
    const nextBudget = simulateRsHypeBudget({
      elapsedSec,
      forceCasts,
      bulletHits333: nextHits,
      isCore333: true,
    });
    setBulletHits333(nextHits);
    setLastEvent(
      `Попадание «Тройной вспышкой» (Луна 17 оч.): +${RS_333_BULLET_REFUND_SEC} с к бюджету и −0,4 с с «Мерцающего шага». Остаток: ${formatRuDec(nextBudget.remainingSec, 1)} с.`,
    );
  };

  const handleCastMartialSkill = () => {
    if (selectedPhase === 'exhaustion') {
      const nextCount = Math.min(12, exhaustionMartialCasts + 1);
      const nextEx = simulateRsExhaustion(nextCount, specializationStat);
      setExhaustionMartialCasts(nextCount);
      setLastEvent(
        `Боевое искусство №${nextCount} в Усталости (−3,5% при половинном откате): длительность снижена до ${formatRuDec(nextEx.effectiveDurationSec, 2)} с.`,
      );
      return;
    }

    const nextKi = clamp(kiPool + 240, 0, RS_KI_POOL_MAX);
    setKiPool(nextKi);
    if (selectedPhase === 3 && isCore222) {
      setLastEvent(
        `Боевое искусство: ки ${formatRuInt(nextKi)}, откат тройки лучей срезан на −0,5 с (ядра 222).`,
      );
    } else {
      setLastEvent(
        `Боевое искусство восстановило ки до ${formatRuInt(nextKi)} / ${formatRuInt(RS_KI_POOL_MAX)} без траты бюджета.`,
      );
    }
  };

  const handleManualCancel = () => {
    setSelectedPhase('exhaustion');
    setExhaustionMartialCasts(0);
    setLastEvent(
      `Ручная отмена 3-й ступени: запущена Усталость ${formatRuDec(exhaustion.specBaseDurationSec, 1)} с — сдавайте перед долгой механикой босса.`,
    );
  };

  const handleReset = () => {
    setSelectedPhase(3);
    setForceCasts(0);
    setElapsedSec(0);
    setBulletHits333(0);
    setKiPool(RS_KI_POOL_MAX);
    setExhaustionMartialCasts(0);
    setLastEvent('Симулятор сброшен: 3-я ступень Силы готова (200,0 с, 1 000 ки).');
  };

  const isExhaustionView = selectedPhase === 'exhaustion';
  const mainGaugeRatio = isExhaustionView
    ? exhaustion.effectiveDurationSec / Math.max(1, exhaustion.specBaseDurationSec)
    : selectedPhase === 3
      ? budget.budgetPct / 100
      : 0.1;

  const kiRatio = kiPool / RS_KI_POOL_MAX;
  const phaseTitle = dataPhase?.name.ru || activeMeta.ruName;

  const dmgDisplay =
    selectedPhase === 3
      ? `+${RS_HYPE3_DMG_BASE_PCT}% база (+${RS_HYPE3_T3_EXTRA_DMG_PCT}% Т3)`
      : selectedPhase === 0
        ? '−50% (вне Силы)'
        : '−50% (Усталость)';

  const atkSpeedDisplay =
    selectedPhase === 3 ? `+${formatRuDec(RS_HYPE3_ATK_SPEED_T4_PCT, 2)}%` : '0%';

  const cdrDisplay =
    selectedPhase === 3
      ? `${formatRuDec(RS_HYPE3_CDR_T4_PCT, 2)}%`
      : '−50% остатка (Т4)';

  const durationDisplay =
    selectedPhase === 3
      ? '200 с (~18–22 с боя)'
      : isExhaustionView
        ? `${formatRuDec(exhaustion.effectiveDurationSec, 1)} с`
        : 'До входа в Силу';

  return (
    <div className="anikka-panel overflow-hidden">
      {/* Compact Header & 3-State Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="font-display-anikka text-lg font-semibold text-[var(--color-ink)] sm:text-xl">
            Ступень Силы и Усталость
          </h3>

          <div
            role="tablist"
            aria-label="Состояния Воплощения Силы"
            className="flex flex-wrap gap-1.5"
          >
            {RS_PHASES.map((phase) => {
              const isActive = selectedPhase === phase.level;
              return (
                <button
                  key={String(phase.level)}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handlePhaseChange(phase.level)}
                  className={`inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px sm:text-sm ${
                    isActive
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                      : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <GameIcon iconKey={phase.iconKey} label={phase.shortLabel} size={20} />
                  <span>{phase.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--accent-border)] hover:text-[var(--color-ink)] active:translate-y-px sm:text-sm"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Сбросить</span>
        </button>
      </div>

      {/* Main Two-Column Flat Split */}
      <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-12">
        <div className="space-y-3.5 lg:col-span-7">
          {/* Active Phase Gauge */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <GameIcon iconKey={activeMeta.iconKey} label={phaseTitle} size={28} />
                <span className="text-sm font-semibold text-[var(--color-ink)]">
                  {isExhaustionView
                    ? 'Таймер Усталости (с Мастерством)'
                    : selectedPhase === 3
                      ? 'Динамический бюджет 3-й ступени'
                      : 'Обычное состояние (вне Силы)'}
                </span>
              </div>
              <span className="font-tabular text-base font-semibold text-[var(--color-ink)] sm:text-lg">
                {isExhaustionView
                  ? `${formatRuDec(exhaustion.effectiveDurationSec, 2)} с / ${formatRuDec(exhaustion.specBaseDurationSec, 1)} с`
                  : selectedPhase === 3
                    ? `${formatRuDec(budget.remainingSec, 1)} с / ${RS_HYPE3_MAX_SEC},0 с`
                    : 'Готовность 100%'}
              </span>
            </div>

            <div
              className="relative mt-2 h-2.5 w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
              role="progressbar"
              aria-label={
                isExhaustionView ? 'Остаток Усталости' : 'Остаток бюджета 3-й ступени Силы'
              }
              aria-valuemin={0}
              aria-valuemax={
                isExhaustionView ? Math.round(exhaustion.specBaseDurationSec) : RS_HYPE3_MAX_SEC
              }
              aria-valuenow={
                isExhaustionView
                  ? Math.round(exhaustion.effectiveDurationSec)
                  : Math.round(budget.remainingSec)
              }
            >
              <div
                className="h-full w-full origin-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  transform: `scaleX(${clamp(mainGaugeRatio, 0, 1)})`,
                  backgroundColor: activeMeta.accentVar,
                }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[var(--color-ink-2)]">
              {isExhaustionView ? (
                <>
                  <span>
                    База {RS_EXHAUSTION_BASE_SEC} с с Мастерством {formatRuInt(specializationStat)}:{' '}
                    <strong className="font-tabular text-[var(--color-ink)]">
                      {formatRuDec(exhaustion.specBaseDurationSec, 2)} с
                    </strong>
                  </span>
                  <span>
                    Боевых искусств (−{formatRuDec(RS_EXHAUSTION_MARTIAL_REDUCTION_PCT, 1)}%):{' '}
                    <strong className="font-tabular text-[var(--color-ink)]">
                      {exhaustion.martialCasts}
                    </strong>{' '}
                    (−{formatRuDec(exhaustion.martialSavedSec, 2)} с)
                  </span>
                </>
              ) : (
                <>
                  <span>
                    Умений Силы:{' '}
                    <strong className="font-tabular text-[var(--color-ink)]">{forceCasts}</strong>
                  </span>
                  <span>
                    Запас применений:{' '}
                    <strong className="font-tabular text-[var(--color-seal)]">
                      ~{budget.estimatedForceCastsLeft}
                    </strong>
                  </span>
                  {isCore333 && (
                    <span>
                      Возврат «Тройной вспышки»:{' '}
                      <strong className="font-tabular text-[var(--status-success)]">
                        +{budget.totalBulletRefundSec} с
                      </strong>
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Exhaustion Specialization Slider OR Compact Ki Bar */}
          {isExhaustionView ? (
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <label
                  htmlFor={`${uid}-spec-ex`}
                  className="font-medium text-[var(--color-ink-2)]"
                >
                  Мастерство (снижает базу 50 с на 0,0429% за ед.)
                </label>
                <span className="font-tabular font-semibold text-[var(--color-ink)]">
                  {formatRuInt(specializationStat)}
                </span>
              </div>
              <input
                id={`${uid}-spec-ex`}
                type="range"
                min={0}
                max={2000}
                step={10}
                value={specializationStat}
                onChange={(e) => setSpecializationStat(Number(e.target.value))}
                className="mt-1 h-9 w-full cursor-pointer accent-[var(--color-accent)]"
              />
            </div>
          ) : (
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-[var(--color-ink-2)]">Энергия ки (пул 1 000)</span>
                <span
                  className="font-tabular font-semibold"
                  style={{
                    color: kiPool <= 180 ? 'var(--status-warning)' : 'var(--color-ink)',
                  }}
                >
                  {formatRuInt(kiPool)} / {formatRuInt(RS_KI_POOL_MAX)}
                </span>
              </div>
              <div className="relative mt-1.5 h-1.5 w-full overflow-hidden rounded-[var(--radius-xs)] bg-[var(--color-paper)]">
                <div
                  className="h-full w-full origin-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    transform: `scaleX(${clamp(kiRatio, 0, 1)})`,
                    backgroundColor:
                      kiPool <= 180 ? 'var(--status-warning)' : 'var(--color-seal)',
                  }}
                />
              </div>
            </div>
          )}

          {/* Action Buttons (balanced 2x2 grid for 4 buttons in 333, compact single row for 3 buttons) */}
          <div
            className={
              isCore333
                ? 'grid grid-cols-1 gap-2 sm:grid-cols-2'
                : 'flex flex-wrap gap-2'
            }
          >
            <button
              type="button"
              onClick={handleCastForceSkill}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3 text-xs leading-7 font-semibold whitespace-nowrap text-[var(--color-accent-ink)] transition-opacity duration-200 hover:opacity-90 active:translate-y-px sm:text-sm"
            >
              <GameIcon iconKey="energy-blast" label="Умение Силы" size={20} />
              <span>Умение Силы (−20 с)</span>
            </button>

            {isCore333 && (
              <button
                type="button"
                onClick={handleCastTripleFlash333}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:bg-[var(--color-paper-3)] active:translate-y-px sm:text-sm"
              >
                <GameIcon iconKey="energy-bullet" label="Тройная вспышка" size={20} />
                <span>Тройная вспышка (+3 с)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCastMartialSkill}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px sm:text-sm"
            >
              <GameIcon iconKey="flash-step" label="Боевое искусство" size={20} />
              <span>
                {isExhaustionView ? 'Боевое искусство (−3,5%)' : 'Боевое искусство (+Ки)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleManualCancel}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--hype-exhaustion)] hover:text-[var(--color-ink)] active:translate-y-px sm:text-sm"
            >
              <GameIcon iconKey="end-hype" label="Отмена Силы" size={20} />
              <span>Отмена Силы</span>
            </button>
          </div>

          {/* Live Readout */}
          <div
            role="status"
            aria-live="polite"
            className="border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3 pl-3 text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm"
          >
            {lastEvent}
          </div>
        </div>

        {/* Right Column: Compact Tabular Summary */}
        <div className="flex flex-col justify-between gap-3 border-t border-[var(--color-rule)] pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Бонус урона</dt>
                <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                  {dmgDisplay}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Скорость атаки</dt>
                <dd className="font-tabular mt-0.5 text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                  {atkSpeedDisplay}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Снижение отката</dt>
                <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                  {cdrDisplay}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Длительность</dt>
                <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                  {durationDisplay}
                </dd>
              </div>
            </dl>

            <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
              <p>
                <strong className="font-semibold text-[var(--color-ink)]">Механика: </strong>
                {activeMeta.kiSummary}
              </p>
              <p>
                <strong className="font-semibold text-[var(--color-ink)]">Тактика: </strong>
                {activeMeta.tacticalNote}
              </p>
              {selectedPhase === 3 && (
                <p className="tabular-nums text-xs text-[var(--color-muted)]">
                  Т4 «Безграничная сила» усиливает эффекты на +{hypeMetrics.t4AmpPct}%, а
                  Мастерство {formatRuInt(specializationStat)} добавляет +
                  {formatRuDec(hypeMetrics.specAmpPct, 1)}% усиления (база Усталости{' '}
                  {formatRuDec(exhaustion.specBaseDurationSec, 1)} с).
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-2.5 text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
            <strong className="font-semibold text-[var(--color-seal)]">
              Ядра {build.core}:{' '}
            </strong>
            {getRsCoreFeature(build.core)}
          </div>
        </div>
      </div>
    </div>
  );
}
