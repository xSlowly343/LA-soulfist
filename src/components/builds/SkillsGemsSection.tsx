import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Flame,
  Info,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import { GameIcon } from '@/components/layout/GameIcon';
import type {
  BuildConfig,
  GemEntry,
  RuneRarity,
  SkillEntry,
  StaggerLevel,
  SuperArmorType,
} from '@/types/soulfist';

export interface SkillsGemsSectionProps {
  build: BuildConfig;
}

type SkillFilterId = 'all' | 'damage' | 'counter' | 'stagger' | 'destruction' | 'utility';

const SKILL_FILTERS: readonly { id: SkillFilterId; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'damage', label: 'Урон' },
  { id: 'counter', label: 'Контратака' },
  { id: 'stagger', label: 'Изнурение' },
  { id: 'destruction', label: 'Разрушение' },
  { id: 'utility', label: 'Синергия и бафф' },
] as const;

const STAGGER_RU: Record<StaggerLevel, string | null> = {
  none: null,
  low: 'Изнурение: низкое',
  mid: 'Изнурение: среднее',
  'mid-high': 'Изнурение: выше среднего',
  high: 'Изнурение: высокое',
  highest: 'Изнурение: максимальное',
};

const SUPER_ARMOR_RU: Record<SuperArmorType, string | null> = {
  none: null,
  paralysis: 'Стойкость: паралич',
  push: 'Стойкость: отбрасывание',
  debuff: 'Иммунитет к контролю',
};

const RUNE_RARITY_META: Record<RuneRarity, { label: string; colorVar: string }> = {
  mythic: { label: 'Миф.', colorVar: 'var(--rarity-mythic)' },
  relic: { label: 'Реликт.', colorVar: 'var(--rarity-relic)' },
  legendary: { label: 'Легенд.', colorVar: 'var(--rarity-legendary)' },
  epic: { label: 'Эпич.', colorVar: 'var(--rarity-epic)' },
  rare: { label: 'Редк.', colorVar: 'var(--rarity-rare)' },
  uncommon: { label: 'Необыч.', colorVar: 'var(--rarity-uncommon)' },
};

const GEM_PRIORITY_RU: Record<GemEntry['priority'], string> = {
  core: 'Приоритет 1',
  high: 'Высокий',
  medium: 'Средний',
  flex: 'Вариативно',
};

function matchesFilter(skill: SkillEntry, filter: SkillFilterId): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'damage':
      return (
        skill.tags.includes('burst') ||
        skill.tags.includes('sustain') ||
        skill.gems.includes('damage') ||
        (skill.damageSharePct ?? 0) > 0
      );
    case 'counter':
      return skill.category === 'counter' || skill.tags.includes('counter');
    case 'stagger':
      return (
        skill.tags.includes('stagger') ||
        Boolean(skill.stagger && skill.stagger !== 'none')
      );
    case 'destruction':
      return skill.tags.includes('destruction') || (skill.destruction ?? 0) > 0;
    case 'utility':
      return (
        skill.category === 'buff' ||
        skill.category === 'synergy' ||
        skill.tags.includes('buff') ||
        skill.tags.includes('synergy')
      );
  }
}

function isSpecialSkill(skill: SkillEntry): boolean {
  return (
    skill.category === 'hyper-skill' ||
    skill.category === 'awakening' ||
    skill.category === 'hyper-awakening'
  );
}

function getSpecialCategoryLabel(category: SkillEntry['category']): string | null {
  switch (category) {
    case 'hyper-skill':
      return 'Гиперумение (T)';
    case 'awakening':
      return 'Пробуждение (V)';
    case 'hyper-awakening':
      return 'Гиперпробуждение';
    default:
      return null;
  }
}

function resolveGemIconKey(gem: GemEntry): string {
  if (gem.iconKey) return gem.iconKey;
  const level = gem.recommendedLevel ?? 10;
  const clamped = level <= 7 ? 7 : level === 8 ? 8 : level === 9 ? 9 : 10;
  return gem.type === 'damage' ? `t4-dmg-${clamped}` : `t4-cd-${clamped}`;
}

interface SkillInspectSelection {
  skillId: string;
  mode: 'tripod' | 'rune';
  tripodIndex?: number;
}

export function SkillsGemsSection({ build }: SkillsGemsSectionProps) {
  const { formatTerm, getSecondaryTerm } = useGuide();
  const [activeFilter, setActiveFilter] = useState<SkillFilterId>('all');
  const [selection, setSelection] = useState<SkillInspectSelection | null>(null);

  // Reset inspection panel when switching build/spec/core
  useEffect(() => {
    setSelection(null);
  }, [build.id]);

  // Close active tripod/rune inspector on Escape (WCAG 1.4.13)
  useEffect(() => {
    if (!selection) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelection(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selection]);

  const filterCounts = useMemo(() => {
    const counts: Record<SkillFilterId, number> = {
      all: build.skills.length,
      damage: 0,
      counter: 0,
      stagger: 0,
      destruction: 0,
      utility: 0,
    };
    for (const skill of build.skills) {
      if (matchesFilter(skill, 'damage')) counts.damage += 1;
      if (matchesFilter(skill, 'counter')) counts.counter += 1;
      if (matchesFilter(skill, 'stagger')) counts.stagger += 1;
      if (matchesFilter(skill, 'destruction')) counts.destruction += 1;
      if (matchesFilter(skill, 'utility')) counts.utility += 1;
    }
    return counts;
  }, [build.skills]);

  const filteredSkills = useMemo(
    () => build.skills.filter((skill) => matchesFilter(skill, activeFilter)),
    [build.skills, activeFilter],
  );

  const normalSkills = useMemo(
    () => filteredSkills.filter((skill) => !isSpecialSkill(skill)),
    [filteredSkills],
  );

  const specialSkills = useMemo(
    () => filteredSkills.filter((skill) => isSpecialSkill(skill)),
    [filteredSkills],
  );

  const damageGemsCount = build.gems.filter((gem) => gem.type === 'damage').length;
  const cooldownGemsCount = build.gems.filter((gem) => gem.type === 'cooldown').length;

  const toggleTripodInspect = (skillId: string, tripodIndex: number) => {
    setSelection((prev) =>
      prev &&
      prev.skillId === skillId &&
      prev.mode === 'tripod' &&
      prev.tripodIndex === tripodIndex
        ? null
        : { skillId, mode: 'tripod', tripodIndex },
    );
  };

  const toggleRuneInspect = (skillId: string) => {
    setSelection((prev) =>
      prev && prev.skillId === skillId && prev.mode === 'rune'
        ? null
        : { skillId, mode: 'rune' },
    );
  };

  const renderSkillCard = (skill: SkillEntry) => {
    const secondary = getSecondaryTerm(skill.name);
    const specialLabel = getSpecialCategoryLabel(skill.category);
    const staggerText = skill.stagger ? STAGGER_RU[skill.stagger] : null;
    const armorText = skill.superArmor ? SUPER_ARMOR_RU[skill.superArmor] : null;
    const isCounter = skill.category === 'counter' || skill.tags.includes('counter');

    const activeInspect =
      selection && selection.skillId === skill.id ? selection : null;
    const inspectedTripod =
      activeInspect?.mode === 'tripod' && typeof activeInspect.tripodIndex === 'number'
        ? skill.tripods[activeInspect.tripodIndex]
        : null;

    return (
      <article key={skill.id} className="anikka-panel p-4 sm:p-5">
        {/* Top row: Icon, Title, Level, CD, Gems, Codex link */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <GameIcon
                iconKey={skill.iconKey}
                category="skills"
                label={skill.name.ru}
                size={52}
                rounded="md"
              />
              <span
                aria-label={`Уровень умения ${skill.level}`}
                className="font-tabular absolute -right-1.5 -bottom-1.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[11px] font-medium leading-none text-[var(--color-ink)]"
              >
                {skill.level}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base font-semibold leading-snug text-[var(--color-ink)] sm:text-lg">
                  {formatTerm(skill.name)}
                </h4>
                {specialLabel && (
                  <span className="rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
                    {specialLabel}
                  </span>
                )}
              </div>

              {secondary && (
                <p className="mt-0.5 text-xs text-[var(--color-muted)]">{secondary}</p>
              )}

              <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
                {skill.roleSummary}
              </p>
            </div>
          </div>

          {/* Meta badges: Cooldown, T4 Gems, Codex Link */}
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
            {typeof skill.baseCooldownSec === 'number' && skill.baseCooldownSec > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-1 font-tabular text-xs text-[var(--color-ink-2)]">
                <Clock className="h-3.5 w-3.5 text-[var(--color-muted)]" aria-hidden="true" />
                <span>{skill.baseCooldownSec}с</span>
              </span>
            )}

            {skill.gems.includes('damage') && (
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-1 text-xs font-medium text-[var(--gem-damage)]">
                <GameIcon
                  iconKey="t4-dmg-10"
                  category="gems"
                  label="Самоцвет неумолимого рока"
                  size={18}
                  rounded="sm"
                />
                <span>Урон</span>
              </span>
            )}

            {skill.gems.includes('cooldown') && (
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-1 text-xs font-medium text-[var(--gem-cooldown)]">
                <GameIcon
                  iconKey="t4-cd-10"
                  category="gems"
                  label="Самоцвет предвечного огня"
                  size={18}
                  rounded="sm"
                />
                <span>КД</span>
              </span>
            )}

            {skill.codexUrl && (
              <a
                href={skill.codexUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Открыть умение ${skill.name.ru} в Lost Ark Codex RU`}
                className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]"
              >
                <span>Codex</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Core delta callout (111 / 222 / 333 modification) */}
        {skill.coreDeltaNote && (
          <div className="mt-3 flex items-start gap-2.5 rounded-[var(--radius-sm)] border-l-2 border-[var(--color-accent)] bg-[var(--accent-subtle)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-ink)]">
            <Sparkles
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold text-[var(--color-accent)]">
                {build.core === 'base' ? 'Особенность сборки База: ' : `Влияние ядер ${build.core}: `}
              </span>
              <span className="text-[var(--color-ink-2)]">{skill.coreDeltaNote}</span>
            </div>
          </div>
        )}

        {/* Tags & DPS share bar */}
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {skill.skillSchool === 'force' && (
              <span className="rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--color-accent)]">
                {typeof skill.hypeTimeCostSec === 'number' && skill.hypeTimeCostSec > 0
                  ? `Сила (-${skill.hypeTimeCostSec}с)`
                  : 'Сила'}
              </span>
            )}
            {skill.skillSchool === 'martial' && (
              <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink-2)]">
                Боевое искусство
              </span>
            )}
            {isCounter && (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--status-info)]">
                <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Контратака</span>
              </span>
            )}
            {staggerText && (
              <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-seal)]">
                {staggerText}
              </span>
            )}
            {typeof skill.destruction === 'number' && skill.destruction > 0 && (
              <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 font-tabular text-xs font-medium text-[var(--status-warning)]">
                Разрушение Ур. {skill.destruction}
              </span>
            )}
            {armorText && (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs text-[var(--color-ink-2)]">
                <Shield className="h-3.5 w-3.5 text-[var(--color-muted)]" aria-hidden="true" />
                <span>{armorText}</span>
              </span>
            )}
          </div>

          {typeof skill.damageSharePct === 'number' && skill.damageSharePct > 0 && (
            <div className="flex items-center gap-2.5 sm:min-w-[190px]">
              <span className="shrink-0 text-xs text-[var(--color-muted)]">Доля урона</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-paper)]">
                <div
                  className="h-full rounded-[var(--radius-pill)] bg-[var(--color-accent)]"
                  style={{ width: `${Math.min(100, Math.max(4, skill.damageSharePct * 2.5))}%` }}
                />
              </div>
              <span className="font-tabular shrink-0 text-xs font-medium text-[var(--color-ink)]">
                {skill.damageSharePct}%
              </span>
            </div>
          )}
        </div>

        {/* Interactive Tripods & Rune Row */}
        {(skill.tripods.length > 0 || skill.rune) && (
          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              {skill.tripods.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {skill.tripodCode && (
                    <span
                      aria-label={`Код триподов ${skill.tripodCode}`}
                      className="font-tabular shrink-0 rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2 py-1 text-xs font-medium text-[var(--color-ink)]"
                    >
                      {skill.tripodCode}
                    </span>
                  )}

                  {skill.tripods.map((tripod, idx) => {
                    const isSelected =
                      activeInspect?.mode === 'tripod' && activeInspect.tripodIndex === idx;
                    return (
                      <button
                        key={`${skill.id}-t-${tripod.tier}-${tripod.slot}`}
                        type="button"
                        onClick={() => toggleTripodInspect(skill.id, idx)}
                        aria-expanded={isSelected}
                        className={`inline-flex min-h-11 max-w-full items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-2 text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                          isSelected
                            ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        <span className="font-tabular shrink-0 text-[var(--color-seal)]">
                          {tripod.tier}-{tripod.slot}
                        </span>
                        <span className="truncate">{tripod.name.ru}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {skill.rune && (
                <button
                  type="button"
                  onClick={() => toggleRuneInspect(skill.id)}
                  aria-expanded={activeInspect?.mode === 'rune'}
                  className={`inline-flex min-h-11 max-w-full shrink-0 items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-2 text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                    activeInspect?.mode === 'rune'
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                      : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <GameIcon
                    iconKey={skill.rune.iconKey}
                    category="runes"
                    label={skill.rune.name.ru}
                    size={22}
                    rounded="sm"
                  />
                  <span className="truncate text-[var(--color-ink)]">
                    {formatTerm(skill.rune.name)}
                  </span>
                  <span
                    className="shrink-0 font-medium"
                    style={{ color: RUNE_RARITY_META[skill.rune.rarity].colorVar }}
                  >
                    {RUNE_RARITY_META[skill.rune.rarity].label}
                  </span>
                </button>
              )}
            </div>

            {/* Accessible inline inspector panel (click/Enter/Space + Escape to close, touch-safe) */}
            {inspectedTripod && (
              <div
                role="region"
                aria-label={`Подробности трипода ${inspectedTripod.name.ru}`}
                className="mt-3 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      <span className="font-tabular mr-2 text-[var(--color-seal)]">
                        Ряд {inspectedTripod.tier}, слот {inspectedTripod.slot}
                      </span>
                      <span>{formatTerm(inspectedTripod.name)}</span>
                    </p>
                    {getSecondaryTerm(inspectedTripod.name) && (
                      <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                        {getSecondaryTerm(inspectedTripod.name)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelection(null)}
                    aria-label="Закрыть описание трипода"
                    className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:text-[var(--color-ink)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {inspectedTripod.effect}
                </p>

                {inspectedTripod.alternative && (
                  <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                    <span className="font-semibold text-[var(--color-seal)]">
                      Рейдовая альтернатива (слот {inspectedTripod.alternative.slot}):{' '}
                    </span>
                    <span className="font-medium text-[var(--color-ink)]">
                      {formatTerm(inspectedTripod.alternative.name)}
                    </span>
                    <span>: {inspectedTripod.alternative.reason}</span>
                  </div>
                )}
              </div>
            )}

            {activeInspect?.mode === 'rune' && skill.rune && (
              <div
                role="region"
                aria-label={`Подробности руны ${skill.rune.name.ru}`}
                className="mt-3 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <GameIcon
                      iconKey={skill.rune.iconKey}
                      category="runes"
                      label={skill.rune.name.ru}
                      size={28}
                    />
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-ink)]">
                        Руна {formatTerm(skill.rune.name)}
                      </p>
                      {getSecondaryTerm(skill.rune.name) && (
                        <p className="text-xs text-[var(--color-muted)]">
                          {getSecondaryTerm(skill.rune.name)}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelection(null)}
                    aria-label="Закрыть описание руны"
                    className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:text-[var(--color-ink)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {skill.rune.reason}
                </p>
              </div>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <section
      id="skills"
      aria-labelledby="skills-gems-heading"
      className="mx-auto max-w-[1360px] px-4 pt-14 pb-10 sm:px-6 sm:pt-20 sm:pb-12"
    >
      <div className="anikka-divider mb-12" aria-hidden="true" />

      <div className="mb-6 max-w-[740px]">
        <h2
          id="skills-gems-heading"
          className="font-display-anikka text-[1.875rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.25rem] lg:text-[2.5rem]"
        >
          Умения, триподы, руны и самоцветы
        </h2>
        <p className="prose-measure mt-3 text-base leading-relaxed text-[var(--color-ink-2)]">
          Нажмите на любой трипод или руну, чтобы посмотреть подробный эффект и рейдовую
          альтернативу.
        </p>
      </div>

      {/* Role filter pills (dedicated row keeps all 6 pills on 1 line at 1280px) */}
      <div
        role="group"
        aria-label="Фильтр умений по назначению"
        className="mb-6 flex flex-wrap items-center gap-2"
      >
        {SKILL_FILTERS.map((filter) => {
          const isSelected = activeFilter === filter.id;
          const count = filterCounts[filter.id];
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => setActiveFilter(filter.id)}
              aria-pressed={isSelected}
              className={`inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-3.5 py-2 text-sm font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                isSelected
                  ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                  : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
              }`}
            >
              <span>{filter.label}</span>
              <span
                className={`font-tabular text-xs ${
                  isSelected ? 'text-[var(--color-accent-ink)]' : 'text-[var(--color-muted)]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty filter state */}
      {filteredSkills.length === 0 ? (
        <div className="anikka-panel flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-seal)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-base font-semibold text-[var(--color-ink)]">
                Нет умений по выбранному фильтру
              </p>
              <p className="mt-1 text-sm text-[var(--color-ink-2)]">
                В текущей конфигурации нет умений с этим тегом. Сбросьте фильтр, чтобы увидеть всю
                панель.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold leading-6 text-[var(--color-accent-ink)] transition-colors duration-[var(--dur-short)] active:translate-y-px"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Сбросить фильтр</span>
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 8 Normal Skills */}
          {normalSkills.length > 0 && (
            <div>
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 className="font-display-anikka text-2xl font-semibold text-[var(--color-ink)]">
                  Основные умения
                </h3>
                <span className="font-tabular text-xs text-[var(--color-muted)]">
                  Показано {normalSkills.length}
                </span>
              </div>
              <div className="space-y-3">{normalSkills.map(renderSkillCard)}</div>
            </div>
          )}

          {/* Hyper Skill (T) + Awakening + Hyper Awakening */}
          {specialSkills.length > 0 && (
            <div>
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 className="font-display-anikka text-2xl font-semibold text-[var(--color-ink)]">
                  Гиперумение и Пробуждение
                </h3>
                <span className="font-tabular text-xs text-[var(--color-muted)]">
                  Показано {specialSkills.length}
                </span>
              </div>
              <div className="space-y-3">{specialSkills.map(renderSkillCard)}</div>
            </div>
          )}
        </div>
      )}

      {/* Dedicated 11 T4 Gems Grid */}
      <div className="mt-12 border-t border-[var(--color-rule)] pt-10">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-display-anikka text-2xl font-semibold text-[var(--color-ink)] sm:text-[1.75rem]">
              11 самоцветов Т4
            </h3>
            <p className="mt-1 text-sm text-[var(--color-ink-2)]">
              Самоцветы неумолимого рока (урон) и Самоцветы предвечного огня (сокращение перезарядки)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-tabular text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-1 text-[var(--gem-damage)]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Урон: {damageGemsCount}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-1 text-[var(--gem-cooldown)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>КД: {cooldownGemsCount}</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {build.gems.map((gem, index) => {
            const isDamage = gem.type === 'damage';
            const gemIconKey = resolveGemIconKey(gem);
            const secondary = getSecondaryTerm(gem.skillName);

            return (
              <div
                key={`${gem.skillId}-${gem.type}-${index}`}
                className="anikka-panel flex items-start gap-3.5 p-4"
              >
                <GameIcon
                  iconKey={gemIconKey}
                  category="gems"
                  label={
                    isDamage
                      ? 'Самоцвет неумолимого рока'
                      : 'Самоцвет предвечного огня'
                  }
                  size={44}
                  rounded="md"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold"
                      style={{
                        color: isDamage ? 'var(--gem-damage)' : 'var(--gem-cooldown)',
                      }}
                    >
                      {isDamage ? 'Неумолимый рок (Урон)' : 'Предвечный огонь (КД)'}
                    </span>

                    <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)]">
                      Ур. {gem.recommendedLevel ?? 8}
                    </span>
                  </div>

                  <p className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
                    {formatTerm(gem.skillName)}
                  </p>
                  {secondary && (
                    <p className="text-xs text-[var(--color-muted)]">{secondary}</p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ink-2)]">
                      {GEM_PRIORITY_RU[gem.priority]}
                    </span>
                  </div>

                  {gem.breakpointNote && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {gem.breakpointNote}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
