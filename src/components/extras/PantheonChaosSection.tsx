import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Flame,
  Layers,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { GameIcon } from '@/components/layout/GameIcon';
import type {
  AltBuildNote,
  ChaosBuildData,
  ChaosTripodVariant,
  PantheonBuildData,
} from '@/types/soulfist';
import { TRIPOD_TIER_STYLE, TripodChips, useCopyFeedback } from './shared';

export interface PantheonChaosSectionProps {
  pantheon: PantheonBuildData;
  chaos: ChaosBuildData;
  altBuilds: AltBuildNote[];
}

export function PantheonChaosSection({
  pantheon,
  chaos,
  altBuilds,
}: PantheonChaosSectionProps) {
  const { copiedKey, statusMessage, copy } = useCopyFeedback(1800);
  const [selectedChaosVariantId, setSelectedChaosVariantId] = useState<
    ChaosTripodVariant['id']
  >(chaos.flagshipSkill.defaultVariantId);
  const [altDrawerOpen, setAltDrawerOpen] = useState(false);

  // Close alternative builds drawer on Escape (WCAG keyboard ergonomics)
  useEffect(() => {
    if (!altDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAltDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [altDrawerOpen]);

  const activeChaosVariant = useMemo(() => {
    const found = chaos.flagshipSkill.tripodVariants.find(
      (variant) => variant.id === selectedChaosVariantId,
    );
    return found ?? chaos.flagshipSkill.tripodVariants[0];
  }, [chaos.flagshipSkill.tripodVariants, selectedChaosVariantId]);

  const activeVariantDigits = useMemo(() => {
    if (!activeChaosVariant) return ['3', '1', '2'];
    return activeChaosVariant.code.split('-').map((d) => d.trim());
  }, [activeChaosVariant]);

  const isPantheonCopied = copiedKey === 'pantheon-main';

  return (
    <section
      id="pantheon-chaos"
      aria-labelledby="pantheon-chaos-heading"
      className="scroll-mt-[64px] mx-auto max-w-[1360px] 2xl:max-w-[1520px] px-4 py-[var(--space-xl)] sm:px-6"
    >
      <div className="anikka-divider mb-8" aria-hidden="true" />

      {/* Live region for clipboard copy confirmations */}
      <span className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </span>

      {/* Section Header */}
      <div className="mb-5 flex flex-col gap-1.5">
        <h2
          id="pantheon-chaos-heading"
          className="font-display-anikka text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
        >
          Пантеон и Хаос
        </h2>
        <p className="prose-measure text-sm leading-relaxed text-[var(--color-ink-2)]">
          Сборки для Пантеона героев, зачистки Линии фронта и редкие альтернативы
        </p>
      </div>

      {/* Balanced 2-Column Flat Showcase Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* LEFT CARD: Пантеон героев */}
        <article className="anikka-panel flex min-w-0 flex-col p-4 sm:p-5">
          {/* Card Header + 1-click Copy + Author Discord Link */}
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0">
              <h3 className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)] sm:text-[1.375rem]">
                {pantheon.title}
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-[var(--color-muted)]">
                {pantheon.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-label="Скопировать код сборки Пантеона героев"
                onClick={() =>
                  void copy(
                    'pantheon-main',
                    pantheon.buildCode.code,
                    'Код сборки Пантеона героев скопирован',
                  )
                }
                className={`inline-flex min-h-10 xl:min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-semibold leading-5 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                  isPantheonCopied
                    ? 'border-[var(--status-success)] bg-[var(--color-paper)] text-[var(--status-success)]'
                    : 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                }`}
              >
                {isPantheonCopied ? (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{isPantheonCopied ? 'Скопировано' : 'Скопировать код'}</span>
              </button>

              <a
                href={pantheon.buildCode.authorDiscordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 xl:min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium leading-5 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]"
              >
                <span>Автор: {pantheon.buildCode.author}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Compact Key-Rules Strip */}
          <div className="mt-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-3 py-2.5">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-[var(--color-ink-2)]">
              <ShieldAlert
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-seal)]"
                aria-hidden="true"
              />
              <p className="min-w-0">{pantheon.disabledSystemsNote}</p>
            </div>

            <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-xs leading-relaxed text-[var(--color-ink)]">
              {pantheon.regaliaSummary}
            </p>

            {pantheon.regaliaNotes.length > 0 && (
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {pantheon.regaliaNotes.map((regalia) => (
                  <div
                    key={regalia.name}
                    className={`min-w-0 rounded-[var(--radius-xs)] border px-2 py-1.5 text-[11px] leading-snug ${
                      regalia.highlight
                        ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--color-ink)]'
                        : 'border-[var(--border-subtle)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
                    }`}
                  >
                    <span
                      className={`font-semibold ${
                        regalia.highlight
                          ? 'text-[var(--color-accent)]'
                          : 'text-[var(--color-ink)]'
                      }`}
                    >
                      {regalia.name}:{' '}
                    </span>
                    <span>{regalia.summary}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Compact 2-Column Skill Strip */}
          <div className="mt-3">
            <p className="mb-1 text-xs font-medium text-[var(--color-muted)]">
              Ключевые умения и триподы
            </p>
            <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
              {pantheon.skills.map((skill) => {
                const levelMatch = /^(\d+)\s*ур\.?$/i.exec(skill.slotLabel.trim());
                const levelBadge = levelMatch ? levelMatch[1] : null;
                const showSlotTag = !skill.tripodCode && Boolean(skill.slotLabel);
                return (
                  <div
                    key={skill.id}
                    className="flex min-w-0 items-start gap-2.5 border-b border-[var(--border-subtle)] py-2"
                  >
                    <div className="relative shrink-0">
                      <GameIcon
                        iconKey={skill.iconKey}
                        category="skills"
                        label={skill.name.ru}
                        size={32}
                        rounded="sm"
                        borderColor={
                          skill.highlight ? 'var(--accent-border-strong)' : undefined
                        }
                      />
                      {levelBadge && (
                        <span
                          aria-label={`Уровень ${levelBadge}`}
                          className="font-tabular absolute -right-1 -bottom-1 rounded-[3px] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1 py-0.5 text-[10px] font-semibold leading-none text-[var(--color-ink)]"
                        >
                          {levelBadge}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-1.5 gap-y-1">
                        <span className="truncate text-[13px] font-semibold leading-tight text-[var(--color-ink)]">
                          {skill.name.ru}
                        </span>
                        {skill.tripodCode ? (
                          <TripodChips
                            code={skill.tripodCode}
                            tripodNames={skill.tripods}
                            prefix={`pantheon-${skill.id}`}
                          />
                        ) : showSlotTag ? (
                          <span
                            className={`shrink-0 rounded-[var(--radius-xs)] border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                              skill.highlight
                                ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--color-accent)]'
                                : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                            }`}
                          >
                            {skill.slotLabel}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-ink-2)]">
                        {skill.role}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Concise Tactical Tip Box */}
          <div className="mt-3 rounded-[var(--radius-sm)] border-l-2 border-[var(--color-seal)] bg-[var(--color-paper)] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
              <span>Тактика в Испытании богов</span>
            </div>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[var(--color-ink-2)]">
              {pantheon.rotationTips.map((tip, index) => (
                <li key={`pantheon-tip-${index}`} className="flex items-start gap-1.5">
                  <ChevronRight
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-seal)]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">{tip}</span>
                </li>
              ))}
            </ul>
            {pantheon.elysiumNote && (
              <p className="mt-2 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] leading-relaxed text-[var(--color-muted)]">
                {pantheon.elysiumNote}
              </p>
            )}
          </div>

          {/* Compact Сферы Пантеона для рейдов Mini-Grid */}
          <div className="mt-auto pt-3.5">
            <div className="border-t border-[var(--color-rule)] pt-3">
              <h4 className="text-sm font-semibold text-[var(--color-ink)]">
                Сферы Пантеона для рейдов
              </h4>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {pantheon.spheres.map((sphere) => (
                  <div
                    key={sphere.id}
                    className={`flex min-w-0 items-start gap-2.5 rounded-[var(--radius-sm)] border px-2.5 py-2 ${
                      sphere.isRecommended
                        ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)]'
                        : 'border-[var(--border-subtle)] bg-[var(--color-paper)]'
                    }`}
                  >
                    <GameIcon
                      iconKey={sphere.iconKey}
                      category="ark"
                      label={sphere.name}
                      size={32}
                      rounded="sm"
                      borderColor={
                        sphere.isRecommended ? 'var(--accent-border-strong)' : undefined
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold leading-tight text-[var(--color-ink)]">
                          {sphere.name}
                        </span>
                        {sphere.isRecommended ? (
                          <span className="rounded-[var(--radius-xs)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[var(--color-accent-ink)]">
                            {sphere.badgeLabel ?? 'Лучший выбор'}
                          </span>
                        ) : (
                          <span className="text-[11px] leading-none text-[var(--color-muted)]">
                            {sphere.seasonLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[var(--color-ink-2)]">
                        {sphere.effect}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>

        {/* RIGHT CARD: Хаос и Линия фронта */}
        <article className="anikka-panel flex min-w-0 flex-col p-4 sm:p-5">
          {/* Card Header + Stance Badge */}
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0">
              <h3 className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)] sm:text-[1.375rem]">
                {chaos.title}
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-[var(--color-muted)]">
                {chaos.subtitle}
              </p>
            </div>

            <span
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-semibold"
              style={{
                color: 'var(--spec-eo-primary)',
                borderColor: 'color-mix(in oklch, var(--spec-eo-primary) 48%, var(--color-rule))',
                backgroundColor:
                  'color-mix(in oklch, var(--spec-eo-primary) 10%, var(--color-paper))',
              }}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{chaos.specBadge}</span>
            </span>
          </div>

          {/* Highlighted Flagship Skill Showcase: Печать Двух Начал + 3 Tripod Variant Pills */}
          <div className="mt-3 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--color-paper)] p-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-2.5">
                <GameIcon
                  iconKey={chaos.flagshipSkill.iconKey}
                  category="skills"
                  label={chaos.flagshipSkill.name}
                  size={40}
                  rounded="sm"
                  borderColor="var(--accent-border-strong)"
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold leading-tight text-[var(--color-ink)]">
                    {chaos.flagshipSkill.name}
                  </h4>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-ink-2)]">
                    {chaos.flagshipSkill.coreMechanic}
                  </p>
                </div>
              </div>

              <div
                role="group"
                aria-label="Варианты триподов Печати Двух Начал"
                className="flex shrink-0 items-center gap-1"
              >
                {chaos.flagshipSkill.tripodVariants.map((variant) => {
                  const isSelected = activeChaosVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedChaosVariantId(variant.id)}
                      className={`font-tabular inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-[var(--radius-xs)] border px-2.5 py-1 text-xs font-semibold leading-5 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                        isSelected
                          ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {variant.code}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeChaosVariant && (
              <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2.5">
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {activeChaosVariant.tripods.map((tripodLabel, idx) => {
                    const tier = (idx + 1) as 1 | 2 | 3;
                    const tierStyle = TRIPOD_TIER_STYLE[tier];
                    const slotDigit = activeVariantDigits[idx] ?? '1';
                    return (
                      <div
                        key={`${activeChaosVariant.id}-tier-${tier}`}
                        className="flex min-w-0 items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper-2)] px-2 py-1.5"
                      >
                        <span
                          className="font-tabular inline-flex h-[19px] min-w-[26px] shrink-0 items-center justify-center rounded-[4px] border px-1 text-[11px] font-semibold leading-none"
                          style={{
                            color: tierStyle.color,
                            backgroundColor: tierStyle.bg,
                            borderColor: tierStyle.border,
                          }}
                        >
                          {tier}-{slotDigit}
                        </span>
                        <span className="truncate text-xs font-medium text-[var(--color-ink)]">
                          {tripodLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-2)]">
                  <span className="font-semibold text-[var(--color-ink)]">
                    {activeChaosVariant.sourceLabel}:{' '}
                  </span>
                  {activeChaosVariant.summary} {activeChaosVariant.whenToPick}
                </p>
              </div>
            )}
          </div>

          {/* Compact 2-Column 8-Skill Clear Strip */}
          <div className="mt-3">
            <p className="mb-1 text-xs font-medium text-[var(--color-muted)]">
              Раскладка умений для зачистки
            </p>
            <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
              {chaos.skills.map((skill) => {
                const isFlagship =
                  skill.id === chaos.flagshipSkill.id ||
                  skill.iconKey === chaos.flagshipSkill.iconKey;
                const displayTripodCode =
                  isFlagship && activeChaosVariant ? activeChaosVariant.code : skill.tripodCode;
                const displayTripodNames =
                  isFlagship && activeChaosVariant ? activeChaosVariant.tripods : undefined;

                return (
                  <div
                    key={skill.id}
                    className="flex min-w-0 items-start gap-2.5 border-b border-[var(--border-subtle)] py-2"
                  >
                    <div className="relative shrink-0">
                      <GameIcon
                        iconKey={skill.iconKey}
                        category="skills"
                        label={skill.name.ru}
                        size={32}
                        rounded="sm"
                        borderColor={
                          skill.highlight || isFlagship
                            ? 'var(--accent-border-strong)'
                            : undefined
                        }
                      />
                      <span
                        aria-label={`Уровень ${skill.level}`}
                        className="font-tabular absolute -right-1 -bottom-1 rounded-[3px] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1 py-0.5 text-[10px] font-semibold leading-none text-[var(--color-ink)]"
                      >
                        {skill.level}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-1.5 gap-y-1">
                        <span className="truncate text-[13px] font-semibold leading-tight text-[var(--color-ink)]">
                          {skill.name.ru}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <TripodChips
                            code={displayTripodCode}
                            tripodNames={displayTripodNames}
                            prefix={`chaos-${skill.id}`}
                          />
                          {skill.runeIconKey && (
                            <span
                              title={`Руна: ${skill.runeName}`}
                              className="inline-flex items-center gap-1 border-l border-[var(--border-subtle)] pl-1.5"
                            >
                              <GameIcon
                                iconKey={skill.runeIconKey}
                                category="runes"
                                label={skill.runeName}
                                size={18}
                                rounded="xs"
                              />
                              <span className="hidden text-[11px] text-[var(--color-muted)] 2xl:inline">
                                {skill.runeName}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-ink-2)]">
                        {skill.role}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Single-Row Гравировки и Экспансия Strip */}
          <div className="mt-auto pt-3.5">
            <div className="border-t border-[var(--color-rule)] pt-3">
              <h4 className="text-sm font-semibold text-[var(--color-ink)]">
                Гравировки и Экспансия
              </h4>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {chaos.engravings.map((eng) => (
                  <div
                    key={eng.id}
                    title={`${eng.name}: ${eng.role}`}
                    className="inline-flex min-w-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-2 py-1"
                  >
                    <GameIcon
                      iconKey={eng.iconKey}
                      category="engravings"
                      label={eng.name}
                      size={22}
                      rounded="xs"
                    />
                    <span className="truncate text-xs font-medium text-[var(--color-ink)]">
                      {eng.name}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-3 py-2">
                {chaos.evolutionNodes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {chaos.evolutionNodes.map((node) => (
                      <div
                        key={node.name}
                        title={node.note}
                        className="inline-flex min-w-0 items-center gap-1.5 text-xs"
                      >
                        <GameIcon
                          iconKey={node.iconKey}
                          category="ark"
                          label={node.name}
                          size={20}
                          rounded="xs"
                        />
                        <span className="font-semibold text-[var(--color-ink)]">
                          {node.name}
                        </span>
                        <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-1.5 py-0.5 text-[11px] text-[var(--color-seal)]">
                          {node.ranks}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                  {chaos.evolutionNote}
                </p>

                {chaos.cubeNote && (
                  <p className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] leading-relaxed text-[var(--color-muted)]">
                    {chaos.cubeNote}
                  </p>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>

      {/* Collapsible Minimal Footer Drawer: Альтернативные варианты рейдовых сборок */}
      {altBuilds.length > 0 && (
        <div className="anikka-panel mt-4 overflow-hidden">
          <button
            type="button"
            aria-expanded={altDrawerOpen}
            aria-controls="alt-builds-drawer"
            onClick={() => setAltDrawerOpen((open) => !open)}
            className="flex min-h-11 w-full items-center justify-between gap-3 whitespace-nowrap px-4 py-2.5 text-left transition-colors duration-[var(--dur-short)] hover:bg-[var(--color-paper-3)]"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Layers
                className="h-4 w-4 shrink-0 text-[var(--color-seal)]"
                aria-hidden="true"
              />
              <span className="truncate text-sm font-semibold leading-6 text-[var(--color-ink)]">
                Альтернативные варианты рейдовых сборок
              </span>
              <span className="font-tabular shrink-0 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1.5 py-0.5 text-xs leading-none text-[var(--color-muted)]">
                {altBuilds.length}
              </span>
            </span>

            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[var(--color-muted)] transition-transform duration-[var(--dur-short)] ${
                altDrawerOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {altDrawerOpen && (
            <div
              id="alt-builds-drawer"
              role="region"
              aria-label="Альтернативные варианты рейдовых сборок"
              className="border-t border-[var(--color-rule)] p-4"
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {altBuilds.map((alt) => {
                  const specAccent =
                    alt.spec === 'rs'
                      ? 'var(--spec-rs-primary)'
                      : 'var(--spec-eo-primary)';
                  return (
                    <div
                      key={alt.id}
                      className="flex min-w-0 flex-col justify-between rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] p-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="shrink-0 rounded-[var(--radius-xs)] border px-2 py-0.5 text-[11px] font-semibold leading-none"
                            style={{
                              color: specAccent,
                              borderColor: `color-mix(in oklch, ${specAccent} 48%, var(--color-rule))`,
                              backgroundColor: `color-mix(in oklch, ${specAccent} 12%, var(--color-paper-2))`,
                            }}
                          >
                            {alt.badge}
                          </span>
                          <h4 className="text-sm font-semibold leading-snug text-[var(--color-ink)]">
                            {alt.title}
                          </h4>
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                          {alt.summary}
                        </p>
                      </div>

                      <div className="mt-2.5 space-y-1 border-t border-[var(--border-subtle)] pt-2 text-xs leading-relaxed text-[var(--color-ink-2)]">
                        <p>
                          <span className="font-semibold text-[var(--color-ink)]">
                            Отличие:{' '}
                          </span>
                          {alt.keyChange}
                        </p>
                        <p>
                          <span className="font-semibold text-[var(--color-ink)]">
                            Когда брать:{' '}
                          </span>
                          {alt.whenToPick}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
