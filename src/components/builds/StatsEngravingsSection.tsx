import { motion } from 'framer-motion';
import { ChevronRight, ShieldCheck, ShieldOff } from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import { GameIcon } from '@/components/layout/GameIcon';
import type { BuildConfig, EngravingEntry, SpecProfile } from '@/types/soulfist';

export interface StatsEngravingsSectionProps {
  build: BuildConfig;
  specProfile: SpecProfile;
}

const EASE_ANIKKA = [0.16, 1, 0.3, 1] as const;

const PRIORITY_META: Record<
  EngravingEntry['priority'],
  { label: string; className: string }
> = {
  mandatory: {
    label: 'Обязательно',
    className:
      'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]',
  },
  core: {
    label: 'Основная',
    className: 'border-[var(--color-rule)] bg-[var(--color-paper-3)] text-[var(--color-ink)]',
  },
  flex: {
    label: 'Вариативно',
    className: 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)]',
  },
};

export function StatsEngravingsSection({
  build,
  specProfile,
}: StatsEngravingsSectionProps) {
  const { showEnTerms, formatTerm, getSecondaryTerm } = useGuide();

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

  return (
    <section
      aria-labelledby="stats-engravings-heading"
      className="mx-auto max-w-[1360px] px-4 pt-14 pb-10 sm:px-6 sm:pt-20 sm:pb-12"
    >
      <div className="mb-7 max-w-[740px]">
        <h2
          id="stats-engravings-heading"
          className="font-display-anikka text-[1.875rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.25rem] lg:text-[2.5rem]"
        >
          Характеристики и гравировки
        </h2>
        <p className="prose-measure mt-3 text-base leading-relaxed text-[var(--color-ink-2)]">
          {build.stats.summary}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:gap-8">
        {/* Left column: Stats, Accessories, Bracelet & Key Breakpoints */}
        <div className="anikka-panel p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display-anikka text-2xl font-semibold text-[var(--color-ink)]">
              Боевые характеристики
            </h3>
            <span className="font-tabular text-xs text-[var(--color-muted)]">
              Сумма {totalStats}
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {statRows.map((stat) => {
              const share = Math.min(1, Math.max(0, stat.value / totalStats));
              const sharePct = Math.round(share * 100);
              return (
                <div key={stat.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-[var(--color-ink)]">
                      {showEnTerms ? `${stat.ru} (${stat.en})` : stat.ru}
                    </span>
                    <span className="font-tabular text-sm font-medium text-[var(--color-ink)]">
                      {stat.value}{' '}
                      <span className="text-xs text-[var(--color-muted)]">({sharePct}%)</span>
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-[var(--radius-pill)] border border-[var(--border-subtle)] bg-[var(--color-paper)]"
                    role="progressbar"
                    aria-label={stat.ru}
                    aria-valuenow={stat.value}
                    aria-valuemin={0}
                    aria-valuemax={totalStats}
                  >
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: share }}
                      transition={{ duration: 0.4, ease: EASE_ANIKKA }}
                      className="h-full w-full origin-left rounded-[var(--radius-pill)]"
                      style={{ backgroundColor: stat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Accessories breakdown */}
          <div className="mt-6 border-t border-[var(--color-rule)] pt-5">
            <h4 className="text-sm font-semibold text-[var(--color-ink)]">
              Распределение на бижутерии
            </h4>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="shrink-0 text-[var(--color-muted)]">Ожерелье</dt>
                <dd className="text-[var(--color-ink-2)] sm:text-right">{build.stats.necklace}</dd>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="shrink-0 text-[var(--color-muted)]">Серьги</dt>
                <dd className="text-[var(--color-ink-2)] sm:text-right">{build.stats.earrings}</dd>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="shrink-0 text-[var(--color-muted)]">Кольца</dt>
                <dd className="text-[var(--color-ink-2)] sm:text-right">{build.stats.rings}</dd>
              </div>
            </dl>
          </div>

          {/* Bracelet priorities */}
          {build.stats.braceletTips.length > 0 && (
            <div className="mt-6 border-t border-[var(--color-rule)] pt-5">
              <h4 className="text-sm font-semibold text-[var(--color-ink)]">
                Приоритеты браслета
              </h4>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
                {build.stats.braceletTips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <ChevronRight
                      className="mt-1 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Key Breakpoints */}
          {build.keyBreakpoints.length > 0 && (
            <div className="mt-6 border-t border-[var(--color-rule)] pt-5">
              <h4 className="text-sm font-semibold text-[var(--color-ink)]">
                Ключевые пороги сборки
              </h4>
              <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--color-ink-2)]">
                {build.keyBreakpoints.map((bp, index) => (
                  <li key={bp} className="flex items-start gap-3">
                    <span className="font-tabular mt-0.5 inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-muted)] text-xs font-medium text-[var(--color-accent)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span>{bp}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Right column: 5 T4 Engravings + Stance Pros/Cons */}
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="font-display-anikka text-2xl font-semibold text-[var(--color-ink)]">
                5 гравировок Т4
              </h3>
              <span className="font-tabular text-xs text-[var(--color-muted)]">
                {build.engravings.length} слотов
              </span>
            </div>

            <div className="space-y-3">
              {build.engravings.map((eng) => {
                const priority = PRIORITY_META[eng.priority];
                const secondary = getSecondaryTerm(eng.name);
                return (
                  <article key={eng.id} className="anikka-panel p-4 sm:p-5">
                    <div className="flex items-start gap-3.5">
                      <GameIcon
                        iconKey={eng.iconKey}
                        category="engravings"
                        label={eng.name.ru}
                        size={48}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-base font-semibold leading-snug text-[var(--color-ink)]">
                              {formatTerm(eng.name)}
                            </h4>
                            {secondary && (
                              <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                                {secondary}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {typeof eng.critBonusPct === 'number' && eng.critBonusPct > 0 && (
                              <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-seal)]">
                                +{eng.critBonusPct}% крит
                              </span>
                            )}
                            <span
                              className={`rounded-[var(--radius-xs)] border px-2.5 py-0.5 text-xs font-medium ${priority.className}`}
                            >
                              {priority.label}
                            </span>
                          </div>
                        </div>

                        <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
                          {eng.summary}
                        </p>

                        {eng.levelNote && (
                          <p className="mt-2.5 border-t border-[var(--border-subtle)] pt-2 text-xs leading-relaxed text-[var(--color-muted)]">
                            <span className="font-medium text-[var(--color-ink-2)]">
                              Книги и камень Т4:{' '}
                            </span>
                            {eng.levelNote}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Stance strengths & weaknesses (hairline split panel, zero nested cards) */}
          <div className="anikka-panel p-5 sm:p-6">
            <h3 className="font-display-anikka text-xl font-semibold text-[var(--color-ink)]">
              Особенности стойки {specProfile.name.ru}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
              {specProfile.identityMechanic}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-5 border-t border-[var(--color-rule)] pt-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--status-success)]">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Сильные стороны</span>
                </div>
                <ul className="space-y-1.5 text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {specProfile.strengths.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <ChevronRight
                        className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--status-warning)]">
                  <ShieldOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Уязвимости и ограничения</span>
                </div>
                <ul className="space-y-1.5 text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {specProfile.weaknesses.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <ChevronRight
                        className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
