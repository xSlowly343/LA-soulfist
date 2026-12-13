import type { CoreId, SpecId } from '@/types/soulfist';

/* ============================================================================
 * Математическое ядро Ки-мастера (версия декабрь 2026)
 * Все формулы сверены по патчам реворка и таблице откатов Т4.
 * ============================================================================ */

export const DEFAULT_CRIT_STAT_PCT_PER_POINT = 0.03578;
export const DEFAULT_SWIFT_CDR_PCT_PER_POINT = 0.021473;
export const DEFAULT_SWIFT_SPEED_PCT_PER_POINT = 0.01717;

export const RS_SPEC_EXHAUSTION_REDUCTION_PCT_PER_POINT = 0.042857;
export const RS_SPEC_HYPE_AMP_PCT_PER_POINT = 0.0212;

export const COMBAT_SPEED_CAP_PCT = 140;
export const RAID_CAPTAIN_MAX_BONUS_SPEED_PCT = 40;
export const RAID_CAPTAIN_RELIC_MULTIPLIER = 0.48;
export const BLUNT_THORN_THRESHOLD_PCT = 80;
export const KBW_MIN_CRIT_PCT = 65;
export const KBW_OPTIMAL_MIN_CRIT_PCT = 75;

export const RS_HYPE3_MAX_SEC = 200;
export const RS_HYPE3_DMG_BASE_PCT = 50;
export const RS_HYPE3_DMG_BONUS_PCT = RS_HYPE3_DMG_BASE_PCT;
export const RS_HYPE3_T3_EXTRA_DMG_PCT = 24;
export const RS_HYPE3_T1_FORCE_DMG_PCT = 15;
export const RS_HYPE3_T4_AMP_PCT = 33;
export const RS_HYPE3_CDR_BASE_PCT = 25;
export const RS_HYPE3_CDR_T4_PCT = 33.25;
export const RS_HYPE3_CDR_PCT = RS_HYPE3_CDR_T4_PCT;
export const RS_HYPE3_ATK_SPEED_BASE_PCT = 15;
export const RS_HYPE3_ATK_SPEED_T4_PCT = 19.95;
export const RS_HYPE3_ATK_SPEED_PCT = RS_HYPE3_ATK_SPEED_T4_PCT;
export const RS_FORCE_SKILL_COST_SEC = 20;
export const RS_333_BULLET_REFUND_SEC = 3;
export const RS_EXHAUSTION_BASE_SEC = 50;
export const RS_EXHAUSTION_MARTIAL_REDUCTION_PCT = 3.5;
export const RS_EXHAUSTION_CD_SPEED_MULT = 0.5;
export const RS_KI_POOL_MAX = 1000;
export const RS_ENLIGHTENMENT_T2_CRIT_PCT = 10;

export const SA_SHEN_MAX = 30000;
export const SA_SHEN_TIER_STEP = 10000;
export const SA_SHEN_BASE_GAIN_PCT = 450;
export const SA_SHEN_PRIMORDIAL_MAX_BONUS_PCT = 5;
export const SA_SHEN_DR_PCT = 50;
export const SA_MARTIAL_DMG_BONUS_MAX_PCT = 50;
export const SA_ENLIGHTENMENT_T2_CRIT_PCT = 15;
export const SA_Z_MARTIAL_CD_REDUCTION_SEC = 3.0;
export const SA_Z_TSKILL_CD_REDUCTION_SEC = 4.0;
export const SA_111_SHEN_REFUND = 7500;
export const SA_AWAKENING_SHEN_GAIN = 5000;

export const LEAP_RELEASE_POTENTIAL_CDR_PER_RANK_PCT = 2;
export const LEAP_RELEASE_POTENTIAL_MAX_RANK = 5;

export type T4GemLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface T4GemTier {
  level: T4GemLevel;
  /** Самоцвет неумолимого рока (урон %) */
  dmgBonusPct: number;
  /** Самоцвет предвечного огня (снижение перезарядки %) */
  cdrPct: number;
  /** Базовая сила атаки % за 1 самоцвет */
  baseAtkPowerPct: number;
}

export const T4_GEM_TABLE: readonly T4GemTier[] = [
  { level: 1, dmgBonusPct: 8.0, cdrPct: 6.0, baseAtkPowerPct: 0.0 },
  { level: 2, dmgBonusPct: 12.0, cdrPct: 8.0, baseAtkPowerPct: 0.05 },
  { level: 3, dmgBonusPct: 16.0, cdrPct: 10.0, baseAtkPowerPct: 0.1 },
  { level: 4, dmgBonusPct: 20.0, cdrPct: 12.0, baseAtkPowerPct: 0.2 },
  { level: 5, dmgBonusPct: 24.0, cdrPct: 14.0, baseAtkPowerPct: 0.3 },
  { level: 6, dmgBonusPct: 28.0, cdrPct: 16.0, baseAtkPowerPct: 0.45 },
  { level: 7, dmgBonusPct: 32.0, cdrPct: 18.0, baseAtkPowerPct: 0.6 },
  { level: 8, dmgBonusPct: 36.0, cdrPct: 20.0, baseAtkPowerPct: 0.8 },
  { level: 9, dmgBonusPct: 40.0, cdrPct: 22.0, baseAtkPowerPct: 1.0 },
  { level: 10, dmgBonusPct: 44.0, cdrPct: 24.0, baseAtkPowerPct: 1.2 },
] as const;

export type AdrenalineRelicTier = 0 | 1 | 2 | 3 | 4;

/** Шанс крита «Адреналина» на 6 стаках по уровню реликтовых книг (0/4..4/4) */
export const ADRENALINE_CRIT_AT_FULL_STACKS: Record<AdrenalineRelicTier, number> = {
  0: 14.0,
  1: 15.5,
  2: 17.0,
  3: 18.5,
  4: 20.0,
};

/** Бонус силы атаки «Адреналина» на 6 стаках (0,9% × 6 = 5,4%) */
export const ADRENALINE_AP_AT_FULL_STACKS = 5.4;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function formatRuInt(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

export function formatRuDec(value: number, digits = 1): string {
  return value.toFixed(digits).replace('.', ',');
}

export function getT4GemTier(level: number): T4GemTier {
  const clamped = Math.round(clamp(level, 1, 10)) as T4GemLevel;
  return T4_GEM_TABLE[clamped - 1];
}

export function getT4GemIconKey(type: 'damage' | 'cooldown', level: number): string {
  const clampedIconTier = Math.round(clamp(level, 7, 10));
  return type === 'cooldown' ? `t4-cd-${clampedIconTier}` : `t4-dmg-${clampedIconTier}`;
}

export function normalizeStatPctFactor(
  factor: number | undefined,
  fallbackPctPerPoint: number,
): number {
  if (!factor || !Number.isFinite(factor) || factor <= 0) {
    return fallbackPctPerPoint;
  }
  return factor < 0.005 ? factor * 100 : factor;
}

export function normalizeToFraction(value: number | undefined, fallbackFraction: number): number {
  if (value === undefined || !Number.isFinite(value) || value < 0) {
    return fallbackFraction;
  }
  const frac = value > 1 ? value / 100 : value;
  return clamp(frac, 0, 0.95);
}

/* ============================================================================
 * 1. Шанс критического удара, «Моргенштерн» и «Тупой шип»
 * ============================================================================ */

export interface CritCalculationInput {
  critStat: number;
  critStatFactorPct?: number;
  adrenalineStacks: number;
  adrenalineRelicTier: AdrenalineRelicTier;
  keenSenseLevel: 0 | 1 | 2;
  evoStrikeCritPct: number;
  enlightenmentCritEnabled: boolean;
  enlightenmentCritPct?: number;
  masterElixirEnabled: boolean;
  gearExtraCritPct: number;
  partyCritSynergies: 0 | 1 | 2;
}

export interface CritBreakdownSegment {
  id: string;
  label: string;
  valuePct: number;
  colorVar: string;
}

export type CritEfficiencyStatus =
  | 'low'
  | 'viable'
  | 'optimal'
  | 'blunt-thorn'
  | 'overcap';

export interface CritCalculationResult {
  segments: CritBreakdownSegment[];
  rawTotalPct: number;
  effectiveCritPct: number;
  overcapPct: number;
  bluntThornExcessPct: number;
  adrenalineApPct: number;
  status: CritEfficiencyStatus;
  statusLabel: string;
  guidance: string;
}

export function calculateCritBreakdown(input: CritCalculationInput): CritCalculationResult {
  const critFactor = normalizeStatPctFactor(
    input.critStatFactorPct,
    DEFAULT_CRIT_STAT_PCT_PER_POINT,
  );
  const safeCritStat = clamp(input.critStat, 0, 2500);
  const safeStacks = clamp(Math.round(input.adrenalineStacks), 0, 6);
  const fullAdrCrit = ADRENALINE_CRIT_AT_FULL_STACKS[input.adrenalineRelicTier];

  const statCritPct = safeCritStat * critFactor;
  const adrenalineCritPct = (safeStacks / 6) * fullAdrCrit;
  const adrenalineApPct = (safeStacks / 6) * ADRENALINE_AP_AT_FULL_STACKS;
  const keenSenseCritPct = input.keenSenseLevel * 4.0;
  const strikeCritPct = clamp(input.evoStrikeCritPct, 0, 20);
  const enlightenmentCritPct = input.enlightenmentCritEnabled
    ? clamp(input.enlightenmentCritPct ?? RS_ENLIGHTENMENT_T2_CRIT_PCT, 0, 20)
    : 0;
  const elixirCritPct = input.masterElixirEnabled ? 7.0 : 0;
  const gearCritPct = clamp(input.gearExtraCritPct, 0, 12);
  const partyCritPct = input.partyCritSynergies * 10.0;

  const segments: CritBreakdownSegment[] = [
    {
      id: 'stat',
      label: 'Смертоносность',
      valuePct: statCritPct,
      colorVar: 'var(--color-accent)',
    },
    {
      id: 'adrenaline',
      label: 'Адреналин',
      valuePct: adrenalineCritPct,
      colorVar: 'var(--color-seal)',
    },
    {
      id: 'ark',
      label: 'Экспансия и Становление',
      valuePct: keenSenseCritPct + strikeCritPct + enlightenmentCritPct,
      colorVar: 'var(--ark-enlightenment)',
    },
    {
      id: 'gear',
      label: 'Эликсир, браслет и кольца',
      valuePct: elixirCritPct + gearCritPct,
      colorVar: 'var(--ark-evolution)',
    },
    {
      id: 'party',
      label: 'Синергия группы',
      valuePct: partyCritPct,
      colorVar: 'var(--status-info)',
    },
  ].filter((seg) => seg.valuePct > 0.001);

  const rawTotalPct =
    statCritPct +
    adrenalineCritPct +
    keenSenseCritPct +
    strikeCritPct +
    enlightenmentCritPct +
    elixirCritPct +
    gearCritPct +
    partyCritPct;

  const effectiveCritPct = Math.min(100, rawTotalPct);
  const overcapPct = Math.max(0, rawTotalPct - 100);
  const bluntThornExcessPct = Math.max(0, rawTotalPct - BLUNT_THORN_THRESHOLD_PCT);

  let status: CritEfficiencyStatus;
  let statusLabel: string;
  let guidance: string;

  if (rawTotalPct > 100) {
    status = 'overcap';
    statusLabel = 'Перебор крита';
    guidance = `Избыток +${formatRuDec(overcapPct, 1)}% сверх 100%: перенесите часть Смертоносности в профильную характеристику или снимите лишний уровень «Отточенных рефлексов».`;
  } else if (rawTotalPct > BLUNT_THORN_THRESHOLD_PCT) {
    status = 'blunt-thorn';
    statusLabel = 'Зона «Тупого шипа»';
    guidance = `+${formatRuDec(bluntThornExcessPct, 1)}% сверх 80% переходит в урон через узел «Тупой шип»; «Моргенштерн» работает на полной отдаче.`;
  } else if (rawTotalPct >= KBW_OPTIMAL_MIN_CRIT_PCT) {
    status = 'optimal';
    statusLabel = 'Оптимум «Моргенштерна»';
    guidance =
      'Рабочий диапазон 75–80% без избытка. Подходят «Непоколебимый боец» для «Воплощения Силы» и «Ураганная скорость» для «Пути Отрешения».';
  } else if (rawTotalPct >= KBW_MIN_CRIT_PCT) {
    status = 'viable';
    statusLabel = 'Рабочий порог';
    guidance =
      'Порог «Моргенштерна» (65%) пройден; для ровного урона желательно добрать до 75% и выше синергией или кольцами.';
  } else {
    status = 'low';
    statusLabel = 'Низкий шанс крита';
    guidance =
      'Ниже 65% «Моргенштерн» теряет эффективность. Проверьте стаки Адреналина, Становление Т2 и синергию группы.';
  }

  return {
    segments,
    rawTotalPct,
    effectiveCritPct,
    overcapPct,
    bluntThornExcessPct,
    adrenalineApPct,
    status,
    statusLabel,
    guidance,
  };
}

/* ============================================================================
 * 2. Точный мультипликативный расчёт перезарядки умений Т4
 * ============================================================================ */

export type SkillCooldownRole = 'force' | 'martial' | 'tskill' | 'awakening' | 'hyper';

export interface SkillCooldownInput {
  skillId: string;
  baseCooldownSec: number;
  tripodCdDeltaSec?: number;
  skillRole?: SkillCooldownRole;
  /** Явный флаг наличия самоцвета предвечного огня на умении */
  usesCdGem?: boolean;
  swiftness: number;
  swiftnessCdrFactorPct?: number;
  specializationStat?: number;
  /** Учитывать ли масштабирование от Мастерства в КД 3-й ступени Силы */
  includeSpecHypeCdr?: boolean;
  cdGemLevel: number;
  spec: SpecId;
  core: CoreId;
  inHype3: boolean;
  hype3CdrPct?: number;
  leapPotentialLevel?: number;
  usesQuickRecharge?: boolean;
}

export interface SkillCooldownResult {
  rawBaseCooldownSec: number;
  baseCooldownSec: number;
  tripodCdDeltaSec: number;
  skillRole: SkillCooldownRole;
  usesCdGem: boolean;
  swiftCdrPct: number;
  gemCdrPct: number;
  leapCdrPct: number;
  hypeCdrPct: number;
  /** Откат вне 3-й ступени Силы (или базовый откат «Пути Отрешения» до ударов Отрешения и ядер) */
  outsideHypeCdSec: number;
  /** Откат в 3-й ступени Силы (для «Воплощения Силы») или базовый откат (для «Пути Отрешения») */
  effectiveCdSec: number;
  /** Откат в Усталости и Обычном состоянии «Воплощения Силы» (−50% от «Безграничной силы», кроме Архиумений) */
  exhaustionCdSec: number | null;
  /** Реальный откат в цикле с учётом ядер Созвездий А.Р.К., Становления Т2 и Прогресса Т2 */
  coreAdjustedCdSec: number;
  coreModifierNote?: string;
  quickRechargeNote?: string;
  totalMultiplicativeCdrPct: number;
}

const FORCE_SKILL_IDS = new Set([
  'heavenly-spiral-palm',
  'celestial-spiral-palm',
  'energy-blast',
  'tempest-blast',
  'force-orb',
  'energy-bullet',
]);

const RS_222_BEAM_SKILLS = new Set([
  'energy-blast',
  'heavenly-spiral-palm',
  'celestial-spiral-palm',
  'tempest-blast',
]);

const T_SKILL_IDS = new Set(['sky-slash', 'rule-the-world']);

const AWAKENING_SKILL_IDS = new Set(['world-decimation', 'decimation-ray', 'spirit-bomb']);

const HYPER_AWAKENING_SKILL_IDS = new Set(['falling-sun', 'supernova-purgation-ray']);

const NEVER_CD_GEM_SKILLS = new Set([
  'flash-step',
  'sky-slash',
  'rule-the-world',
  'world-decimation',
  'decimation-ray',
  'spirit-bomb',
  'falling-sun',
  'supernova-purgation-ray',
]);

const RS_111_AWAKENING_SKILLS = new Set([
  'world-decimation',
  'falling-sun',
  'spirit-bomb',
]);

export function inferSkillCooldownRole(skillId: string): SkillCooldownRole {
  if (HYPER_AWAKENING_SKILL_IDS.has(skillId)) return 'hyper';
  if (AWAKENING_SKILL_IDS.has(skillId)) return 'awakening';
  if (T_SKILL_IDS.has(skillId)) return 'tskill';
  if (FORCE_SKILL_IDS.has(skillId)) return 'force';
  return 'martial';
}

export function isAwakeningSkillId(skillId: string): boolean {
  return AWAKENING_SKILL_IDS.has(skillId) || HYPER_AWAKENING_SKILL_IDS.has(skillId);
}

export function isHyperSkillId(skillId: string): boolean {
  return T_SKILL_IDS.has(skillId);
}

export function isHyperAwakeningSkillId(skillId: string): boolean {
  return HYPER_AWAKENING_SKILL_IDS.has(skillId);
}

export function inferUsesCdGem(
  skillId: string,
  role: SkillCooldownRole,
  spec: SpecId,
  core: CoreId,
): boolean {
  if (
    role === 'tskill' ||
    role === 'awakening' ||
    role === 'hyper' ||
    NEVER_CD_GEM_SKILLS.has(skillId)
  ) {
    return false;
  }
  if (spec === 'rs') {
    if (skillId === 'skysplitting-fist') return core === '222';
    if (skillId === 'bolting-crash' || skillId === 'lightning-palm' || skillId === 'yin-yang-palm') {
      return false;
    }
    return true;
  }
  // Путь Отрешения: «Нокаутирующий прием» берёт самоцвет КД в 222/333, «Дыхание смерти» без КД-камня
  if (skillId === 'lightning-palm') return false;
  if (skillId === 'bolting-crash') return core !== '111';
  return true;
}

export interface RsHype3ScalingResult {
  specAmpPct: number;
  baseDmgPct: number;
  t3ExtraDmgPct: number;
  t4AmpPct: number;
  atkSpeedT4Pct: number;
  cdrT4Pct: number;
  cdrWithSpecPct: number;
}

export function calculateRsHype3Metrics(specializationStat = 1850): RsHype3ScalingResult {
  const safeSpec = clamp(specializationStat, 0, 2200);
  const specAmpPct = safeSpec * RS_SPEC_HYPE_AMP_PCT_PER_POINT;
  const cdrT4Pct = RS_HYPE3_CDR_BASE_PCT * (1 + RS_HYPE3_T4_AMP_PCT / 100);
  const cdrWithSpecPct = clamp(
    RS_HYPE3_CDR_BASE_PCT * (1 + RS_HYPE3_T4_AMP_PCT / 100 + specAmpPct / 100),
    cdrT4Pct,
    55,
  );
  const atkSpeedT4Pct = RS_HYPE3_ATK_SPEED_BASE_PCT * (1 + RS_HYPE3_T4_AMP_PCT / 100);

  return {
    specAmpPct,
    baseDmgPct: RS_HYPE3_DMG_BASE_PCT,
    t3ExtraDmgPct: RS_HYPE3_T3_EXTRA_DMG_PCT,
    t4AmpPct: RS_HYPE3_T4_AMP_PCT,
    atkSpeedT4Pct,
    cdrT4Pct,
    cdrWithSpecPct,
  };
}

export function calculateSkillCooldown(input: SkillCooldownInput): SkillCooldownResult {
  const skillRole = input.skillRole ?? inferSkillCooldownRole(input.skillId);
  const rawBaseCooldownSec = Math.max(0.5, input.baseCooldownSec);
  const tripodCdDeltaSec = input.tripodCdDeltaSec ?? 0;
  const baseCooldownSec = Math.max(0.5, rawBaseCooldownSec + tripodCdDeltaSec);

  const safeSwift = clamp(input.swiftness, 0, 2500);
  const swiftFactor = normalizeStatPctFactor(
    input.swiftnessCdrFactorPct,
    DEFAULT_SWIFT_CDR_PCT_PER_POINT,
  );
  // Архипробуждения игнорируют Сноровку, самоцветы и Ступень Силы
  const swiftApplies = skillRole !== 'hyper';
  const swiftCdrFrac = swiftApplies ? clamp((safeSwift * swiftFactor) / 100, 0, 0.6) : 0;

  const explicitOrInferredGem =
    input.usesCdGem !== undefined
      ? input.usesCdGem && !NEVER_CD_GEM_SKILLS.has(input.skillId) && skillRole !== 'tskill' && skillRole !== 'awakening' && skillRole !== 'hyper'
      : inferUsesCdGem(input.skillId, skillRole, input.spec, input.core);

  const gemTier = getT4GemTier(input.cdGemLevel);
  const gemCdrFrac = explicitOrInferredGem ? gemTier.cdrPct / 100 : 0;

  // Узел Прогресса Т1 «Раскрытие потенциала» (5/5 = −10% перезарядки Архиумения)
  const leapRank = clamp(
    Math.round(input.leapPotentialLevel ?? LEAP_RELEASE_POTENTIAL_MAX_RANK),
    0,
    LEAP_RELEASE_POTENTIAL_MAX_RANK,
  );
  const leapCdrFrac =
    skillRole === 'tskill' ? (leapRank * LEAP_RELEASE_POTENTIAL_CDR_PER_RANK_PCT) / 100 : 0;

  // 3-я ступень Силы: 25% база × 1,33 (Т4 «Безграничная сила» 3/3) = 33,25%
  const hypeApplies =
    input.spec === 'rs' &&
    input.inHype3 &&
    skillRole !== 'awakening' &&
    skillRole !== 'hyper';

  let resolvedHypeCdrPct = 0;
  if (hypeApplies) {
    if (input.includeSpecHypeCdr && typeof input.specializationStat === 'number') {
      resolvedHypeCdrPct = calculateRsHype3Metrics(input.specializationStat).cdrWithSpecPct;
    } else if (input.hype3CdrPct !== undefined && input.hype3CdrPct > 0) {
      resolvedHypeCdrPct = input.hype3CdrPct > 1 ? input.hype3CdrPct : input.hype3CdrPct * 100;
    } else {
      resolvedHypeCdrPct = RS_HYPE3_CDR_T4_PCT;
    }
  }
  const hype3Frac = hypeApplies ? normalizeToFraction(resolvedHypeCdrPct, RS_HYPE3_CDR_T4_PCT / 100) : 0;

  const outsideHypeCdSec =
    baseCooldownSec * (1 - leapCdrFrac) * (1 - swiftCdrFrac) * (1 - gemCdrFrac);
  const effectiveCdSec = outsideHypeCdSec * (1 - hype3Frac);

  // В Усталости и вне Силы узел Т4 «Безграничная сила» режет оставшийся КД на 50% (кроме Архиумений и Пробуждений)
  const exhaustionCdSec =
    input.spec === 'rs' && (skillRole === 'force' || skillRole === 'martial')
      ? outsideHypeCdSec * RS_EXHAUSTION_CD_SPEED_MULT
      : null;

  let coreAdjustedCdSec = effectiveCdSec;
  let coreModifierNote: string | undefined;

  if (input.spec === 'rs') {
    if (input.core === '111' && RS_111_AWAKENING_SKILLS.has(input.skillId)) {
      // Ядро 111: −20% (Солнце 14 оч.) и −10% (Звезда 17 оч.), мультипликативно −28%
      coreAdjustedCdSec = effectiveCdSec * 0.8 * 0.9;
      coreModifierNote =
        skillRole === 'hyper'
          ? 'Ядро 111: −20% (Солнце) и −10% (Звезда), Сноровка на Архипробуждение не действует'
          : 'Ядро 111: −20% (Солнце) и −10% (Звезда) мультипликативно (−28%)';
    } else if (input.core === '222' && RS_222_BEAM_SKILLS.has(input.skillId)) {
      coreAdjustedCdSec = Math.max(2.0, effectiveCdSec - 2.0);
      coreModifierNote = 'Ядро 222: −0,5 с за каждое боевое искусство (~4 применения = −2,0 с)';
    } else if (input.core === '333' && input.skillId === 'force-orb') {
      coreAdjustedCdSec = Math.max(1.5, effectiveCdSec - 3.0);
      coreModifierNote = 'Ядро 333: −1,5 с за срабатывание «Предназначения» (2–3 раза = −3,0…−4,5 с)';
    } else if (input.core === '333' && input.skillId === 'flash-step') {
      coreAdjustedCdSec = Math.max(2.0, effectiveCdSec - 1.6);
      coreModifierNote = 'Ядро 333: −0,4 с за попадание «Тройной вспышкой» (~4 попадания = −1,6 с)';
    } else if (skillRole === 'tskill' && leapRank > 0) {
      coreModifierNote = `Прогресс Т1 «Раскрытие потенциала» (−${leapRank * LEAP_RELEASE_POTENTIAL_CDR_PER_RANK_PCT}%), без самоцвета КД`;
    } else if (skillRole === 'hyper') {
      coreModifierNote = 'Архипробуждение: Сноровка, самоцветы и 3-я ступень Силы не действуют';
    } else if (skillRole === 'awakening') {
      coreModifierNote = 'Пробуждение: действует только Сноровка (без самоцвета и 3-й ступени Силы)';
    } else if (!explicitOrInferredGem && input.skillId === 'flash-step') {
      coreModifierNote = 'Без самоцвета КД; в Усталости откат режется вдвое «Безграничной силой»';
    } else if (!explicitOrInferredGem && skillRole === 'martial') {
      coreModifierNote = 'Без самоцвета КД; в Усталости откат режется вдвое «Безграничной силой»';
    }
  } else {
    // Путь Отрешения (spec === 'eo')
    if (skillRole === 'tskill') {
      // «Властная поступь»: −10% от «Раскрытия потенциала» + −4,0 с за каждый удар Отрешения (3 удара = −12,0 с)
      coreAdjustedCdSec = Math.max(8.0, effectiveCdSec - SA_Z_TSKILL_CD_REDUCTION_SEC * 3);
      coreModifierNote =
        'Прогресс Т1 «Раскрытие потенциала» (−10%) и «Поступь пустоты» (−4,0 с × 3 удара Отрешения = −12,0 с)';
    } else if (skillRole === 'hyper') {
      coreModifierNote = 'Архипробуждение: Сноровка и самоцветы не действуют';
    } else if (skillRole === 'awakening') {
      coreModifierNote = 'Пробуждение: действует только Сноровка; даёт +5 000 энергии шэнь';
    } else if (input.core === '333' && input.skillId === 'yin-yang-palm') {
      // SA 333: Становление Т2 (−3,0 с) + Солнце 14 оч. (−50% от оставшегося КД)
      coreAdjustedCdSec = Math.max(1.0, (effectiveCdSec - SA_Z_MARTIAL_CD_REDUCTION_SEC) * 0.5);
      coreModifierNote =
        'Становление Т2 (−3,0 с) и ядро 333 (−50% остатка) от удара Отрешения';
    } else if (input.core === '222') {
      // SA 222: 4 прочих боевых искусства (−5% каждое) + 3 удара Отрешения (−3,0 с каждый)
      coreAdjustedCdSec = Math.max(
        0,
        effectiveCdSec * Math.pow(0.95, 4) - SA_Z_MARTIAL_CD_REDUCTION_SEC * 3,
      );
      coreModifierNote =
        'Ядро 222 (−5% × 4 умения) и Становление Т2 (−3,0 с × 3 удара Отрешения)';
    } else if (input.core === '111' && input.skillId === 'flash-step') {
      // SA 111: −20% от Солнца 17 оч. + −3,0 с от удара Отрешения
      coreAdjustedCdSec = Math.max(0, effectiveCdSec * 0.8 - SA_Z_MARTIAL_CD_REDUCTION_SEC);
      coreModifierNote =
        'Без самоцвета КД; ядро 111 (−20%) и Становление Т2 (−3,0 с за удар Отрешения)';
    } else {
      // SA 111 / 333 прочие боевые искусства: −3,0 с за каждый удар Отрешения (показано за 1 удар)
      coreAdjustedCdSec = Math.max(0, effectiveCdSec - SA_Z_MARTIAL_CD_REDUCTION_SEC);
      coreModifierNote = explicitOrInferredGem
        ? 'Становление Т2 «Мастерство Отрешения»: −3,0 с за каждый удар Отрешения'
        : 'Без самоцвета КД; Становление Т2: −3,0 с за каждый удар Отрешения';
    }
  }

  const quickRechargeNote = input.usesQuickRecharge
    ? 'Руна «Рейде» дополнительно даёт ~3–5% снижения перезарядки на дистанции боя'
    : undefined;

  const totalMultiplicativeCdrPct = (1 - effectiveCdSec / baseCooldownSec) * 100;

  return {
    rawBaseCooldownSec,
    baseCooldownSec,
    tripodCdDeltaSec,
    skillRole,
    usesCdGem: explicitOrInferredGem,
    swiftCdrPct: swiftCdrFrac * 100,
    gemCdrPct: gemCdrFrac * 100,
    leapCdrPct: leapCdrFrac * 100,
    hypeCdrPct: hype3Frac * 100,
    outsideHypeCdSec,
    effectiveCdSec,
    exhaustionCdSec,
    coreAdjustedCdSec,
    coreModifierNote,
    quickRechargeNote,
    totalMultiplicativeCdrPct,
  };
}

/* ============================================================================
 * 3. Порог Сноровки под уровень самоцвета КД для «Воплощения Силы»
 * ============================================================================ */

export interface RsSwiftGemBreakpointResult {
  cdGemLevel: T4GemLevel;
  recommendedSwiftMin: number;
  recommendedSwiftMax: number;
  evoT1SplitLabel: string;
  status: 'optimal' | 'under' | 'over';
  statusLabel: string;
  advice: string;
}

export function evaluateRsSwiftGemBreakpoint(
  swiftness: number,
  cdGemLevel: number,
): RsSwiftGemBreakpointResult {
  const level = Math.round(clamp(cdGemLevel, 1, 10)) as T4GemLevel;

  let recommendedSwiftMin: number;
  let recommendedSwiftMax: number;
  let evoT1SplitLabel: string;

  if (level >= 10) {
    recommendedSwiftMin = 0;
    recommendedSwiftMax = 120;
    evoT1SplitLabel = '30 Мастерство, 10 Смертоносность, 0 Сноровка';
  } else if (level === 9) {
    recommendedSwiftMin = 150;
    recommendedSwiftMax = 240;
    evoT1SplitLabel = '30 Мастерство, 8 Смертоносность, 2 Сноровка';
  } else if (level === 8) {
    recommendedSwiftMin = 250;
    recommendedSwiftMax = 350;
    evoT1SplitLabel = '30 Мастерство, 6 Смертоносность, 4 Сноровка';
  } else {
    const missingLevels = 8 - level;
    recommendedSwiftMin = 300 + missingLevels * 100;
    recommendedSwiftMax = recommendedSwiftMin + 100;
    evoT1SplitLabel = 'Компенсируйте камни ниже 8 ур. очками Сноровки в Экспансии Т1';
  }

  if (swiftness < recommendedSwiftMin) {
    return {
      cdGemLevel: level,
      recommendedSwiftMin,
      recommendedSwiftMax,
      evoT1SplitLabel,
      status: 'under',
      statusLabel: 'Не хватает Сноровки',
      advice: `Для самоцвета КД ур. ${level} желательно от ${recommendedSwiftMin} Сноровки, иначе второй круг «Кармической бури» и «Сметающей волны» отстаёт в 3-й ступени Силы.`,
    };
  }

  if (swiftness > recommendedSwiftMax) {
    return {
      cdGemLevel: level,
      recommendedSwiftMin,
      recommendedSwiftMax,
      evoT1SplitLabel,
      status: 'over',
      statusLabel: 'Избыток Сноровки',
      advice: `С самоцветом КД ур. ${level} достаточно ${recommendedSwiftMin}–${recommendedSwiftMax} Сноровки. Лишние очки Экспансии Т1 выгоднее перенести в Смертоносность.`,
    };
  }

  return {
    cdGemLevel: level,
    recommendedSwiftMin,
    recommendedSwiftMax,
    evoT1SplitLabel,
    status: 'optimal',
    statusLabel: 'Порог соблюдён',
    advice:
      'Соотношение «1 уровень самоцвета КД на ~100 Сноровки» выполнено: второй круг умений Силы укладывается в окно 3-й ступени.',
  };
}

/* ============================================================================
 * 4. Скорость передвижения и атаки, «Неутомимый натиск» и «Ураганная скорость»
 * ============================================================================ */

export interface SpeedCalculationInput {
  spec: SpecId;
  swiftness: number;
  swiftnessSpeedFactorPct?: number;
  inHype3: boolean;
  hasSupportBuff: boolean;
  hasFeast: boolean;
  hasMassIncrease: boolean;
  rageRuneActive: boolean;
}

export interface SpeedCalculationResult {
  swiftSpeedBonusPct: number;
  rawMoveSpeedPct: number;
  cappedMoveSpeedPct: number;
  rawAtkSpeedPct: number;
  cappedAtkSpeedPct: number;
  msGapToCapPct: number;
  asGapToCapPct: number;
  raidCaptainEfficiencyPct: number;
  raidCaptainEstimatedDmgPct: number;
  swiftnessNeededForMsCap: number;
  supersonicBothCapped: boolean;
  supersonicSummary: string;
}

export function calculateSpeedMetrics(input: SpeedCalculationInput): SpeedCalculationResult {
  const safeSwift = clamp(input.swiftness, 0, 2500);
  const speedFactor = normalizeStatPctFactor(
    input.swiftnessSpeedFactorPct,
    DEFAULT_SWIFT_SPEED_PCT_PER_POINT,
  );

  const swiftSpeedBonusPct = safeSwift * speedFactor;
  const supportBonusPct = input.hasSupportBuff ? 9.0 : 0;
  const feastBonusPct = input.hasFeast ? 5.0 : 0;
  // 3-я ступень Силы с узлом Т4 «Безграничная сила» 3/3 даёт +19,95% (~+20%) скорости атаки
  const hype3AtkBonusPct = input.spec === 'rs' && input.inHype3 ? RS_HYPE3_ATK_SPEED_T4_PCT : 0;
  const massIncreasePenaltyPct = input.hasMassIncrease ? -10.0 : 0;
  const rageBonusPct = input.rageRuneActive ? 16.0 : 0;

  const rawMoveSpeedPct = 100 + swiftSpeedBonusPct + supportBonusPct + feastBonusPct + rageBonusPct;
  const cappedMoveSpeedPct = Math.min(COMBAT_SPEED_CAP_PCT, rawMoveSpeedPct);

  const rawAtkSpeedPct =
    100 +
    swiftSpeedBonusPct +
    supportBonusPct +
    feastBonusPct +
    hype3AtkBonusPct +
    massIncreasePenaltyPct +
    rageBonusPct;
  const cappedAtkSpeedPct = Math.min(COMBAT_SPEED_CAP_PCT, rawAtkSpeedPct);

  const msGapToCapPct = Math.max(0, COMBAT_SPEED_CAP_PCT - rawMoveSpeedPct);
  const asGapToCapPct = Math.max(0, COMBAT_SPEED_CAP_PCT - rawAtkSpeedPct);

  const effectiveBonusMs = clamp(rawMoveSpeedPct - 100, 0, RAID_CAPTAIN_MAX_BONUS_SPEED_PCT);
  const raidCaptainEfficiencyPct = (effectiveBonusMs / RAID_CAPTAIN_MAX_BONUS_SPEED_PCT) * 100;
  // Реликтовый «Неутомимый натиск» 4/4 (20/20 книг): 48% от бонуса бега = до +19,2% урона при 140%
  const raidCaptainEstimatedDmgPct = effectiveBonusMs * RAID_CAPTAIN_RELIC_MULTIPLIER;

  const requiredSwiftBonusForCap = Math.max(
    0,
    RAID_CAPTAIN_MAX_BONUS_SPEED_PCT - supportBonusPct - feastBonusPct - rageBonusPct,
  );
  const swiftnessNeededForMsCap = Math.ceil(requiredSwiftBonusForCap / speedFactor);

  const supersonicBothCapped =
    rawMoveSpeedPct >= COMBAT_SPEED_CAP_PCT && rawAtkSpeedPct >= COMBAT_SPEED_CAP_PCT;

  let supersonicSummary: string;
  if (supersonicBothCapped) {
    supersonicSummary =
      'Обе скорости на максимуме 140%: «Ураганная скорость» даёт полный бонус к экспансивному урону.';
  } else if (msGapToCapPct === 0 && asGapToCapPct > 0) {
    supersonicSummary = `Бег 140% закрыт, до максимума скорости атаки не хватает ${formatRuDec(asGapToCapPct, 1)}% (компенсируется руной «Раш» или заменой «Карающей длани» на «Голема»).`;
  } else {
    supersonicSummary = `До двойного максимума 140% не хватает ${formatRuDec(msGapToCapPct, 1)}% бега и ${formatRuDec(asGapToCapPct, 1)}% скорости атаки.`;
  }

  return {
    swiftSpeedBonusPct,
    rawMoveSpeedPct,
    cappedMoveSpeedPct,
    rawAtkSpeedPct,
    cappedAtkSpeedPct,
    msGapToCapPct,
    asGapToCapPct,
    raidCaptainEfficiencyPct,
    raidCaptainEstimatedDmgPct,
    swiftnessNeededForMsCap,
    supersonicBothCapped,
    supersonicSummary,
  };
}

/* ============================================================================
 * 5. «Воплощение Силы»: динамический бюджет 200 с и Усталость от Мастерства
 * ============================================================================ */

export interface RsHypeBudgetInput {
  elapsedSec: number;
  forceCasts: number;
  bulletHits333: number;
  isCore333: boolean;
}

export interface RsHypeBudgetResult {
  remainingSec: number;
  budgetPct: number;
  estimatedForceCastsLeft: number;
  totalForceDrainSec: number;
  totalBulletRefundSec: number;
  isExhausted: boolean;
}

export function simulateRsHypeBudget(input: RsHypeBudgetInput): RsHypeBudgetResult {
  const elapsed = Math.max(0, input.elapsedSec);
  const forceCasts = Math.max(0, Math.floor(input.forceCasts));
  const bulletHits = input.isCore333 ? Math.max(0, Math.floor(input.bulletHits333)) : 0;

  const totalForceDrainSec = forceCasts * RS_FORCE_SKILL_COST_SEC;
  const totalBulletRefundSec = bulletHits * RS_333_BULLET_REFUND_SEC;

  const remainingSec = clamp(
    RS_HYPE3_MAX_SEC - elapsed - totalForceDrainSec + totalBulletRefundSec,
    0,
    RS_HYPE3_MAX_SEC,
  );
  const budgetPct = (remainingSec / RS_HYPE3_MAX_SEC) * 100;
  const estimatedForceCastsLeft = Math.floor(remainingSec / RS_FORCE_SKILL_COST_SEC);

  return {
    remainingSec,
    budgetPct,
    estimatedForceCastsLeft,
    totalForceDrainSec,
    totalBulletRefundSec,
    isExhausted: remainingSec <= 0,
  };
}

export interface RsExhaustionResult {
  baseDurationSec: number;
  specializationStat: number;
  specBaseDurationSec: number;
  specSavedSec: number;
  martialCasts: number;
  martialSavedSec: number;
  totalSavedSec: number;
  effectiveDurationSec: number;
}

/**
 * Точная формула Усталости «Воплощения Силы»:
 * 1) Мастерство снижает базу 50 с на 0,042857% за ед.: 50 × (1 − 0,00042857 × Мастерство)
 *    (при 1850 Мастерства = 10,36 с, при 1800 = 11,43 с).
 * 2) Каждое боевое искусство в Усталости сокращает остаток на 3,5% (Становление Т2 «Внутренняя мощь»),
 *    при половинном откате всех боевых искусств от Т4 «Безграничной силы» (−50%).
 */
export function simulateRsExhaustion(
  martialCasts: number,
  specializationStat = 1850,
): RsExhaustionResult {
  const safeSpec = clamp(Math.round(specializationStat), 0, 2200);
  const safeCasts = clamp(Math.floor(martialCasts), 0, 20);

  const specMultiplier = Math.max(
    0.1,
    1 - (RS_SPEC_EXHAUSTION_REDUCTION_PCT_PER_POINT / 100) * safeSpec,
  );
  const specBaseDurationSec = RS_EXHAUSTION_BASE_SEC * specMultiplier;
  const specSavedSec = RS_EXHAUSTION_BASE_SEC - specBaseDurationSec;

  const effectiveDurationSec =
    specBaseDurationSec * Math.pow(1 - RS_EXHAUSTION_MARTIAL_REDUCTION_PCT / 100, safeCasts);
  const martialSavedSec = specBaseDurationSec - effectiveDurationSec;
  const totalSavedSec = RS_EXHAUSTION_BASE_SEC - effectiveDurationSec;

  return {
    baseDurationSec: RS_EXHAUSTION_BASE_SEC,
    specializationStat: safeSpec,
    specBaseDurationSec,
    specSavedSec,
    martialCasts: safeCasts,
    martialSavedSec,
    totalSavedSec,
    effectiveDurationSec,
  };
}

/* ============================================================================
 * 6. «Путь Отрешения»: шкала энергии шэнь (30 000) и 3 удара Отрешения
 * ============================================================================ */

export type ShenRank = 0 | 1 | 2 | 3;

export interface ShenSkillGainSpec {
  skillId: string;
  ruName: string;
  shortLabel: string;
  iconKey: string;
  baseKiRegen: number;
  /** Прирост шэнь без сайд-узла «Первозданная энергия» (×4,50) */
  shenBase: number;
  /** Прирост шэнь с «Первозданной энергией» 5/5 (×4,725) */
  shenWithMaxNode: number;
  countsTowardFocus333: boolean;
}

export const SA_SHEN_SKILL_GAINS: readonly ShenSkillGainSpec[] = [
  {
    skillId: 'skysplitting-fist',
    ruName: 'Взмах Богомола',
    shortLabel: 'Взмах Богомола',
    iconKey: 'skysplitting-fist',
    baseKiRegen: 480,
    shenBase: 2160,
    shenWithMaxNode: 2268,
    countsTowardFocus333: true,
  },
  {
    skillId: 'yin-yang-palm',
    ruName: 'Печать Двух Начал',
    shortLabel: 'Печать Двух Начал',
    iconKey: 'yin-yang-palm',
    baseKiRegen: 450,
    shenBase: 2025,
    shenWithMaxNode: 2126,
    countsTowardFocus333: true,
  },
  {
    skillId: 'rule-the-world',
    ruName: 'Властная поступь',
    shortLabel: 'Властная поступь',
    iconKey: 'rule-the-world',
    baseKiRegen: 739,
    shenBase: 3326,
    shenWithMaxNode: 3492,
    countsTowardFocus333: false,
  },
  {
    skillId: 'decimation-ray',
    ruName: 'Призрак Силы',
    shortLabel: 'Призрак Силы',
    iconKey: 'decimation-ray',
    baseKiRegen: 0,
    shenBase: SA_AWAKENING_SHEN_GAIN,
    shenWithMaxNode: SA_AWAKENING_SHEN_GAIN,
    countsTowardFocus333: false,
  },
  {
    skillId: 'illusion-strike',
    ruName: 'Запретное святилище',
    shortLabel: 'Святилище',
    iconKey: 'illusion-strike',
    baseKiRegen: 336,
    shenBase: 1512,
    shenWithMaxNode: 1588,
    countsTowardFocus333: true,
  },
  {
    skillId: 'merciless-pummel',
    ruName: 'Пламенный танец',
    shortLabel: 'Пламенный танец',
    iconKey: 'merciless-pummel',
    baseKiRegen: 293,
    shenBase: 1319,
    shenWithMaxNode: 1384,
    countsTowardFocus333: true,
  },
  {
    skillId: 'celestial-palm',
    ruName: 'Длань судьбы',
    shortLabel: 'Длань судьбы',
    iconKey: 'celestial-palm',
    baseKiRegen: 267,
    shenBase: 1202,
    shenWithMaxNode: 1262,
    countsTowardFocus333: true,
  },
  {
    skillId: 'shadowbreaker',
    ruName: 'Грозовые раскаты',
    shortLabel: 'Грозовые раскаты',
    iconKey: 'shadowbreaker',
    baseKiRegen: 252,
    shenBase: 1134,
    shenWithMaxNode: 1191,
    countsTowardFocus333: true,
  },
  {
    skillId: 'flash-step',
    ruName: 'Мерцающий шаг (3 рывка)',
    shortLabel: 'Мерцающий шаг',
    iconKey: 'flash-step',
    baseKiRegen: 225,
    shenBase: 1013,
    shenWithMaxNode: 1063,
    countsTowardFocus333: true,
  },
  {
    skillId: 'bolting-crash',
    ruName: 'Нокаутирующий прием',
    shortLabel: 'Нокаут. прием',
    iconKey: 'bolting-crash',
    baseKiRegen: 180,
    shenBase: 810,
    shenWithMaxNode: 851,
    countsTowardFocus333: true,
  },
] as const;

export interface ShenFinisherSpec {
  rank: 1 | 2 | 3;
  stageLabel: string;
  id: string;
  ruName: string;
  iconKey: string;
  requiredShen: number;
  t4EnlightenmentBonusPct: number;
  damageReductionPct: number;
  resetsGauge: boolean;
  summary: string;
}

export const SA_SHEN_FINISHERS: readonly ShenFinisherSpec[] = [
  {
    rank: 1,
    stageLabel: '1-я ступень',
    id: 'supreme-technique',
    ruName: 'Шаг отступника',
    iconKey: 'supreme-technique',
    requiredShen: 10000,
    t4EnlightenmentBonusPct: 10,
    damageReductionPct: SA_SHEN_DR_PCT,
    resetsGauge: false,
    summary:
      'Первый удар серии на 10 000 шэнь. Быстрый рывок с ударом ногой, даёт Несокрушимость (−50% входящего урона) и сразу срезает откат боевых искусств на −3,0 с.',
  },
  {
    rank: 2,
    stageLabel: '2-я ступень',
    id: 'supreme-palm',
    ruName: 'Касание отступника',
    iconKey: 'supreme-palm',
    requiredShen: 20000,
    t4EnlightenmentBonusPct: 15,
    damageReductionPct: SA_SHEN_DR_PCT,
    resetsGauge: false,
    summary:
      'Второй удар серии на 20 000 шэнь. Срезает откат боевых искусств на −3,0 с; в сборке 333 дополнительно режет откат «Печати Двух Начал» вдвое и усиливает её на +52,5%.',
  },
  {
    rank: 3,
    stageLabel: '3-я ступень',
    id: 'supreme-godfist',
    ruName: 'Венец отступника',
    iconKey: 'supreme-godfist',
    requiredShen: 30000,
    t4EnlightenmentBonusPct: 20,
    damageReductionPct: SA_SHEN_DR_PCT,
    resetsGauge: true,
    summary:
      'Завершающий удар на полных 30 000 шэнь. Наносит пиковый урон цикла, сохраняет −50% входящего урона, срезает −3,0 с боевых искусств и обнуляет шкалу без Усталости.',
  },
] as const;

export interface ShenGaugeState {
  shenValue: number;
  shenPct: number;
  unlockedRank: ShenRank;
  nextFinisher: ShenFinisherSpec | null;
  shenToNextRank: number;
}

export function calculateShenState(shenValue: number, completedStepsInCycle = 0): ShenGaugeState {
  const safeShen = clamp(Math.round(shenValue), 0, SA_SHEN_MAX);
  const shenPct = (safeShen / SA_SHEN_MAX) * 100;

  let unlockedRank: ShenRank = 0;
  if (safeShen >= SA_SHEN_TIER_STEP * 3) unlockedRank = 3;
  else if (safeShen >= SA_SHEN_TIER_STEP * 2) unlockedRank = 2;
  else if (safeShen >= SA_SHEN_TIER_STEP) unlockedRank = 1;

  const nextIndex = clamp(completedStepsInCycle, 0, 2);
  const candidate = SA_SHEN_FINISHERS[nextIndex];
  const nextFinisher = safeShen >= candidate.requiredShen ? candidate : null;
  const shenToNextRank = Math.max(0, candidate.requiredShen - safeShen);

  return {
    shenValue: safeShen,
    shenPct,
    unlockedRank,
    nextFinisher,
    shenToNextRank,
  };
}
