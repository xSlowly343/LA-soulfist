import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { SPEC_LABELS, useGuide } from '@/context/GuideContext';
import type {
  BuildConfig,
  CoreComparisonMetrics,
  CoreId,
  SpecId,
} from '@/types/soulfist';

export interface CoreComparisonMatrixProps {
  activeBuild: BuildConfig;
  specBuilds: BuildConfig[];
  allBuilds: BuildConfig[];
}

type MatrixScope = 'spec' | 'all';

type NumericMetricKey =
  | 'burstRating'
  | 'sustainRating'
  | 'difficultyRating'
  | 'timingSensitivity'
  | 'mobilityRating'
  | 'utilityRating';

interface MetricDefinition {
  key: NumericMetricKey;
  label: string;
  fullLabel: string;
  isCautionMetric?: boolean;
}

const METRICS: readonly MetricDefinition[] = [
  {
    key: 'burstRating',
    label: 'Взрывной урон',
    fullLabel: 'Взрывной урон в короткое окно',
  },
  {
    key: 'sustainRating',
    label: 'Ровный урон',
    fullLabel: 'Ровный урон в затяжном бою',
  },
  {
    key: 'difficultyRating',
    label: 'Сложность',
    fullLabel: 'Сложность ротации',
    isCautionMetric: true,
  },
  {
    key: 'timingSensitivity',
    label: 'Требования к бою',
    fullLabel: 'Чувствительность к переходам фаз и движению босса',
    isCautionMetric: true,
  },
  {
    key: 'mobilityRating',
    label: 'Мобильность',
    fullLabel: 'Мобильность и удобство перемещения',
  },
  {
    key: 'utilityRating',
    label: 'Помощь рейду',
    fullLabel: 'Изнурение, разрушение и контратаки',
  },
] as const;

const CORE_ORDER: Record<CoreId, number> = {
  '111': 1,
  '222': 2,
  '333': 3,
};

const SPEC_SHORT_CODE: Record<SpecId, 'RS' | 'SA'> = {
  rs: 'RS',
  eo: 'SA',
};

const MARTIAL_EASE = [0.16, 1, 0.3, 1] as const;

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
  const { selectBuild } = useGuide();
  const [scope, setScope] = useState<MatrixScope>('spec');
  const [announcement, setAnnouncement] = useState<string>('');

  const scopeTabIdPrefix = useId();
  const specTabRef = useRef<HTMLButtonElement>(null);
  const allTabRef = useRef<HTMLButtonElement>(null);

  const visibleBuilds = useMemo(() => {
    const source = scope === 'spec' ? specBuilds : allBuilds;
    return [...source].sort((a, b) => {
      if (a.spec !== b.spec) {
        return a.spec === activeBuild.spec ? -1 : 1;
      }
      return CORE_ORDER[a.core] - CORE_ORDER[b.core];
    });
  }, [activeBuild.spec, allBuilds, scope, specBuilds]);

  const handleScopeChange = (nextScope: MatrixScope) => {
    setScope(nextScope);
    setAnnouncement(
      nextScope === 'spec'
        ? `Показаны 3 сборки стойки «${SPEC_LABELS[activeBuild.spec].ru}».`
        : 'Показаны все 6 сборок обеих стоек для сравнения.',
    );
  };

  const handleScopeKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    current: MatrixScope,
  ) => {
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

  const handleSelectBuild = (build: BuildConfig) => {
    selectBuild(build.spec, build.core);
    setAnnouncement(`Выбрана сборка: ${build.title}.`);
  };

  return (
    <section
      id="cores"
      aria-labelledby="cores-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-lg)] sm:px-6 2xl:max-w-[1520px]"
    >
      {/* Однострочный заголовок и переключатель сборок */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="cores-heading"
          className="font-display-anikka text-2xl font-semibold leading-[1.12] text-ink sm:text-3xl lg:text-[2.5rem]"
        >
          Сравнение комплектов ядер
        </h2>

        <div
          role="tablist"
          aria-label="Выбор сборок для сравнения"
          className="inline-flex w-fit shrink-0 items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-[3px]"
        >
          {(
            [
              { id: 'spec' as const, label: 'Текущая стойка', ref: specTabRef },
              { id: 'all' as const, label: 'Все 6 сборок', ref: allTabRef },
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
                className="relative min-h-[36px] whitespace-nowrap rounded-[var(--radius-xs)] px-3 py-1.5 text-sm font-medium leading-6 transition-colors duration-[var(--dur-short)]"
                style={{
                  color: isSelected ? 'var(--color-accent-ink)' : 'var(--color-ink-2)',
                }}
              >
                {isSelected && (
                  <motion.span
                    layoutId="core-matrix-scope-pill"
                    transition={{ duration: 0.22, ease: MARTIAL_EASE }}
                    className="absolute inset-0 rounded-[var(--radius-xs)] bg-accent"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Трёхколоночная сетка карточек сравнения (111 / 222 / 333) */}
      <div
        id={`${scopeTabIdPrefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${scopeTabIdPrefix}-${scope}`}
      >
        {visibleBuilds.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm text-ink-2">
            Сборки не найдены.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {visibleBuilds.map((build) => {
              const isActive = build.id === activeBuild.id;
              const specFullName = SPEC_LABELS[build.spec].ru;
              const specCode = SPEC_SHORT_CODE[build.spec];
              const specColor = getSpecSwatchColor(build.spec);
              const summaryLine = build.tagline || build.metrics.recommendedFor;

              return (
                <article
                  key={build.id}
                  aria-current={isActive ? 'true' : undefined}
                  className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border p-4 transition-[border-color,background-color] duration-[var(--dur-short)]"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--color-paper-3)'
                      : 'var(--bg-surface)',
                    borderColor: isActive
                      ? 'var(--accent-border-strong)'
                      : 'var(--border-subtle)',
                  }}
                >
                  {isActive && (
                    <span
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-accent"
                      aria-hidden="true"
                    />
                  )}

                  {/* Заголовок карточки и краткое описание */}
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex shrink-0 items-center gap-1.5">
                        {scope === 'all' && (
                          <span
                            title={specFullName}
                            className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-paper px-1.5 py-[2px] text-xs font-semibold text-ink-2"
                          >
                            <span
                              className="inline-block h-2.5 w-[2px] shrink-0 rounded-full"
                              style={{ backgroundColor: specColor }}
                              aria-hidden="true"
                            />
                            <span aria-hidden="true">{specCode}</span>
                            <span className="sr-only">{specFullName}</span>
                          </span>
                        )}

                        <span
                          className="font-tabular inline-flex shrink-0 items-center rounded-[var(--radius-xs)] border px-2 py-[2px] text-xs font-semibold text-ink"
                          style={{
                            borderColor: isActive
                              ? 'var(--accent-border-strong)'
                              : `color-mix(in oklch, ${specColor} 45%, var(--color-rule))`,
                            backgroundColor: isActive
                              ? 'var(--accent-muted)'
                              : `color-mix(in oklch, ${specColor} 12%, var(--color-paper-2))`,
                          }}
                        >
                          {build.core}
                        </span>
                      </div>

                      <span
                        title={build.metrics.dpsProfileLabel}
                        className={`min-w-0 truncate text-right text-xs ${
                          isActive ? 'text-ink-2' : 'text-ink-muted'
                        }`}
                      >
                        {build.metrics.dpsProfileLabel}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display-anikka text-lg font-semibold leading-snug text-ink">
                      {build.title}
                    </h3>

                    <p
                      title={summaryLine}
                      className="mt-1 line-clamp-2 text-xs leading-snug text-ink-2"
                    >
                      {summaryLine}
                    </p>
                  </div>

                  {/* Компактные шкалы характеристик */}
                  <div className="mt-3.5 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                    {METRICS.map((metric) => {
                      const value = getMetricValue(build.metrics, metric.key);
                      const ratio = value / 10;
                      const barColor = getMetricFillColor(
                        value,
                        metric.isCautionMetric,
                        build.spec,
                        scope,
                      );

                      return (
                        <div
                          key={metric.key}
                          className="flex items-center gap-2"
                          title={metric.fullLabel}
                        >
                          <span className="w-[112px] shrink-0 whitespace-nowrap text-xs text-ink-2">
                            {metric.label}
                          </span>
                          <div
                            className="h-[4px] flex-1 overflow-hidden rounded-[var(--radius-pill)] bg-paper"
                            aria-hidden="true"
                          >
                            <motion.div
                              initial={false}
                              animate={{ scaleX: ratio }}
                              transition={{ duration: 0.24, ease: MARTIAL_EASE }}
                              className="h-full w-full origin-left rounded-[var(--radius-pill)]"
                              style={{ backgroundColor: barColor }}
                            />
                          </div>
                          <span
                            className="font-tabular w-[30px] shrink-0 text-right text-xs font-semibold text-ink"
                            aria-label={`${metric.fullLabel}: ${value} из 10`}
                          >
                            {value}
                            <span
                              className={
                                isActive
                                  ? 'font-normal text-ink-2'
                                  : 'font-normal text-ink-muted'
                              }
                            >
                              /10
                            </span>
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Кнопка активации сборки */}
                  <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3">
                    {isActive ? (
                      <span className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] bg-accent px-3 py-1.5 text-sm font-semibold leading-6 text-accent-ink">
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Активна</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectBuild(build)}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-rule bg-paper-2 px-3 py-1.5 text-sm font-medium leading-6 text-ink transition-[border-color,background-color] duration-[var(--dur-short)] hover:border-accent hover:bg-paper-3 active:translate-y-[1px]"
                      >
                        <span>Выбрать</span>
                        <span className="font-tabular font-semibold">{build.core}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="mt-2.5 text-xs text-ink-muted">
          Для «Сложности» и «Требований к бою» более высокая оценка означает более строгие условия в
          рейде.
        </p>
      </div>
    </section>
  );
}
