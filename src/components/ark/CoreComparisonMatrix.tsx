import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Check, SlidersHorizontal } from 'lucide-react';
import { CORE_OPTIONS, SPEC_LABELS, useGuide } from '@/context/GuideContext';
import type { BuildConfig, CoreComparisonMetrics, CoreId, SpecId } from '@/types/soulfist';

export interface CoreComparisonMatrixProps {
  activeBuild: BuildConfig;
  specBuilds: BuildConfig[];
  allBuilds: BuildConfig[];
}

type MatrixScope = 'spec' | 'all';

type SortMetricKey =
  | 'default'
  | 'burstRating'
  | 'sustainRating'
  | 'difficultyRating'
  | 'timingSensitivity'
  | 'mobilityRating'
  | 'utilityRating';

type NumericMetricKey = Exclude<SortMetricKey, 'default'>;

interface MetricDefinition {
  key: NumericMetricKey;
  label: string;
  fullLabel: string;
  /** True for metrics where a higher value means harder execution or harsher punishment */
  isCautionMetric?: boolean;
}

const METRICS: readonly MetricDefinition[] = [
  {
    key: 'burstRating',
    label: 'Бурст',
    fullLabel: 'Пиковый бурст-урон в короткое окно',
  },
  {
    key: 'sustainRating',
    label: 'Стабильность',
    fullLabel: 'Стабильность урона в затяжном бою',
  },
  {
    key: 'difficultyRating',
    label: 'Сложность',
    fullLabel: 'Сложность исполнения ротации',
    isCautionMetric: true,
  },
  {
    key: 'timingSensitivity',
    label: 'Тайминги',
    fullLabel: 'Чувствительность к таймингам и перефазам босса',
    isCautionMetric: true,
  },
  {
    key: 'mobilityRating',
    label: 'Мобильность',
    fullLabel: 'Мобильность и свобода позиционирования',
  },
  {
    key: 'utilityRating',
    label: 'Утилити',
    fullLabel: 'Изнурение, разрушение и контратаки',
  },
] as const;

const CORE_ORDER: Record<CoreId, number> = {
  base: 0,
  '111': 1,
  '222': 2,
  '333': 3,
};

const MARTIAL_EASE = [0.16, 1, 0.3, 1] as const;

function getCoreShortLabel(core: CoreId): string {
  return CORE_OPTIONS.find((option) => option.id === core)?.shortLabel ?? core;
}

function getMetricFillColor(
  value: number,
  isCautionMetric: boolean | undefined,
  buildSpec: SpecId,
  scope: MatrixScope,
): string {
  if (isCautionMetric) {
    if (value >= 8) return 'var(--status-danger)';
    if (value >= 5) return 'var(--color-seal)';
    return 'var(--status-success)';
  }

  const baseAccent =
    scope === 'all'
      ? buildSpec === 'rs'
        ? 'var(--spec-rs-primary)'
        : 'var(--spec-eo-primary)'
      : 'var(--color-accent)';

  if (value >= 8) return baseAccent;
  if (value >= 5) return `color-mix(in oklch, ${baseAccent} 72%, var(--color-ink-2))`;
  return 'var(--color-muted)';
}

function getSpecSwatchColor(spec: SpecId): string {
  return spec === 'rs' ? 'var(--spec-rs-primary)' : 'var(--spec-eo-primary)';
}

function getMetricValue(metrics: CoreComparisonMetrics, key: NumericMetricKey): number {
  const raw = metrics[key];
  return Number.isFinite(raw) ? Math.max(0, Math.min(10, raw)) : 0;
}

export function CoreComparisonMatrix({
  activeBuild,
  specBuilds,
  allBuilds,
}: CoreComparisonMatrixProps) {
  const { selectBuild, formatTerm } = useGuide();
  const [scope, setScope] = useState<MatrixScope>('spec');
  const [sortBy, setSortBy] = useState<SortMetricKey>('default');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [announcement, setAnnouncement] = useState<string>('');

  const scopeTabIdPrefix = useId();
  const specTabRef = useRef<HTMLButtonElement>(null);
  const allTabRef = useRef<HTMLButtonElement>(null);

  const visibleBuilds = useMemo(() => {
    const source = scope === 'spec' ? specBuilds : allBuilds;
    const list = [...source];

    if (sortBy === 'default') {
      list.sort((a, b) => {
        if (a.spec !== b.spec) {
          return a.spec === activeBuild.spec ? -1 : 1;
        }
        return CORE_ORDER[a.core] - CORE_ORDER[b.core];
      });
      return list;
    }

    list.sort((a, b) => {
      const valA = getMetricValue(a.metrics, sortBy);
      const valB = getMetricValue(b.metrics, sortBy);
      if (valA !== valB) {
        return sortDir === 'desc' ? valB - valA : valA - valB;
      }
      return CORE_ORDER[a.core] - CORE_ORDER[b.core];
    });

    return list;
  }, [activeBuild.spec, allBuilds, scope, sortBy, sortDir, specBuilds]);

  const handleScopeChange = (nextScope: MatrixScope) => {
    setScope(nextScope);
    setAnnouncement(
      nextScope === 'spec'
        ? `Показаны 4 сборки специализации ${formatTerm(SPEC_LABELS[activeBuild.spec])}.`
        : 'Показаны все 8 сборок обеих специализаций для сравнения.',
    );
  };

  const handleScopeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: MatrixScope) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: MatrixScope = current === 'spec' ? 'all' : 'spec';
      handleScopeChange(next);
      (next === 'spec' ? specTabRef : allTabRef).current?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      handleScopeChange('spec');
      specTabRef.current?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      handleScopeChange('all');
      allTabRef.current?.focus();
    }
  };

  const handleSortClick = (metricKey: SortMetricKey) => {
    if (metricKey === 'default') {
      setSortBy('default');
      setSortDir('desc');
      setAnnouncement('Порядок сборок сброшен на стандартный.');
      return;
    }

    const metricInfo = METRICS.find((m) => m.key === metricKey);
    if (sortBy === metricKey) {
      const nextDir = sortDir === 'desc' ? 'asc' : 'desc';
      setSortDir(nextDir);
      setAnnouncement(
        `Сортировка по параметру «${metricInfo?.label ?? metricKey}»: ${
          nextDir === 'desc' ? 'по убыванию' : 'по возрастанию'
        }.`,
      );
    } else {
      setSortBy(metricKey);
      setSortDir(metricInfo?.isCautionMetric ? 'asc' : 'desc');
      setAnnouncement(
        `Сортировка по параметру «${metricInfo?.label ?? metricKey}»: ${
          metricInfo?.isCautionMetric ? 'от проще к сложнее' : 'от выше к ниже'
        }.`,
      );
    }
  };

  const handleSelectBuild = (build: BuildConfig) => {
    selectBuild(build.spec, build.core);
    setAnnouncement(`Выбрана сборка: ${build.title}.`);
  };

  const activeMetricDef = sortBy === 'default' ? null : METRICS.find((m) => m.key === sortBy) ?? null;

  return (
    <section
      id="cores"
      aria-labelledby="cores-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-2xl)] sm:px-6"
    >
      <div className="mb-[var(--space-lg)] flex flex-col gap-[var(--space-md)] lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2
            id="cores-heading"
            className="font-display text-[2rem] font-semibold leading-[1.15] text-ink md:text-[2.5rem]"
          >
            Матрица сборок и ядер
          </h2>
          <p className="prose-measure mt-[var(--space-sm)] text-base leading-relaxed text-ink-2">
            Сравните базовую Т4-сборку и комплекты Ядер Порядка 111, 222 и 333 по ключевым
            рейдовым критериям. Нажмите на любой параметр для сортировки или выберите сборку в
            один клик.
          </p>
        </div>

        {/* Scope Segmented Switcher */}
        <div
          role="tablist"
          aria-label="Охват сравнения сборок"
          className="inline-flex w-fit shrink-0 items-center rounded-[var(--radius-md)] border border-rule bg-paper-2 p-[var(--space-2xs)]"
        >
          {(
            [
              { id: 'spec' as const, label: 'Текущий спек', ref: specTabRef },
              { id: 'all' as const, label: 'Все 8 сборок', ref: allTabRef },
            ] as const
          ).map((tab) => {
            const isSelected = scope === tab.id;
            return (
              <button
                key={tab.id}
                ref={tab.ref}
                type="button"
                role="tab"
                id={`${scopeTabIdPrefix}-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`${scopeTabIdPrefix}-panel`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => handleScopeChange(tab.id)}
                onKeyDown={(e) => handleScopeKeyDown(e, tab.id)}
                className="relative min-h-[44px] whitespace-nowrap rounded-[var(--radius-sm)] px-[var(--space-md)] py-[10px] text-sm font-medium leading-6 transition-colors duration-[var(--dur-short)]"
                style={{
                  color: isSelected ? 'var(--color-accent-ink)' : 'var(--color-ink-2)',
                }}
              >
                {isSelected && (
                  <motion.span
                    layoutId="core-matrix-scope-pill"
                    transition={{ duration: 0.22, ease: MARTIAL_EASE }}
                    className="absolute inset-0 rounded-[var(--radius-sm)] bg-accent"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sort & Metric Focus Bar */}
      <div className="mb-[var(--space-md)] flex flex-wrap items-center gap-[var(--space-xs)]">
        <span className="inline-flex items-center gap-[var(--space-xs)] pr-[var(--space-xs)] text-sm text-ink-muted">
          <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Сортировка:</span>
        </span>

        <button
          type="button"
          aria-pressed={sortBy === 'default'}
          onClick={() => handleSortClick('default')}
          className="inline-flex min-h-[44px] items-center gap-[var(--space-2xs)] whitespace-nowrap rounded-[var(--radius-sm)] border px-[var(--space-sm)] py-[10px] text-sm font-medium leading-6 transition-[border-color,background-color,color] duration-[var(--dur-short)] active:translate-y-[1px]"
          style={{
            backgroundColor:
              sortBy === 'default' ? 'var(--accent-muted)' : 'var(--color-paper-2)',
            borderColor:
              sortBy === 'default' ? 'var(--accent-border-strong)' : 'var(--color-rule)',
            color: sortBy === 'default' ? 'var(--color-ink)' : 'var(--color-ink-2)',
          }}
        >
          По порядку
        </button>

        {METRICS.map((metric) => {
          const isSorted = sortBy === metric.key;
          return (
            <button
              key={metric.key}
              type="button"
              aria-pressed={isSorted}
              title={metric.fullLabel}
              onClick={() => handleSortClick(metric.key)}
              className="inline-flex min-h-[44px] items-center gap-[var(--space-2xs)] whitespace-nowrap rounded-[var(--radius-sm)] border px-[var(--space-sm)] py-[10px] text-sm font-medium leading-6 transition-[border-color,background-color,color] duration-[var(--dur-short)] active:translate-y-[1px]"
              style={{
                backgroundColor: isSorted ? 'var(--accent-muted)' : 'var(--color-paper-2)',
                borderColor: isSorted ? 'var(--accent-border-strong)' : 'var(--color-rule)',
                color: isSorted ? 'var(--color-ink)' : 'var(--color-ink-2)',
              }}
            >
              <span>{metric.label}</span>
              {isSorted &&
                (sortDir === 'desc' ? (
                  <ArrowDown className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                ) : (
                  <ArrowUp className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                ))}
            </button>
          );
        })}
      </div>

      {/* Live screen-reader status updates */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Single-DOM Responsive Matrix Container (zero hidden duplicate content on mobile) */}
      <div
        id={`${scopeTabIdPrefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${scopeTabIdPrefix}-${scope}`}
        className="overflow-x-clip rounded-[var(--radius-card)] border border-rule bg-paper-2"
      >
        {/* Desktop Column Labels Strip (concise headers, visible on xl where 8-col grid aligns) */}
        <div
          aria-hidden="true"
          className="hidden border-b border-rule bg-paper-3 px-[var(--space-lg)] py-[var(--space-sm)] xl:grid xl:grid-cols-[minmax(260px,1.7fr)_repeat(6,minmax(84px,1fr))_168px] xl:items-center xl:gap-[var(--space-md)]"
        >
          <span className="text-sm font-medium text-ink-2">Сборка и стиль игры</span>
          {METRICS.map((metric) => {
            const isSorted = sortBy === metric.key;
            return (
              <span
                key={metric.key}
                className="text-sm font-medium"
                style={{ color: isSorted ? 'var(--color-ink)' : 'var(--color-muted)' }}
              >
                {metric.label}
              </span>
            );
          })}
          <span className="text-right text-sm font-medium text-ink-2">Переключение</span>
        </div>

        {/* Rows */}
        {visibleBuilds.length === 0 ? (
          <div className="p-[var(--space-lg)] text-sm text-ink-2">
            Нет сборок для отображения в выбранном режиме.
          </div>
        ) : (
        <div className="divide-y divide-rule">
          {visibleBuilds.map((build) => {
            const isActive = build.id === activeBuild.id;
            const specName = formatTerm(SPEC_LABELS[build.spec]);
            const coreShort = getCoreShortLabel(build.core);
            const specColor = getSpecSwatchColor(build.spec);

            return (
              <article
                key={build.id}
                aria-current={isActive ? 'true' : undefined}
                className="relative px-[var(--space-md)] py-[var(--space-lg)] transition-colors duration-[var(--dur-short)] sm:px-[var(--space-lg)] xl:grid xl:grid-cols-[minmax(260px,1.7fr)_repeat(6,minmax(84px,1fr))_168px] xl:items-center xl:gap-[var(--space-md)]"
                style={{
                  backgroundColor: isActive ? 'var(--color-paper-3)' : 'transparent',
                }}
              >
                {isActive && (
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-accent"
                    aria-hidden="true"
                  />
                )}
                {/* Col 1: Build Identity & Summary */}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-[var(--space-xs)]">
                    <span
                      className={`${build.core === 'base' ? 'font-sans' : 'font-tabular'} inline-flex items-center rounded-[var(--radius-xs)] border px-[var(--space-xs)] py-[2px] text-sm font-semibold`}
                      style={{
                        borderColor: isActive
                          ? 'var(--accent-border-strong)'
                          : `color-mix(in oklch, ${specColor} 45%, var(--color-rule))`,
                        backgroundColor: isActive
                          ? 'var(--accent-muted)'
                          : `color-mix(in oklch, ${specColor} 12%, var(--color-paper-2))`,
                        color: 'var(--color-ink)',
                      }}
                    >
                      {coreShort}
                    </span>

                    {scope === 'all' && (
                      <span
                        className="inline-flex items-center gap-[6px] rounded-[var(--radius-xs)] border border-rule bg-paper-2 px-[var(--space-xs)] py-[2px] text-xs font-medium text-ink-2"
                      >
                        <span
                          className="inline-block h-2.5 w-1 rounded-[1px]"
                          style={{ backgroundColor: specColor }}
                          aria-hidden="true"
                        />
                        <span>{specName}</span>
                      </span>
                    )}

                    <span className={isActive ? 'text-sm text-ink-2' : 'text-sm text-ink-muted'}>
                      {build.metrics.dpsProfileLabel}
                    </span>
                  </div>

                  <h3 className="mt-[var(--space-xs)] font-display text-xl font-semibold leading-snug text-ink">
                    {build.title}
                  </h3>

                  <p className="prose-measure mt-[var(--space-2xs)] text-sm leading-relaxed text-ink-2">
                    {build.metrics.recommendedFor || build.tagline}
                  </p>
                </div>

                {/* Cols 2–7: 6 OKLCH Horizontal Metric Bars */}
                <div className="mt-[var(--space-md)] grid grid-cols-2 gap-x-[var(--space-md)] gap-y-[var(--space-sm)] sm:grid-cols-3 lg:grid-cols-6 xl:contents xl:mt-0">
                  {METRICS.map((metric) => {
                    const value = getMetricValue(build.metrics, metric.key);
                    const ratio = value / 10;
                    const barColor = getMetricFillColor(
                      value,
                      metric.isCautionMetric,
                      build.spec,
                      scope,
                    );
                    const isFocused = sortBy === metric.key;

                    return (
                      <div
                        key={metric.key}
                        className="min-w-0 rounded-[var(--radius-xs)] py-[var(--space-2xs)]"
                        style={
                          isFocused
                            ? {
                                backgroundColor:
                                  'color-mix(in oklch, var(--color-accent) 9%, transparent)',
                                paddingInline: 'var(--space-xs)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-baseline justify-between gap-[var(--space-xs)]">
                          <span
                            className="text-xs font-medium text-ink-2 xl:sr-only"
                            title={metric.fullLabel}
                          >
                            {metric.label}
                          </span>
                          <span
                            className="font-tabular text-sm font-semibold text-ink"
                            aria-label={`${metric.fullLabel}: ${value} из 10`}
                          >
                            {value}
                            <span
                              className={
                                isActive
                                  ? 'text-xs font-normal text-ink-2'
                                  : 'text-xs font-normal text-ink-muted'
                              }
                            >
                              /10
                            </span>
                          </span>
                        </div>

                        <div
                          className="mt-[6px] h-[6px] w-full overflow-hidden rounded-[var(--radius-pill)] bg-paper"
                          aria-hidden="true"
                        >
                          <motion.div
                            initial={false}
                            animate={{ scaleX: ratio }}
                            transition={{ duration: 0.28, ease: MARTIAL_EASE }}
                            className="h-full w-full origin-left rounded-[var(--radius-pill)]"
                            style={{ backgroundColor: barColor }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Col 8: Select Build Action */}
                <div className="mt-[var(--space-md)] flex items-center xl:mt-0 xl:justify-end">
                  {isActive ? (
                    <span
                      className="inline-flex min-h-[44px] items-center justify-center gap-[var(--space-xs)] whitespace-nowrap rounded-[var(--radius-sm)] bg-accent px-[var(--space-md)] py-[10px] text-sm font-semibold leading-6 text-accent-ink"
                    >
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Выбрана</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectBuild(build)}
                      className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[var(--radius-sm)] border border-rule bg-paper-2 px-[var(--space-md)] py-[10px] text-sm font-medium leading-6 text-ink transition-[border-color,background-color] duration-[var(--dur-short)] hover:border-accent hover:bg-paper-3 active:translate-y-[1px]"
                    >
                      Выбрать сборку
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        )}

        {/* Footer Legend & Active Build Note */}
        <div className="flex flex-col gap-[var(--space-sm)] border-t border-rule bg-paper-2 px-[var(--space-md)] py-[var(--space-md)] text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-[var(--space-lg)]">
          <div className="flex flex-wrap items-center gap-x-[var(--space-md)] gap-y-[var(--space-xs)]">
            <span>
              Активная сборка:{' '}
              <strong className="font-semibold text-ink">{activeBuild.title}</strong>
            </span>
            {activeMetricDef && (
              <span className="text-ink-muted">
                Сортировка: {activeMetricDef.fullLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted">
            Для «Сложности» и «Таймингов» более высокий балл означает более жёсткие требования к
            исполнению.
          </p>
        </div>
      </div>
    </section>
  );
}
