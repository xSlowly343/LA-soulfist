import { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Shield } from 'lucide-react';
import type { BuildConfig, CoreId, SpecProfile } from '@/types/soulfist';
import {
  SA_111_SHEN_REFUND,
  SA_MARTIAL_DMG_BONUS_MAX_PCT,
  SA_SHEN_BASE_GAIN_PCT,
  SA_SHEN_DR_PCT,
  SA_SHEN_FINISHERS,
  SA_SHEN_MAX,
  SA_SHEN_SKILL_GAINS,
  SA_Z_MARTIAL_CD_REDUCTION_SEC,
  calculateShenState,
  clamp,
  formatRuInt,
  type ShenSkillGainSpec,
} from '@/utils/soulfistMath';
import { GameIcon } from './GameIcon';

interface SaShenSimulatorProps {
  specProfile: SpecProfile;
  build: BuildConfig;
}

const FEATURED_SKILL_IDS = [
  'skysplitting-fist',
  'yin-yang-palm',
  'rule-the-world',
  'decimation-ray',
] as const;

const FEATURED_SHEN_SKILLS: readonly ShenSkillGainSpec[] = FEATURED_SKILL_IDS.map((id) => {
  const found = SA_SHEN_SKILL_GAINS.find((s) => s.skillId === id);
  if (!found) {
    throw new Error(`Missing Shen skill entry: ${id}`);
  }
  return found;
});

function getSaCoreIntro(core: CoreId): string {
  switch (core) {
    case '333':
      return 'Ядра 333 («Круговорот Тайцзи»): каждые 5 боевых искусств включают «Фокус», а удары Отрешения режут откат «Печати Двух Начал» вдвое.';
    case '222':
      return 'Ядра 222 («Воля на кончиках пальцев»): копите полные 30 000 шэнь и сдавайте серию из 3 ударов Отрешения под иммунитетом к контролю.';
    case '111':
    default:
      return `Ядра 111 («Мудра гибели»): «Шаг» и «Касание отступника» возвращают по +${formatRuInt(SA_111_SHEN_REFUND)} шэнь, ускоряя выход к Венцу.`;
  }
}

export function SaShenSimulator({ build }: SaShenSimulatorProps) {
  const [shenGauge, setShenGauge] = useState(11365);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [inspectedRank, setInspectedRank] = useState<1 | 2 | 3>(1);
  const [martialCasts, setMartialCasts] = useState(3);
  const [focusStacks333, setFocusStacks333] = useState(3);
  const [lastEvent, setLastEvent] = useState(() => getSaCoreIntro(build.core));

  useEffect(() => {
    setShenGauge(11365);
    setCompletedSteps(0);
    setInspectedRank(1);
    setMartialCasts(3);
    setFocusStacks333(3);
    setLastEvent(getSaCoreIntro(build.core));
  }, [build.id, build.core]);

  const shenState = useMemo(
    () => calculateShenState(shenGauge, completedSteps),
    [shenGauge, completedSteps],
  );

  const inspectedFinisher =
    SA_SHEN_FINISHERS.find((f) => f.rank === inspectedRank) ?? SA_SHEN_FINISHERS[0];

  const handleCastSkill = (skill: ShenSkillGainSpec) => {
    const gain = skill.shenWithMaxNode;
    const nextShen = clamp(shenGauge + gain, 0, SA_SHEN_MAX);
    const nextCasts = skill.countsTowardFocus333 ? martialCasts + 1 : martialCasts;
    const nextFocus = skill.countsTowardFocus333 ? (focusStacks333 + 1) % 5 : focusStacks333;

    setShenGauge(nextShen);
    setMartialCasts(nextCasts);
    setFocusStacks333(nextFocus);

    const nextState = calculateShenState(nextShen, completedSteps);

    if (skill.skillId === 'decimation-ray') {
      setLastEvent(
        `Пробуждение «${skill.ruName}» дало +${formatRuInt(gain)} шэнь (половина ступени). Шкала: ${formatRuInt(nextShen)} / ${formatRuInt(SA_SHEN_MAX)}.`,
      );
      return;
    }

    if (build.core === '333' && skill.countsTowardFocus333 && nextFocus === 0) {
      setLastEvent(
        `«${skill.ruName}» (+${formatRuInt(gain)} шэнь) закрыло 5/5 боевых искусств: активно «Предназначение: Фокус» (12 с). Доступно ступеней: ${nextState.unlockedRank}.`,
      );
    } else if (build.core === '222' && skill.countsTowardFocus333) {
      setLastEvent(
        `«${skill.ruName}» дало +${formatRuInt(gain)} шэнь (${formatRuInt(nextShen)} / ${formatRuInt(SA_SHEN_MAX)}) и срезало −5% текущего отката боевых искусств (ядра 222).`,
      );
    } else {
      setLastEvent(
        `«${skill.ruName}» дало +${formatRuInt(gain)} шэнь (с узлом «Первозданная энергия» 5/5). Шкала: ${formatRuInt(nextShen)} / ${formatRuInt(SA_SHEN_MAX)}.`,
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
          `«${finisher.ruName}» уже выполнен в текущем цикле. Следующий удар: «${SA_SHEN_FINISHERS[completedSteps]?.ruName ?? 'Венец отступника'}».`,
        );
      } else {
        setLastEvent(
          `Удары Отрешения идут по порядку: сначала выполните «${SA_SHEN_FINISHERS[completedSteps].ruName}».`,
        );
      }
      return;
    }

    if (shenGauge < finisher.requiredShen) {
      const missing = finisher.requiredShen - shenGauge;
      setLastEvent(
        `Для «${finisher.ruName}» не хватает ${formatRuInt(missing)} шэнь (боевые искусства в воздух на перебежках тоже заряжают шкалу).`,
      );
      return;
    }

    if (finisher.resetsGauge) {
      setShenGauge(0);
      setCompletedSteps(0);
      setLastEvent(
        `Выполнен «${finisher.ruName}» (+${finisher.t4EnlightenmentBonusPct}% Т4, −${SA_SHEN_DR_PCT}% входящего урона, −${SA_Z_MARTIAL_CD_REDUCTION_SEC},0 с откатам). Шкала сброшена в 0 без Усталости.`,
      );
      return;
    }

    const nextStepCount = completedSteps + 1;
    setCompletedSteps(nextStepCount);

    switch (build.core) {
      case '111': {
        const refunded = clamp(shenGauge + SA_111_SHEN_REFUND, 0, SA_SHEN_MAX);
        setShenGauge(refunded);
        setLastEvent(
          `«${finisher.ruName}» (−${SA_SHEN_DR_PCT}% входящего урона, −3,0 с откатам) и возврат +${formatRuInt(SA_111_SHEN_REFUND)} шэнь от Луны 111. Шкала: ${formatRuInt(refunded)} / ${formatRuInt(SA_SHEN_MAX)}.`,
        );
        break;
      }
      case '333': {
        const sealBonus = rankToRun === 1 ? '+35%' : '+52,5%';
        setLastEvent(
          `«${finisher.ruName}» (−3,0 с откатам): откат «Печати Двух Начал» срезан вдвое, следующая Печать усилена на ${sealBonus}.`,
        );
        break;
      }
      case '222':
      default: {
        setLastEvent(
          `«${finisher.ruName}» (стак «Высшей энергии» ${nextStepCount}/3, −${SA_SHEN_DR_PCT}% входящего урона, иммунитет к контролю и −3,0 с откатам).`,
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
      'Шкала заполнена (30 000 / 30 000): готова полная серия «Шаг», «Касание» и «Венец отступника».',
    );
  };

  const handleReset = () => {
    setShenGauge(0);
    setCompletedSteps(0);
    setInspectedRank(1);
    setMartialCasts(0);
    setFocusStacks333(0);
    setLastEvent('Шкала шэнь сброшена в 0. Нажимайте реальные умения ниже для набора ресурса.');
  };

  const nextActionIconKey = shenState.nextFinisher?.iconKey ?? 'supreme-technique';
  const nextActionIconLabel = shenState.nextFinisher?.ruName ?? 'Шаг отступника';

  return (
    <div className="space-y-3.5">
      {/* Main Flat-Surface Shen Panel */}
      <div className="anikka-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <GameIcon iconKey="supreme-godfist" label="Энергия шэнь" size={24} />
            <h3 className="font-display-anikka text-lg font-semibold text-[var(--color-ink)] sm:text-xl">
              Шкала энергии шэнь (30 000)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFillFull}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px sm:text-sm"
            >
              <GameIcon iconKey="supreme-godfist" label="Венец отступника" size={18} />
              <span>Заполнить 30 000</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--accent-border)] hover:text-[var(--color-ink)] active:translate-y-px sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Сбросить</span>
            </button>
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Live 30 000 Gauge with 10 000 / 20 000 / 30 000 divisions */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[var(--color-ink-2)]">
                Накопленная энергия шэнь (450% от базового восстановления ки, без влияния руны «Эйге»)
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-tabular text-base font-semibold text-[var(--color-ink)] sm:text-lg">
                  {formatRuInt(shenState.shenValue)} / {formatRuInt(SA_SHEN_MAX)}
                </span>
                <span className="font-tabular text-xs font-medium text-[var(--color-accent)] sm:text-sm">
                  {shenState.shenPct.toFixed(0)}%
                </span>
              </div>
            </div>

            <div
              className="relative mt-2 h-3 w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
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
              <span className="tabular-nums">Шаг отступника: 10 000</span>
              <span className="tabular-nums text-center">Касание: 20 000</span>
              <span className="tabular-nums text-right">Венец: 30 000</span>
            </div>
          </div>

          {/* Clickable Real Skill Buttons (Exact KR Shen Values) + Next Finisher Trigger */}
          <div className="flex flex-wrap gap-2">
            {FEATURED_SHEN_SKILLS.map((skill) => (
              <button
                key={skill.skillId}
                type="button"
                onClick={() => handleCastSkill(skill)}
                className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px sm:text-sm"
              >
                <GameIcon iconKey={skill.iconKey} label={skill.ruName} size={22} />
                <span>{skill.shortLabel}</span>
                <span className="font-tabular text-xs font-semibold text-[var(--color-accent)]">
                  +{formatRuInt(skill.shenWithMaxNode)}
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => executeFinisher()}
              disabled={!shenState.nextFinisher}
              className={`inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border px-3.5 text-xs leading-7 font-semibold whitespace-nowrap transition-colors duration-200 active:translate-y-px sm:text-sm ${
                shenState.nextFinisher
                  ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] hover:opacity-90'
                  : 'cursor-not-allowed border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-muted)] opacity-55'
              }`}
            >
              <GameIcon iconKey={nextActionIconKey} label={nextActionIconLabel} size={22} />
              <span>
                {shenState.nextFinisher
                  ? shenState.nextFinisher.ruName
                  : 'Накопите 10 000 шэнь'}
              </span>
            </button>
          </div>

          {/* Compact Status + Core Stats Split */}
          <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-3.5 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <div
                role="status"
                aria-live="polite"
                className="border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3 pl-3 text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm"
              >
                {lastEvent}
              </div>
              <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                <strong className="font-semibold text-[var(--color-ink)]">
                  {inspectedFinisher.ruName}:{' '}
                </strong>
                {inspectedFinisher.summary}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 lg:col-span-5 lg:border-l lg:border-[var(--color-rule)] lg:pl-5">
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Боевые искусства</dt>
                <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                  +{SA_MARTIAL_DMG_BONUS_MAX_PCT}% урона
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Несокрушимость</dt>
                <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--color-accent)] sm:text-base">
                  −{SA_SHEN_DR_PCT}% входящего
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">Срез отката от удара</dt>
                <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                  −3,0 с (−4,0 с Т)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-muted)]">
                  {build.core === '333'
                    ? 'Счётчик «Фокуса» 333'
                    : build.core === '111'
                      ? 'Возврат Луны 111'
                      : 'Набор шэнь'}
                </dt>
                <dd className="font-tabular mt-0.5 text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                  {build.core === '333'
                    ? `${focusStacks333} / 5`
                    : build.core === '111'
                      ? `+${formatRuInt(SA_111_SHEN_REFUND)}`
                      : `${SA_SHEN_BASE_GAIN_PCT}% ки`}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* 3 Sequential Finisher Cards Directly on Canvas (Zero Nested Cards) */}
      <div className="grid gap-3 md:grid-cols-3">
        {SA_SHEN_FINISHERS.map((finisher) => {
          const isCompleted = finisher.rank <= completedSteps;
          const isNextReady =
            finisher.rank === completedSteps + 1 && shenGauge >= finisher.requiredShen;
          const isSelected = inspectedRank === finisher.rank;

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
                    <GameIcon iconKey={finisher.iconKey} label={finisher.ruName} size={38} />
                    <div className="min-w-0">
                      <span className="tabular-nums block text-xs font-medium text-[var(--color-seal)]">
                        {finisher.stageLabel}
                      </span>
                      <h4 className="font-display-anikka truncate text-base font-semibold text-[var(--color-ink)]">
                        {finisher.ruName}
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

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--color-ink-2)]">
                    <Shield
                      className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                      aria-hidden="true"
                    />
                    <span>−{finisher.damageReductionPct}% входящего</span>
                  </span>
                  <span className="tabular-nums font-medium text-[var(--color-ink)]">
                    {isCompleted
                      ? 'Выполнен'
                      : isNextReady
                        ? 'Доступен'
                        : formatRuInt(finisher.requiredShen)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => executeFinisher(finisher.rank)}
                className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border px-3 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px sm:text-sm ${
                  isNextReady
                    ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] font-semibold text-[var(--color-accent-ink)] hover:opacity-90'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:border-[var(--accent-border)]'
                }`}
              >
                <GameIcon iconKey={finisher.iconKey} label={finisher.ruName} size={20} />
                <span>{isNextReady ? 'Применить удар' : 'Подробнее'}</span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
