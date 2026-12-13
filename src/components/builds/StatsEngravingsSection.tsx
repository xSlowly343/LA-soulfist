import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import { GameIcon } from '@/components/layout/GameIcon';
import type { BuildConfig, EngravingEntry, SpecProfile } from '@/types/soulfist';

export interface StatsEngravingsSectionProps {
  build: BuildConfig;
  specProfile?: SpecProfile;
}

const EASE_ANIKKA = [0.16, 1, 0.3, 1] as const;

const PRIORITY_META: Record<
  EngravingEntry['priority'],
  { label: string; toneClass: string }
> = {
  mandatory: {
    label: 'Реликт',
    toneClass: 'text-[var(--color-accent)]',
  },
  core: {
    label: 'Основная',
    toneClass: 'text-[var(--color-seal)]',
  },
  flex: {
    label: 'Гибкая',
    toneClass: 'text-[var(--color-muted)]',
  },
};

export function StatsEngravingsSection({ build }: StatsEngravingsSectionProps) {
  const { showEnTerms, formatTerm, getSecondaryTerm } = useGuide();
  const [expandedEngravingId, setExpandedEngravingId] = useState<string | null>(null);
  const [showBreakpoints, setShowBreakpoints] = useState(false);

  // Reset inline disclosures when switching spec/core
  useEffect(() => {
    setExpandedEngravingId(null);
    setShowBreakpoints(false);
  }, [build.id]);

  // Dismiss expanded engraving or breakpoints on Escape
  useEffect(() => {
    if (!expandedEngravingId && !showBreakpoints) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExpandedEngravingId(null);
        setShowBreakpoints(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [expandedEngravingId, showBreakpoints]);

  const { crit, specialization, swiftness } = build.stats;
  const totalStats = Math.max(1, crit + specialization + swiftness);

  const statRows = [
    {
      id: 'specialization',
      ru: 'Мастерство',
      en: 'Specialization',
      value: specialization,
      color: 'var(--color-accent)',
    },
    {
      id: 'crit',
      ru: 'Смертоносность',
      en: 'Crit',
      value: crit,
      color: 'var(--color-seal)',
    },
    {
      id: 'swiftness',
      ru: 'Сноровка',
      en: 'Swiftness',
      value: swiftness,
      color: 'var(--status-info)',
    },
  ].sort((a, b) => b.value - a.value);

  const hasExtraDetails =
    build.keyBreakpoints.length > 0 || build.stats.braceletTips.length > 1;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Card 1: Compact Stats & Jewelry */}
      <div className="anikka-panel flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)]">
              Характеристики и бижутерия
            </h3>
            <span className="font-tabular shrink-0 text-xs text-[var(--color-muted)]">
              {totalStats}
            </span>
          </div>

          {/* Stat bars (GPU scaleX only) */}
          <div className="mt-3.5 space-y-2.5">
            {statRows.map((stat) => {
              const share = Math.min(1, Math.max(0, stat.value / totalStats));
              const sharePct = Math.round(share * 100);
              return (
                <div key={stat.id}>
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--color-ink)]">
                      {showEnTerms ? `${stat.ru} (${stat.en})` : stat.ru}
                    </span>
                    <span className="font-tabular text-sm font-semibold text-[var(--color-ink)]">
                      {stat.value}{' '}
                      <span className="text-xs font-normal text-[var(--color-muted)]">
                        {sharePct}%
                      </span>
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-paper)]"
                    role="progressbar"
                    aria-label={stat.ru}
                    aria-valuenow={stat.value}
                    aria-valuemin={0}
                    aria-valuemax={totalStats}
                  >
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: share }}
                      transition={{ duration: 0.36, ease: EASE_ANIKKA }}
                      className="h-full w-full origin-left rounded-[var(--radius-pill)]"
                      style={{ backgroundColor: stat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compact jewelry summary lines (full readable wrap, zero mid-word ellipsis) */}
          <dl className="mt-4 space-y-2 border-t border-[var(--color-rule)] pt-3 text-xs leading-relaxed">
            <div className="grid grid-cols-[76px_minmax(0,1fr)] items-baseline gap-2">
              <dt className="text-[var(--color-muted)]">Ожерелье</dt>
              <dd className="text-[var(--color-ink-2)]">{build.stats.necklace}</dd>
            </div>
            <div className="grid grid-cols-[76px_minmax(0,1fr)] items-baseline gap-2">
              <dt className="text-[var(--color-muted)]">Серьги</dt>
              <dd className="text-[var(--color-ink-2)]">{build.stats.earrings}</dd>
            </div>
            <div className="grid grid-cols-[76px_minmax(0,1fr)] items-baseline gap-2">
              <dt className="text-[var(--color-muted)]">Кольца</dt>
              <dd className="text-[var(--color-ink-2)]">{build.stats.rings}</dd>
            </div>
            {build.stats.braceletTips[0] && (
              <div className="grid grid-cols-[76px_minmax(0,1fr)] items-baseline gap-2">
                <dt className="text-[var(--color-muted)]">Браслет</dt>
                <dd className="text-[var(--color-ink-2)]">{build.stats.braceletTips[0]}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* Concise breakpoints & bracelet disclosure */}
        {hasExtraDetails && (
          <div className="mt-3 border-t border-[var(--border-subtle)] pt-2">
            <button
              type="button"
              onClick={() => setShowBreakpoints((prev) => !prev)}
              aria-expanded={showBreakpoints}
              className="inline-flex min-h-11 w-full items-center justify-between gap-2 whitespace-nowrap rounded-[var(--radius-xs)] px-1 py-1.5 text-xs font-medium leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:text-[var(--color-ink)]"
            >
              <span>
                Пороги статов и браслет ({build.keyBreakpoints.length})
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[var(--color-muted)] transition-transform duration-[var(--dur-short)] ${
                  showBreakpoints ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showBreakpoints && (
              <div
                role="region"
                aria-label="Ключевые пороги характеристик и браслета"
                className="mt-1.5 space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] p-3 text-xs leading-relaxed text-[var(--color-ink-2)]"
              >
                <p>{build.stats.summary}</p>

                {build.keyBreakpoints.length > 0 && (
                  <ul className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
                    {build.keyBreakpoints.map((bp) => (
                      <li key={bp} className="flex items-start gap-1.5">
                        <ChevronRight
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                          aria-hidden="true"
                        />
                        <span>{bp}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {build.stats.braceletTips.length > 1 && (
                  <div className="border-t border-[var(--border-subtle)] pt-2">
                    <p className="mb-1 font-medium text-[var(--color-ink)]">
                      Линии браслета
                    </p>
                    <ul className="space-y-1">
                      {build.stats.braceletTips.map((tip) => (
                        <li key={tip} className="flex items-start gap-1.5">
                          <ChevronRight
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-seal)]"
                            aria-hidden="true"
                          />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Card 2: Compact 5 T4 Engravings (mokitoki-style single-line rows, click to expand) */}
      <div className="anikka-panel flex flex-col p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)]">
            Гравировки
          </h3>
          <span className="font-tabular shrink-0 text-xs text-[var(--color-muted)]">
            {build.engravings.length} слотов Т4
          </span>
        </div>

        <ul className="mt-2.5 divide-y divide-[var(--border-subtle)]">
          {build.engravings.map((eng) => {
            const isExpanded = expandedEngravingId === eng.id;
            const priority = PRIORITY_META[eng.priority];
            const secondary = getSecondaryTerm(eng.name);

            return (
              <li key={eng.id}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedEngravingId((prev) => (prev === eng.id ? null : eng.id))
                  }
                  aria-expanded={isExpanded}
                  className="flex min-h-11 w-full items-center justify-between gap-2.5 whitespace-nowrap rounded-[var(--radius-xs)] px-1 py-1.5 text-left leading-6 transition-colors duration-[var(--dur-short)] hover:bg-[var(--color-paper-3)]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <GameIcon
                      iconKey={eng.iconKey}
                      category="engravings"
                      label={eng.name.ru}
                      size={28}
                      rounded="xs"
                    />
                    <span className="truncate text-sm font-medium text-[var(--color-ink)]">
                      {formatTerm(eng.name)}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-center gap-2">
                    {typeof eng.critBonusPct === 'number' && eng.critBonusPct > 0 && (
                      <span className="font-tabular hidden text-xs text-[var(--color-seal)] sm:inline">
                        +{eng.critBonusPct}%
                      </span>
                    )}
                    <span className={`text-xs font-medium ${priority.toneClass}`}>
                      {priority.label}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-[var(--color-muted)] transition-transform duration-[var(--dur-short)] ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                {isExpanded && (
                  <div
                    role="region"
                    aria-label={`Подробности гравировки ${eng.name.ru}`}
                    className="mb-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-3 py-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]"
                  >
                    {secondary && (
                      <p className="mb-1 text-[var(--color-muted)]">{secondary}</p>
                    )}
                    <p>{eng.summary}</p>
                    {eng.levelNote && (
                      <p className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[var(--color-muted)]">
                        <span className="font-medium text-[var(--color-ink-2)]">
                          Книги Т4:{' '}
                        </span>
                        {eng.levelNote}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
