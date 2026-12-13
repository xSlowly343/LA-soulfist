import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import type { CoreId, SpecId, TrackedSkillCooldown } from '@/types/soulfist';
import { calculateSkillCooldown, type SkillCooldownResult } from '@/utils/soulfistMath';
import { GameIcon } from '@/components/hype/GameIcon';

interface CooldownsPanelProps {
  trackedSkills: TrackedSkillCooldown[];
  spec: SpecId;
  core: CoreId;
  swiftness: number;
  swiftnessCdrFactorPct: number;
  cdGemLevel: number;
  inHype3: boolean;
  hype3CdrPct: number;
}

const FALLBACK_RS_SKILLS: readonly TrackedSkillCooldown[] = [
  {
    skillId: 'heavenly-spiral-palm',
    name: { ru: 'Кармическая буря', en: 'Celestial Spiral Palm' },
    iconKey: 'heavenly-spiral-palm',
    baseCooldownSec: 24,
    defaultCdGemLevel: 8,
    note: 'Приоритетный Force-навык #1 в цикле Хайпа 3',
  },
  {
    skillId: 'energy-blast',
    name: { ru: 'Сметающая волна', en: 'Energy Blast' },
    iconKey: 'energy-blast',
    baseCooldownSec: 20,
    defaultCdGemLevel: 8,
    note: 'Потоковый луч (с триподом КД ~20 с)',
  },
  {
    skillId: 'tempest-blast',
    name: { ru: 'Нить смерти', en: 'Tempest Blast' },
    iconKey: 'tempest-blast',
    baseCooldownSec: 20,
    defaultCdGemLevel: 8,
    note: 'Усилена Звездой 222 (+8% урона)',
  },
  {
    skillId: 'force-orb',
    name: { ru: 'Алая хризантема', en: 'Force Orb' },
    iconKey: 'force-orb',
    baseCooldownSec: 12,
    defaultCdGemLevel: 8,
    note: 'Якорный навык в RS 333 (−1.5 с КД от прока)',
  },
  {
    skillId: 'flash-step',
    name: { ru: 'Мерцающий шаг', en: 'Flash Step' },
    iconKey: 'flash-step',
    baseCooldownSec: 12,
    defaultCdGemLevel: 8,
    usesQuickRecharge: true,
    note: 'Синергия +6% урона группе и 3 шанса прока Рейде',
  },
];

const FALLBACK_SA_SKILLS: readonly TrackedSkillCooldown[] = [
  {
    skillId: 'skysplitting-fist',
    name: { ru: 'Взмах Богомола', en: 'Skysplitting Fist' },
    iconKey: 'skysplitting-fist',
    baseCooldownSec: 18,
    defaultCdGemLevel: 8,
    note: 'Открывает классическую тройку SA',
  },
  {
    skillId: 'yin-yang-palm',
    name: { ru: 'Печать Двух Начал', en: 'Yin Yang Palm' },
    iconKey: 'yin-yang-palm',
    baseCooldownSec: 16,
    defaultCdGemLevel: 8,
    note: 'Главный центр цикла в SA 333 (−50% КД от Z)',
  },
  {
    skillId: 'merciless-pummel',
    name: { ru: 'Пламенный танец', en: 'Merciless Pummel' },
    iconKey: 'merciless-pummel',
    baseCooldownSec: 18,
    defaultCdGemLevel: 8,
    note: 'Высокий вклад в урон и набор шэнь',
  },
  {
    skillId: 'celestial-palm',
    name: { ru: 'Длань судьбы', en: 'Celestial Palm' },
    iconKey: 'celestial-palm',
    baseCooldownSec: 16,
    defaultCdGemLevel: 8,
    note: 'Ключевое усиление Звезды SA 111 (+22%)',
  },
  {
    skillId: 'flash-step',
    name: { ru: 'Мерцающий шаг', en: 'Flash Step' },
    iconKey: 'flash-step',
    baseCooldownSec: 12,
    defaultCdGemLevel: 8,
    usesQuickRecharge: true,
    note: 'Синергия +6% урона и мобильность',
  },
];

function evaluateSkillStatus(
  skill: TrackedSkillCooldown,
  result: SkillCooldownResult,
  spec: SpecId,
  core: CoreId,
): { ok: boolean; label: string } {
  if (spec === 'rs') {
    if (skill.skillId === 'world-decimation' || skill.skillId === 'supernova-purgation-ray') {
      return {
        ok: core === '111' || result.coreAdjustedCdSec <= 260,
        label: core === '111' ? 'Ускорен ядром 111' : 'Стандартный откат',
      };
    }
    if (skill.skillId === 'flash-step') {
      return result.effectiveCdSec <= 8.2
        ? { ok: true, label: 'Аптайм синергии 100%' }
        : { ok: false, label: 'Следите за зарядами' };
    }
    if (result.coreAdjustedCdSec <= 13.5) {
      return { ok: true, label: 'Успевает в 2-й цикл' };
    }
    if (result.coreAdjustedCdSec <= 15.2) {
      return { ok: true, label: 'Норма Хайпа 3' };
    }
    return { ok: false, label: 'Долгий 2-й цикл' };
  }

  // SA (spec === 'eo')
  if (skill.skillId === 'flash-step') {
    return result.effectiveCdSec <= 6.8
      ? { ok: true, label: 'Синергия без окон' }
      : { ok: false, label: 'Низкий КД синергии' };
  }
  if (core === '333' && skill.skillId === 'yin-yang-palm') {
    return result.coreAdjustedCdSec <= 4.6
      ? { ok: true, label: 'Синхрон 333 (Z)' }
      : { ok: false, label: 'Нужно 1800+ Снор.' };
  }
  if (result.coreAdjustedCdSec <= 9.5) {
    return { ok: true, label: 'Ровный цикл SA' };
  }
  return { ok: false, label: 'Задержка в цикле' };
}

export function CooldownsPanel({
  trackedSkills,
  spec,
  core,
  swiftness,
  swiftnessCdrFactorPct,
  cdGemLevel,
  inHype3,
  hype3CdrPct,
}: CooldownsPanelProps) {
  const { formatTerm, getSecondaryTerm } = useGuide();

  const skills =
    trackedSkills.length > 0
      ? trackedSkills
      : spec === 'rs'
        ? FALLBACK_RS_SKILLS
        : FALLBACK_SA_SKILLS;

  const computedRows = skills.map((skill) => {
    const result = calculateSkillCooldown({
      skillId: skill.skillId,
      baseCooldownSec: skill.baseCooldownSec,
      swiftness,
      swiftnessCdrFactorPct,
      cdGemLevel,
      spec,
      core,
      inHype3,
      hype3CdrPct,
      usesQuickRecharge: skill.usesQuickRecharge,
    });
    const status = evaluateSkillStatus(skill, result, spec, core);
    return { skill, result, status };
  });

  const hasCoreAdjustments = computedRows.some(
    ({ result }) => Math.abs(result.coreAdjustedCdSec - result.effectiveCdSec) > 0.05,
  );

  return (
    <div className="anikka-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Clock className="h-5 w-5 text-[var(--color-accent)]" aria-hidden="true" />
          <h3 className="font-display-anikka text-xl font-semibold text-[var(--color-ink)] sm:text-2xl">
            Откаты ключевых умений и брейкпоинты
          </h3>
        </div>
        <span className="tabular-nums rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-2)]">
          КД-камень ур. {cdGemLevel} ({computedRows[0]?.result.gemCdrPct.toFixed(0) ?? 0}%)
        </span>
      </div>

      {/* Desktop Structured Table (hidden on narrow phones to prevent horizontal column clipping — Hallmark F25) */}
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] text-xs font-medium text-[var(--color-muted)]">
              <th scope="col" className="py-3 pr-4 pl-6">
                Умение
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                Базовый КД
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                {spec === 'rs' ? 'Вне Хайпа' : 'Сноровка + Камень'}
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                {spec === 'rs'
                  ? hasCoreAdjustments
                    ? `Хайп 3 + Ядро ${core}`
                    : 'В Хайпе 3'
                  : hasCoreAdjustments
                    ? `С ядром ${core}`
                    : 'Итоговый КД'}
              </th>
              <th scope="col" className="py-3 pr-6 pl-4">
                Статус цикла
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {computedRows.map(({ skill, result, status }) => {
              const title = formatTerm(skill.name);
              const secondary = getSecondaryTerm(skill.name);
              const finalCd = hasCoreAdjustments ? result.coreAdjustedCdSec : result.effectiveCdSec;

              return (
                <tr key={skill.skillId} className="align-top transition-colors duration-200 hover:bg-[var(--color-paper-3)]">
                  <td className="py-3.5 pr-4 pl-6">
                    <div className="flex items-start gap-3">
                      <GameIcon iconKey={skill.iconKey} label={title} size={38} />
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--color-ink)]">{title}</div>
                        {secondary && (
                          <div className="text-xs text-[var(--color-muted)]">{secondary}</div>
                        )}
                        {(result.coreModifierNote || result.quickRechargeNote || skill.note) && (
                          <div className="mt-1 text-xs leading-snug text-[var(--color-ink-2)]">
                            {result.coreModifierNote ?? result.quickRechargeNote ?? skill.note}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="font-tabular px-3 py-3.5 text-right whitespace-nowrap text-[var(--color-muted)]">
                    {result.baseCooldownSec.toFixed(1)} с
                  </td>

                  <td className="font-tabular px-3 py-3.5 text-right whitespace-nowrap text-[var(--color-ink-2)]">
                    {result.outsideHypeCdSec.toFixed(2)} с
                  </td>

                  <td className="font-tabular px-3 py-3.5 text-right whitespace-nowrap">
                    <span className="text-base font-semibold text-[var(--color-ink)]">
                      {finalCd.toFixed(2)} с
                    </span>
                    {hasCoreAdjustments &&
                      Math.abs(result.coreAdjustedCdSec - result.effectiveCdSec) > 0.05 && (
                        <div className="font-sans tabular-nums text-[11px] text-[var(--color-muted)]">
                          без ядра {result.effectiveCdSec.toFixed(2)} с
                        </div>
                      )}
                  </td>

                  <td className="py-3.5 pr-6 pl-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)]">
                      {status.ok ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>{status.label}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Structured Definition Rows (100% content parity at 320px-767px) */}
      <div className="divide-y divide-[var(--border-subtle)] md:hidden">
        {computedRows.map(({ skill, result, status }) => {
          const title = formatTerm(skill.name);
          const secondary = getSecondaryTerm(skill.name);
          const finalCd = hasCoreAdjustments ? result.coreAdjustedCdSec : result.effectiveCdSec;

          return (
            <div key={`m-${skill.skillId}`} className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <GameIcon iconKey={skill.iconKey} label={title} size={38} />
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--color-ink)]">{title}</div>
                    {secondary && (
                      <div className="text-xs text-[var(--color-muted)]">{secondary}</div>
                    )}
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
                  {status.ok ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                      aria-hidden="true"
                    />
                  )}
                  <span>{status.label}</span>
                </span>
              </div>

              <dl className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                <div>
                  <dt className="text-[var(--color-muted)]">База</dt>
                  <dd className="font-tabular mt-0.5 font-medium text-[var(--color-ink-2)]">
                    {result.baseCooldownSec.toFixed(1)} с
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-muted)]">
                    {spec === 'rs' ? 'Вне Хайпа' : 'Без ядра'}
                  </dt>
                  <dd className="font-tabular mt-0.5 font-medium text-[var(--color-ink-2)]">
                    {result.outsideHypeCdSec.toFixed(2)} с
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-muted)]">Итог</dt>
                  <dd className="font-tabular mt-0.5 text-sm font-semibold text-[var(--color-ink)]">
                    {finalCd.toFixed(2)} с
                  </dd>
                </div>
              </dl>

              {(result.coreModifierNote || result.quickRechargeNote || skill.note) && (
                <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                  {result.coreModifierNote ?? result.quickRechargeNote ?? skill.note}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
