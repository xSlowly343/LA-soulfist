import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { GameIcon } from '@/components/layout/GameIcon';
import type { BuildConfig, EngravingEntry, SpecProfile } from '@/types/soulfist';

export interface StatsEngravingsSectionProps {
  build: BuildConfig;
  specProfile?: SpecProfile;
}

const EASE_ANIKKA = [0.16, 1, 0.3, 1] as const;

const COMPACT_RELIC_VALUE_MAP: Record<string, string> = {
  grudge: '+21%',
  'keen-blunt-weapon': '+52% КУ',
  adrenaline: '+20% КШ',
  'cursed-doll': '+17%',
  'mass-increase': '+19%',
  'raid-captain': '+19,2%',
  'hit-master': '+17%',
  'stabilized-status': '+17%',
  'precise-dagger': '+21% КШ',
};

function getCompactRelicValue(eng: EngravingEntry): string {
  const mapped = COMPACT_RELIC_VALUE_MAP[eng.id];
  if (mapped) {
    return mapped;
  }
  const raw = eng.relicBonus?.trim();
  if (raw && raw.length <= 12) {
    return raw;
  }
  return raw ?? 'Реликт 4/4';
}

export function StatsEngravingsSection({ build }: StatsEngravingsSectionProps) {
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
  const evolutionPoints = build.arkPassive.evolution.totalPoints;

  const statRows = [
    {
      id: 'specialization',
      label: 'Мастерство',
      value: specialization,
      color: 'var(--color-accent)',
    },
    {
      id: 'crit',
      label: 'Смертоносность',
      value: crit,
      color: 'var(--color-seal)',
    },
    {
      id: 'swiftness',
      label: 'Сноровка',
      value: swiftness,
      color: 'var(--status-info)',
    },
  ].sort((a, b) => b.value - a.value);

  const hasExtraDetails =
    build.keyBreakpoints.length > 0 || build.stats.braceletTips.length > 1;

  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      {/* Card 1: Combat Stats (Evolution + Bracelet + Pet) & T4 Accessory Polish Lines */}
      <div className="anikka-panel flex flex-col justify-between p-3.5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display-anikka text-lg font-semibold leading-tight text-[var(--color-ink)]">
              Характеристики и бижутерия
            </h3>
            <span className="font-tabular shrink-0 text-xs text-[var(--color-muted)]">
              {totalStats}
            </span>
          </div>

          <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-muted)]">
            Экспансия {evolutionPoints} оч., браслет и питомец
          </p>

          <div className="mt-2 space-y-1.5">
            {statRows.map((stat) => {
              const share = Math.min(1, Math.max(0, stat.value / totalStats));
              const sharePct = Math.round(share * 100);
              return (
                <div key={stat.id}>
                  <div className="mb-0.5 flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--color-ink)]">
                      {stat.label}
                    </span>
                    <span className="font-tabular text-xs font-semibold text-[var(--color-ink)]">
                      {stat.value}{' '}
                      <span className="text-[11px] font-normal text-[var(--color-muted)]">
                        {sharePct}%
                      </span>
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-paper)]"
                    role="progressbar"
                    aria-label={stat.label}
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

          {/* T4 Accessories (strictly polish lines, zero combat stats) + Bracelet */}
          <div className="mt-2.5 border-t border-[var(--color-rule)] pt-2">
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-1.5">
              <p className="text-[11px] font-semibold text-[var(--color-ink)]">
                Линии бижутерии Т4
              </p>
              <span className="text-[11px] text-[var(--color-muted)]">
                без боевых характеристик
              </span>
            </div>

            <dl className="space-y-1 text-[11px] leading-snug">
              <div className="grid grid-cols-[68px_minmax(0,1fr)] items-baseline gap-2">
                <dt className="text-[var(--color-muted)]">Ожерелье</dt>
                <dd className="truncate text-[var(--color-ink-2)]" title={build.stats.necklace}>
                  {build.stats.necklace}
                </dd>
              </div>
              <div className="grid grid-cols-[68px_minmax(0,1fr)] items-baseline gap-2">
                <dt className="text-[var(--color-muted)]">Серьги</dt>
                <dd className="truncate text-[var(--color-ink-2)]" title={build.stats.earrings}>
                  {build.stats.earrings}
                </dd>
              </div>
              <div className="grid grid-cols-[68px_minmax(0,1fr)] items-baseline gap-2">
                <dt className="text-[var(--color-muted)]">Кольца</dt>
                <dd className="truncate text-[var(--color-ink-2)]" title={build.stats.rings}>
                  {build.stats.rings}
                </dd>
              </div>
              {build.stats.braceletTips[0] && (
                <div className="grid grid-cols-[68px_minmax(0,1fr)] items-baseline gap-2 border-t border-[var(--border-subtle)] pt-1">
                  <dt className="text-[var(--color-muted)]">Браслет</dt>
                  <dd
                    className="truncate text-[var(--color-ink-2)]"
                    title={build.stats.braceletTips[0]}
                  >
                    {build.stats.braceletTips[0]}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Concise breakpoints & bracelet disclosure */}
        {hasExtraDetails && (
          <div className="mt-2 border-t border-[var(--border-subtle)] pt-1.5">
            <button
              type="button"
              onClick={() => setShowBreakpoints((prev) => !prev)}
              aria-expanded={showBreakpoints}
              className="inline-flex min-h-10 w-full items-center justify-between gap-2 whitespace-nowrap rounded-[var(--radius-xs)] px-1 py-1 text-xs font-medium leading-5 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:text-[var(--color-ink)] xl:min-h-8"
            >
              <span>
                Пороги и браслет ({build.keyBreakpoints.length})
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[var(--color-muted)] transition-transform duration-[var(--dur-short)] ${
                  showBreakpoints ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showBreakpoints && (
              <div
                role="region"
                aria-label="Ключевые пороги характеристик и браслета"
                className="mt-1.5 space-y-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] p-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]"
              >
                <p>{build.stats.summary}</p>

                <dl className="space-y-1 border-t border-[var(--border-subtle)] pt-2">
                  <div>
                    <dt className="inline font-medium text-[var(--color-ink)]">Ожерелье: </dt>
                    <dd className="inline">{build.stats.necklace}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--color-ink)]">Серьги: </dt>
                    <dd className="inline">{build.stats.earrings}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--color-ink)]">Кольца: </dt>
                    <dd className="inline">{build.stats.rings}</dd>
                  </div>
                </dl>

                {build.keyBreakpoints.length > 0 && (
                  <ul className="space-y-1 border-t border-[var(--border-subtle)] pt-2">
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

      {/* Card 2: Relic-Only T4 Engravings (20/20 books, single-line rows, click to expand) */}
      <div className="anikka-panel flex flex-col p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display-anikka text-lg font-semibold leading-tight text-[var(--color-ink)]">
            Гравировки
          </h3>
          <span className="font-tabular shrink-0 text-xs text-[var(--color-muted)]">
            Т4, 20/20 книг
          </span>
        </div>

        <ul className="mt-2 divide-y divide-[var(--border-subtle)]">
          {build.engravings.map((eng) => {
            const isExpanded = expandedEngravingId === eng.id;
            const compactValue = getCompactRelicValue(eng);

            return (
              <li key={eng.id}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedEngravingId((prev) => (prev === eng.id ? null : eng.id))
                  }
                  aria-expanded={isExpanded}
                  className="flex min-h-11 w-full items-center justify-between gap-2 whitespace-nowrap rounded-[var(--radius-xs)] px-1 py-1 text-left leading-6 transition-colors duration-[var(--dur-short)] hover:bg-[var(--color-paper-3)] xl:min-h-[38px]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <GameIcon
                      iconKey={eng.iconKey}
                      category="engravings"
                      label={eng.name.ru}
                      size={26}
                      rounded="xs"
                    />
                    <span className="truncate text-sm font-medium text-[var(--color-ink)]">
                      {eng.name.ru}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="font-tabular text-xs font-medium text-[var(--color-ink-2)]">
                      {compactValue}
                    </span>
                    <span className="text-xs font-semibold text-[var(--rarity-relic)]">
                      Реликт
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
                    className="mb-1.5 space-y-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink-2)]"
                  >
                    {eng.relicBonus && (
                      <p className="text-[var(--color-ink)]">
                        <span className="font-semibold text-[var(--rarity-relic)]">
                          Реликт 4/4 (20/20 книг):{' '}
                        </span>
                        <span className="font-tabular">{eng.relicBonus}</span>
                      </p>
                    )}
                    {eng.relicPenalty && (
                      <p className="text-[var(--color-muted)]">
                        <span className="font-medium text-[var(--color-ink-2)]">
                          Условие:{' '}
                        </span>
                        {eng.relicPenalty}
                      </p>
                    )}
                    <p>{eng.summary}</p>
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
