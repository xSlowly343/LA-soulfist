import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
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

type SkillFilterId = 'all' | 'counter' | 'stagger' | 'destruction' | 'synergy';

const SKILL_FILTERS: readonly { id: SkillFilterId; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'counter', label: 'Контратака' },
  { id: 'stagger', label: 'Изнурение' },
  { id: 'destruction', label: 'Разрушение' },
  { id: 'synergy', label: 'Синергия' },
] as const;

const STAGGER_RU: Record<StaggerLevel, string | null> = {
  none: null,
  low: 'Изнурение: низк.',
  mid: 'Изнурение: средн.',
  'mid-high': 'Изнурение: выше ср.',
  high: 'Изнурение: высок.',
  highest: 'Изнурение: макс.',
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

const TRIPOD_TIER_STYLE: Record<1 | 2 | 3, { color: string; bg: string; border: string }> = {
  1: {
    color: 'var(--status-info)',
    bg: 'color-mix(in oklch, var(--status-info) 16%, var(--color-paper))',
    border: 'color-mix(in oklch, var(--status-info) 46%, var(--color-rule))',
  },
  2: {
    color: 'var(--status-success)',
    bg: 'color-mix(in oklch, var(--status-success) 16%, var(--color-paper))',
    border: 'color-mix(in oklch, var(--status-success) 46%, var(--color-rule))',
  },
  3: {
    color: 'var(--color-seal)',
    bg: 'color-mix(in oklch, var(--color-seal) 16%, var(--color-paper))',
    border: 'color-mix(in oklch, var(--color-seal) 46%, var(--color-rule))',
  },
};

const GEM_PRIORITY_RU: Record<GemEntry['priority'], string> = {
  core: 'Приоритет 1',
  high: 'Высокий',
  medium: 'Средний',
  flex: 'Гибкий',
};

function matchesFilter(skill: SkillEntry, filter: SkillFilterId): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'counter':
      return skill.category === 'counter' || skill.tags.includes('counter');
    case 'stagger':
      return (
        skill.tags.includes('stagger') ||
        Boolean(skill.stagger && skill.stagger !== 'none')
      );
    case 'destruction':
      return skill.tags.includes('destruction') || (skill.destruction ?? 0) > 0;
    case 'synergy':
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
      return 'Т-умение';
    case 'awakening':
      return 'Пробуждение';
    case 'hyper-awakening':
      return 'Гипер';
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

function resolveGemSkillIconKey(gem: GemEntry): string {
  return gem.skillIconKey || gem.skillId;
}

export function SkillsGemsSection({ build }: SkillsGemsSectionProps) {
  const { formatTerm, getSecondaryTerm } = useGuide();
  const [activeFilter, setActiveFilter] = useState<SkillFilterId>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [selectedGemKey, setSelectedGemKey] = useState<string | null>(null);

  // Reset inspector when switching spec/core
  useEffect(() => {
    setSelectedSkillId(null);
    setSelectedGemKey(null);
    setActiveFilter('all');
  }, [build.id]);

  // Dismiss skill / gem inspector on Escape (WCAG 1.4.13)
  useEffect(() => {
    if (!selectedSkillId && !selectedGemKey) return;
    const onKeyDown = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedSkillId(null);
        setSelectedGemKey(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectedSkillId, selectedGemKey]);

  // Index gems by skillId for instant inline row matching
  const gemsBySkillId = useMemo(() => {
    const map = new Map<string, { damage?: GemEntry; cooldown?: GemEntry }>();
    for (const gem of build.gems) {
      const existing = map.get(gem.skillId) ?? {};
      if (gem.type === 'damage') {
        existing.damage = gem;
      } else {
        existing.cooldown = gem;
      }
      map.set(gem.skillId, existing);
    }
    return map;
  }, [build.gems]);

  const allNormalSkills = useMemo(
    () => build.skills.filter((skill) => !isSpecialSkill(skill)),
    [build.skills],
  );

  const allSpecialSkills = useMemo(
    () => build.skills.filter((skill) => isSpecialSkill(skill)),
    [build.skills],
  );

  const normalSkillIdSet = useMemo(
    () => new Set(allNormalSkills.map((s) => s.id)),
    [allNormalSkills],
  );

  const allSkillIdSet = useMemo(
    () => new Set(build.skills.map((s) => s.id)),
    [build.skills],
  );

  // Non-8-skill gems (e.g. SA Identity Z «Путь Отрешения / Венец отступника»)
  const specialIdentityGems = useMemo(
    () => build.gems.filter((gem) => !normalSkillIdSet.has(gem.skillId) && !allSkillIdSet.has(gem.skillId)),
    [build.gems, normalSkillIdSet, allSkillIdSet],
  );

  const filterCounts = useMemo(() => {
    const counts: Record<SkillFilterId, number> = {
      all: allNormalSkills.length,
      counter: 0,
      stagger: 0,
      destruction: 0,
      synergy: 0,
    };
    for (const skill of allNormalSkills) {
      if (matchesFilter(skill, 'counter')) counts.counter += 1;
      if (matchesFilter(skill, 'stagger')) counts.stagger += 1;
      if (matchesFilter(skill, 'destruction')) counts.destruction += 1;
      if (matchesFilter(skill, 'synergy')) counts.synergy += 1;
    }
    return counts;
  }, [allNormalSkills]);

  const filteredNormalSkills = useMemo(
    () => allNormalSkills.filter((skill) => matchesFilter(skill, activeFilter)),
    [allNormalSkills, activeFilter],
  );

  const selectedSkill = useMemo(
    () => build.skills.find((s) => s.id === selectedSkillId) ?? null,
    [build.skills, selectedSkillId],
  );

  const damageGems = useMemo(
    () => build.gems.filter((gem) => gem.type === 'damage'),
    [build.gems],
  );

  const cooldownGems = useMemo(
    () => build.gems.filter((gem) => gem.type === 'cooldown'),
    [build.gems],
  );

  const toggleSkillInspect = (skillId: string) => {
    setSelectedSkillId((prev) => (prev === skillId ? null : skillId));
  };

  const handleRowKeyDown = (event: KeyboardEvent<HTMLElement>, skillId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleSkillInspect(skillId);
    }
  };

  const renderInlineGemBadges = (skillId: string) => {
    const matched = gemsBySkillId.get(skillId);
    if (!matched?.damage && !matched?.cooldown) return null;

    return (
      <div className="flex shrink-0 items-center gap-1">
        {matched.damage && (
          <span
            title={`Самоцвет неумолимого рока (Урон) Ур. ${matched.damage.recommendedLevel ?? 8}`}
            aria-label={`Самоцвет урона уровень ${matched.damage.recommendedLevel ?? 8}`}
            className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border px-1.5 py-0.5 bg-[var(--color-paper)]"
            style={{
              borderColor: 'color-mix(in oklch, var(--gem-damage) 42%, var(--color-rule))',
            }}
          >
            <GameIcon
              iconKey={resolveGemIconKey(matched.damage)}
              category="gems"
              label="Самоцвет урона"
              size={16}
              rounded="xs"
              borderless
              decorative
            />
            <span className="font-tabular text-xs font-semibold leading-none text-[var(--gem-damage)]">
              {matched.damage.recommendedLevel ?? 8}
            </span>
          </span>
        )}

        {matched.cooldown && (
          <span
            title={`Самоцвет предвечного огня (КД) Ур. ${matched.cooldown.recommendedLevel ?? 8}`}
            aria-label={`Самоцвет перезарядки уровень ${matched.cooldown.recommendedLevel ?? 8}`}
            className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border px-1.5 py-0.5 bg-[var(--color-paper)]"
            style={{
              borderColor: 'color-mix(in oklch, var(--gem-cooldown) 42%, var(--color-rule))',
            }}
          >
            <GameIcon
              iconKey={resolveGemIconKey(matched.cooldown)}
              category="gems"
              label="Самоцвет перезарядки"
              size={16}
              rounded="xs"
              borderless
              decorative
            />
            <span className="font-tabular text-xs font-semibold leading-none text-[var(--gem-cooldown)]">
              {matched.cooldown.recommendedLevel ?? 8}
            </span>
          </span>
        )}
      </div>
    );
  };

  const renderGemTile = (gem: GemEntry, index: number) => {
    const isDamage = gem.type === 'damage';
    const gemKey = `${gem.skillId}-${gem.type}-${index}`;
    const isExpanded = selectedGemKey === gemKey;
    const gemIconKey = resolveGemIconKey(gem);
    const skillIconKey = resolveGemSkillIconKey(gem);
    const gemAccent = isDamage ? 'var(--gem-damage)' : 'var(--gem-cooldown)';
    const secondary = getSecondaryTerm(gem.skillName);

    return (
      <div
        key={gemKey}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onClick={() => setSelectedGemKey((prev) => (prev === gemKey ? null : gemKey))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedGemKey((prev) => (prev === gemKey ? null : gemKey));
          }
        }}
        className={`cursor-pointer rounded-[var(--radius-sm)] border px-2.5 py-2 transition-colors duration-[var(--dur-short)] ${
          isExpanded
            ? 'border-[var(--accent-border-strong)] bg-[var(--color-paper-3)]'
            : 'border-[var(--border-subtle)] bg-[var(--color-paper)] hover:border-[var(--accent-border)]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {/* Primary Authentic SKILL icon + overlaid Authentic T4 Gem icon */}
          <div className="relative shrink-0">
            <GameIcon
              iconKey={skillIconKey}
              category="skills"
              label={gem.skillName.ru}
              size={36}
              rounded="sm"
            />
            <span
              className="absolute -right-1.5 -bottom-1.5 inline-flex rounded-full bg-[var(--color-paper)] p-[1px]"
              aria-hidden="true"
            >
              <GameIcon
                iconKey={gemIconKey}
                category="gems"
                label={isDamage ? 'Самоцвет урона' : 'Самоцвет перезарядки'}
                size={18}
                rounded="full"
                borderColor={gemAccent}
                decorative
              />
            </span>
          </div>

          <div className="min-w-0 flex-1 pl-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-xs font-semibold text-[var(--color-ink)]">
                {formatTerm(gem.skillName)}
              </span>
              <span
                className="font-tabular shrink-0 text-xs font-semibold"
                style={{ color: gemAccent }}
              >
                Ур. {gem.recommendedLevel ?? 8}
              </span>
            </div>

            {gem.breakpointNote && (
              <p
                className={`mt-0.5 text-[11px] leading-snug text-[var(--color-muted)] ${
                  isExpanded ? '' : 'truncate'
                }`}
              >
                {gem.breakpointNote}
              </p>
            )}

            {isExpanded && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] text-[var(--color-ink-2)]">
                <span style={{ color: gemAccent }}>
                  {isDamage ? 'Неумолимый рок (Урон)' : 'Предвечный огонь (КД)'}
                </span>
                <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-1.5 py-0.5 text-[10px]">
                  {GEM_PRIORITY_RU[gem.priority]}
                </span>
                {secondary && <span className="text-[var(--color-muted)]">{secondary}</span>}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Row 2: Iconic Mokitoki 2x4 Skills & Inline Gems Card */}
      <div className="anikka-panel p-4 sm:p-5">
        {/* Card Header (Row 1) + Dedicated Single-Line Filter Bar (Row 2) */}
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)]">
            Навыки и самоцветы
          </h3>
          <span className="font-tabular shrink-0 whitespace-nowrap text-xs text-[var(--color-muted)]">
            {filteredNormalSkills.length} / {allNormalSkills.length}
          </span>
        </div>

        <div
          role="group"
          aria-label="Фильтр умений по назначению"
          className="mt-2.5 flex flex-wrap items-center gap-1.5"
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
                className={`inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                  isSelected
                    ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                }`}
              >
                <span>{filter.label}</span>
                <span
                  className={`font-tabular text-[11px] ${
                    isSelected ? 'text-[var(--color-accent-ink)]' : 'text-[var(--color-muted)]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2-Column x 4-Row Compact Skill Grid */}
        {filteredNormalSkills.length === 0 ? (
          <div className="mt-4 flex flex-col items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm text-[var(--color-ink-2)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
              <span>Нет умений с выбранным тегом в этой сборке.</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold leading-6 text-[var(--color-accent-ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Сбросить</span>
            </button>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-x-5 md:grid-cols-2">
            {filteredNormalSkills.map((skill) => {
              const isSelected = selectedSkillId === skill.id;
              const isCounter = skill.category === 'counter' || skill.tags.includes('counter');
              const isSynergy = skill.category === 'synergy' || skill.tags.includes('synergy');

              return (
                <article
                  key={skill.id}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isSelected}
                  onClick={() => toggleSkillInspect(skill.id)}
                  onKeyDown={(e) => handleRowKeyDown(e, skill.id)}
                  className={`group flex min-h-[60px] cursor-pointer items-center gap-3 border-b px-1.5 py-2 transition-colors duration-[var(--dur-short)] ${
                    isSelected
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-subtle)]'
                      : 'border-[var(--border-subtle)] hover:bg-[var(--color-paper-3)]'
                  }`}
                >
                  {/* 1. Authentic 40x40 Skill Icon with Skill Level Badge */}
                  <div className="relative shrink-0">
                    <GameIcon
                      iconKey={skill.iconKey}
                      category="skills"
                      label={skill.name.ru}
                      size={40}
                      rounded="sm"
                    />
                    <span
                      aria-label={`Уровень ${skill.level}`}
                      className="font-tabular absolute -right-1 -bottom-1 rounded-[3px] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1 py-0.5 text-[10px] font-semibold leading-none text-[var(--color-ink)]"
                    >
                      {skill.level}
                    </span>
                  </div>

                  {/* 2. Skill Title (top) + 3 Color-Coded Tripod Chips & Authentic Rune Icon (bottom) */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate text-sm font-semibold leading-tight text-[var(--color-ink)]">
                        {formatTerm(skill.name)}
                      </span>
                      {isCounter && (
                        <span
                          title="Контратака"
                          aria-label="Контратака"
                          className="inline-flex shrink-0 items-center text-[var(--status-info)]"
                        >
                          <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                      {isSynergy && (
                        <span
                          title="Партийная синергия"
                          aria-label="Синергия"
                          className="inline-flex shrink-0 items-center text-[var(--color-seal)]"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 min-w-0">
                      {/* 3 Color-Coded Tripod Chips (Tier 1 Cyan / Tier 2 Emerald / Tier 3 Antique Gold) */}
                      {skill.tripods.length > 0 && (
                        <div className="flex shrink-0 items-center gap-1">
                          {skill.tripods.map((tripod) => {
                            const tierStyle = TRIPOD_TIER_STYLE[tripod.tier];
                            return (
                              <span
                                key={`${skill.id}-chip-${tripod.tier}`}
                                title={`Ряд ${tripod.tier}: ${tripod.name.ru}`}
                                className="font-tabular inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-[4px] border px-1 text-[11px] font-semibold leading-none"
                                style={{
                                  color: tierStyle.color,
                                  backgroundColor: tierStyle.bg,
                                  borderColor: tierStyle.border,
                                }}
                              >
                                {tripod.slot}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Authentic 22x22 Rune Icon inside Rarity Border */}
                      {skill.rune && (
                        <div className="flex min-w-0 items-center gap-1 border-l border-[var(--border-subtle)] pl-1.5">
                          <GameIcon
                            iconKey={skill.rune.iconKey}
                            category="runes"
                            label={skill.rune.name.ru}
                            size={22}
                            rounded="xs"
                            borderColor={RUNE_RARITY_META[skill.rune.rarity].colorVar}
                          />
                          <span className="truncate text-[11px] font-medium text-[var(--color-ink-2)]">
                            {skill.rune.name.ru}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Right Edge: Inline T4 Gem Badges */}
                  {renderInlineGemBadges(skill.id)}
                </article>
              );
            })}
          </div>
        )}

        {/* Interactive Skill Inspector Panel (opens cleanly directly beneath the 2x4 grid) */}
        {selectedSkill && (
          <div
            role="region"
            aria-label={`Подробности умения ${selectedSkill.name.ru}`}
            className="mt-4 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <GameIcon
                  iconKey={selectedSkill.iconKey}
                  category="skills"
                  label={selectedSkill.name.ru}
                  size={44}
                  rounded="sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-semibold leading-tight text-[var(--color-ink)]">
                      {formatTerm(selectedSkill.name)}
                    </h4>
                    <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-1.5 py-0.5 text-xs text-[var(--color-ink-2)]">
                      Ур. {selectedSkill.level}
                    </span>
                    {typeof selectedSkill.baseCooldownSec === 'number' &&
                      selectedSkill.baseCooldownSec > 0 && (
                        <span className="font-tabular inline-flex items-center gap-1 text-xs text-[var(--color-muted)]">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{selectedSkill.baseCooldownSec}с</span>
                        </span>
                      )}
                    {typeof selectedSkill.damageSharePct === 'number' &&
                      selectedSkill.damageSharePct > 0 && (
                        <span className="font-tabular text-xs font-medium text-[var(--color-accent)]">
                          ~{selectedSkill.damageSharePct}% ДПС
                        </span>
                      )}
                  </div>
                  {getSecondaryTerm(selectedSkill.name) && (
                    <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                      {getSecondaryTerm(selectedSkill.name)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {selectedSkill.codexUrl && (
                  <a
                    href={selectedSkill.codexUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Открыть умение ${selectedSkill.name.ru} в Lost Ark Codex RU`}
                    className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-1.5 text-xs font-medium leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]"
                  >
                    <span>Codex</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedSkillId(null)}
                  aria-label="Закрыть инспектор умения"
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-2)]">
              {selectedSkill.roleSummary}
            </p>

            {/* Core delta callout (111 / 222 / 333) */}
            {selectedSkill.coreDeltaNote && (
              <div className="mt-2.5 flex items-start gap-2 rounded-[var(--radius-xs)] border-l-2 border-[var(--color-accent)] bg-[var(--accent-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink-2)]">
                <Sparkles
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-semibold text-[var(--color-accent)]">
                    Ядра {build.core}:{' '}
                  </strong>
                  {selectedSkill.coreDeltaNote}
                </span>
              </div>
            )}

            {/* Utility tags */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
              {selectedSkill.skillSchool === 'force' && (
                <span className="rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 font-medium text-[var(--color-accent)]">
                  {typeof selectedSkill.hypeTimeCostSec === 'number' &&
                  selectedSkill.hypeTimeCostSec > 0
                    ? `Сила (-${selectedSkill.hypeTimeCostSec}с)`
                    : 'Сила'}
                </span>
              )}
              {selectedSkill.skillSchool === 'martial' && (
                <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-[var(--color-ink-2)]">
                  Боевое искусство
                </span>
              )}
              {(selectedSkill.category === 'counter' ||
                selectedSkill.tags.includes('counter')) && (
                <span className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 font-medium text-[var(--status-info)]">
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Контратака</span>
                </span>
              )}
              {selectedSkill.stagger && STAGGER_RU[selectedSkill.stagger] && (
                <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-[var(--color-seal)]">
                  {STAGGER_RU[selectedSkill.stagger]}
                </span>
              )}
              {typeof selectedSkill.destruction === 'number' && selectedSkill.destruction > 0 && (
                <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-[var(--status-warning)]">
                  Разрушение Ур. {selectedSkill.destruction}
                </span>
              )}
              {selectedSkill.superArmor && SUPER_ARMOR_RU[selectedSkill.superArmor] && (
                <span className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-[var(--color-ink-2)]">
                  <Shield className="h-3.5 w-3.5 text-[var(--color-muted)]" aria-hidden="true" />
                  <span>{SUPER_ARMOR_RU[selectedSkill.superArmor]}</span>
                </span>
              )}
            </div>

            {/* All 3 Tripods breakdown */}
            {selectedSkill.tripods.length > 0 && (
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 border-t border-[var(--border-subtle)] pt-3 md:grid-cols-3">
                {selectedSkill.tripods.map((tripod) => {
                  const tierStyle = TRIPOD_TIER_STYLE[tripod.tier];
                  return (
                    <div
                      key={`insp-${selectedSkill.id}-${tripod.tier}`}
                      className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper-2)] p-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-tabular inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] border px-1 text-[11px] font-semibold leading-none"
                          style={{
                            color: tierStyle.color,
                            backgroundColor: tierStyle.bg,
                            borderColor: tierStyle.border,
                          }}
                        >
                          {tripod.tier}-{tripod.slot}
                        </span>
                        <span className="text-xs font-semibold text-[var(--color-ink)]">
                          {formatTerm(tripod.name)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                        {tripod.effect}
                      </p>
                      {tripod.alternative && (
                        <p className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] leading-relaxed text-[var(--color-muted)]">
                          <span className="font-medium text-[var(--color-seal)]">
                            Альт. (слот {tripod.alternative.slot}):{' '}
                          </span>
                          <span className="text-[var(--color-ink)]">
                            {formatTerm(tripod.alternative.name)}
                          </span>
                          <span>: {tripod.alternative.reason}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Rune rationale & matched Gem notes */}
            {(selectedSkill.rune || gemsBySkillId.has(selectedSkill.id)) && (
              <div className="mt-3 flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:items-start sm:justify-between">
                {selectedSkill.rune && (
                  <div className="flex items-start gap-2.5 min-w-0">
                    <GameIcon
                      iconKey={selectedSkill.rune.iconKey}
                      category="runes"
                      label={selectedSkill.rune.name.ru}
                      size={28}
                      rounded="xs"
                      borderColor={RUNE_RARITY_META[selectedSkill.rune.rarity].colorVar}
                    />
                    <div className="min-w-0 text-xs leading-relaxed">
                      <p className="font-semibold text-[var(--color-ink)]">
                        Руна {formatTerm(selectedSkill.rune.name)}{' '}
                        <span
                          className="font-normal"
                          style={{ color: RUNE_RARITY_META[selectedSkill.rune.rarity].colorVar }}
                        >
                          ({RUNE_RARITY_META[selectedSkill.rune.rarity].label})
                        </span>
                      </p>
                      <p className="text-[var(--color-ink-2)]">{selectedSkill.rune.reason}</p>
                    </div>
                  </div>
                )}

                {gemsBySkillId.has(selectedSkill.id) && (
                  <div className="shrink-0 space-y-1 text-xs sm:max-w-[44%]">
                    {gemsBySkillId.get(selectedSkill.id)?.damage && (
                      <p className="text-[var(--color-ink-2)]">
                        <span className="font-semibold text-[var(--gem-damage)]">
                          Рок Ур. {gemsBySkillId.get(selectedSkill.id)?.damage?.recommendedLevel ?? 8}:{' '}
                        </span>
                        {gemsBySkillId.get(selectedSkill.id)?.damage?.breakpointNote}
                      </p>
                    )}
                    {gemsBySkillId.get(selectedSkill.id)?.cooldown && (
                      <p className="text-[var(--color-ink-2)]">
                        <span className="font-semibold text-[var(--gem-cooldown)]">
                          Огонь Ур. {gemsBySkillId.get(selectedSkill.id)?.cooldown?.recommendedLevel ?? 8}:{' '}
                        </span>
                        {gemsBySkillId.get(selectedSkill.id)?.cooldown?.breakpointNote}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Compact Footer inside Skills card: T-Skill, Awakening, Hyper Awakening & Special Identity Gems */}
        {(allSpecialSkills.length > 0 || specialIdentityGems.length > 0) && (
          <div className="mt-4 border-t border-[var(--color-rule)] pt-3.5">
            <p className="mb-2.5 text-xs font-medium text-[var(--color-muted)]">
              Пробуждение, T-умение и особые самоцветы
            </p>

            <div
              className={`grid grid-cols-1 gap-2 sm:grid-cols-2 ${
                allSpecialSkills.length + specialIdentityGems.length === 4
                  ? ''
                  : 'xl:grid-cols-3'
              }`}
            >
              {allSpecialSkills.map((skill) => {
                const isSelected = selectedSkillId === skill.id;
                const categoryLabel = getSpecialCategoryLabel(skill.category);

                return (
                  <div
                    key={skill.id}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isSelected}
                    onClick={() => toggleSkillInspect(skill.id)}
                    onKeyDown={(e) => handleRowKeyDown(e, skill.id)}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] border px-2.5 py-2 transition-colors duration-[var(--dur-short)] ${
                      isSelected
                        ? 'border-[var(--accent-border-strong)] bg-[var(--accent-subtle)]'
                        : 'border-[var(--border-subtle)] bg-[var(--color-paper)] hover:border-[var(--accent-border)]'
                    }`}
                  >
                    <GameIcon
                      iconKey={skill.iconKey}
                      category="skills"
                      label={skill.name.ru}
                      size={34}
                      rounded="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--color-ink)]">
                        {formatTerm(skill.name)}
                      </p>
                      <p className="truncate text-[11px] text-[var(--color-muted)]">
                        {categoryLabel}
                      </p>
                    </div>
                    {renderInlineGemBadges(skill.id)}
                  </div>
                );
              })}

              {/* Non-8-skill Identity Gems (e.g. SA «Путь Отрешения / Венец отступника») */}
              {specialIdentityGems.map((gem, idx) => {
                const isDamage = gem.type === 'damage';
                const gemAccent = isDamage ? 'var(--gem-damage)' : 'var(--gem-cooldown)';
                return (
                  <div
                    key={`special-gem-${gem.skillId}-${idx}`}
                    title={gem.breakpointNote}
                    className="flex items-center gap-2.5 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] px-2.5 py-2"
                  >
                    <div className="relative shrink-0">
                      <GameIcon
                        iconKey={resolveGemSkillIconKey(gem)}
                        category="skills"
                        label={gem.skillName.ru}
                        size={34}
                        rounded="sm"
                      />
                      <span
                        className="absolute -right-1 -bottom-1 inline-flex rounded-full bg-[var(--color-paper)] p-[1px]"
                        aria-hidden="true"
                      >
                        <GameIcon
                          iconKey={resolveGemIconKey(gem)}
                          category="gems"
                          label={isDamage ? 'Самоцвет урона' : 'Самоцвет перезарядки'}
                          size={16}
                          rounded="full"
                          borderColor={gemAccent}
                          decorative
                        />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-snug text-[var(--color-ink)]">
                        {formatTerm(gem.skillName)}
                      </p>
                      <p className="text-[11px] text-[var(--color-muted)]">
                        Самоцвет идентичности
                      </p>
                    </div>
                    <span
                      className="font-tabular shrink-0 rounded-[var(--radius-xs)] border bg-[var(--color-paper-2)] px-1.5 py-0.5 text-xs font-semibold leading-none"
                      style={{
                        color: gemAccent,
                        borderColor: `color-mix(in oklch, ${gemAccent} 42%, var(--color-rule))`,
                      }}
                    >
                      Ур. {gem.recommendedLevel ?? 10}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Row 3: Compact 11 T4 Gems Visual Strip — EVERY Gem paired with its Authentic SKILL Icon */}
      <div className="anikka-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h3 className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)]">
              Самоцветы Т4
            </h3>
            <span className="font-tabular whitespace-nowrap text-xs text-[var(--color-muted)]">
              {build.gems.length} шт.
            </span>
          </div>

          <div className="flex items-center gap-3 font-tabular text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--gem-damage)]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Урон: {damageGems.length}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--gem-cooldown)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>КД: {cooldownGems.length}</span>
            </span>
          </div>
        </div>

        <div className="mt-3.5 space-y-3.5">
          {/* Damage Gems (Самоцветы неумолимого рока) */}
          {damageGems.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-[var(--gem-damage)]">
                Урон (Неумолимый рок, {damageGems.length})
              </p>
              <div
                className={`grid grid-cols-1 gap-2 sm:grid-cols-2 ${
                  damageGems.length === 4 ? '' : 'xl:grid-cols-3'
                }`}
              >
                {damageGems.map((gem, index) => renderGemTile(gem, index))}
              </div>
            </div>
          )}

          {/* Cooldown Gems (Самоцветы предвечного огня) */}
          {cooldownGems.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <p className="mb-2 text-xs font-medium text-[var(--gem-cooldown)]">
                Перезарядка (Предвечный огонь, {cooldownGems.length})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {cooldownGems.map((gem, index) =>
                  renderGemTile(gem, damageGems.length + index),
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
