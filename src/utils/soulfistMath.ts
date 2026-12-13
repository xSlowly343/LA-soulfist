import type { CoreId, SpecId } from '@/types/soulfist';

/* ============================================================================
 * Lost Ark RU Soulfist (Ки-мастер) Math Engine — Post-Sept 16, 2026 Rework
 * Source of truth: soulfist-mechanics-math.md ("Повелитель времени", Dec 2026)
 * ============================================================================ */

export const DEFAULT_CRIT_STAT_PCT_PER_POINT = 0.03578;
export const DEFAULT_SWIFT_CDR_PCT_PER_POINT = 0.02147;
export const DEFAULT_SWIFT_SPEED_PCT_PER_POINT = 0.01717;

export const COMBAT_SPEED_CAP_PCT = 140;
export const RAID_CAPTAIN_MAX_BONUS_SPEED_PCT = 40;
export const BLUNT_THORN_THRESHOLD_PCT = 80;
export const KBW_MIN_CRIT_PCT = 65;
export const KBW_OPTIMAL_MIN_CRIT_PCT = 75;

export const RS_HYPE3_MAX_SEC = 200;
export const RS_HYPE3_CDR_PCT = 20;
export const RS_HYPE3_ATK_SPEED_PCT = 15;
export const RS_HYPE3_DMG_BONUS_PCT = 60;
export const RS_FORCE_SKILL_COST_SEC = 20;
export const RS_333_BULLET_REFUND_SEC = 3;
export const RS_EXHAUSTION_BASE_SEC = 50;
export const RS_EXHAUSTION_MARTIAL_REDUCTION_PCT = 3.5;
export const RS_KI_POOL_MAX = 1000;

export const SA_SHEN_MAX = 3000;
export const SA_SHEN_TIER_STEP = 1000;
export const SA_SHEN_BASE_GAIN_PCT = 450;
export const SA_SHEN_DR_PCT = 50;
export const SA_MARTIAL_DMG_BONUS_MAX_PCT = 50;

export type T4GemLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface T4GemTier {
  level: T4GemLevel;
  /** Самоцвет неумолимого рока (Doomfire — DMG %) */
  dmgBonusPct: number;
  /** Самоцвет предвечного огня (Blazing — CDR %) */
  cdrPct: number;
  /** Базовая сила атаки % */
  baseAtkPowerPct: number;
}

export const T4_GEM_TABLE: readonly T4GemTier[] = [
  { level: 1, dmgBonusPct: 3.0, cdrPct: 2.0, baseAtkPowerPct: 0.2 },
  { level: 2, dmgBonusPct: 6.0, cdrPct: 4.0, baseAtkPowerPct: 0.3 },
  { level: 3, dmgBonusPct: 10.0, cdrPct: 6.0, baseAtkPowerPct: 0.4 },
  { level: 4, dmgBonusPct: 14.0, cdrPct: 8.0, baseAtkPowerPct: 0.5 },
  { level: 5, dmgBonusPct: 18.0, cdrPct: 10.0, baseAtkPowerPct: 0.6 },
  { level: 6, dmgBonusPct: 22.0, cdrPct: 12.0, baseAtkPowerPct: 0.7 },
  { level: 7, dmgBonusPct: 26.0, cdrPct: 16.0, baseAtkPowerPct: 0.8 },
  { level: 8, dmgBonusPct: 32.0, cdrPct: 19.0, baseAtkPowerPct: 1.0 },
  { level: 9, dmgBonusPct: 40.0, cdrPct: 22.0, baseAtkPowerPct: 1.0 },
  { level: 10, dmgBonusPct: 44.0, cdrPct: 24.0, baseAtkPowerPct: 1.2 },
] as const;

export type AdrenalineRelicTier = 0 | 1 | 2 | 3 | 4;

/** T4 Adrenaline crit rate % at full 6 stacks by Relic engraving node rank (0/4..4/4) */
export const ADRENALINE_CRIT_AT_FULL_STACKS: Record<AdrenalineRelicTier, number> = {
  0: 14.0,
  1: 15.5,
  2: 17.0,
  3: 18.5,
  4: 20.0,
};

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function getT4GemTier(level: number): T4GemTier {
  const clamped = Math.round(clamp(level, 1, 10)) as T4GemLevel;
  return T4_GEM_TABLE[clamped - 1];
}

/**
 * Resolves the verified local icon key in `public/icons/manifest.json` (`gems` category)
 * for a T4 Blazing (cooldown) or Doomfire (damage) gem level.
 */
export function getT4GemIconKey(type: 'damage' | 'cooldown', level: number): string {
  const clampedIconTier = Math.round(clamp(level, 7, 10));
  return type === 'cooldown' ? `t4-cd-${clampedIconTier}` : `t4-dmg-${clampedIconTier}`;
}

/**
 * Normalizes a stat-to-percent factor whether provided as percent-per-point
 * (e.g. 0.03578 or 0.02147) or fraction-per-point (e.g. 0.0003578 or 0.0002147).
 */
export function normalizeStatPctFactor(
  factor: number | undefined,
  fallbackPctPerPoint: number,
): number {
  if (!factor || !Number.isFinite(factor) || factor <= 0) {
    return fallbackPctPerPoint;
  }
  return factor < 0.005 ? factor * 100 : factor;
}

/**
 * Normalizes a percentage or fraction value into a fraction in [0, 1].
 * Accepts e.g. 20 (percent) or 0.20 (fraction).
 */
export function normalizeToFraction(value: number | undefined, fallbackFraction: number): number {
  if (value === undefined || !Number.isFinite(value) || value < 0) {
    return fallbackFraction;
  }
  const frac = value > 1 ? value / 100 : value;
  return clamp(frac, 0, 0.95);
}

/* ============================================================================
 * 1. Crit Rate Aggregation, Keen Blunt Weapon & Blunt Thorn Analysis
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
  gearExtraCritPct: number; // Bracelet + Ancient rings (0..9.9%)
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
  const keenSenseCritPct = input.keenSenseLevel * 4.0;
  const strikeCritPct = clamp(input.evoStrikeCritPct, 0, 20);
  const enlightenmentCritPct = input.enlightenmentCritEnabled
    ? clamp(input.enlightenmentCritPct ?? 10.0, 0, 20)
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
    statusLabel = 'Перекап крита';
    guidance = `Избыток +${overcapPct.toFixed(1)}% сверх 100%: перелейте часть Смертоносности в профильный стат или смените «Отточенные рефлексы».`;
  } else if (rawTotalPct > BLUNT_THORN_THRESHOLD_PCT) {
    status = 'blunt-thorn';
    statusLabel = 'Зона «Тупого шипа»';
    guidance = `+${bluntThornExcessPct.toFixed(1)}% сверх 80% конвертируется узлом «Тупой шип» в экспансивный урон; «Моргенштерн» на полной отдаче.`;
  } else if (rawTotalPct >= KBW_OPTIMAL_MIN_CRIT_PCT) {
    status = 'optimal';
    statusLabel = 'Оптимум «Моргенштерна»';
    guidance =
      'Рабочий диапазон 75–80% без перекапа. Подходят «Непоколебимый боец» (RS) и «Ураганная скорость» (SA).';
  } else if (rawTotalPct >= KBW_MIN_CRIT_PCT) {
    status = 'viable';
    statusLabel = 'Рабочий порог';
    guidance =
      'Порог «Моргенштерна» (65%) пройден; для стабильного бурста желательно добрать до 75%+ синергией или А.Р.К.';
  } else {
    status = 'low';
    statusLabel = 'Низкий шанс крита';
    guidance =
      'Ниже 65% «Моргенштерн» теряет отдачу. Проверьте стаки Адреналина, Становление Т2 (+10%) и крит-синергию группы.';
  }

  return {
    segments,
    rawTotalPct,
    effectiveCritPct,
    overcapPct,
    bluntThornExcessPct,
    status,
    statusLabel,
    guidance,
  };
}

/* ============================================================================
 * 2. Multiplicative Cooldown Reduction & Ark Grid Core Modifiers
 * ============================================================================ */

export interface SkillCooldownInput {
  skillId: string;
  baseCooldownSec: number;
  swiftness: number;
  swiftnessCdrFactorPct?: number;
  cdGemLevel: number;
  spec: SpecId;
  core: CoreId;
  inHype3: boolean;
  hype3CdrPct?: number;
  usesQuickRecharge?: boolean;
}

export interface SkillCooldownResult {
  baseCooldownSec: number;
  swiftCdrPct: number;
  gemCdrPct: number;
  hypeCdrPct: number;
  /** Multiplicative cooldown without Hype 3 (or standard SA cooldown) */
  outsideHypeCdSec: number;
  /** Multiplicative cooldown with Hype 3 applied (for RS) */
  effectiveCdSec: number;
  /** Effective cooldown after Ark Grid core flat/cycle reductions */
  coreAdjustedCdSec: number;
  coreModifierNote?: string;
  quickRechargeNote?: string;
  totalMultiplicativeCdrPct: number;
}

const RS_222_REDUCED_SKILLS = new Set([
  'energy-blast',
  'heavenly-spiral-palm',
  'celestial-spiral-palm',
  'tempest-blast',
]);

const RS_111_AWAKENING_SKILLS = new Set([
  'world-decimation',
  'supernova-purgation-ray',
  'spirit-bomb',
]);

export function isAwakeningSkillId(skillId: string): boolean {
  return RS_111_AWAKENING_SKILLS.has(skillId);
}

const SA_MARTIAL_CORE_SKILLS = new Set([
  'skysplitting-fist',
  'yin-yang-palm',
  'merciless-pummel',
  'celestial-palm',
  'palm-burst',
  'bolting-crash',
  'lightning-palm',
  'flash-step',
  'crippling-barrier',
  'pulverizing-palm',
  'illusion-strike',
  'shadowbreaker',
  'deadly-finger',
  'magnetic-palm',
  'venomous-fist',
  'nebulous-step',
  'sky-slash',
]);

export function calculateSkillCooldown(input: SkillCooldownInput): SkillCooldownResult {
  const safeBase = Math.max(0.5, input.baseCooldownSec);
  const safeSwift = clamp(input.swiftness, 0, 2500);
  const swiftFactor = normalizeStatPctFactor(
    input.swiftnessCdrFactorPct,
    DEFAULT_SWIFT_CDR_PCT_PER_POINT,
  );
  const swiftCdrFrac = clamp((safeSwift * swiftFactor) / 100, 0, 0.6);

  const isAwakening = RS_111_AWAKENING_SKILLS.has(input.skillId);
  const gemTier = getT4GemTier(input.cdGemLevel);
  const gemCdrFrac = isAwakening ? 0 : gemTier.cdrPct / 100;

  const hype3Frac =
    input.spec === 'rs' && input.inHype3 && !isAwakening
      ? normalizeToFraction(input.hype3CdrPct, RS_HYPE3_CDR_PCT / 100)
      : 0;

  const outsideHypeCdSec = safeBase * (1 - swiftCdrFrac) * (1 - gemCdrFrac);
  const effectiveCdSec = outsideHypeCdSec * (1 - hype3Frac);

  let coreAdjustedCdSec = effectiveCdSec;
  let coreModifierNote: string | undefined;

  if (input.spec === 'rs') {
    if (input.core === '222' && RS_222_REDUCED_SKILLS.has(input.skillId)) {
      // RS 222 "Излучение ки" 14P: -0.5s per Martial Art cast (~4 casts = -2.0s per cycle)
      coreAdjustedCdSec = Math.max(2.0, effectiveCdSec - 2.0);
      coreModifierNote = 'Ядро 222: −0.5 с за каждое Обычное умение (~−2.0 с за цикл)';
    } else if (input.core === '333' && input.skillId === 'force-orb') {
      // RS 333 "Упоение мощью" 17P: -1.5s per Destiny proc (every 2 Force skills)
      coreAdjustedCdSec = Math.max(1.5, effectiveCdSec - 1.5);
      coreModifierNote = 'Ядро 333: −1.5 с при каждом проке «Предназначения»';
    } else if (input.core === '111' && isAwakening) {
      // RS 111 Sun -20% & Star -10% cooldown on Awakening / Hyper Awakening
      coreAdjustedCdSec = effectiveCdSec * 0.8 * 0.9;
      coreModifierNote = 'Ядро 111: −20% (Солнце) и −10% (Звезда) к КД Пробуждения';
    }
  } else {
    // SA (spec === 'eo')
    if (input.core === '111' && input.skillId === 'flash-step') {
      // SA 111 reduces Flash Step cooldown by 20%
      coreAdjustedCdSec = effectiveCdSec * 0.8;
      coreModifierNote = 'Ядро 111: −20% к перезарядке «Мерцающего шага»';
    } else if (input.core === '222' && SA_MARTIAL_CORE_SKILLS.has(input.skillId)) {
      // SA 222 "Связь Отрешения" 17P: -5% current CD per Martial Art cast (~3 casts = ~14.3% effective reduction)
      coreAdjustedCdSec = effectiveCdSec * Math.pow(0.95, 3);
      coreModifierNote = 'Ядро 222: −5% текущего КД за каждое Обычное умение (~3 каста)';
    } else if (input.core === '333' && input.skillId === 'yin-yang-palm') {
      // SA 333 "Круговорот Силы" 14P: -50% CD on Yin Yang Palm on each Z finisher
      coreAdjustedCdSec = effectiveCdSec * 0.5;
      coreModifierNote = 'Ядро 333: −50% КД при каждом ударе Отрешения (Шаг / Касание / Венец)';
    }
  }

  const quickRechargeNote = input.usesQuickRecharge
    ? 'Руна «Рейде»: в среднем ~3–5% доп. сокращения КД на дистанции боя'
    : undefined;

  const totalMultiplicativeCdrPct = (1 - effectiveCdSec / safeBase) * 100;

  return {
    baseCooldownSec: safeBase,
    swiftCdrPct: swiftCdrFrac * 100,
    gemCdrPct: gemCdrFrac * 100,
    hypeCdrPct: hype3Frac * 100,
    outsideHypeCdSec,
    effectiveCdSec,
    coreAdjustedCdSec,
    coreModifierNote,
    quickRechargeNote,
    totalMultiplicativeCdrPct,
  };
}

/* ============================================================================
 * 3. RS Swiftness vs T4 CD Gem Level Breakpoint Helper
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
    evoT1SplitLabel = '30 Мастерство / 10 Смертоносность / 0 Сноровка';
  } else if (level === 9) {
    recommendedSwiftMin = 160;
    recommendedSwiftMax = 240;
    evoT1SplitLabel = '30 Мастерство / 8 Смертоносность / 2 Сноровка';
  } else if (level === 8) {
    recommendedSwiftMin = 260;
    recommendedSwiftMax = 350;
    evoT1SplitLabel = '30 Мастерство / 6 Смертоносность / 4 Сноровка';
  } else {
    const missingLevels = 8 - level;
    recommendedSwiftMin = 300 + missingLevels * 100;
    recommendedSwiftMax = recommendedSwiftMin + 100;
    evoT1SplitLabel = 'Компенсируйте камни ниже 8 ур. очками Сноровки в Т1 Экспансии';
  }

  if (swiftness < recommendedSwiftMin) {
    return {
      cdGemLevel: level,
      recommendedSwiftMin,
      recommendedSwiftMax,
      evoT1SplitLabel,
      status: 'under',
      statusLabel: 'Не хватает Сноровки',
      advice: `Для самоцвета КД ур. ${level} желательно от ${recommendedSwiftMin} Сноровки, иначе второй цикл «Кармической бури» и «Сметающей волны» отстаёт в Хайпе 3.`,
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
      advice: `С самоцветом КД ур. ${level} достаточно ${recommendedSwiftMin}–${recommendedSwiftMax} Сноровки. Лишние очки Экспансии Т1 выгоднее перелить в Смертоносность.`,
    };
  }

  return {
    cdGemLevel: level,
    recommendedSwiftMin,
    recommendedSwiftMax,
    evoT1SplitLabel,
    status: 'optimal',
    statusLabel: 'Брейкпоинт соблюдён',
    advice: `Правило «1 уровень камня КД ≈ 100 Сноровки» выполнено: ротация Хайпа 3 синхронизирована без потери крита.`,
  };
}

/* ============================================================================
 * 4. Move/Attack Speed, Raid Captain (Неутомимый натиск) & Supersonic
 * ============================================================================ */

export interface SpeedCalculationInput {
  spec: SpecId;
  swiftness: number;
  swiftnessSpeedFactorPct?: number;
  inHype3: boolean;
  hasSupportBuff: boolean; // +9% MS/AS
  hasFeast: boolean; // +5% MS/AS
  hasMassIncrease: boolean; // -10% AS
  rageRuneActive: boolean; // +16% MS/AS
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
  const hype3AtkBonusPct = input.spec === 'rs' && input.inHype3 ? RS_HYPE3_ATK_SPEED_PCT : 0;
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
  // Base Raid Captain = 45% of bonus MS (18% at +40% MS; scales further with T4 Relic books)
  const raidCaptainEstimatedDmgPct = effectiveBonusMs * 0.45;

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
      'Обе скорости в капе 140%: «Ураганная скорость» даёт полный бонус (до +24% экспансивного урона).';
  } else if (msGapToCapPct === 0 && asGapToCapPct > 0) {
    supersonicSummary = `Бег в капе 140%, до капа скорости атаки не хватает ${asGapToCapPct.toFixed(1)}% (закрывается руной «Раш» или «Големом»).`;
  } else {
    supersonicSummary = `До двойного капа 140% не хватает ${msGapToCapPct.toFixed(1)}% бега и ${asGapToCapPct.toFixed(1)}% скорости атаки.`;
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
 * 5. RS (Воплощение Силы) Hype 3 200-Second Budget & Exhaustion Math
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
  martialCasts: number;
  reductionPerCastSec: number;
  totalSavedSec: number;
  effectiveDurationSec: number;
}

export function simulateRsExhaustion(martialCasts: number): RsExhaustionResult {
  const safeCasts = clamp(Math.floor(martialCasts), 0, 20);
  const reductionPerCastSec = RS_EXHAUSTION_BASE_SEC * (RS_EXHAUSTION_MARTIAL_REDUCTION_PCT / 100);
  const totalSavedSec = Math.min(RS_EXHAUSTION_BASE_SEC - 10, safeCasts * reductionPerCastSec);
  const effectiveDurationSec = Math.max(10, RS_EXHAUSTION_BASE_SEC - totalSavedSec);

  return {
    baseDurationSec: RS_EXHAUSTION_BASE_SEC,
    martialCasts: safeCasts,
    reductionPerCastSec,
    totalSavedSec,
    effectiveDurationSec,
  };
}

/* ============================================================================
 * 6. SA (Путь Отрешения / ex-EO) Shen Gauge & 3-Tier Finisher Progression
 * ============================================================================ */

export type ShenRank = 0 | 1 | 2 | 3;

export interface ShenFinisherSpec {
  rank: 1 | 2 | 3;
  romanNumeral: 'I' | 'II' | 'III';
  id: string;
  ruName: string;
  enName: string;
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
    romanNumeral: 'I',
    id: 'supreme-technique',
    ruName: 'Шаг отступника',
    enName: 'Supreme Technique',
    iconKey: 'supreme-technique',
    requiredShen: 1000,
    t4EnlightenmentBonusPct: 10,
    damageReductionPct: SA_SHEN_DR_PCT,
    resetsGauge: false,
    summary:
      'Первый удар серии на 1-й трети шкалы шэнь. Быстрый рывок ногой, запускает цепочку Отрешения и даёт Несокрушимость (−50% урона).',
  },
  {
    rank: 2,
    romanNumeral: 'II',
    id: 'supreme-palm',
    ruName: 'Касание отступника',
    enName: 'Supreme Palm',
    iconKey: 'supreme-palm',
    requiredShen: 2000,
    t4EnlightenmentBonusPct: 15,
    damageReductionPct: SA_SHEN_DR_PCT,
    resetsGauge: false,
    summary:
      'Второй удар серии на 2-й трети шкалы. В SA 333 сокращает КД «Печати Двух Начал» на 50% и усиливает следующую Печать на +52.5%.',
  },
  {
    rank: 3,
    romanNumeral: 'III',
    id: 'supreme-godfist',
    ruName: 'Венец отступника',
    enName: 'Supreme Godfist',
    iconKey: 'supreme-godfist',
    requiredShen: 3000,
    t4EnlightenmentBonusPct: 20,
    damageReductionPct: SA_SHEN_DR_PCT,
    resetsGauge: true,
    summary:
      'Сокрушительный финальный удар на полной шкале шэнь. Наносит пиковый урон цикла, сохраняет −50% получаемого урона и сбрасывает шкалу.',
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
  if (safeShen >= 3000) unlockedRank = 3;
  else if (safeShen >= 2000) unlockedRank = 2;
  else if (safeShen >= 1000) unlockedRank = 1;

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
