import { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Info,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { BuildConfig, CoreId, SpecProfile } from '@/types/soulfist';
import {
  ADRENALINE_AP_AT_FULL_STACKS,
  ADRENALINE_CRIT_AT_FULL_STACKS,
  COMBAT_SPEED_CAP_PCT,
  DEFAULT_CRIT_STAT_PCT_PER_POINT,
  DEFAULT_SWIFT_CDR_PCT_PER_POINT,
  DEFAULT_SWIFT_SPEED_PCT_PER_POINT,
  RS_ENLIGHTENMENT_T2_CRIT_PCT,
  RS_EXHAUSTION_BASE_SEC,
  RS_HYPE3_CDR_T4_PCT,
  RS_HYPE3_MAX_SEC,
  SA_111_SHEN_REFUND,
  SA_ENLIGHTENMENT_T2_CRIT_PCT,
  SA_SHEN_BASE_GAIN_PCT,
  SA_SHEN_DR_PCT,
  T4_GEM_TABLE,
  calculateCritBreakdown,
  calculateRsHype3Metrics,
  calculateSpeedMetrics,
  clamp,
  evaluateRsSwiftGemBreakpoint,
  formatRuDec,
  formatRuInt,
  getT4GemIconKey,
  getT4GemTier,
  normalizeStatPctFactor,
  simulateRsExhaustion,
  type AdrenalineRelicTier,
  type T4GemLevel,
} from '@/utils/soulfistMath';
import { GameIcon } from '@/components/hype/GameIcon';
import { CooldownsPanel } from './CooldownsPanel';

export interface BreakpointCalculatorProps {
  specProfile: SpecProfile;
  build: BuildConfig;
}

interface CalcState {
  critStat: number;
  specializationStat: number;
  swiftnessStat: number;
  cdGemLevel: T4GemLevel;
  dmgGemLevel: T4GemLevel;
  adrenalineStacks: number;
  adrenalineRelicTier: AdrenalineRelicTier;
  keenSenseLevel: 0 | 1 | 2;
  evoStrikeCritPct: number;
  enlightenmentCritEnabled: boolean;
  masterElixirEnabled: boolean;
  gearExtraCritPct: number;
  partyCritSynergies: 0 | 1 | 2;
  hasSupportBuff: boolean;
  hasFeast: boolean;
  hasMassIncrease: boolean;
  rageRuneActive: boolean;
  inHype3: boolean;
  includeSpecHypeCdr: boolean;
  exhaustionMartialCasts: number;
}

function getDefaultGemLevel(build: BuildConfig, type: 'cooldown' | 'damage'): T4GemLevel {
  const matched = build.gems.find((g) => g.type === type && g.recommendedLevel);
  const raw = matched?.recommendedLevel ?? 9;
  return Math.round(clamp(raw, 1, 10)) as T4GemLevel;
}

function hasMassIncreaseEngraving(build: BuildConfig): boolean {
  return build.engravings.some(
    (eng) =>
      eng.id === 'mass-increase' ||
      eng.iconKey === 'mass-increase' ||
      eng.name.ru.toLowerCase().includes('карающая длань'),
  );
}

function getSaCoreSwiftAdvice(core: CoreId): string {
  switch (core) {
    case '222':
      return 'Ядра 222 режут откат боевых искусств на −5% за применение: с пиром достаточно 1 550–1 600 Сноровки, остаток выгоднее перенести в Смертоносность.';
    case '333':
      return 'Ядра 333 требуют от 1 800 Сноровки и по 17 оч. Солнца и Луны для жёсткого 6-секундного цикла «Печати Двух Начал».';
    case '111':
    default:
      return `Ядра 111 возвращают +${formatRuInt(SA_111_SHEN_REFUND)} шэнь с 1-й и 2-й ступеней и снижают откат «Мерцающего шага» на 20%; от 1 805 Сноровки держат 140% бега без пира.`;
  }
}

function buildInitialState(specProfile: SpecProfile, build: BuildConfig): CalcState {
  const isRs = build.spec === 'rs';
  const critStat = build.stats.crit || specProfile.calculatorDefaults.critStat || (isRs ? 550 : 600);
  const specializationStat =
    build.stats.specialization ||
    specProfile.calculatorDefaults.specializationStat ||
    (isRs ? 1850 : 0);
  const swiftnessStat =
    build.stats.swiftness || specProfile.calculatorDefaults.swiftnessStat || (isRs ? 100 : 1850);

  return {
    critStat,
    specializationStat,
    swiftnessStat,
    cdGemLevel: getDefaultGemLevel(build, 'cooldown'),
    dmgGemLevel: getDefaultGemLevel(build, 'damage'),
    adrenalineStacks: 6,
    adrenalineRelicTier: 4,
    keenSenseLevel: build.spec === 'eo' && build.core === '222' ? 0 : 1,
    evoStrikeCritPct: 0,
    enlightenmentCritEnabled: true,
    masterElixirEnabled: true,
    gearExtraCritPct: 3.1,
    partyCritSynergies: 1,
    hasSupportBuff: true,
    hasFeast: true,
    hasMassIncrease: hasMassIncreaseEngraving(build),
    rageRuneActive: false,
    inHype3: isRs,
    includeSpecHypeCdr: false,
    exhaustionMartialCasts: 5,
  };
}

interface PresetConfig {
  id: string;
  label: string;
  apply: (current: CalcState) => CalcState;
}

export function BreakpointCalculator({ specProfile, build }: BreakpointCalculatorProps) {
  const uid = useId();
  const isRs = build.spec === 'rs';

  const [state, setState] = useState<CalcState>(() => buildInitialState(specProfile, build));
  const [activePresetId, setActivePresetId] = useState<string>('current-build');

  useEffect(() => {
    setState(buildInitialState(specProfile, build));
    setActivePresetId('current-build');
  }, [build.id, specProfile, build]);

  const presets = useMemo<PresetConfig[]>(() => {
    const currentBuildPreset: PresetConfig = {
      id: 'current-build',
      label: 'Текущая сборка',
      apply: () => buildInitialState(specProfile, build),
    };

    if (isRs) {
      return [
        currentBuildPreset,
        {
          id: 'rs-gem8',
          label: 'Камни ур. 8',
          apply: (prev) => ({
            ...prev,
            specializationStat: 1850,
            critStat: 560,
            swiftnessStat: 300,
            cdGemLevel: 8,
            dmgGemLevel: 8,
            inHype3: true,
          }),
        },
        {
          id: 'rs-gem10',
          label: 'Камни ур. 10',
          apply: (prev) => ({
            ...prev,
            specializationStat: 1850,
            critStat: 800,
            swiftnessStat: 100,
            cdGemLevel: 10,
            dmgGemLevel: 10,
            adrenalineRelicTier: 4,
            inHype3: true,
          }),
        },
      ];
    }

    return [
      currentBuildPreset,
      {
        id: 'sa-222-feast',
        label: '1 580 Снор. (222)',
        apply: (prev) => ({
          ...prev,
          critStat: 840,
          specializationStat: 0,
          swiftnessStat: 1580,
          cdGemLevel: 9,
          dmgGemLevel: 9,
          keenSenseLevel: 0,
          hasSupportBuff: true,
          hasFeast: true,
        }),
      },
      {
        id: 'sa-333-max',
        label: '1 850 Снор. (333)',
        apply: (prev) => ({
          ...prev,
          critStat: 600,
          specializationStat: 0,
          swiftnessStat: 1850,
          cdGemLevel: 10,
          dmgGemLevel: 10,
          keenSenseLevel: 1,
          hasSupportBuff: true,
          hasFeast: false,
        }),
      },
    ];
  }, [build, isRs, specProfile]);

  const updateField = <K extends keyof CalcState>(key: K, value: CalcState[K]) => {
    setActivePresetId('custom');
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const critFactorPct = normalizeStatPctFactor(
    specProfile.calculatorDefaults.critStatToPctFactor,
    DEFAULT_CRIT_STAT_PCT_PER_POINT,
  );
  const swiftCdrFactorPct = normalizeStatPctFactor(
    specProfile.calculatorDefaults.swiftnessToCdrFactor,
    DEFAULT_SWIFT_CDR_PCT_PER_POINT,
  );
  const swiftSpeedFactorPct = normalizeStatPctFactor(
    specProfile.calculatorDefaults.swiftnessToSpeedFactor,
    DEFAULT_SWIFT_SPEED_PCT_PER_POINT,
  );

  const enlightenmentCritPct = isRs ? RS_ENLIGHTENMENT_T2_CRIT_PCT : SA_ENLIGHTENMENT_T2_CRIT_PCT;
  const hype3Scaling = useMemo(
    () => calculateRsHype3Metrics(state.specializationStat),
    [state.specializationStat],
  );
  const hype3CdrPct = state.includeSpecHypeCdr
    ? hype3Scaling.cdrWithSpecPct
    : RS_HYPE3_CDR_T4_PCT;

  const critResult = useMemo(
    () =>
      calculateCritBreakdown({
        critStat: state.critStat,
        critStatFactorPct: critFactorPct,
        adrenalineStacks: state.adrenalineStacks,
        adrenalineRelicTier: state.adrenalineRelicTier,
        keenSenseLevel: state.keenSenseLevel,
        evoStrikeCritPct: state.evoStrikeCritPct,
        enlightenmentCritEnabled: state.enlightenmentCritEnabled,
        enlightenmentCritPct,
        masterElixirEnabled: state.masterElixirEnabled,
        gearExtraCritPct: state.gearExtraCritPct,
        partyCritSynergies: state.partyCritSynergies,
      }),
    [state, critFactorPct, enlightenmentCritPct],
  );

  const speedResult = useMemo(
    () =>
      calculateSpeedMetrics({
        spec: build.spec,
        swiftness: state.swiftnessStat,
        swiftnessSpeedFactorPct: swiftSpeedFactorPct,
        inHype3: state.inHype3,
        hasSupportBuff: state.hasSupportBuff,
        hasFeast: state.hasFeast,
        hasMassIncrease: state.hasMassIncrease,
        rageRuneActive: state.rageRuneActive,
      }),
    [state, build.spec, swiftSpeedFactorPct],
  );

  const rsSwiftBreakpoint = useMemo(
    () => evaluateRsSwiftGemBreakpoint(state.swiftnessStat, state.cdGemLevel),
    [state.swiftnessStat, state.cdGemLevel],
  );

  const exhaustionSim = useMemo(
    () => simulateRsExhaustion(state.exhaustionMartialCasts, state.specializationStat),
    [state.exhaustionMartialCasts, state.specializationStat],
  );

  const cdGemInfo = getT4GemTier(state.cdGemLevel);
  const dmgGemInfo = getT4GemTier(state.dmgGemLevel);
  const cdGemIconKey = getT4GemIconKey('cooldown', state.cdGemLevel);
  const dmgGemIconKey = getT4GemIconKey('damage', state.dmgGemLevel);

  const saSwiftOptimal = state.swiftnessStat >= speedResult.swiftnessNeededForMsCap;
  const critScaleBase = Math.max(100, critResult.rawTotalPct);

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-lg)] sm:px-6"
    >
      <div className="anikka-divider mb-6" aria-hidden="true" />

      {/* Compact Section Header & Presets */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2
            id="calculator-heading"
            className="font-display-anikka text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
          >
            Калькулятор порогов и откатов
          </h2>
          <p className="prose-measure mt-1 text-sm leading-relaxed text-[var(--color-ink-2)]">
            Шанс крита, скорости, Усталость и точные откаты умений Т4 для ветки «
            {isRs ? 'Воплощение Силы' : 'Путь Отрешения'}» ({build.core}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Наборы параметров">
            {presets.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setState((prev) => preset.apply(prev));
                    setActivePresetId(preset.id);
                  }}
                  className={`inline-flex h-11 items-center rounded-[var(--radius-sm)] border px-3 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px sm:text-sm ${
                    isSelected
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                      : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setState(buildInitialState(specProfile, build));
              setActivePresetId('current-build');
            }}
            className="inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 text-xs leading-7 font-medium whitespace-nowrap text-[var(--color-ink)] transition-colors duration-200 hover:border-[var(--accent-border)] active:translate-y-px sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Сброс</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Flat-Surface Workspace */}
      <div className="grid items-start gap-4 xl:grid-cols-12">
        {/* LEFT COLUMN: Inputs */}
        <div className="anikka-panel space-y-4 p-4 sm:p-5 xl:col-span-5">
          <div className="flex items-center gap-2 border-b border-[var(--color-rule)] pb-2.5">
            <SlidersHorizontal
              className="h-4 w-4 shrink-0 text-[var(--color-accent)]"
              aria-hidden="true"
            />
            <h3 className="font-display-anikka text-lg font-semibold text-[var(--color-ink)]">
              Параметры персонажа
            </h3>
          </div>

          {/* Combat Stats */}
          <div className="space-y-3">
            <StatSliderField
              id={`${uid}-crit`}
              label="Смертоносность"
              hint={`+${formatRuDec(state.critStat * critFactorPct, 2)}% крита`}
              value={state.critStat}
              min={0}
              max={2200}
              step={10}
              onChange={(val) => updateField('critStat', val)}
            />

            <StatSliderField
              id={`${uid}-spec`}
              label="Мастерство"
              hint={
                isRs
                  ? `Усталость ${formatRuDec(exhaustionSim.specBaseDurationSec, 1)} с, +${formatRuDec(hype3Scaling.specAmpPct, 1)}% Силы`
                  : 'В «Пути Отрешения» не требуется'
              }
              value={state.specializationStat}
              min={0}
              max={2200}
              step={10}
              onChange={(val) => updateField('specializationStat', val)}
            />

            <StatSliderField
              id={`${uid}-swift`}
              label="Сноровка"
              hint={`−${formatRuDec(state.swiftnessStat * swiftCdrFactorPct, 1)}% КД, +${formatRuDec(speedResult.swiftSpeedBonusPct, 1)}% ск.`}
              value={state.swiftnessStat}
              min={0}
              max={2200}
              step={10}
              onChange={(val) => updateField('swiftnessStat', val)}
            />
          </div>

          {/* T4 Gem Selectors */}
          <div className="space-y-2.5 border-t border-[var(--color-rule)] pt-3.5">
            <h4 className="text-sm font-semibold text-[var(--color-ink)]">Самоцветы Т4</h4>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${uid}-cd-gem`}
                  className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-2)]"
                >
                  <GameIcon iconKey={cdGemIconKey} label="Самоцвет КД" category="gems" size={20} />
                  <span>Предвечного огня (КД)</span>
                </label>
                <select
                  id={`${uid}-cd-gem`}
                  value={state.cdGemLevel}
                  onChange={(e) => updateField('cdGemLevel', Number(e.target.value) as T4GemLevel)}
                  className="tabular-nums h-11 w-full rounded-[var(--radius-sm)] border border-[var(--color-muted)] bg-[var(--color-paper)] px-2.5 text-sm text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-focus)]"
                >
                  {T4_GEM_TABLE.map((tier) => (
                    <option key={`cd-${tier.level}`} value={tier.level}>
                      Ур. {tier.level} (−{tier.cdrPct.toFixed(0)}% КД)
                    </option>
                  ))}
                </select>
                <p className="tabular-nums mt-1 text-xs text-[var(--color-muted)]">
                  Баз. сила атаки: +{formatRuDec(cdGemInfo.baseAtkPowerPct, 2)}%
                </p>
              </div>

              <div>
                <label
                  htmlFor={`${uid}-dmg-gem`}
                  className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-2)]"
                >
                  <GameIcon iconKey={dmgGemIconKey} label="Самоцвет урона" category="gems" size={20} />
                  <span>Неумолимого рока (Урон)</span>
                </label>
                <select
                  id={`${uid}-dmg-gem`}
                  value={state.dmgGemLevel}
                  onChange={(e) => updateField('dmgGemLevel', Number(e.target.value) as T4GemLevel)}
                  className="tabular-nums h-11 w-full rounded-[var(--radius-sm)] border border-[var(--color-muted)] bg-[var(--color-paper)] px-2.5 text-sm text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-focus)]"
                >
                  {T4_GEM_TABLE.map((tier) => (
                    <option key={`dmg-${tier.level}`} value={tier.level}>
                      Ур. {tier.level} (+{tier.dmgBonusPct.toFixed(0)}% урона)
                    </option>
                  ))}
                </select>
                <p className="tabular-nums mt-1 text-xs text-[var(--color-muted)]">
                  +{dmgGemInfo.dmgBonusPct.toFixed(0)}% урона, +{formatRuDec(dmgGemInfo.baseAtkPowerPct, 2)}% силы атаки
                </p>
              </div>
            </div>
          </div>

          {/* Crit Sources & Engravings */}
          <div className="space-y-3 border-t border-[var(--color-rule)] pt-3.5">
            <h4 className="text-sm font-semibold text-[var(--color-ink)]">
              Источники крита и условия боя
            </h4>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${uid}-adr-tier`}
                  className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-2)]"
                >
                  <GameIcon
                    iconKey="adrenaline"
                    label="Адреналин"
                    category="engravings"
                    size={18}
                  />
                  <span>Адреналин (+{formatRuDec(ADRENALINE_AP_AT_FULL_STACKS, 1)}% с. а.)</span>
                </label>
                <select
                  id={`${uid}-adr-tier`}
                  value={state.adrenalineRelicTier}
                  onChange={(e) =>
                    updateField('adrenalineRelicTier', Number(e.target.value) as AdrenalineRelicTier)
                  }
                  className="tabular-nums h-11 w-full rounded-[var(--radius-sm)] border border-[var(--color-muted)] bg-[var(--color-paper)] px-2.5 text-sm text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-focus)]"
                >
                  {([0, 1, 2, 3, 4] as const).map((tier) => (
                    <option key={`adr-${tier}`} value={tier}>
                      Реликт {tier}/4 (+{formatRuDec(ADRENALINE_CRIT_AT_FULL_STACKS[tier], 1)}%)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${uid}-adr-stacks`}
                  className="mb-1 flex items-center justify-between text-xs font-medium text-[var(--color-ink-2)]"
                >
                  <span>Стаки Адреналина</span>
                  <span className="font-tabular text-[var(--color-ink)]">
                    {state.adrenalineStacks} / 6
                  </span>
                </label>
                <input
                  id={`${uid}-adr-stacks`}
                  type="range"
                  min={0}
                  max={6}
                  step={1}
                  value={state.adrenalineStacks}
                  onChange={(e) => updateField('adrenalineStacks', Number(e.target.value))}
                  className="h-11 w-full cursor-pointer accent-[var(--color-accent)]"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${uid}-keen-sense`}
                  className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-2)]"
                >
                  <GameIcon
                    iconKey="keen-sense"
                    label="Отточенные рефлексы"
                    category="ark"
                    size={18}
                  />
                  <span>Отточенные рефлексы</span>
                </label>
                <select
                  id={`${uid}-keen-sense`}
                  value={state.keenSenseLevel}
                  onChange={(e) =>
                    updateField('keenSenseLevel', Number(e.target.value) as 0 | 1 | 2)
                  }
                  className="tabular-nums h-11 w-full rounded-[var(--radius-sm)] border border-[var(--color-muted)] bg-[var(--color-paper)] px-2.5 text-sm text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-focus)]"
                >
                  <option value={0}>0 ур. (+0%)</option>
                  <option value={1}>1 ур. (+4%)</option>
                  <option value={2}>2 ур. (+8%)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${uid}-gear-crit`}
                  className="mb-1 block text-xs font-medium text-[var(--color-ink-2)]"
                >
                  Браслет и кольца (крит %)
                </label>
                <input
                  id={`${uid}-gear-crit`}
                  type="number"
                  min={0}
                  max={9.9}
                  step={0.1}
                  value={state.gearExtraCritPct}
                  onChange={(e) =>
                    updateField('gearExtraCritPct', clamp(Number(e.target.value), 0, 9.9))
                  }
                  className="font-tabular h-11 w-full rounded-[var(--radius-sm)] border border-[var(--color-muted)] bg-[var(--color-paper)] px-2.5 text-sm text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-focus)]"
                />
              </div>
            </div>

            {/* Party Crit Synergy */}
            <div>
              <span className="mb-1 block text-xs font-medium text-[var(--color-ink-2)]">
                Крит-синергия группы
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Крит-синергия группы">
                {([0, 1, 2] as const).map((count) => {
                  const isActive = state.partyCritSynergies === count;
                  return (
                    <button
                      key={`syn-${count}`}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => updateField('partyCritSynergies', count)}
                      className={`tabular-nums inline-flex h-11 items-center rounded-[var(--radius-sm)] border px-3 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 ${
                        isActive
                          ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {count === 0 ? 'Без синергии' : `+${count * 10}% (${count})`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Raid Buffs & Toggles */}
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <div className="flex flex-wrap gap-1.5">
                <ToggleChip
                  label={`Становление (+${enlightenmentCritPct}%)`}
                  pressed={state.enlightenmentCritEnabled}
                  onToggle={() =>
                    updateField('enlightenmentCritEnabled', !state.enlightenmentCritEnabled)
                  }
                />
                <ToggleChip
                  label="Удар Т3 (+10%)"
                  pressed={state.evoStrikeCritPct > 0}
                  onToggle={() =>
                    updateField('evoStrikeCritPct', state.evoStrikeCritPct > 0 ? 0 : 10)
                  }
                />
                <ToggleChip
                  label="Мастер (+7%)"
                  pressed={state.masterElixirEnabled}
                  onToggle={() => updateField('masterElixirEnabled', !state.masterElixirEnabled)}
                />
                <ToggleChip
                  label="Поддержка (+9% ск.)"
                  pressed={state.hasSupportBuff}
                  onToggle={() => updateField('hasSupportBuff', !state.hasSupportBuff)}
                />
                <ToggleChip
                  label="Пир (+5% ск.)"
                  pressed={state.hasFeast}
                  onToggle={() => updateField('hasFeast', !state.hasFeast)}
                />
                <ToggleChip
                  label="Карающая (−10% ск. ат.)"
                  pressed={state.hasMassIncrease}
                  onToggle={() => updateField('hasMassIncrease', !state.hasMassIncrease)}
                />
                <ToggleChip
                  label="Руна Раш (+16%)"
                  pressed={state.rageRuneActive}
                  onToggle={() => updateField('rageRuneActive', !state.rageRuneActive)}
                />
                {isRs && (
                  <>
                    <ToggleChip
                      label={`3-я ступень (−${formatRuDec(hype3CdrPct, 2)}%)`}
                      pressed={state.inHype3}
                      onToggle={() => updateField('inHype3', !state.inHype3)}
                    />
                    <ToggleChip
                      label="Мастерство в КД Силы"
                      pressed={state.includeSpecHypeCdr}
                      onToggle={() =>
                        updateField('includeSpecHypeCdr', !state.includeSpecHypeCdr)
                      }
                    />
                  </>
                )}
              </div>
            </div>

            {/* RS Exhaustion Slider with Live Spec Formula */}
            {isRs && (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <label
                  htmlFor={`${uid}-ex-casts`}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--color-ink)]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <GameIcon iconKey="end-hype" label="Усталость" size={18} />
                    <span>Боевых искусств в Усталости (−3,5%)</span>
                  </span>
                  <span className="font-tabular text-[var(--color-accent)]">
                    {state.exhaustionMartialCasts}
                  </span>
                </label>
                <input
                  id={`${uid}-ex-casts`}
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={state.exhaustionMartialCasts}
                  onChange={(e) => updateField('exhaustionMartialCasts', Number(e.target.value))}
                  className="mt-1 h-9 w-full cursor-pointer accent-[var(--color-accent)]"
                />
                <div className="tabular-nums flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-2)]">
                  <span>
                    База {RS_EXHAUSTION_BASE_SEC} с, от Мастерства:{' '}
                    {formatRuDec(exhaustionSim.specBaseDurationSec, 2)} с
                  </span>
                  <strong className="text-[var(--color-ink)]">
                    Простой: {formatRuDec(exhaustionSim.effectiveDurationSec, 2)} с
                  </strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Live Crit, Speeds & Verified Cooldowns */}
        <div className="space-y-4 xl:col-span-7">
          {/* OUTPUT 1: Total Crit Rate */}
          <div className="anikka-panel space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display-anikka text-lg font-semibold text-[var(--color-ink)]">
                  Итоговый шанс крита
                </h3>
                <p className="mt-0.5 text-xs text-[var(--color-ink-2)]">
                  Ориентиры «Моргенштерна» (65%+) и «Тупого шипа» (80%+)
                </p>
              </div>

              <div className="text-right">
                <div className="font-tabular text-2xl font-semibold text-[var(--color-ink)] sm:text-3xl">
                  {formatRuDec(critResult.rawTotalPct, 1)}%
                </div>
                <div className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink)]">
                  {critResult.status === 'optimal' || critResult.status === 'blunt-thorn' ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  ) : critResult.status === 'low' || critResult.status === 'overcap' ? (
                    <AlertTriangle
                      className="h-4 w-4 shrink-0 text-[var(--status-warning)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="h-4 w-4 shrink-0 text-[var(--status-info)]"
                      aria-hidden="true"
                    />
                  )}
                  <span>{critResult.statusLabel}</span>
                </div>
              </div>
            </div>

            <div>
              <div
                className="relative flex h-3 w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
                role="img"
                aria-label={`Суммарный шанс крита ${formatRuDec(critResult.rawTotalPct, 1)}%`}
              >
                {critResult.segments.map((seg) => (
                  <div
                    key={seg.id}
                    title={`${seg.label}: +${formatRuDec(seg.valuePct, 1)}%`}
                    className="h-full shrink-0"
                    style={{
                      flexBasis: `${(seg.valuePct / critScaleBase) * 100}%`,
                      backgroundColor: seg.colorVar,
                    }}
                  />
                ))}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-[var(--color-ink)] opacity-45"
                  style={{ left: `${(65 / critScaleBase) * 100}%` }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-[var(--color-seal)]"
                  style={{ left: `${(80 / critScaleBase) * 100}%` }}
                />
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-xs text-[var(--color-muted)]">
                <span className="font-tabular">0%</span>
                <span className="tabular-nums">Моргенштерн 65%</span>
                <span className="tabular-nums">Тупой шип 80%</span>
                <span className="font-tabular">100%</span>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-x-5 gap-y-1.5 border-y border-[var(--border-subtle)] py-2.5 sm:grid-cols-2">
              {critResult.segments.map((seg) => (
                <div key={`leg-${seg.id}`} className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <dt className="flex items-center gap-2 text-[var(--color-ink-2)]">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: seg.colorVar }}
                    />
                    <span>{seg.label}</span>
                  </dt>
                  <dd className="font-tabular shrink-0 font-semibold text-[var(--color-ink)]">
                    +{formatRuDec(seg.valuePct, 1)}%
                  </dd>
                </div>
              ))}
            </dl>

            <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
              {critResult.guidance}
            </p>
          </div>

          {/* OUTPUT 2: Speeds & Core Breakpoints */}
          <div className="anikka-panel space-y-3.5 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
              <h3 className="font-display-anikka text-lg font-semibold text-[var(--color-ink)]">
                Скорости и пороги ({build.core})
              </h3>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <SpeedBar
                label="Скорость передвижения"
                rawPct={speedResult.rawMoveSpeedPct}
                cappedPct={speedResult.cappedMoveSpeedPct}
                subtext={`Неутомимый натиск (Реликт): ${speedResult.raidCaptainEfficiencyPct.toFixed(0)}% (+${formatRuDec(speedResult.raidCaptainEstimatedDmgPct, 1)}%)`}
              />
              <SpeedBar
                label="Скорость атаки"
                rawPct={speedResult.rawAtkSpeedPct}
                cappedPct={speedResult.cappedAtkSpeedPct}
                subtext={
                  speedResult.asGapToCapPct > 0
                    ? `До максимума 140% не хватает ${formatRuDec(speedResult.asGapToCapPct, 1)}%`
                    : 'Максимум 140% скорости атаки достигнут'
                }
              />
            </div>

            <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
              <div className="space-y-0.5 text-xs sm:text-sm">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                  {speedResult.msGapToCapPct === 0 ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="h-4 w-4 shrink-0 text-[var(--status-warning)]"
                      aria-hidden="true"
                    />
                  )}
                  <span>Максимум бега (140%)</span>
                </div>
                <p className="text-[var(--color-ink-2)]">
                  Нужно{' '}
                  <strong className="font-tabular text-[var(--color-ink)]">
                    {formatRuInt(speedResult.swiftnessNeededForMsCap)}
                  </strong>{' '}
                  Сноровки с текущими усилениями.
                </p>
              </div>

              <div className="space-y-0.5 text-xs sm:text-sm">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                  {speedResult.supersonicBothCapped ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="h-4 w-4 shrink-0 text-[var(--status-info)]"
                      aria-hidden="true"
                    />
                  )}
                  <span>Ураганная скорость (Т4)</span>
                </div>
                <p className="text-[var(--color-ink-2)]">{speedResult.supersonicSummary}</p>
              </div>
            </div>

            {isRs ? (
              <div className="space-y-2.5 border-t border-[var(--color-rule)] pt-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)]">
                      {rsSwiftBreakpoint.status === 'optimal' ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[var(--status-success)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="h-4 w-4 shrink-0 text-[var(--status-warning)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        Сноровка под КД ур. {rsSwiftBreakpoint.cdGemLevel}:{' '}
                        {rsSwiftBreakpoint.statusLabel}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {rsSwiftBreakpoint.advice}
                    </p>
                  </div>
                  <span className="tabular-nums shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-seal)]">
                    Цель: {rsSwiftBreakpoint.recommendedSwiftMin}–
                    {rsSwiftBreakpoint.recommendedSwiftMax}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[var(--color-seal)] bg-[var(--color-paper)] py-2 pr-3 pl-3 text-xs text-[var(--color-ink-2)]">
                  <div>
                    <strong className="font-semibold text-[var(--color-ink)]">Экспансия Т1: </strong>
                    <span className="tabular-nums">{rsSwiftBreakpoint.evoT1SplitLabel}</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[var(--color-ink)]">
                    <GameIcon iconKey="hype-3" label="3-я ступень Силы" size={16} />
                    <span className="tabular-nums">
                      Бюджет {RS_HYPE3_MAX_SEC} с, откат −{formatRuDec(hype3CdrPct, 2)}%
                    </span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2 border-t border-[var(--color-rule)] pt-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)]">
                      {saSwiftOptimal ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[var(--status-success)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="h-4 w-4 shrink-0 text-[var(--status-warning)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>Порог Сноровки (ядра {build.core})</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {getSaCoreSwiftAdvice(build.core)}
                    </p>
                  </div>
                  <span className="tabular-nums inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent)]">
                    <GameIcon iconKey="supreme-godfist" label="Шэнь" size={16} />
                    <span>Шэнь {SA_SHEN_BASE_GAIN_PCT}%</span>
                  </span>
                </div>

                <div className="border-l-2 border-[var(--color-accent)] bg-[var(--color-paper)] py-2 pr-3 pl-3 text-xs text-[var(--color-ink-2)]">
                  Удары Отрешения дают{' '}
                  <strong className="font-tabular text-[var(--color-ink)]">
                    −{SA_SHEN_DR_PCT}%
                  </strong>{' '}
                  входящего урона и срезают −3,0 с боевых искусств; руна «Эйге» на шэнь не влияет.
                </div>
              </div>
            )}
          </div>

          {/* OUTPUT 3: Verified Cooldowns Matrix */}
          <CooldownsPanel
            trackedSkills={specProfile.calculatorDefaults.trackedSkills}
            buildGems={build.gems}
            spec={build.spec}
            core={build.core}
            swiftness={state.swiftnessStat}
            swiftnessCdrFactorPct={swiftCdrFactorPct}
            specializationStat={state.specializationStat}
            includeSpecHypeCdr={state.includeSpecHypeCdr}
            cdGemLevel={state.cdGemLevel}
            inHype3={state.inHype3}
            hype3CdrPct={hype3CdrPct}
          />
        </div>
      </div>
    </section>
  );
}

interface StatSliderFieldProps {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (nextValue: number) => void;
}

function StatSliderField({
  id,
  label,
  hint,
  value,
  min,
  max,
  step,
  onChange,
}: StatSliderFieldProps) {
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <label htmlFor={id} className="text-sm font-medium text-[var(--color-ink)]">
          {label}
        </label>
        <span className="tabular-nums text-xs text-[var(--color-muted)]">{hint}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="range"
          aria-label={`${label} (ползунок)`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value), min, max))}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-[var(--color-accent)]"
        />
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value), min, max))}
          className="font-tabular h-11 w-[82px] shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-muted)] bg-[var(--color-paper)] px-2 text-right text-sm text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-focus)]"
        />
      </div>
    </div>
  );
}

interface ToggleChipProps {
  label: string;
  pressed: boolean;
  onToggle: () => void;
}

function ToggleChip({ label, pressed, onToggle }: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={`inline-flex h-11 items-center rounded-[var(--radius-sm)] border px-2.5 text-xs leading-7 font-medium whitespace-nowrap transition-colors duration-200 active:translate-y-px ${
        pressed
          ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-muted)] hover:border-[var(--border-strong)] hover:text-[var(--color-ink)]'
      }`}
    >
      <span>{label}</span>
    </button>
  );
}

interface SpeedBarProps {
  label: string;
  rawPct: number;
  cappedPct: number;
  subtext: string;
}

function SpeedBar({ label, rawPct, cappedPct, subtext }: SpeedBarProps) {
  const isCapped = rawPct >= COMBAT_SPEED_CAP_PCT;
  const fillRatio = clamp((cappedPct - 100) / 40, 0, 1);

  return (
    <div className="space-y-1.5 border-b border-[var(--border-subtle)] pb-2.5 sm:border-b-0 sm:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-[var(--color-ink)]">{label}</span>
        <span className="font-tabular text-base font-semibold text-[var(--color-ink)]">
          {formatRuDec(cappedPct, 1)}%
          {rawPct > COMBAT_SPEED_CAP_PCT && (
            <span className="ml-1 text-xs font-normal text-[var(--color-muted)]">
              ({formatRuDec(rawPct, 1)}%)
            </span>
          )}
        </span>
      </div>

      <div className="relative h-2 w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]">
        <div
          className="h-full w-full origin-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            transform: `scaleX(${fillRatio})`,
            backgroundColor: isCapped ? 'var(--status-success)' : 'var(--color-accent)',
          }}
        />
      </div>

      <p className="text-xs text-[var(--color-ink-2)]">{subtext}</p>
    </div>
  );
}
