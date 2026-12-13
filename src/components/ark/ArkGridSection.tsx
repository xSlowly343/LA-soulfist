import { useEffect, useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, ChevronDown, Plus } from 'lucide-react';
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

  const [expandedCoreId, setExpandedCoreId] = useState<string | null>(null);
  const [selectedPoints, setSelectedPoints] = useState<number | 'all'>('all');
  const [synergyOpen, setSynergyOpen] = useState<boolean>(() => !compact);

  // Сброс раскрытого ядра при смене стойки или комплекта
  useEffect(() => {
    setExpandedCoreId(null);
    setSelectedPoints('all');
  }, [spec, core, arkGrid]);

  // Закрытие раскрытого ядра по Escape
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

  const renderCoreRow = (coreItem: ArkGridCore) => {
    const isExpanded = expandedCoreId === coreItem.id;
    const panelId = `${idPrefix}-core-${coreItem.id}`;
    const slotInfo = SLOT_META[coreItem.slot];
    const accentVar = getCoreAccentVar(coreItem);
    const shortNameRu = stripCorePrefixRu(coreItem.name.ru);

    return (
      <li key={coreItem.id} className="min-w-0">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => toggleCore(coreItem.id)}
          className="relative flex w-full items-center gap-2.5 py-[6px] pl-2 pr-1 text-left leading-7 transition-colors duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
          style={{
            backgroundColor: isExpanded ? 'var(--color-paper-3)' : 'transparent',
          }}
        >
          <span
            className="pointer-events-none absolute inset-y-[6px] left-0 w-[2px] rounded-full"
            style={{
              backgroundColor: accentVar,
              opacity: isExpanded ? 1 : 0.45,
            }}
            aria-hidden="true"
          />

          <ArkIcon
            iconKey={getCoreIconKey(coreItem)}
            fallbackLabel={coreItem.name.ru}
            variant={getCoreIconVariant(coreItem)}
            size={32}
          />

          <span className="min-w-0 flex-1 truncate text-sm text-ink">
            <span
              className="mr-1.5 text-xs font-medium"
              style={{ color: accentVar }}
            >
              {slotInfo.label}
            </span>
            <span className="font-medium text-ink">{shortNameRu}</span>
          </span>

          <span className="flex shrink-0 items-center gap-1.5">
            {coreItem.minPointsThreshold !== undefined && (
              <span className="inline-flex items-baseline gap-1 whitespace-nowrap text-xs">
                <span className="text-ink-muted">от</span>
                <span className="font-tabular font-semibold text-ink">
                  {coreItem.minPointsThreshold}
                </span>
                <span className="text-ink-muted">оч.</span>
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-[var(--dur-micro)] ${
                isExpanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              id={panelId}
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.16, ease: MARTIAL_EASE }}
              className="border-t border-[var(--border-subtle)] bg-paper px-3 py-3"
            >
              {/* Полное русское название ядра */}
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug text-ink">
                  {coreItem.name.ru}
                </p>
              </div>

              {/* Пороги очков (10 оч. / 14 оч. / 17 оч. / 18–20 оч.) */}
              {coreItem.thresholds && coreItem.thresholds.length > 0 && (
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
                      className="min-h-[34px] whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-[4px] text-xs font-medium leading-6 transition-[border-color,background-color,color] duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
                      style={{
                        backgroundColor:
                          selectedPoints === 'all' ? 'var(--color-paper-3)' : 'transparent',
                        borderColor:
                          selectedPoints === 'all' ? accentVar : 'var(--color-rule)',
                        color:
                          selectedPoints === 'all' ? 'var(--color-ink)' : 'var(--color-ink-2)',
                      }}
                    >
                      Все
                    </button>

                    {coreItem.thresholds.map((threshold) => {
                      const isSelected = selectedPoints === threshold.points;
                      const rangeLabel = formatThresholdPoints(
                        threshold.points,
                        coreItem.thresholds,
                      );

                      return (
                        <button
                          key={threshold.points}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedPoints(threshold.points)}
                          className="min-h-[34px] whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-[4px] text-xs leading-6 transition-[border-color,background-color,color] duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
                          style={{
                            backgroundColor: isSelected
                              ? `color-mix(in oklch, ${accentVar} 18%, var(--color-paper-3))`
                              : 'transparent',
                            borderColor: isSelected ? accentVar : 'var(--color-rule)',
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
                    {coreItem.thresholds.map((threshold) => {
                      const isUnlocked =
                        selectedPoints === 'all' || threshold.points <= selectedPoints;
                      const isExact = selectedPoints === threshold.points;
                      const rangeLabel = formatThresholdPoints(
                        threshold.points,
                        coreItem.thresholds,
                      );

                      return (
                        <li
                          key={threshold.points}
                          className="flex items-start gap-2 py-1.5"
                        >
                          <span
                            className="mt-[1px] inline-flex min-w-[64px] shrink-0 items-baseline justify-center gap-0.5 whitespace-nowrap rounded-[var(--radius-xs)] border px-1.5 py-[1px] text-[11px]"
                            style={{
                              borderColor: isExact
                                ? accentVar
                                : isUnlocked
                                  ? `color-mix(in oklch, ${accentVar} 45%, var(--color-rule))`
                                  : 'var(--color-rule)',
                              backgroundColor: isExact
                                ? `color-mix(in oklch, ${accentVar} 20%, var(--color-paper-3))`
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

              {/* Влияние на игру */}
              <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2">
                <p className="text-xs leading-relaxed text-ink-2">
                  <span className="font-semibold text-ink">Влияние: </span>
                  {coreItem.gameplayImpact}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </li>
    );
  };

  const synergyPanelId = `${idPrefix}-synergy-panel`;
  const specLabel = SPEC_LABELS[spec].ru;

  const panelContent = (
    <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      {/* Заголовок */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {compact ? (
          <h3
            id="ark-grid-heading"
            className="font-display-anikka text-xl font-semibold leading-tight text-ink"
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

        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2.5 py-0.5 text-xs font-medium text-ink">
          <span>Порядок</span>
          <span className="font-tabular font-semibold">{core}</span>
        </span>
      </div>

      <p className="mt-1 text-xs leading-relaxed text-ink-2">
        {arkGrid.title.ru}
        {!compact && ` (${specLabel})`}
      </p>

      {/* Ядра Порядка и Ядра Хаоса */}
      <div
        className={
          compact
            ? 'mt-4 space-y-4'
            : 'mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2'
        }
      >
        {/* Ядра Порядка */}
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Ядра Порядка</span>
            <span className="text-xs text-ink-muted">Солнце, Луна, Звезда</span>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {sortedOrderCores.map((coreItem) => renderCoreRow(coreItem))}
          </ul>
        </div>

        {/* Ядра Хаоса */}
        <div
          className={
            compact
              ? 'min-w-0 border-t border-[var(--border-subtle)] pt-3.5'
              : 'min-w-0'
          }
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Ядра Хаоса</span>
            <span className="text-xs text-ink-muted">Универсальные</span>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {sortedChaosCores.map((coreItem) => renderCoreRow(coreItem))}
          </ul>
        </div>
      </div>

      {/* Краткая памятка по приоритету Рунитов */}
      <div className="mt-3.5 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex shrink-0 items-center gap-1">
          <ArkIcon
            iconKey="astrogem-order-stability"
            fallbackLabel="Рунит Порядка"
            variant="sun"
            size={22}
          />
          <ArkIcon
            iconKey="astrogem-chaos-destruction"
            fallbackLabel="Рунит Хаоса"
            variant="chaos"
            size={22}
          />
        </div>
        <p className="min-w-0 text-xs leading-snug text-ink-2">
          <span className="font-semibold text-ink">Руниты:</span> сначала Солнце и Луна до{' '}
          <span className="font-tabular font-semibold text-ink">14</span> /{' '}
          <span className="font-tabular font-semibold text-ink">17</span> оч., затем Звезда (пороги{' '}
          <span className="font-tabular text-ink">10</span> /{' '}
          <span className="font-tabular text-ink">14</span> /{' '}
          <span className="font-tabular text-ink">17</span> /{' '}
          <span className="font-tabular text-ink">18–20</span> оч.).
        </p>
      </div>

      {/* Сворачиваемый блок синергии, плюсов и минусов */}
      <div className="mt-3 border-t border-[var(--border-subtle)] pt-2">
        <button
          type="button"
          aria-expanded={synergyOpen}
          aria-controls={synergyPanelId}
          onClick={() => setSynergyOpen((prev) => !prev)}
          className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-1 py-[6px] text-left text-sm font-medium leading-6 text-ink transition-colors duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
        >
          <span className="truncate">Синергия комплекта, плюсы и минусы</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-[var(--dur-micro)] ${
              synergyOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence initial={false}>
          {synergyOpen && (
            <motion.div
              id={synergyPanelId}
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.16, ease: MARTIAL_EASE }}
              className="mt-2 space-y-3 border-t border-[var(--border-subtle)] pt-3"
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
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-lg)] sm:px-6"
    >
      {panelContent}
    </section>
  );
}
