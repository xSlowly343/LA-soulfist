import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import {
  Clock,
  ExternalLink,
  Info,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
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
      return 'Архипробуждение';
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
  const [activeFilter, setActiveFilter] = useState<SkillFilterId>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [selectedIdentityGemKey, setSelectedIdentityGemKey] = useState<string | null>(null);

  // Reset inspector when switching spec/core
  useEffect(() => {
    setSelectedSkillId(null);
    setSelectedIdentityGemKey(null);
    setActiveFilter('all');
  }, [build.id]);

  // Dismiss skill / identity gem inspector on Escape (WCAG 1.4.13)
  useEffect(() => {
    if (!selectedSkillId && !selectedIdentityGemKey) return;
    const onKeyDown = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedSkillId(null);
        setSelectedIdentityGemKey(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectedSkillId, selectedIdentityGemKey]);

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

  // Non-8-skill Identity Gems (e.g. SA «Путь Отрешения / Венец отступника»)
  const specialIdentityGems = useMemo(
    () =>
      build.gems.filter(
        (gem) => !normalSkillIdSet.has(gem.skillId) && !allSkillIdSet.has(gem.skillId),
      ),
    [build.gems, normalSkillIdSet, allSkillIdSet],
  );

  const damageGemsCount = useMemo(
    () => build.gems.filter((gem) => gem.type === 'damage').length,
    [build.gems],
  );

  const cooldownGemsCount = useMemo(
    () => build.gems.filter((gem) => gem.type === 'cooldown').length,
    [build.gems],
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

  const selectedIdentityGem = useMemo(() => {
    if (!selectedIdentityGemKey) return null;
    return (
      specialIdentityGems.find(
        (gem, idx) => `special-gem-${gem.skillId}-${idx}` === selectedIdentityGemKey,
      ) ?? null
    );
  }, [specialIdentityGems, selectedIdentityGemKey]);

  const toggleSkillInspect = (skillId: string) => {
    setSelectedIdentityGemKey(null);
    setSelectedSkillId((prev) => (prev === skillId ? null : skillId));
  };

  const toggleIdentityGemInspect = (gemKey: string) => {
    setSelectedSkillId(null);
    setSelectedIdentityGemKey((prev) => (prev === gemKey ? null : gemKey));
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
            className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border bg-[var(--color-paper)] px-1.5 py-0.5"
            style={{
              borderColor: 'color-mix(in oklch, var(--gem-damage) 42%, var(--color-rule))',
            }}
          >
            <GameIcon
              iconKey={resolveGemIconKey(matched.damage)}
              category="gems"
              label="Самоцвет урона"
              size={15}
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
            className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border bg-[var(--color-paper)] px-1.5 py-0.5"
            style={{
              borderColor: 'color-mix(in oklch, var(--gem-cooldown) 42%, var(--color-rule))',
            }}
          >
            <GameIcon
              iconKey={resolveGemIconKey(matched.cooldown)}
              category="gems"
              label="Самоцвет перезарядки"
              size={15}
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

  const totalSpecialItems = allSpecialSkills.length + specialIdentityGems.length;

  return (
    <div className="anikka-panel p-3.5 sm:p-4 xl:p-3.5">
      {/* Header + Compact Inline Filter Bar on one sleek row at 2xl+ */}
      <div className="flex flex-col gap-2 2xl:flex-row 2xl:items-center 2xl:justify-between 2xl:gap-3">
        <div className="flex items-baseline gap-2.5">
          <h3 className="font-display-anikka text-lg font-semibold leading-tight text-[var(--color-ink)] sm:text-xl">
            Навыки и самоцветы
          </h3>
          <span className="font-tabular whitespace-nowrap text-xs text-[var(--color-muted)]">
            {damageGemsCount} урон / {cooldownGemsCount} КД
          </span>
        </div>

        <div
          role="group"
          aria-label="Фильтр умений по назначению"
          className="flex flex-wrap items-center gap-1"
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
                className={`inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-medium leading-5 transition-colors duration-[var(--dur-short)] active:translate-y-px xl:min-h-[30px] ${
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
      </div>

      {/* 2-Column x 4-Row Compact Skill Grid with Inline T4 Gems */}
      {filteredNormalSkills.length === 0 ? (
        <div className="mt-3 flex flex-col items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-sm text-[var(--color-ink-2)]">
            <Info className="h-4 w-4 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
            <span>Нет умений с выбранным свойством в этой сборке.</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3 py-1 text-xs font-semibold leading-6 text-[var(--color-accent-ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Сбросить</span>
          </button>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-1 gap-x-4 md:grid-cols-2">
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
                className={`group flex min-h-[54px] cursor-pointer items-center gap-2.5 border-b px-1.5 py-1.5 transition-colors duration-[var(--dur-short)] ${
                  isSelected
                    ? 'border-[var(--accent-border-strong)] bg-[var(--accent-subtle)]'
                    : 'border-[var(--border-subtle)] hover:bg-[var(--color-paper-3)]'
                }`}
              >
                {/* 1. Authentic 38x38 Skill Icon with Skill Level Badge */}
                <div className="relative shrink-0">
                  <GameIcon
                    iconKey={skill.iconKey}
                    category="skills"
                    label={skill.name.ru}
                    size={38}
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
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-[13px] font-semibold leading-tight text-[var(--color-ink)]">
                      {skill.name.ru}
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
                        title="Синергия группы"
                        aria-label="Синергия"
                        className="inline-flex shrink-0 items-center text-[var(--color-seal)]"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex min-w-0 items-center gap-1.5">
                    {/* 3 Color-Coded Tripod Chips */}
                    {skill.tripods.length > 0 && (
                      <div className="flex shrink-0 items-center gap-1">
                        {skill.tripods.map((tripod) => {
                          const tierStyle = TRIPOD_TIER_STYLE[tripod.tier];
                          return (
                            <span
                              key={`${skill.id}-chip-${tripod.tier}`}
                              title={`Ряд ${tripod.tier}: ${tripod.name.ru}`}
                              className="font-tabular inline-flex h-[19px] min-w-[19px] items-center justify-center rounded-[4px] border px-1 text-[11px] font-semibold leading-none"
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

                    {/* Authentic 20x20 Rune Icon inside Rarity Border */}
                    {skill.rune && (
                      <div className="flex min-w-0 items-center gap-1 border-l border-[var(--border-subtle)] pl-1.5">
                        <GameIcon
                          iconKey={skill.rune.iconKey}
                          category="runes"
                          label={skill.rune.name.ru}
                          size={20}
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
          className="mt-3 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] p-3.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <GameIcon
                iconKey={selectedSkill.iconKey}
                category="skills"
                label={selectedSkill.name.ru}
                size={42}
                rounded="sm"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-semibold leading-tight text-[var(--color-ink)]">
                    {selectedSkill.name.ru}
                  </h4>
                  <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-1.5 py-0.5 text-xs text-[var(--color-ink-2)]">
                    Ур. {selectedSkill.level}
                  </span>
                  {typeof selectedSkill.baseCooldownSec === 'number' &&
                    selectedSkill.baseCooldownSec > 0 && (
                      <span className="font-tabular inline-flex items-center gap-1 text-xs text-[var(--color-muted)]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{selectedSkill.baseCooldownSec} с</span>
                      </span>
                    )}
                  {typeof selectedSkill.damageSharePct === 'number' &&
                    selectedSkill.damageSharePct > 0 && (
                      <span className="font-tabular text-xs font-medium text-[var(--color-accent)]">
                        ~{selectedSkill.damageSharePct}% урона
                      </span>
                    )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {selectedSkill.codexUrl && (
                <a
                  href={selectedSkill.codexUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Открыть умение ${selectedSkill.name.ru} в Кодексе`}
                  className="inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-1 text-xs font-medium leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]"
                >
                  <span>Кодекс</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}

              <button
                type="button"
                onClick={() => setSelectedSkillId(null)}
                aria-label="Закрыть инспектор умения"
                className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
            {selectedSkill.roleSummary}
          </p>

          {/* Core delta callout (111 / 222 / 333) */}
          {selectedSkill.coreDeltaNote && (
            <div className="mt-2 flex items-start gap-2 rounded-[var(--radius-xs)] border-l-2 border-[var(--color-accent)] bg-[var(--accent-subtle)] px-3 py-1.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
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

          {/* Combat property tags */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
            {selectedSkill.skillSchool === 'force' && (
              <span className="rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 font-medium text-[var(--color-accent)]">
                {typeof selectedSkill.hypeTimeCostSec === 'number' &&
                selectedSkill.hypeTimeCostSec > 0
                  ? `Умение Силы (−${selectedSkill.hypeTimeCostSec} с)`
                  : 'Умение Силы'}
              </span>
            )}
            {selectedSkill.skillSchool === 'martial' && (
              <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-[var(--color-ink-2)]">
                Обычное умение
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
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[var(--border-subtle)] pt-2.5 md:grid-cols-3">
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
                        {tripod.name.ru}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {tripod.effect}
                    </p>
                    {tripod.alternative && (
                      <p className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] leading-relaxed text-[var(--color-muted)]">
                        <span className="font-medium text-[var(--color-seal)]">
                          Альт. (слот {tripod.alternative.slot}):{' '}
                        </span>
                        <span className="text-[var(--color-ink)]">
                          {tripod.alternative.name.ru}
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
            <div className="mt-2.5 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-2.5 sm:flex-row sm:items-start sm:justify-between">
              {selectedSkill.rune && (
                <div className="flex min-w-0 items-start gap-2.5">
                  <GameIcon
                    iconKey={selectedSkill.rune.iconKey}
                    category="runes"
                    label={selectedSkill.rune.name.ru}
                    size={26}
                    rounded="xs"
                    borderColor={RUNE_RARITY_META[selectedSkill.rune.rarity].colorVar}
                  />
                  <div className="min-w-0 text-xs leading-relaxed">
                    <p className="font-semibold text-[var(--color-ink)]">
                      Руна {selectedSkill.rune.name.ru}{' '}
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
                        Неумолимый рок Ур.{' '}
                        {gemsBySkillId.get(selectedSkill.id)?.damage?.recommendedLevel ?? 8}:{' '}
                      </span>
                      {gemsBySkillId.get(selectedSkill.id)?.damage?.breakpointNote}
                    </p>
                  )}
                  {gemsBySkillId.get(selectedSkill.id)?.cooldown && (
                    <p className="text-[var(--color-ink-2)]">
                      <span className="font-semibold text-[var(--gem-cooldown)]">
                        Предвечный огонь Ур.{' '}
                        {gemsBySkillId.get(selectedSkill.id)?.cooldown?.recommendedLevel ?? 8}:{' '}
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

      {/* Compact Footer inside Skills card: T-Skill, Awakening, Hyper Awakening & SA Identity Gem */}
      {totalSpecialItems > 0 && (
        <div className="mt-2.5 border-t border-[var(--color-rule)] pt-2.5">
          <p className="mb-1.5 text-[11px] font-medium text-[var(--color-muted)]">
            {specialIdentityGems.length > 0
              ? 'Пробуждение, Т-умение и самоцвет стойки'
              : 'Пробуждение и Т-умение'}
          </p>

          <div
            className={`grid grid-cols-1 gap-1.5 sm:grid-cols-2 ${
              totalSpecialItems === 4 ? '2xl:grid-cols-4' : 'xl:grid-cols-3'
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
                  className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border px-2 py-1.5 transition-colors duration-[var(--dur-short)] ${
                    isSelected
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-subtle)]'
                      : 'border-[var(--border-subtle)] bg-[var(--color-paper)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <GameIcon
                    iconKey={skill.iconKey}
                    category="skills"
                    label={skill.name.ru}
                    size={30}
                    rounded="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold leading-tight text-[var(--color-ink)]">
                      {skill.name.ru}
                    </p>
                    <p className="truncate text-[11px] leading-tight text-[var(--color-muted)]">
                      {categoryLabel}
                    </p>
                  </div>
                  {renderInlineGemBadges(skill.id)}
                </div>
              );
            })}

            {/* Non-8-skill Identity Gems (e.g. SA «Путь Отрешения») */}
            {specialIdentityGems.map((gem, idx) => {
              const isDamage = gem.type === 'damage';
              const gemAccent = isDamage ? 'var(--gem-damage)' : 'var(--gem-cooldown)';
              const gemKey = `special-gem-${gem.skillId}-${idx}`;
              const isSelected = selectedIdentityGemKey === gemKey;
              const shortGemTitle = gem.skillName.ru.replace(/\s*\([^)]*\)\s*$/, '');

              return (
                <div
                  key={gemKey}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isSelected}
                  title={
                    gem.breakpointNote
                      ? `${gem.skillName.ru}: ${gem.breakpointNote}`
                      : gem.skillName.ru
                  }
                  onClick={() => toggleIdentityGemInspect(gemKey)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleIdentityGemInspect(gemKey);
                    }
                  }}
                  className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border px-2 py-1.5 transition-colors duration-[var(--dur-short)] ${
                    isSelected
                      ? 'border-[var(--accent-border-strong)] bg-[var(--accent-subtle)]'
                      : 'border-[var(--accent-border)] bg-[var(--color-paper)] hover:border-[var(--accent-border-strong)]'
                  }`}
                >
                  <div className="relative shrink-0">
                    <GameIcon
                      iconKey={resolveGemSkillIconKey(gem)}
                      category="skills"
                      label={gem.skillName.ru}
                      size={30}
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
                        size={14}
                        rounded="full"
                        borderColor={gemAccent}
                        decorative
                      />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold leading-tight text-[var(--color-ink)]">
                      {shortGemTitle}
                    </p>
                    <p className="truncate text-[11px] leading-tight text-[var(--color-muted)]">
                      Стойка
                    </p>
                  </div>
                  <span
                    aria-label={`Самоцвет стойки уровень ${gem.recommendedLevel ?? 10}`}
                    className="font-tabular shrink-0 rounded-[var(--radius-xs)] border bg-[var(--color-paper-2)] px-1.5 py-0.5 text-xs font-semibold leading-none"
                    style={{
                      color: gemAccent,
                      borderColor: `color-mix(in oklch, ${gemAccent} 42%, var(--color-rule))`,
                    }}
                  >
                    {gem.recommendedLevel ?? 10}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Inline details for clicked SA Identity Gem (accessible on touch screens) */}
          {selectedIdentityGem && (
            <div
              role="region"
              aria-label={`Подробности самоцвета ${selectedIdentityGem.skillName.ru}`}
              className="mt-2 flex items-start justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink-2)]"
            >
              <div>
                <p className="font-semibold text-[var(--color-ink)]">
                  {selectedIdentityGem.skillName.ru} (
                  {selectedIdentityGem.type === 'damage'
                    ? 'Неумолимый рок, урон'
                    : 'Предвечный огонь, КД'}{' '}
                  Ур. {selectedIdentityGem.recommendedLevel ?? 10})
                </p>
                {selectedIdentityGem.breakpointNote && (
                  <p className="mt-0.5">{selectedIdentityGem.breakpointNote}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedIdentityGemKey(null)}
                aria-label="Закрыть описание самоцвета"
                className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
