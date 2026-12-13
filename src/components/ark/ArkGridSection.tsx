import { useEffect, useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, ChevronDown, Plus, X } from 'lucide-react';
import { SPEC_LABELS } from '@/context/GuideContext';
import type {
  ArkGridBuild,
  ArkGridCore,
  ArkGridSlotType,
  ArkGridThreshold,
  CoreId,
  SpecId,
} from '@/types/soulfist';
import { ArkIcon, type ArkIconVariant } from './ArkIcon';

export interface ArkGridSectionProps {
  arkGrid: ArkGridBuild;
  spec: SpecId;
  core: CoreId;
  compact?: boolean;
}

const SLOT_ORDER: readonly ArkGridSlotType[] = ['sun', 'moon', 'star'] as const;

const SLOT_META: Record<
  ArkGridSlotType,
  { label: string; accentVar: string }
> = {
  sun: {
    label: 'Солнце',
    accentVar: 'var(--core-sun)',
  },
  moon: {
    label: 'Луна',
    accentVar: 'var(--core-moon)',
  },
  star: {
    label: 'Звезда',
    accentVar: 'var(--core-star)',
  },
};

const MARTIAL_EASE = [0.16, 1, 0.3, 1] as const;

function getCoreAccentVar(coreItem: ArkGridCore): string {
  if (coreItem.category === 'chaos') return 'var(--core-chaos)';
  return SLOT_META[coreItem.slot].accentVar;
}

function getCoreIconKey(coreItem: ArkGridCore): string {
  if (coreItem.iconKey) return coreItem.iconKey;
  return `${coreItem.category}-${coreItem.slot}-core`;
}

function getCoreIconVariant(coreItem: ArkGridCore): ArkIconVariant {
  if (coreItem.category === 'chaos') return 'chaos';
  return coreItem.slot;
}

function stripCorePrefixRu(nameRu: string): string {
  return nameRu.replace(/^(?:Солнце|Луна|Звезда)\s+(?:Порядка|Хаоса)\s*:\s*/i, '');
}

function formatThresholdPoints(
  points: number,
  thresholds?: ArkGridThreshold[],
): string {
  if (points === 18 && thresholds && !thresholds.some((t) => t.points > 18)) {
    return '18–20';
  }
  return `${points}`;
}

export function ArkGridSection({
  arkGrid,
  spec,
  core,
  compact = true,
}: ArkGridSectionProps) {
  const idPrefix = useId();

  const sortedOrderCores = useMemo(() => {
    return [...arkGrid.orderCores].sort(
      (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot),
    );
  }, [arkGrid.orderCores]);

  const sortedChaosCores = useMemo(() => {
    return [...arkGrid.chaosCores].sort(
      (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot),
    );
  }, [arkGrid.chaosCores]);

  const allCores = useMemo(
    () => [...sortedOrderCores, ...sortedChaosCores],
    [sortedOrderCores, sortedChaosCores],
  );

  const [expandedCoreId, setExpandedCoreId] = useState<string | null>(null);
  const [selectedPoints, setSelectedPoints] = useState<number | 'all'>('all');
  const [synergyOpen, setSynergyOpen] = useState<boolean>(() => !compact);

  // Сброс раскрытого ядра при смене стойки или комплекта
  useEffect(() => {
    setExpandedCoreId(null);
    setSelectedPoints('all');
  }, [spec, core, arkGrid]);

  // Закрытие раскрытого инспектора ядра по Escape
  useEffect(() => {
    if (!expandedCoreId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setExpandedCoreId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expandedCoreId]);

  const toggleCore = (coreId: string) => {
    setExpandedCoreId((prev) => (prev === coreId ? null : coreId));
    setSelectedPoints('all');
  };

  const expandedCore = useMemo(
    () => allCores.find((item) => item.id === expandedCoreId) ?? null,
    [allCores, expandedCoreId],
  );

  const inspectorPanelId = `${idPrefix}-core-inspector`;
  const synergyPanelId = `${idPrefix}-synergy-panel`;
  const specLabel = SPEC_LABELS[spec].ru;

  const renderCoreRow = (coreItem: ArkGridCore) => {
    const isExpanded = expandedCoreId === coreItem.id;
    const slotInfo = SLOT_META[coreItem.slot];
    const accentVar = getCoreAccentVar(coreItem);
    const shortNameRu = stripCorePrefixRu(coreItem.name.ru);

    return (
      <li key={coreItem.id} className="min-w-0">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? inspectorPanelId : undefined}
          title={coreItem.name.ru}
          onClick={() => toggleCore(coreItem.id)}
          className="relative flex w-full items-center gap-2 rounded-[var(--radius-xs)] py-[4px] pl-2 pr-1 text-left leading-7 transition-colors duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
          style={{
            backgroundColor: isExpanded ? 'var(--color-paper-3)' : 'transparent',
          }}
        >
          <span
            className="pointer-events-none absolute inset-y-[5px] left-0 w-[2px] rounded-full"
            style={{
              backgroundColor: accentVar,
              opacity: isExpanded ? 1 : 0.48,
            }}
            aria-hidden="true"
          />

          <ArkIcon
            iconKey={getCoreIconKey(coreItem)}
            fallbackLabel={coreItem.name.ru}
            variant={getCoreIconVariant(coreItem)}
            size={compact ? 32 : 36}
          />

          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-1.5 text-[11px] leading-[14px]">
              <span className="font-medium" style={{ color: accentVar }}>
                {slotInfo.label}
              </span>
              {coreItem.minPointsThreshold !== undefined && (
                <span className="font-tabular shrink-0 whitespace-nowrap text-[11px] text-ink-muted">
                  от {coreItem.minPointsThreshold} оч.
                </span>
              )}
            </span>
            <span className="mt-[1px] block truncate text-[12.5px] font-medium leading-[17px] text-ink">
              {shortNameRu}
            </span>
          </span>

          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-[var(--dur-micro)] ${
              isExpanded ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </li>
    );
  };

  const panelContent = (
    <div
      className={
        compact
          ? 'rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3'
          : 'rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5'
      }
    >
      {/* Заголовок */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {compact ? (
          <h3
            id="ark-grid-heading"
            className="font-display-anikka text-[18px] font-semibold leading-tight text-ink"
          >
            Созвездия А.Р.К.
          </h3>
        ) : (
          <h2
            id="ark-grid-heading"
            className="font-display-anikka text-[2rem] font-semibold leading-[1.15] text-ink md:text-[2.5rem]"
          >
            Созвездия А.Р.К.
          </h2>
        )}

        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2 py-0.5 text-xs font-medium text-ink">
          <span>Порядок</span>
          <span className="font-tabular font-semibold">{core}</span>
        </span>
      </div>

      <p
        title={arkGrid.title.ru}
        className="mt-0.5 truncate text-xs leading-4 text-ink-2"
      >
        {arkGrid.title.ru}
        {!compact && ` (${specLabel})`}
      </p>

      {/* Ядра Порядка и Ядра Хаоса (двухколоночная сетка на xl для компактной высоты) */}
      <div
        className={
          compact
            ? 'mt-2.5 grid grid-cols-1 gap-x-3 gap-y-2.5 xl:grid-cols-2'
            : 'mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2'
        }
      >
        {/* Ядра Порядка */}
        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">Ядра Порядка</span>
            <span className="text-[11px] text-ink-muted">Древние</span>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {sortedOrderCores.map((coreItem) => renderCoreRow(coreItem))}
          </ul>
        </div>

        {/* Ядра Хаоса */}
        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">Ядра Хаоса</span>
            <span className="text-[11px] text-ink-muted">Универсальные</span>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {sortedChaosCores.map((coreItem) => renderCoreRow(coreItem))}
          </ul>
        </div>
      </div>

      {/* Встроенный инспектор порогов выбранного ядра (10 / 14 / 17 / 18–20 оч.) */}
      <AnimatePresence initial={false}>
        {expandedCore && (
          <motion.div
            key={expandedCore.id}
            id={inspectorPanelId}
            role="region"
            aria-label={`Пороги ядра «${expandedCore.name.ru}»`}
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.16, ease: MARTIAL_EASE }}
            className="mt-2.5 border-l-2 bg-paper px-3 py-2.5"
            style={{ borderLeftColor: getCoreAccentVar(expandedCore) }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <ArkIcon
                  iconKey={getCoreIconKey(expandedCore)}
                  fallbackLabel={expandedCore.name.ru}
                  variant={getCoreIconVariant(expandedCore)}
                  size={34}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug text-ink">
                    {expandedCore.name.ru}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Древнее ядро, заряд до 20 оч.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setExpandedCoreId(null)}
                aria-label={`Свернуть описание ядра «${expandedCore.name.ru}»`}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-ink-muted transition-colors duration-[var(--dur-micro)] hover:bg-paper-3 hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {expandedCore.thresholds && expandedCore.thresholds.length > 0 && (
              <div className="mt-2.5">
                <div
                  role="group"
                  aria-label="Пороги очков Рунитов"
                  className="flex flex-wrap gap-1.5"
                >
                  <button
                    type="button"
                    aria-pressed={selectedPoints === 'all'}
                    onClick={() => setSelectedPoints('all')}
                    className="min-h-[32px] whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-[3px] text-xs font-medium leading-6 transition-[border-color,background-color,color] duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
                    style={{
                      backgroundColor:
                        selectedPoints === 'all' ? 'var(--color-paper-3)' : 'transparent',
                      borderColor:
                        selectedPoints === 'all'
                          ? getCoreAccentVar(expandedCore)
                          : 'var(--color-rule)',
                      color:
                        selectedPoints === 'all' ? 'var(--color-ink)' : 'var(--color-ink-2)',
                    }}
                  >
                    Все
                  </button>

                  {expandedCore.thresholds.map((threshold) => {
                    const isSelected = selectedPoints === threshold.points;
                    const rangeLabel = formatThresholdPoints(
                      threshold.points,
                      expandedCore.thresholds,
                    );
                    const coreAccent = getCoreAccentVar(expandedCore);

                    return (
                      <button
                        key={threshold.points}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedPoints(threshold.points)}
                        className="min-h-[32px] whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-[3px] text-xs leading-6 transition-[border-color,background-color,color] duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
                        style={{
                          backgroundColor: isSelected
                            ? `color-mix(in oklch, ${coreAccent} 18%, var(--color-paper-3))`
                            : 'transparent',
                          borderColor: isSelected ? coreAccent : 'var(--color-rule)',
                          color: isSelected ? 'var(--color-ink)' : 'var(--color-ink-2)',
                        }}
                      >
                        <span className="font-tabular font-semibold">{rangeLabel}</span>{' '}
                        <span className="font-medium">оч.</span>
                      </button>
                    );
                  })}
                </div>

                <ol className="mt-2 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                  {expandedCore.thresholds.map((threshold) => {
                    const isUnlocked =
                      selectedPoints === 'all' || threshold.points <= selectedPoints;
                    const isExact = selectedPoints === threshold.points;
                    const rangeLabel = formatThresholdPoints(
                      threshold.points,
                      expandedCore.thresholds,
                    );
                    const coreAccent = getCoreAccentVar(expandedCore);

                    return (
                      <li
                        key={threshold.points}
                        className="flex items-start gap-2 py-1.5"
                      >
                        <span
                          className="mt-[1px] inline-flex min-w-[64px] shrink-0 items-baseline justify-center gap-0.5 whitespace-nowrap rounded-[var(--radius-xs)] border px-1.5 py-[1px] text-[11px]"
                          style={{
                            borderColor: isExact
                              ? coreAccent
                              : isUnlocked
                                ? `color-mix(in oklch, ${coreAccent} 45%, var(--color-rule))`
                                : 'var(--color-rule)',
                            backgroundColor: isExact
                              ? `color-mix(in oklch, ${coreAccent} 20%, var(--color-paper-3))`
                              : 'var(--color-paper-2)',
                            color: isUnlocked ? 'var(--color-ink)' : 'var(--color-muted)',
                          }}
                        >
                          <span className="font-tabular font-semibold">{rangeLabel}</span>
                          <span>оч.</span>
                        </span>
                        <p
                          className="text-xs leading-relaxed"
                          style={{
                            color: isExact
                              ? 'var(--color-ink)'
                              : isUnlocked
                                ? 'var(--color-ink-2)'
                                : 'var(--color-muted)',
                          }}
                        >
                          {threshold.effect}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
              <p className="text-xs leading-relaxed text-ink-2">
                <span className="font-semibold text-ink">Влияние: </span>
                {expandedCore.gameplayImpact}
              </p>
              {expandedCore.name.note && (
                <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                  {expandedCore.name.note}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Компактная строка Рунитов + раскрытие синергии, плюсов и минусов */}
      <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <ArkIcon
              iconKey="astrogem-order-stability"
              fallbackLabel="Рунит Порядка"
              variant="sun"
              size={18}
            />
            <p className="min-w-0 truncate text-[11.5px] leading-4 text-ink-2">
              <span className="font-semibold text-ink">Руниты:</span> Солнце и Луна{' '}
              <span className="font-tabular font-semibold text-ink">14–17</span> оч., затем Звезда
            </p>
          </div>

          <button
            type="button"
            aria-expanded={synergyOpen}
            aria-controls={synergyPanelId}
            aria-label="Синергия комплекта, плюсы и минусы"
            onClick={() => setSynergyOpen((prev) => !prev)}
            className="inline-flex min-h-[28px] shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-paper px-2 py-[3px] text-xs font-medium leading-5 text-ink transition-colors duration-[var(--dur-micro)] hover:border-accent hover:bg-paper-3 active:translate-y-[1px]"
          >
            <span>Синергия и плюсы</span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-[var(--dur-micro)] ${
                synergyOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {synergyOpen && (
            <motion.div
              id={synergyPanelId}
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.16, ease: MARTIAL_EASE }}
              className="mt-2.5 space-y-2.5 border-t border-[var(--border-subtle)] pt-2.5"
            >
              <p className="border-l-2 border-accent pl-2.5 text-xs leading-relaxed text-ink-2">
                {arkGrid.synergySummary}
              </p>

              <p className="text-xs leading-relaxed text-ink-muted">
                {arkGrid.activationNote}
              </p>

              <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-2.5 sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Plus
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--status-success)' }}
                      aria-hidden="true"
                    />
                    <span>Сильные стороны</span>
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {arkGrid.pros.map((item, idx) => (
                      <li
                        key={`pro-${idx}`}
                        className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-2"
                      >
                        <Check
                          className="mt-[2px] h-3.5 w-3.5 shrink-0"
                          style={{ color: 'var(--status-success)' }}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <AlertTriangle
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--status-warning)' }}
                      aria-hidden="true"
                    />
                    <span>Риски и ограничения</span>
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {arkGrid.cons.map((item, idx) => (
                      <li
                        key={`con-${idx}`}
                        className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-2"
                      >
                        <AlertTriangle
                          className="mt-[2px] h-3.5 w-3.5 shrink-0"
                          style={{ color: 'var(--status-warning)' }}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  if (compact) {
    return (
      <section
        id="ark-grid"
        aria-labelledby="ark-grid-heading"
        className="min-w-0"
      >
        {panelContent}
      </section>
    );
  }

  return (
    <section
      id="ark-grid"
      aria-labelledby="ark-grid-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-lg)] sm:px-6 2xl:max-w-[1520px]"
    >
      {panelContent}
    </section>
  );
}
