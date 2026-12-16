/**
 * Core domain TypeScript contracts for the Lost Ark RU Soulfist (Ки-мастер) Raid Guide.
 * Shared across `src/data/*` (Wave 2 data layer) and `src/components/*` (Wave 2 UI layer).
 */

export type SpecId = 'rs' | 'eo';

export type CoreId = '111' | '222' | '333';

export type GuideSectionId =
  | 'overview'
  | 'cores'
  | 'skills'
  | 'ark-passive'
  | 'ark-grid'
  | 'rotations'
  | 'raid-tips'
  | 'pantheon-chaos'
  | 'codes';

export type EvolutionT5Id = 'war-flame' | 'boundless-power';

export interface BuildCodeVariant {
  id: string;
  /** Короткое название варианта, например «111», «Пламя войны», «Безграничная мощь», «Пантеон» */
  label: string;
  /** Вариант Ст. 5 Экспансии (для сборок SA 222 и SA 333) */
  evoT5?: EvolutionT5Id;
  /** Точный 128-символьный hex-код импорта сборки в игре */
  code: string;
  /** Ник автора сборки */
  author: string;
  /** Ссылка на сообщение автора в Discord с пояснениями */
  authorDiscordUrl: string;
  /** Опциональная ссылка на гайд или видео */
  guideLabel?: string;
  guideUrl?: string;
  /** Краткая заметка о варианте */
  note?: string;
}

export interface EvolutionT5VariantData {
  id: EvolutionT5Id;
  /** Официальное RU-название узла Ст. 5 Экспансии */
  label: string;
  /** Полный узел Ст. 5 Экспансии для подстановки в дерево А.Р.К. */
  node: ArkPassiveNode;
  /** Полная 5-ступенчатая ветка Экспансии (140/140 оч.) для этого варианта Ст. 5 */
  evolutionBranch: ArkPassiveBranch;
  /** Целевые боевые характеристики и линии браслета для этого варианта Ст. 5 */
  stats: StatAllocation;
  /** Опциональная замена списка гравировок (например, «Голем» вместо «Карающей длани») */
  engravings?: EngravingEntry[];
  /** Опциональные ключевые пороги для этого варианта Ст. 5 */
  keyBreakpoints?: string[];
  /** Краткое пояснение в 1 предложение — когда выбирать этот вариант */
  whenToPick: string;
  /** Рекомендация по характеристикам и гравировкам */
  statNote: string;
  /** Порог шанса крита и стабильность урона */
  critNote?: string;
}

export type ExternalResourceKind = 'doc' | 'board' | 'guide' | 'video' | 'discord';

export interface ExternalResource {
  id: string;
  title: string;
  shortTitle: string;
  kind: ExternalResourceKind;
  sourceLabel: string;
  description: string;
  url: string;
}

export interface BuildCodeGroupItem {
  id: string;
  spec?: SpecId;
  core?: CoreId;
  badge: string;
  title: string;
  variants: BuildCodeVariant[];
  unavailableNote?: string;
  choiceGuideLabel?: string;
  choiceGuideUrl?: string;
}

export interface BuildCodeGroup {
  id: 'rs' | 'eo' | 'pantheon';
  title: string;
  subtitle: string;
  items: BuildCodeGroupItem[];
}

export interface PantheonSkillItem {
  id: string;
  name: LocalizedName;
  iconKey: string;
  slotLabel: string;
  tripodCode?: string;
  tripods?: string[];
  role: string;
  highlight?: boolean;
}

export interface PantheonSphereItem {
  id: string;
  name: string;
  iconKey: string;
  seasonLabel: string;
  isRecommended?: boolean;
  badgeLabel?: string;
  effect: string;
}

export interface PantheonRegaliaNote {
  name: string;
  summary: string;
  highlight?: boolean;
}

export interface PantheonBuildData {
  title: string;
  subtitle: string;
  overview: string;
  disabledSystemsNote: string;
  regaliaSummary: string;
  regaliaNotes: PantheonRegaliaNote[];
  buildCode: BuildCodeVariant;
  skills: PantheonSkillItem[];
  rotationTips: string[];
  elysiumNote: string;
  spheres: PantheonSphereItem[];
}

export interface ChaosTripodVariant {
  id: '3-1-2' | '3-3-2' | '1-3-2';
  code: '3-1-2' | '3-3-2' | '1-3-2';
  sourceLabel: string;
  tripods: [string, string, string];
  summary: string;
  whenToPick: string;
}

export interface ChaosSkillItem {
  id: string;
  name: LocalizedName;
  iconKey: string;
  level: number;
  tripodCode: string;
  runeName: string;
  runeIconKey: string;
  role: string;
  highlight?: boolean;
}

export interface ChaosEngravingItem {
  id: string;
  name: string;
  iconKey: string;
  role: string;
}

export interface ChaosBuildData {
  title: string;
  subtitle: string;
  specBadge: string;
  overview: string;
  flagshipSkill: {
    id: string;
    name: string;
    iconKey: string;
    baseCooldownSec: number;
    coreMechanic: string;
    defaultVariantId: '3-1-2';
    tripodVariants: ChaosTripodVariant[];
  };
  skills: ChaosSkillItem[];
  engravings: ChaosEngravingItem[];
  evolutionNote: string;
  evolutionNodes: { name: string; ranks: string; iconKey: string; note: string }[];
  cubeNote: string;
}

export interface AltBuildNote {
  id: string;
  spec: SpecId;
  badge: string;
  title: string;
  summary: string;
  keyChange: string;
  whenToPick: string;
}

export interface LocalizedName {
  /** Официальная русская локализация (основное отображаемое название) */
  ru: string;
  /** Опциональное поле совместимости (в чисто русской версии не используется) */
  en?: string;
  /** Русское сокращение или обиходное название */
  slang?: string;
  /** Опциональное примечание на русском языке */
  note?: string;
}

export type IconCategory = 'skills' | 'engravings' | 'runes' | 'gems' | 'ark';

export interface IconManifest {
  version?: string;
  generatedAt?: string;
  art?: Record<string, string>;
  icons: Record<string, string>;
  categories?: Partial<Record<IconCategory, Record<string, string>>>;
  missing?: string[];
}

export interface TripodAlternative {
  slot: 1 | 2 | 3;
  name: LocalizedName;
  reason: string;
}

export interface TripodEntry {
  /** Tripod row (1 = Tier 1, 2 = Tier 2, 3 = Tier 3) */
  tier: 1 | 2 | 3;
  /** Column index in Lost Ark skill UI (1, 2, or 3) */
  slot: 1 | 2 | 3;
  name: LocalizedName;
  /** Concise RU explanation of the tripod's gameplay impact */
  effect: string;
  /** Optional raid-situational alternative tripod in the same tier */
  alternative?: TripodAlternative;
  iconKey?: string;
}

export type RuneRarity =
  | 'mythic'
  | 'relic'
  | 'legendary'
  | 'epic'
  | 'rare'
  | 'uncommon';

export interface RuneEntry {
  /** Semantic key matching `public/icons/manifest.json` (e.g. "galewind", "quick-recharge") */
  id: string;
  name: LocalizedName;
  rarity: RuneRarity;
  iconKey: string;
  reason: string;
}

export type GemType = 'damage' | 'cooldown';

export type GemPriority = 'core' | 'high' | 'medium' | 'flex';

export interface GemEntry {
  skillId: string;
  skillName: LocalizedName;
  /** Verified skill icon key in `public/icons/manifest.json` (`skills` category) */
  skillIconKey: string;
  type: GemType;
  priority: GemPriority;
  /** Recommended T4 gem level (e.g. 8, 9, 10) */
  recommendedLevel?: number;
  /** Cooldown sync or DPS weight explanation in RU */
  breakpointNote?: string;
  /** T4 Doomfire/Blazing gem icon key (e.g. "t4-dmg-10", "t4-cd-10") */
  iconKey?: string;
}

export type SkillCategory =
  | 'normal'
  | 'buff'
  | 'counter'
  | 'mobility'
  | 'synergy'
  | 'awakening'
  | 'hyper-awakening'
  | 'hyper-skill';

export type SkillTag =
  | 'burst'
  | 'sustain'
  | 'buff'
  | 'synergy'
  | 'counter'
  | 'stagger'
  | 'destruction'
  | 'mobility'
  | 'push-immune'
  | 'paralysis-immune'
  | 'front'
  | 'back'
  | 'hit-master';

export type StaggerLevel = 'none' | 'low' | 'mid' | 'mid-high' | 'high' | 'highest';

export type SuperArmorType = 'none' | 'paralysis' | 'push' | 'debuff';

export interface SkillEntry {
  /** Stable semantic slug (e.g. "energy-blast", "heavenly-squash", "world-decimation") */
  id: string;
  name: LocalizedName;
  /** Key in `public/icons/manifest.json` */
  iconKey: string;
  category: SkillCategory;
  /** Skill level (e.g. 14, 12, 10, 7, 4; 1 for Awakening / Hyper Awakening / T-skill) */
  level: number;
  tripods: TripodEntry[];
  /** Compact tripod code like "3-2-1" for quick scanning */
  tripodCode?: string;
  rune?: RuneEntry;
  /** Which T4 gem types apply to this skill in this build */
  gems: GemType[];
  baseCooldownSec?: number;
  /** Плоское изменение КД от трипода в секундах (например, -6 на Алой хризантеме, +5 на Пламенном танце) */
  tripodCdDeltaSec?: number;
  /** Применяется ли к умению Самоцвет предвечного огня */
  usesCdGem?: boolean;
  /** Роль умения для точной формулы отката */
  skillRole?: 'force' | 'martial' | 'tskill' | 'awakening' | 'hyper';
  /** Ki energy spent (positive) or restored (negative) */
  kiCost?: number;
  stagger?: StaggerLevel;
  /** Weak Point / Destruction level (e.g. 1, 2, 3) */
  destruction?: number;
  superArmor?: SuperArmorType;
  tags: SkillTag[];
  /** Concise RU summary of the skill's role in the build */
  roleSummary: string;
  /** How the selected Ark Grid core (111/222/333) alters this skill */
  coreDeltaNote?: string;
  /** Approximate % share of total raid DPS (for visual priority bars) */
  damageSharePct?: number;
  /** Optional school classification post Sept 2026 rework */
  skillSchool?: 'force' | 'martial' | 'identity' | 'awakening';
  /** Seconds of Hype 3 budget consumed on cast (RS Force skills = 20s) */
  hypeTimeCostSec?: number;
  /** Relative Shen gauge generation weight (SA Martial Art skills) */
  shenGain?: number;
  /** Optional Lost Ark Codex RU reference URL */
  codexUrl?: string;
}

export interface EngravingEntry {
  id: string;
  name: LocalizedName;
  iconKey: string;
  priority: 'mandatory' | 'core' | 'flex';
  /** Точный бонус Т4 Реликт 4/4 (20/20 книг, без фетранита) */
  relicBonus: string;
  /** Штраф или условие срабатывания гравировки */
  relicPenalty?: string;
  /** Уровень отображения (строго «Реликт») */
  levelNote?: string;
  critBonusPct?: number;
  summary: string;
}

export interface StatAllocation {
  /** Смертоносность (Crit) */
  crit: number;
  /** Мастерство (Specialization) */
  specialization: number;
  /** Сноровка (Swiftness) */
  swiftness: number;
  necklace: string;
  earrings: string;
  rings: string;
  braceletTips: string[];
  summary: string;
}

export type ArkPassiveCategory = 'evolution' | 'enlightenment' | 'leap';

export interface ArkPassiveNode {
  id: string;
  category: ArkPassiveCategory;
  tier: 1 | 2 | 3 | 4 | 5;
  name: LocalizedName;
  iconKey?: string;
  /** Вложенный уровень узла в этой сборке */
  points: number;
  /** Максимальный уровень узла */
  maxPoints: number;
  /** Стоимость 1 уровня узла в очках ветки (например: 1, 10, 15 в Экспансии; 8/24/2 в Становлении; 4/2/10 в Прогрессе) */
  pointCostPerRank?: number;
  /** Итого потрачено очков ветки на этот узел (points * pointCostPerRank) */
  spentPoints?: number;
  effect: string;
  /** Выделяет ключевые узлы специализации */
  highlight?: boolean;
  critBonusPct?: number;
  cdrBonusPct?: number;
}

export interface ArkPassiveBranch {
  /** Фактически вложено очков в ветке (140 / 100 / 70) */
  totalPoints: number;
  /** Максимальный бюджет ветки в игре (140 / 101 / 70) */
  maxBudget?: number;
  summary: string;
  nodes: ArkPassiveNode[];
}

export interface ArkPassiveTreeData {
  evolution: ArkPassiveBranch;
  enlightenment: ArkPassiveBranch;
  leap: ArkPassiveBranch;
}

export type ArkGridSlotType = 'sun' | 'moon' | 'star';

export type ArkGridCategory = 'order' | 'chaos';

export interface ArkGridThreshold {
  points: number;
  effect: string;
}

export interface ArkGridCore {
  id: string;
  category: ArkGridCategory;
  slot: ArkGridSlotType;
  /** Order core index ('1', '2', or '3') composing 111 / 222 / 333 builds */
  code?: '1' | '2' | '3';
  name: LocalizedName;
  iconKey?: string;
  minPointsThreshold?: number;
  thresholds?: ArkGridThreshold[];
  summary: string;
  gameplayImpact: string;
  /** Маркер актуальности русской локализации ядра */
  localizationStatus?: 'verified-ru' | 'community-ru';
}

export interface ArkGridBuild {
  coreId: CoreId;
  title: LocalizedName;
  subtitle: string;
  /** Sun / Moon / Star Order cores composing 111 / 222 / 333 builds */
  orderCores: ArkGridCore[];
  /** Recommended Chaos cores / Astrogem priorities */
  chaosCores: ArkGridCore[];
  activationNote: string;
  /** Recommended Astrogem (Руниты) threshold and slot guidance */
  astrogemNote?: string;
  synergySummary: string;
  pros: string[];
  cons: string[];
}

export type HypeLevel = 0 | 3 | 'exhaustion';

export interface HypePhaseSpec {
  level: HypeLevel;
  name: LocalizedName;
  /** Base duration in seconds or formula string (e.g. "20 сек" or "Зависит от расхода Ки") */
  durationLabel: string;
  durationSec?: number;
  recoveryLabel?: string;
  attackPowerBonusPct?: number;
  attackSpeedBonusPct?: number;
  cdrBonusPct?: number;
  kiRegenBonusPct?: number;
  kiPoolBehavior: string;
  /** Accent hint token or hex color for timeline visualization */
  accentColor: string;
  tacticalUsage: string;
}

export type EnergyState = 'full' | 'high' | 'low' | 'dominion' | 'exhaustion';

export interface RotationStep {
  id: string;
  order: number;
  /** Relative start timestamp in seconds within the rotation window */
  timestampSec: number;
  /** Visual cast/channel duration in seconds for timeline bars */
  durationSec: number;
  /** Краткое название боевой фазы для группировки шагов ротации */
  phaseLabel?: string;
  skillId: string;
  skillName: LocalizedName;
  iconKey: string;
  hypeLevel: HypeLevel;
  energyState?: EnergyState;
  /** True when the skill lands inside the active buff / burst window */
  isBuffWindow?: boolean;
  /** True for flagship burst skills (World Decimation, Energy Blast, Hyper Awakening, etc.) */
  isKeyBurst?: boolean;
  /** True when a step inside an Ардопин-Х window does NOT receive its buff (e.g. Hyper Awakening, stance toggle) */
  ardopinExcluded?: boolean;
  /** Optional animation cancel or spacing cue */
  cancelHint?: string;
  /** Optional Hype budget delta in seconds (negative for Force casts, positive for RS 333 Energy Bullet) */
  hypeTimeDeltaSec?: number;
  /** Остаток динамического бюджета 3-й ступени Силы в секундах (200..0) */
  hypeBudgetSec?: number;
  /** Optional Shen star stage for Supreme Art steps (0 to 3) */
  shenStars?: 0 | 1 | 2 | 3;
  /** Текущее значение шкалы энергии шэнь (0..30 000) */
  shenValue?: number;
  /** Точное количество стаков Адреналина на шаге (0..6) */
  adrenalineStacks: number;
  /** Состояние эффекта «Предназначение» / Ядер Порядка на шаге (чистый русский) */
  destinyState: string;
  note: string;
}

export type RotationContext =
  | 'opener'
  | 'standard-cycle'
  | 'short-window'
  | 'recovery'
  | 'hyper-awakening';

export interface ArdopinWindow {
  /** Момент активации «Ардопин-Х» на шкале ротации (сек) */
  startSec: number;
  /** Длительность действия зелья (10,0 сек в актуальной версии игры) */
  durationSec: number;
  /** Короткая подпись полосы действия на шкале */
  label: string;
}

export interface RotationScenario {
  id: string;
  title: string;
  context: RotationContext;
  applicableCores: CoreId[];
  totalDurationSec: number;
  buffWindowSec?: {
    start: number;
    end: number;
    label: string;
  };
  /** Окно действия боевого зелья «Ардопин-Х» (10 с) на шкале времени */
  ardopinWindow?: ArdopinWindow;
  summary: string;
  coreDifferences?: string;
  steps: RotationStep[];
}

export type RaidBossId = 'serca' | 'cathedral' | 'belgardin';
export type RaidGateId = 'g1' | 'g2';
export type RaidDifficultyId = 'heroic' | 'nightmare';
export type BuildKey = `${SpecId}-${CoreId}`;

export interface BossPhaseMarker {
  /** Порог ХП или таймер механики (например, «~60% ХП · ≥91 с») */
  trigger: string;
  /** Длительность паузы или эффект (например, «36 с», «отхил +6%») */
  duration: string;
  /** Короткое действие для игрока (1 лаконичная фраза) */
  action: string;
  emphasis?: 'phase' | 'window' | 'warning';
}

export interface BossArdopinTiming {
  /** Роль окна: «Старт · ~100% ХП», «Мид-файт · ~53% ХП», «Финал · ~22% ХП» */
  slot: string;
  /** Когда именно пить «Ардопин-Х» (ХП / после какой механики) */
  when: string;
  /** Короткое примечание по отмене Силы или отличиям режима */
  note: string;
  /** Ключевые усиленные умения внутри 10 с «Ардопина-Х» */
  skillIds: string[];
  /** Интерактивный сценарий для загрузки на шкалу ротации */
  scenario: RotationScenario;
}

export interface BossGatePlan {
  gateId: RaidGateId;
  gateLabel: string;
  difficultyNote: Record<RaidDifficultyId, string>;
  phases: Record<RaidDifficultyId, BossPhaseMarker[]>;
  hyperRule: Record<SpecId, string>;
  windowsByBuild: Record<BuildKey, BossArdopinTiming[]>;
}

export interface RaidBossGuide {
  id: RaidBossId;
  name: string;
  subtitle: string;
  difficultyLabels: Record<RaidDifficultyId, string>;
  gates: [BossGatePlan, BossGatePlan];
}

export type DpsProfile =
  | 'burst'
  | 'hybrid-burst'
  | 'sustain-burst'
  | 'high-apm-sustain';

export interface CoreComparisonMetrics {
  dpsProfile: DpsProfile;
  dpsProfileLabel: string;
  /** 1–10 scale */
  burstRating: number;
  /** 1–10 scale */
  sustainRating: number;
  /** 1–10 scale (10 = hardest execution) */
  difficultyRating: number;
  /** 1–10 scale (10 = most punishing on boss phase transitions / DR) */
  timingSensitivity: number;
  /** 1–10 scale */
  mobilityRating: number;
  /** 1–10 scale (stagger, destruction, counters) */
  utilityRating: number;
  recommendedFor: string;
}

export interface BuildConfig {
  id: `${SpecId}-${CoreId}`;
  spec: SpecId;
  core: CoreId;
  title: string;
  tagline: string;
  overview: string;
  patchVersion: string;
  metrics: CoreComparisonMetrics;
  stats: StatAllocation;
  engravings: EngravingEntry[];
  /** All equipped skills: 8 normal skills + Awakening + Hyper Awakening + Hyper (T) Skill */
  skills: SkillEntry[];
  /** Prioritized 11-gem setup */
  gems: GemEntry[];
  arkPassive: ArkPassiveTreeData;
  arkGrid: ArkGridBuild;
  rotations: RotationScenario[];
  keyBreakpoints: string[];
  notes?: string[];
  /** Готовые коды импорта сборки и ссылки на сообщения авторов в Discord */
  buildCodes?: BuildCodeVariant[];
  /** Пояснение для сборок без кода (например, SA 111) */
  buildCodeUnavailableNote?: string;
  /** Общая ссылка сравнения вариантов (например, «Пламя войны» vs «Безграничная мощь») */
  buildChoiceGuideLabel?: string;
  buildChoiceGuideUrl?: string;
  /** Варианты Ст. 5 Экспансии для сборок SA 222 и SA 333 */
  evoT5Variants?: Record<EvolutionT5Id, EvolutionT5VariantData>;
}

export type RaidTipCategory =
  | 'hype-management'
  | 'burst-windows'
  | 'stagger-destruction'
  | 'counters-survival'
  | 'common-mistakes';

export interface RaidTip {
  id: string;
  category: RaidTipCategory;
  specs: SpecId[];
  cores?: CoreId[];
  severity: 'essential' | 'advanced' | 'mistake';
  title: string;
  summary: string;
  details: string[];
  doAction?: string;
  dontAction?: string;
}

export interface CritSourceDefault {
  id: string;
  label: LocalizedName;
  critPct: number;
  defaultEnabled: boolean;
  note?: string;
}

export interface TrackedSkillCooldown {
  skillId: string;
  name: LocalizedName;
  iconKey: string;
  baseCooldownSec: number;
  defaultCdGemLevel: number;
  usesQuickRecharge?: boolean;
  /** Плоское изменение КД от трипода в секундах (например, -6 на Алой хризантеме, +5 на Пламенном танце) */
  tripodCdDeltaSec?: number;
  /** Применяется ли Самоцвет предвечного огня (false для Мерцающего шага, Архиумений и Пробуждений) */
  usesCdGem?: boolean;
  /** Роль умения для точного расчёта отката Т4 */
  skillRole?: 'force' | 'martial' | 'tskill' | 'awakening' | 'hyper';
  /** Точный прирост энергии шэнь (шкала 30 000, с «Первозданной энергией» 5/5) */
  shenGain?: number;
  note?: string;
}

export interface CalculatorDefaults {
  spec: SpecId;
  critStat: number;
  specializationStat: number;
  swiftnessStat: number;
  /** Lost Ark Crit stat -> Crit Rate % coefficient (~0.03578% per point) */
  critStatToPctFactor: number;
  /** Lost Ark Swiftness -> Cooldown Reduction % coefficient (~0.021473% per point) */
  swiftnessToCdrFactor: number;
  /** Lost Ark Swiftness -> Attack/Move Speed % coefficient (~0.01717% per point) */
  swiftnessToSpeedFactor: number;
  /** Снижение КД 3-й ступени Силы % (33,25% с узлом Т4 «Безграничная сила» 3/3) */
  hypeCdrByLevel: { 3: number };
  /** Hype duration in seconds (at Hype 3 for RS or full window for EO) */
  hypeDurationSec: number;
  /** Base Hype recovery duration in seconds before Specialization / Swiftness scaling */
  hypeRecoveryBaseSec: number;
  /** Spec-specific Specialization scaling formula notes for the calculator panel */
  specScalingNotes: string;
  critSources: CritSourceDefault[];
  trackedSkills: TrackedSkillCooldown[];
}

export interface SpecProfile {
  id: SpecId;
  name: LocalizedName;
  shortLabel: 'RS' | 'EO' | 'SA';
  archetype: string;
  bannerArtPath: string;
  accentHex: string;
  summary: string;
  identityMechanic: string;
  strengths: string[];
  weaknesses: string[];
  hypePhases: HypePhaseSpec[];
  calculatorDefaults: CalculatorDefaults;
}

export interface GlossaryEntry {
  id: string;
  category:
    | 'spec'
    | 'mechanic'
    | 'skill'
    | 'engraving'
    | 'rune'
    | 'ark-passive'
    | 'ark-grid'
    | 'stat';
  name: LocalizedName;
  iconKey?: string;
  description: string;
}
