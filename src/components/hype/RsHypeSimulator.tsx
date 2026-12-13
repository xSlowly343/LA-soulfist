import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import type { BuildConfig, CoreId, HypeLevel, HypePhaseSpec, SpecProfile } from '@/types/soulfist';
import {
  RS_333_BULLET_REFUND_SEC,
  RS_EXHAUSTION_BASE_SEC,
  RS_EXHAUSTION_MARTIAL_REDUCTION_PCT,
  RS_FORCE_SKILL_COST_SEC,
  RS_HYPE3_ATK_SPEED_PCT,
  RS_HYPE3_CDR_PCT,
  RS_HYPE3_DMG_BONUS_PCT,
  RS_HYPE3_MAX_SEC,
  RS_KI_POOL_MAX,
  clamp,
  simulateRsExhaustion,
  simulateRsHypeBudget,
} from '@/utils/soulfistMath';
import { GameIcon } from './GameIcon';

interface RsHypeSimulatorProps {
  specProfile: SpecProfile;
  build: BuildConfig;
}

interface PhaseMeta {
  level: HypeLevel;
  shortLabel: string;
  ruName: string;
  enName: string;
  iconKey: string;
  bypassedInRs?: boolean;
  defaultDurationLabel: string;
  dmgBonusLabel: string;
  atkSpeedLabel: string;
  cdrLabel: string;
  kiSummary: string;
  accentVar: string;
  tacticalNote: string;
}

const DEFAULT_RS_PHASES: readonly PhaseMeta[] = [
  {
    level: 0,
    shortLabel: 'Обычное',
    ruName: 'Обычное состояние (0 ступень)',
    enName: 'Hype 0',
    iconKey: 'class-soulfist',
    defaultDurationLabel: 'Без лимита',
    dmgBonusLabel: '0%',
    atkSpeedLabel: '0%',
    cdrLabel: '0%',
    kiSummary: 'Базовый реген ки и разогрев 6 стаков Адреналина',
    accentVar: 'var(--hype-0)',
    tacticalNote:
      'Прекаст «Мерцающего шага», набор 6 стаков Адреналина и ожидание окна босса под Z.',
  },
  {
    level: 1,
    shortLabel: '1 ступень',
    ruName: '1-я ступень Силы',
    enName: 'Hype 1',
    iconKey: 'hype-1',
    bypassedInRs: true,
    defaultDurationLabel: '40 с (пропуск в RS)',
    dmgBonusLabel: '+10%',
    atkSpeedLabel: '+5%',
    cdrLabel: '10%',
    kiSummary: 'Реген ки +50%, Усталость 10 с',
    accentVar: 'var(--hype-1)',
    tacticalNote:
      'В «Воплощении Силы» 1-я ступень пропускается: Z сразу активирует 3-ю ступень.',
  },
  {
    level: 2,
    shortLabel: '2 ступень',
    ruName: '2-я ступень Силы',
    enName: 'Hype 2',
    iconKey: 'hype-2',
    bypassedInRs: true,
    defaultDurationLabel: '40 с (пропуск в RS)',
    dmgBonusLabel: '+25%',
    atkSpeedLabel: '+10%',
    cdrLabel: '15%',
    kiSummary: 'Реген ки +100%, Усталость 20 с',
    accentVar: 'var(--hype-2)',
    tacticalNote:
      'Промежуточная базовая стадия класса, пропускается веткой «Воплощение Силы».',
  },
  {
    level: 3,
    shortLabel: '3 ступень',
    ruName: '3-я ступень Силы (Бюджет 200 с)',
    enName: 'Hype 3 (Robust Spirit)',
    iconKey: 'hype-3',
    defaultDurationLabel: '200 с (динамический бюджет)',
    dmgBonusLabel: `+${RS_HYPE3_DMG_BONUS_PCT}% (+Мастерство)`,
    atkSpeedLabel: `+${RS_HYPE3_ATK_SPEED_PCT}%`,
    cdrLabel: `${RS_HYPE3_CDR_PCT}%`,
    kiSummary: 'Реген ки +300%; Умение Силы списывает 20 с бюджета',
    accentVar: 'var(--hype-3)',
    tacticalNote:
      'Основной расход бюджета идёт по −20 с за Умение Силы (~8–9 кастов); короткие перебежки не срывают цикл.',
  },
  {
    level: 'exhaustion',
    shortLabel: 'Усталость',
    ruName: 'Усталость (восстановление)',
    enName: 'Exhaustion',
    iconKey: 'end-hype',
    defaultDurationLabel: `${RS_EXHAUSTION_BASE_SEC} с базово`,
    dmgBonusLabel: '0%',
    atkSpeedLabel: '0%',
    cdrLabel: '0%',
    kiSummary: `Z закрыта; Обычное умение снимает ${RS_EXHAUSTION_MARTIAL_REDUCTION_PCT}% остатка`,
    accentVar: 'var(--hype-exhaustion)',
    tacticalNote:
      'Мастерство не снижает Усталость: применяйте Обычные умения (−3.5% за каст) или жмите X перед долгой фазой.',
  },
] as const;

function getRsCoreIntro(core: CoreId): string {
  switch (core) {
    case '333':
      return 'Сборка RS 333 готова: каждое 2-е Умение Силы заливает +500 ки, а попадания «Тройной вспышкой» возвращают +3 с бюджета.';
    case '222':
      return 'Сборка RS 222 готова: чередуйте Умения Силы и Обычные умения для среза КД лучей на −0.5 с и удержания ки.';
    case '111':
    default:
      return 'Сборка RS 111 готова: отдавайте «Абсолютную Силу» (V) в начале окна Хайпа 3 под прок «Предназначения: Уничтожение».';
  }
}

function getRsCoreFeature(core: CoreId): string {
  switch (core) {
    case '333':
      return 'Каждые 2 Умения Силы дают +500 ки и −1.5 с КД «Алой хризантемы», а попадания «Тройной вспышкой» продлевают бюджет на +3 с.';
    case '222':
      return 'Каждое Обычное умение в Хайпе 3 срезает −0.5 с КД «Кармической бури», «Нити смерти» и «Сметающей волны».';
    case '111':
    default:
      return 'Вход в Z запускает «Предназначение: Уничтожение» (+20% урона и −20% КД «Абсолютной Силы»): сдавайте Бомбу в начале окна.';
  }
}

function findSpecPhase(phases: HypePhaseSpec[], level: HypeLevel): HypePhaseSpec | undefined {
  return phases.find((p) => p.level === level);
}

export function RsHypeSimulator({ specProfile, build }: RsHypeSimulatorProps) {
  const { formatTerm, getSecondaryTerm } = useGuide();
  const isCore333 = build.core === '333';
  const isCore222 = build.core === '222';

  const [selectedPhase, setSelectedPhase] = useState<HypeLevel>(3);
  const [forceCasts, setForceCasts] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [bulletHits333, setBulletHits333] = useState(0);
  const [kiPool, setKiPool] = useState(RS_KI_POOL_MAX);
  const [exhaustionMartialCasts, setExhaustionMartialCasts] = useState(0);
  const [lastEvent, setLastEvent] = useState(() => getRsCoreIntro(build.core));

  useEffect(() => {
    setSelectedPhase(3);
    setForceCasts(0);
    setElapsedSec(0);
    setBulletHits333(0);
    setKiPool(RS_KI_POOL_MAX);
    setExhaustionMartialCasts(0);
    setLastEvent(getRsCoreIntro(build.core));
  }, [build.id, build.core]);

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
    () => simulateRsExhaustion(exhaustionMartialCasts),
    [exhaustionMartialCasts],
  );

  const activeMeta = useMemo(
    () => DEFAULT_RS_PHASES.find((p) => p.level === selectedPhase) ?? DEFAULT_RS_PHASES[3],
    [selectedPhase],
  );

  const dataPhase = useMemo(
    () => findSpecPhase(specProfile.hypePhases, selectedPhase),
    [specProfile.hypePhases, selectedPhase],
  );

  const handlePhaseChange = (level: HypeLevel) => {
    setSelectedPhase(level);
    if (level === 3 && budget.isExhausted) {
      setForceCasts(0);
      setElapsedSec(0);
      setBulletHits333(0);
      setKiPool(RS_KI_POOL_MAX);
      setLastEvent('Перезапуск 3-й ступени Силы: восстановлен полный бюджет 200.0 с.');
    } else if (level === 'exhaustion') {
      setLastEvent(
        `Фаза Усталости: остаток ${exhaustion.effectiveDurationSec.toFixed(1)} с (Обычные умения снимают −3.5%).`,
      );
    } else {
      const target = DEFAULT_RS_PHASES.find((p) => p.level === level);
      if (target) {
        setLastEvent(`Выбрана фаза «${target.ruName}».`);
      }
    }
  };

  const handleCastForceSkill = () => {
    if (selectedPhase !== 3) {
      setSelectedPhase(3);
    }
    if (budget.isExhausted) {
      setSelectedPhase('exhaustion');
      setLastEvent('Бюджет 3-й ступени исчерпан — герой уже перешёл в фазу Усталости.');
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
        `Применено ${nextForceCasts}-е Умение Силы (−${RS_FORCE_SKILL_COST_SEC} с): бюджет исчерпан, переход в Усталость (${RS_EXHAUSTION_BASE_SEC}.0 с).`,
      );
    } else if (isDestinyProc333) {
      setLastEvent(
        `Умение Силы #${nextForceCasts} (−${RS_FORCE_SKILL_COST_SEC} с) + прок «Упоения мощью» (+500 ки, −1.5 с КД Алой хризантемы). Остаток: ${nextBudget.remainingSec.toFixed(1)} с.`,
      );
    } else if (nextKi <= 120) {
      setLastEvent(
        `Умение Силы #${nextForceCasts} (−${RS_FORCE_SKILL_COST_SEC} с). Низкий запас ки (${nextKi} ед.): вставьте Обычное умение.`,
      );
    } else {
      setLastEvent(
        `Умение Силы #${nextForceCasts} (−${RS_FORCE_SKILL_COST_SEC} с). Остаток Хайпа 3: ${nextBudget.remainingSec.toFixed(1)} с (~${nextBudget.estimatedForceCastsLeft} кастов Силы).`,
      );
    }
  };

  const handleCastTripleFlash333 = () => {
    if (!isCore333) return;
    if (selectedPhase !== 3 || budget.isExhausted) {
      setLastEvent('Возврат +3 с от «Тройной вспышки» работает только в активной 3-й ступени Силы.');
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
      `Попадание «Тройной вспышкой» (Луна 333 17P): +${RS_333_BULLET_REFUND_SEC} с к бюджету Хайпа 3 и −0.4 с КД «Мерцающего шага». Остаток: ${nextBudget.remainingSec.toFixed(1)} с.`,
    );
  };

  const handleCastMartialSkill = () => {
    if (selectedPhase === 'exhaustion') {
      const nextCount = Math.min(20, exhaustionMartialCasts + 1);
      const nextEx = simulateRsExhaustion(nextCount);
      setExhaustionMartialCasts(nextCount);
      setLastEvent(
        `Обычное умение в Усталости (#${nextCount}): остаток сокращён на −${RS_EXHAUSTION_MARTIAL_REDUCTION_PCT}% до ${nextEx.effectiveDurationSec.toFixed(1)} с (сэкономлено ${nextEx.totalSavedSec.toFixed(1)} с).`,
      );
      return;
    }

    const nextKi = clamp(kiPool + 240, 0, RS_KI_POOL_MAX);
    setKiPool(nextKi);
    if (selectedPhase === 3 && isCore222) {
      setLastEvent(
        `Обычное умение в Хайпе 3: ки ${nextKi} ед. и срез КД −0.5 с на «Кармическую бурю», «Нить смерти» и «Сметающую волну» (ядро 222).`,
      );
    } else {
      setLastEvent(
        `Обычное умение восстановило энергию ки до ${nextKi} / ${RS_KI_POOL_MAX} ед. без расхода бюджета Хайпа 3.`,
      );
    }
  };

  const handleManualCancelX = () => {
    setSelectedPhase('exhaustion');
    setExhaustionMartialCasts(0);
    setLastEvent(
      `Ручная отмена Хайпа клавишей X: запущена Усталость (${RS_EXHAUSTION_BASE_SEC}.0 с), чтобы она прошла во время неуязвимости босса.`,
    );
  };

  const handleReset = () => {
    setSelectedPhase(3);
    setForceCasts(0);
    setElapsedSec(0);
    setBulletHits333(0);
    setKiPool(RS_KI_POOL_MAX);
    setExhaustionMartialCasts(0);
    setLastEvent('Симулятор сброшен: 3-я ступень Силы готова (200.0 с, 1000 ед. ки).');
  };

  const isExhaustionView = selectedPhase === 'exhaustion';
  const mainGaugeRatio = isExhaustionView
    ? exhaustion.effectiveDurationSec / RS_EXHAUSTION_BASE_SEC
    : selectedPhase === 3
      ? budget.budgetPct / 100
      : selectedPhase === 0
        ? 0.08
        : 0.4;

  const kiRatio = kiPool / RS_KI_POOL_MAX;

  const phaseTitle = dataPhase
    ? formatTerm(dataPhase.name)
    : formatTerm({ ru: activeMeta.ruName, en: activeMeta.enName });
  const phaseSecondary = dataPhase
    ? getSecondaryTerm(dataPhase.name)
    : getSecondaryTerm({ ru: activeMeta.ruName, en: activeMeta.enName });

  return (
    <div className="anikka-panel overflow-hidden">
      {/* Compact Header & Phase Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display-anikka text-xl font-semibold text-[var(--color-ink)]">
            Симулятор Хайпа 3 (200 с)
          </h3>

          <div
            role="tablist"
            aria-label="Фазы Ступеней Силы Ки-мастера"
            className="flex flex-wrap gap-1.5"
          >
            {DEFAULT_RS_PHASES.map((phase) => {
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
                  <GameIcon iconKey={phase.iconKey} label={phase.shortLabel} size={22} />
                  <span>{phase.shortLabel}</span>
                </button>
              );
            })}
          </div>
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

      {/* Main Live Budget + Ki Pool Split */}
      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {/* Active Phase Identity Row */}
          <div className="flex items-center gap-3">
            <GameIcon iconKey={activeMeta.iconKey} label={phaseTitle} size={42} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display-anikka text-lg font-semibold text-[var(--color-ink)] sm:text-xl">
                  {phaseTitle}
                </span>
                {activeMeta.bypassedInRs && (
                  <span className="rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-muted)]">
                    Пропускается в RS
                  </span>
                )}
              </div>
              {phaseSecondary && (
                <p className="text-xs text-[var(--color-muted)]">{phaseSecondary}</p>
              )}
            </div>
          </div>

          {/* Primary Gauge: Hype 3 200s Budget OR Exhaustion Timer */}
          <div className="border-y border-[var(--border-subtle)] py-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[var(--color-ink-2)]">
                {isExhaustionView
                  ? 'Оставшаяся длительность Усталости'
                  : selectedPhase === 3
                    ? 'Динамический бюджет 3-й ступени Силы'
                    : 'Шкала выбранной фазы'}
              </span>
              <span className="font-tabular text-base font-semibold text-[var(--color-ink)] sm:text-lg">
                {isExhaustionView
                  ? `${exhaustion.effectiveDurationSec.toFixed(1)} с / ${RS_EXHAUSTION_BASE_SEC}.0 с`
                  : selectedPhase === 3
                    ? `${budget.remainingSec.toFixed(1)} с / ${RS_HYPE3_MAX_SEC}.0 с`
                    : dataPhase?.durationLabel ?? activeMeta.defaultDurationLabel}
              </span>
            </div>

            <div
              className="relative mt-2.5 h-3 w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
              role="progressbar"
              aria-label={
                isExhaustionView
                  ? 'Остаток таймера Усталости'
                  : 'Остаток бюджета 3-й ступени Силы'
              }
              aria-valuemin={0}
              aria-valuemax={isExhaustionView ? RS_EXHAUSTION_BASE_SEC : RS_HYPE3_MAX_SEC}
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

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[var(--color-ink-2)] sm:text-sm">
              {isExhaustionView ? (
                <>
                  <span>
                    Обычных умений:{' '}
                    <strong className="font-tabular text-[var(--color-ink)]">
                      {exhaustion.martialCasts}
                    </strong>
                  </span>
                  <span>
                    Сэкономлено:{' '}
                    <strong className="font-tabular text-[var(--status-success)]">
                      −{exhaustion.totalSavedSec.toFixed(1)} с
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    Умений Силы:{' '}
                    <strong className="font-tabular text-[var(--color-ink)]">{forceCasts}</strong>
                  </span>
                  <span>
                    Запас кастов:{' '}
                    <strong className="font-tabular text-[var(--color-seal)]">
                      ~{budget.estimatedForceCastsLeft}
                    </strong>
                  </span>
                  {isCore333 && (
                    <span>
                      Тройная вспышка:{' '}
                      <strong className="font-tabular text-[var(--status-success)]">
                        +{budget.totalBulletRefundSec} с
                      </strong>
                    </span>
                  )}
                </>
              )}
            </div>

            {/* Secondary Ki Energy Pool Gauge */}
            <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                <span className="text-[var(--color-ink-2)]">Энергия ки (пул 1000)</span>
                <span
                  className="font-tabular font-semibold"
                  style={{
                    color: kiPool <= 180 ? 'var(--status-warning)' : 'var(--color-ink)',
                  }}
                >
                  {kiPool} / {RS_KI_POOL_MAX}
                </span>
              </div>
              <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-[var(--radius-xs)] bg-[var(--color-paper)]">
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
          </div>

          {/* Interactive Simulation Controls (each with authentic local skill icon) */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCastForceSkill}
              className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3.5 text-sm leading-7 font-semibold whitespace-nowrap text-[var(--color-accent-ink)] transition-opacity duration-200 hover:opacity-90 active:translate-y-px"
            >
              <GameIcon iconKey="energy-blast" label="Сметающая волна" size={22} />
              <span>Умение Силы (−20 с)</span>
            </button>

            {isCore333 && (
              <button
                type="button"
                onClick={handleCastTripleFlash333}
                className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-3.5 text-sm leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:bg-[var(--color-paper-3)] active:translate-y-px"
              >
                <GameIcon iconKey="energy-bullet" label="Тройная вспышка" size={22} />
                <span>Тройная вспышка (+3 с)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCastMartialSkill}
              className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3.5 text-sm leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px"
            >
              <GameIcon iconKey="flash-step" label="Мерцающий шаг" size={22} />
              <span>{isExhaustionView ? 'Обычное (−3.5%)' : 'Обычное (+Ки)'}</span>
            </button>

            <button
              type="button"
              onClick={handleManualCancelX}
              className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 text-sm leading-7 font-medium whitespace-nowrap text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--hype-exhaustion)] hover:text-[var(--color-ink)] active:translate-y-px"
            >
              <GameIcon iconKey="end-hype" label="Усталость" size={22} />
              <span>Усталость (X)</span>
            </button>
          </div>

          {/* Live Event Readout */}
          <div
            role="status"
            aria-live="polite"
            className="border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3.5 pl-3 text-sm text-[var(--color-ink-2)]"
          >
            {lastEvent}
          </div>
        </div>

        {/* Right Column: Phase Stat Matrix & Core Feature */}
        <div className="flex flex-col justify-between gap-3.5 border-t border-[var(--color-rule)] pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-b border-[var(--border-subtle)] pb-3.5">
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Бонус урона</dt>
                <dd className="tabular-nums mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                  {dataPhase?.attackPowerBonusPct !== undefined
                    ? `+${dataPhase.attackPowerBonusPct}%`
                    : activeMeta.dmgBonusLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Скорость атаки</dt>
                <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                  {dataPhase?.attackSpeedBonusPct !== undefined
                    ? `+${dataPhase.attackSpeedBonusPct}%`
                    : activeMeta.atkSpeedLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Снижение КД</dt>
                <dd className="font-tabular mt-0.5 text-base font-semibold text-[var(--color-ink)]">
                  {dataPhase?.cdrBonusPct !== undefined
                    ? `${dataPhase.cdrBonusPct}%`
                    : activeMeta.cdrLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Длительность</dt>
                <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--color-ink)]">
                  {dataPhase?.durationLabel ?? activeMeta.defaultDurationLabel}
                </dd>
              </div>
            </dl>

            <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
              <p>
                <strong className="font-semibold text-[var(--color-ink)]">Ки: </strong>
                {dataPhase?.kiPoolBehavior ?? activeMeta.kiSummary}
              </p>
              <p>
                <strong className="font-semibold text-[var(--color-ink)]">Тактика: </strong>
                {dataPhase?.tacticalUsage ?? activeMeta.tacticalNote}
              </p>
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--color-ink-2)]">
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
