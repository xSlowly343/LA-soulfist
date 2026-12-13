import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { CoreId, GemEntry, SpecId, TrackedSkillCooldown } from '@/types/soulfist';
import {
  calculateSkillCooldown,
  formatRuDec,
  formatRuInt,
  getT4GemIconKey,
  inferSkillCooldownRole,
  inferUsesCdGem,
  type SkillCooldownResult,
  type SkillCooldownRole,
} from '@/utils/soulfistMath';
import { GameIcon } from '@/components/hype/GameIcon';

interface CooldownsPanelProps {
  trackedSkills: TrackedSkillCooldown[];
  buildGems?: GemEntry[];
  spec: SpecId;
  core: CoreId;
  swiftness: number;
  swiftnessCdrFactorPct: number;
  specializationStat: number;
  includeSpecHypeCdr?: boolean;
  cdGemLevel: number;
  inHype3: boolean;
  hype3CdrPct: number;
}

const FALLBACK_RS_SKILLS: readonly TrackedSkillCooldown[] = [
  {
    skillId: 'heavenly-spiral-palm',
    name: { ru: 'Кармическая буря' },
    iconKey: 'heavenly-spiral-palm',
    baseCooldownSec: 30,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'force',
    note: 'Умение Силы №1 в 3-й ступени',
  },
  {
    skillId: 'energy-blast',
    name: { ru: 'Сметающая волна' },
    iconKey: 'energy-blast',
    baseCooldownSec: 30,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'force',
    note: 'Потоковый луч Силы',
  },
  {
    skillId: 'tempest-blast',
    name: { ru: 'Нить смерти' },
    iconKey: 'tempest-blast',
    baseCooldownSec: 24,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'force',
    note: 'Дальний выстрел Силы с высоким изнурением',
  },
  {
    skillId: 'force-orb',
    name: { ru: 'Алая хризантема' },
    iconKey: 'force-orb',
    baseCooldownSec: 24,
    tripodCdDeltaSec: -6,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'force',
    note: 'С триподом «Быстрая подготовка» (−6 с)',
  },
  {
    skillId: 'energy-bullet',
    name: { ru: 'Тройная вспышка' },
    iconKey: 'energy-bullet',
    baseCooldownSec: 8,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'force',
    note: 'В сборке 333 даёт 2 заряда и +3 с бюджета',
  },
  {
    skillId: 'sky-slash',
    name: { ru: 'Спирали Силы' },
    iconKey: 'sky-slash',
    baseCooldownSec: 50,
    defaultCdGemLevel: 0,
    usesCdGem: false,
    skillRole: 'tskill',
    note: 'Архиумение (−10% от «Раскрытия потенциала»)',
  },
  {
    skillId: 'flash-step',
    name: { ru: 'Мерцающий шаг' },
    iconKey: 'flash-step',
    baseCooldownSec: 12,
    defaultCdGemLevel: 0,
    usesCdGem: false,
    skillRole: 'martial',
    usesQuickRecharge: true,
    note: 'Синергия +6% урона (без самоцвета КД)',
  },
  {
    skillId: 'world-decimation',
    name: { ru: 'Абсолютная Сила' },
    iconKey: 'world-decimation',
    baseCooldownSec: 300,
    defaultCdGemLevel: 0,
    usesCdGem: false,
    skillRole: 'awakening',
    note: 'Пробуждение: действует только Сноровка и ядра 111',
  },
];

const FALLBACK_SA_SKILLS: readonly TrackedSkillCooldown[] = [
  {
    skillId: 'yin-yang-palm',
    name: { ru: 'Печать Двух Начал' },
    iconKey: 'yin-yang-palm',
    baseCooldownSec: 36,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'martial',
    note: 'Центр цикла 333 (−3,0 с и −50% от удара Отрешения)',
  },
  {
    skillId: 'skysplitting-fist',
    name: { ru: 'Взмах Богомола' },
    iconKey: 'skysplitting-fist',
    baseCooldownSec: 36,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'martial',
    note: 'Главный генератор энергии шэнь (+2 268)',
  },
  {
    skillId: 'merciless-pummel',
    name: { ru: 'Пламенный танец' },
    iconKey: 'merciless-pummel',
    baseCooldownSec: 30,
    tripodCdDeltaSec: 5,
    defaultCdGemLevel: 10,
    usesCdGem: true,
    skillRole: 'martial',
    note: 'С триподом «Атака двойником» (+5 с)',
  },
  {
    skillId: 'illusion-strike',
    name: { ru: 'Запретное святилище' },
    iconKey: 'illusion-strike',
    baseCooldownSec: 24,
    defaultCdGemLevel: 9,
    usesCdGem: true,
    skillRole: 'martial',
    note: 'Набор шэнь (+1 588) и счётчик 5 умений',
  },
  {
    skillId: 'celestial-palm',
    name: { ru: 'Длань судьбы' },
    iconKey: 'celestial-palm',
    baseCooldownSec: 20,
    defaultCdGemLevel: 9,
    usesCdGem: true,
    skillRole: 'martial',
    note: 'Приоритет ядра 111 (+22% урона)',
  },
  {
    skillId: 'shadowbreaker',
    name: { ru: 'Грозовые раскаты' },
    iconKey: 'shadowbreaker',
    baseCooldownSec: 16,
    defaultCdGemLevel: 9,
    usesCdGem: true,
    skillRole: 'martial',
    note: 'Короткий откат для руны «Раш» и ритма цикла',
  },
  {
    skillId: 'flash-step',
    name: { ru: 'Мерцающий шаг' },
    iconKey: 'flash-step',
    baseCooldownSec: 12,
    defaultCdGemLevel: 0,
    usesCdGem: false,
    skillRole: 'martial',
    usesQuickRecharge: true,
    note: 'Синергия +6% урона (без самоцвета КД)',
  },
  {
    skillId: 'rule-the-world',
    name: { ru: 'Властная поступь' },
    iconKey: 'rule-the-world',
    baseCooldownSec: 80,
    defaultCdGemLevel: 0,
    usesCdGem: false,
    skillRole: 'tskill',
    note: 'Архиумение: −10% Прогресс Т1 и −4,0 с за удар Отрешения',
  },
];

function getNonGemTagLabel(role: SkillCooldownRole): string {
  switch (role) {
    case 'tskill':
      return 'Архиумение';
    case 'awakening':
      return 'Пробуждение';
    case 'hyper':
      return 'Архипробуждение';
    default:
      return 'Без камня КД';
  }
}

function resolveUsesCdGem(
  skill: TrackedSkillCooldown,
  role: SkillCooldownRole,
  spec: SpecId,
  core: CoreId,
  buildGems?: GemEntry[],
): boolean {
  if (
    role === 'tskill' ||
    role === 'awakening' ||
    role === 'hyper' ||
    skill.skillId === 'flash-step' ||
    skill.usesCdGem === false
  ) {
    return false;
  }
  if (buildGems && buildGems.length > 0) {
    const hasCdGemInBuild = buildGems.some(
      (g) => g.skillId === skill.skillId && g.type === 'cooldown',
    );
    const hasAnyGemInBuild = buildGems.some((g) => g.skillId === skill.skillId);
    if (hasCdGemInBuild) return true;
    if (hasAnyGemInBuild) return false;
  }
  if (skill.usesCdGem !== undefined) return skill.usesCdGem;
  return inferUsesCdGem(skill.skillId, role, spec, core);
}

function evaluateSkillStatus(
  skill: TrackedSkillCooldown,
  result: SkillCooldownResult,
  spec: SpecId,
  core: CoreId,
): { ok: boolean; label: string } {
  if (spec === 'rs') {
    if (result.skillRole === 'awakening' || result.skillRole === 'hyper') {
      return {
        ok: true,
        label: core === '111' ? 'Ускорено 111' : 'Стандарт',
      };
    }
    if (result.skillRole === 'tskill') {
      return result.coreAdjustedCdSec <= 32.0
        ? { ok: true, label: '1 раз за окно' }
        : { ok: false, label: 'Долгий откат' };
    }
    if (skill.skillId === 'flash-step') {
      return result.coreAdjustedCdSec <= 8.5
        ? { ok: true, label: 'Синергия 100%' }
        : { ok: false, label: 'Следите за КД' };
    }
    if (skill.skillId === 'lightning-palm' || skill.skillId === 'bolting-crash') {
      return { ok: true, label: 'Контратака' };
    }
    if (skill.skillId === 'energy-bullet') {
      return result.coreAdjustedCdSec <= 5.0
        ? { ok: true, label: 'Ровный ритм' }
        : { ok: false, label: 'Нужен камень КД' };
    }
    if (skill.skillId === 'force-orb') {
      return result.coreAdjustedCdSec <= 9.8
        ? { ok: true, label: core === '333' ? 'Якорь 333' : '2 круга в окне' }
        : { ok: false, label: 'Долгий откат' };
    }
    if (skill.skillId === 'skysplitting-fist') {
      if (!result.usesCdGem) {
        return { ok: true, label: '1–2 за цикл' };
      }
      return result.coreAdjustedCdSec <= 19.5
        ? { ok: true, label: 'Под ядра 222' }
        : { ok: false, label: 'Долгий откат' };
    }
    if (result.coreAdjustedCdSec <= 15.8) {
      return { ok: true, label: '2 круга в окне' };
    }
    if (result.coreAdjustedCdSec <= 17.6) {
      return { ok: true, label: 'Норма Силы' };
    }
    return { ok: false, label: 'Нужен выше КД' };
  }

  // Путь Отрешения (spec === 'eo')
  if (result.skillRole === 'awakening' || result.skillRole === 'hyper') {
    return { ok: true, label: 'Стандарт' };
  }
  if (result.skillRole === 'tskill') {
    return result.coreAdjustedCdSec <= 38.0
      ? { ok: true, label: 'Поступь −12 с' }
      : { ok: false, label: 'Мало Сноровки' };
  }
  if (skill.skillId === 'flash-step') {
    return result.outsideHypeCdSec <= 8.5
      ? { ok: true, label: 'Синергия 100%' }
      : { ok: false, label: 'Мало Сноровки' };
  }
  if (core === '333' && skill.skillId === 'yin-yang-palm') {
    return result.coreAdjustedCdSec <= 7.5
      ? { ok: true, label: 'Цикл 6–7 с' }
      : { ok: false, label: 'Нужно 1 800+ Сн.' };
  }
  if (result.coreAdjustedCdSec <= 14.5) {
    return { ok: true, label: 'Ровный цикл' };
  }
  return { ok: false, label: 'Мало Сноровки' };
}

function formatCdValue(sec: number): string {
  if (sec <= 0.05) return 'Готово';
  if (sec >= 100) return `${formatRuDec(sec, 1)} с`;
  return `${formatRuDec(sec, 2)} с`;
}

export function CooldownsPanel({
  trackedSkills,
  buildGems,
  spec,
  core,
  swiftness,
  swiftnessCdrFactorPct,
  specializationStat,
  includeSpecHypeCdr = false,
  cdGemLevel,
  inHype3,
  hype3CdrPct,
}: CooldownsPanelProps) {
  const skills =
    trackedSkills.length > 0
      ? trackedSkills
      : spec === 'rs'
        ? FALLBACK_RS_SKILLS
        : FALLBACK_SA_SKILLS;

  const cdGemIconKey = getT4GemIconKey('cooldown', cdGemLevel);

  const computedRows = skills.map((skill) => {
    const role = skill.skillRole ?? inferSkillCooldownRole(skill.skillId);
    const usesCdGem = resolveUsesCdGem(skill, role, spec, core, buildGems);
    const result = calculateSkillCooldown({
      skillId: skill.skillId,
      baseCooldownSec: skill.baseCooldownSec,
      tripodCdDeltaSec: skill.tripodCdDeltaSec,
      skillRole: role,
      usesCdGem,
      swiftness,
      swiftnessCdrFactorPct,
      specializationStat,
      includeSpecHypeCdr,
      cdGemLevel,
      spec,
      core,
      inHype3,
      hype3CdrPct,
      usesQuickRecharge: skill.usesQuickRecharge,
    });
    const status = evaluateSkillStatus(skill, result, spec, core);
    return {
      skill,
      result,
      status,
    };
  });

  const activeGemCdrPct = computedRows.find((r) => r.result.usesCdGem)?.result.gemCdrPct ?? 0;

  return (
    <div className="anikka-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
          <h3 className="font-display-anikka text-lg font-semibold text-[var(--color-ink)]">
            Откаты ключевых умений
          </h3>
        </div>
        <span className="tabular-nums inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-2)]">
          <GameIcon iconKey={cdGemIconKey} label="Самоцвет КД" category="gems" size={16} />
          <span>
            Огонь ур. {cdGemLevel} (−{activeGemCdrPct.toFixed(0)}%)
          </span>
        </span>
      </div>

      {/* Desktop Compact Table */}
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] text-xs font-medium text-[var(--color-muted)]">
              <th scope="col" className="py-2 pr-3 pl-4 sm:pl-5">
                Умение
              </th>
              <th scope="col" className="px-2 py-2 text-right whitespace-nowrap">
                База
              </th>
              <th scope="col" className="px-2 py-2 text-right whitespace-nowrap">
                {spec === 'rs' ? 'Вне Силы' : 'До удара'}
              </th>
              <th scope="col" className="px-2 py-2 text-right whitespace-nowrap">
                {spec === 'rs' ? (inHype3 ? `Сила 3 (${core})` : `Цикл (${core})`) : `Цикл (${core})`}
              </th>
              <th scope="col" className="py-2 pr-4 pl-2 text-right whitespace-nowrap sm:pr-5">
                Статус
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {computedRows.map(({ skill, result, status }) => {
              const title = skill.name.ru;
              const iconKey = skill.iconKey || skill.skillId;
              const finalCd = result.coreAdjustedCdSec;
              const hasDeltaFromEffective = Math.abs(finalCd - result.effectiveCdSec) > 0.05;

              return (
                <tr
                  key={skill.skillId}
                  className="align-middle transition-colors duration-200 hover:bg-[var(--color-paper-3)]"
                >
                  <td className="py-2.5 pr-3 pl-4 sm:pl-5">
                    <div className="flex items-start gap-2.5">
                      <GameIcon iconKey={iconKey} label={title} category="skills" size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-[var(--color-ink)]">{title}</span>
                          {result.usesCdGem ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[11px] font-medium"
                              title={`Самоцвет предвечного огня ур. ${cdGemLevel} (−${result.gemCdrPct.toFixed(0)}%)`}
                            >
                              <GameIcon
                                iconKey={cdGemIconKey}
                                label="Самоцвет КД"
                                category="gems"
                                size={13}
                              />
                              <span
                                className="font-tabular font-semibold"
                                style={{ color: 'var(--gem-cooldown)' }}
                              >
                                {cdGemLevel}
                              </span>
                            </span>
                          ) : (
                            <span className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[11px] text-[var(--color-muted)]">
                              {getNonGemTagLabel(result.skillRole)}
                            </span>
                          )}
                          {spec === 'eo' && typeof skill.shenGain === 'number' && skill.shenGain > 0 && (
                            <span className="tabular-nums rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-accent)]">
                              +{formatRuInt(skill.shenGain)} шэнь
                            </span>
                          )}
                        </div>
                        {(result.coreModifierNote || result.quickRechargeNote || skill.note) && (
                          <div className="mt-0.5 text-xs leading-snug text-[var(--color-ink-2)]">
                            {result.coreModifierNote ?? result.quickRechargeNote ?? skill.note}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="font-tabular px-2 py-2.5 text-right text-xs whitespace-nowrap text-[var(--color-muted)]">
                    <div>{formatRuDec(result.baseCooldownSec, 1)} с</div>
                    {result.tripodCdDeltaSec !== 0 && (
                      <div className="text-[11px]">
                        ({result.rawBaseCooldownSec}
                        {result.tripodCdDeltaSec > 0
                          ? `+${result.tripodCdDeltaSec}`
                          : `−${Math.abs(result.tripodCdDeltaSec)}`}
                        )
                      </div>
                    )}
                  </td>

                  <td className="font-tabular px-2 py-2.5 text-right text-xs whitespace-nowrap text-[var(--color-ink-2)]">
                    <div>{formatCdValue(result.outsideHypeCdSec)}</div>
                    {spec === 'rs' && result.exhaustionCdSec !== null && (
                      <div className="font-sans tabular-nums text-[11px] text-[var(--color-muted)]">
                        Уст.: {formatRuDec(result.exhaustionCdSec, 1)} с
                      </div>
                    )}
                  </td>

                  <td className="font-tabular px-2 py-2.5 text-right whitespace-nowrap">
                    <span className="text-sm font-semibold text-[var(--color-ink)]">
                      {formatCdValue(finalCd)}
                    </span>
                    {hasDeltaFromEffective && (
                      <div className="font-sans tabular-nums text-[11px] text-[var(--color-muted)]">
                        база: {formatCdValue(result.effectiveCdSec)}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 pr-4 pl-2 text-right whitespace-nowrap sm:pr-5">
                    <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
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

      {/* Mobile Definition Rows (100% Content Parity) */}
      <div className="divide-y divide-[var(--border-subtle)] md:hidden">
        {computedRows.map(({ skill, result, status }) => {
          const title = skill.name.ru;
          const iconKey = skill.iconKey || skill.skillId;
          const finalCd = result.coreAdjustedCdSec;

          return (
            <div key={`m-${skill.skillId}`} className="space-y-2 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <GameIcon iconKey={iconKey} label={title} category="skills" size={32} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-[var(--color-ink)]">{title}</span>
                      {result.usesCdGem ? (
                        <span className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[11px] font-medium">
                          <GameIcon
                            iconKey={cdGemIconKey}
                            label="Самоцвет КД"
                            category="gems"
                            size={13}
                          />
                          <span
                            className="font-tabular font-semibold"
                            style={{ color: 'var(--gem-cooldown)' }}
                          >
                            {cdGemLevel}
                          </span>
                        </span>
                      ) : (
                        <span className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[11px] text-[var(--color-muted)]">
                          {getNonGemTagLabel(result.skillRole)}
                        </span>
                      )}
                      {spec === 'eo' && typeof skill.shenGain === 'number' && skill.shenGain > 0 && (
                        <span className="tabular-nums rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-accent)]">
                          +{formatRuInt(skill.shenGain)} шэнь
                        </span>
                      )}
                    </div>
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

              <dl className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-2 text-xs">
                <div>
                  <dt className="text-[var(--color-muted)]">База</dt>
                  <dd className="font-tabular mt-0.5 font-medium text-[var(--color-ink-2)]">
                    {formatRuDec(result.baseCooldownSec, 1)} с
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-muted)]">
                    {spec === 'rs' ? 'Вне Силы' : 'До удара'}
                  </dt>
                  <dd className="font-tabular mt-0.5 font-medium text-[var(--color-ink-2)]">
                    {formatCdValue(result.outsideHypeCdSec)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-muted)]">В цикле</dt>
                  <dd className="font-tabular mt-0.5 text-sm font-semibold text-[var(--color-ink)]">
                    {formatCdValue(finalCd)}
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
