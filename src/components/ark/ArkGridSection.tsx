import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  Info,
  Languages,
  Moon,
  Plus,
  Shield,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';
import { CORE_OPTIONS, SPEC_LABELS, useGuide } from '@/context/GuideContext';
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
}

const SLOT_ORDER: readonly ArkGridSlotType[] = ['sun', 'moon', 'star'] as const;

const SLOT_META: Record<
  ArkGridSlotType,
  { labelRu: string; labelEn: string; accentVar: string }
> = {
  sun: {
    labelRu: 'Солнце',
    labelEn: 'Sun',
    accentVar: 'var(--core-sun)',
  },
  moon: {
    labelRu: 'Луна',
    labelEn: 'Moon',
    accentVar: 'var(--core-moon)',
  },
  star: {
    labelRu: 'Звезда',
    labelEn: 'Star',
    accentVar: 'var(--core-star)',
  },
};

const MARTIAL_EASE = [0.16, 1, 0.3, 1] as const;

function renderSlotGlyph(slot: ArkGridSlotType, color: string) {
  switch (slot) {
    case 'sun':
      return <Sun className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />;
    case 'moon':
      return <Moon className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />;
    case 'star':
      return <Sparkles className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />;
  }
}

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

function formatThresholdLabel(
  points: number,
  thresholds?: ArkGridThreshold[],
): string {
  if (points === 18 && thresholds && !thresholds.some((t) => t.points > 18)) {
    return '18–20P';
  }
  return `${points}P`;
}

function getCoreKrLabel(coreItem: ArkGridCore): string | undefined {
  return coreItem.krLabel || coreItem.name.kr || undefined;
}

export function ArkGridSection({ arkGrid, spec, core }: ArkGridSectionProps) {
  const { formatTerm, getSecondaryTerm, setCore, showEnTerms } = useGuide();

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

  const [selectedCoreId, setSelectedCoreId] = useState<string>(() => allCores[0]?.id ?? '');
  const [selectedPoints, setSelectedPoints] = useState<number | 'all'>('all');

  // Keep selected core synced when switching builds / specs / cores
  useEffect(() => {
    if (!allCores.some((item) => item.id === selectedCoreId)) {
      setSelectedCoreId(allCores[0]?.id ?? '');
      setSelectedPoints('all');
    }
  }, [allCores, selectedCoreId]);

  const selectedCore = useMemo(() => {
    return allCores.find((item) => item.id === selectedCoreId) ?? allCores[0] ?? null;
  }, [allCores, selectedCoreId]);

  // Reset simulated breakpoint when inspecting a different core
  useEffect(() => {
    if (!selectedCore?.thresholds?.length) {
      setSelectedPoints('all');
      return;
    }
    setSelectedPoints('all');
  }, [selectedCore?.id, selectedCore?.thresholds?.length]);

  const handleCoreOptionKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    coreItem: ArkGridCore,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedCoreId(coreItem.id);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const idx = allCores.findIndex((c) => c.id === coreItem.id);
      const next = allCores[(idx + 1) % allCores.length];
      if (next) setSelectedCoreId(next.id);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const idx = allCores.findIndex((c) => c.id === coreItem.id);
      const prev = allCores[(idx - 1 + allCores.length) % allCores.length];
      if (prev) setSelectedCoreId(prev.id);
    }
  };

  const isBaseBuild = core === 'base' || sortedOrderCores.length === 0;
  const specLabel = formatTerm(SPEC_LABELS[spec]);
  const coreMeta = CORE_OPTIONS.find((item) => item.id === core);
  const recommendedTargetCore: CoreId = '222';

  const renderCoreSocket = (coreItem: ArkGridCore) => {
    const isSelected = selectedCore?.id === coreItem.id;
    const slotInfo = SLOT_META[coreItem.slot];
    const accentVar = getCoreAccentVar(coreItem);
    const categoryLabel = coreItem.category === 'order' ? 'Порядок' : 'Хаос';
    const secondary = getSecondaryTerm(coreItem.name);
    const krLabel = getCoreKrLabel(coreItem);

    return (
      <div
        key={coreItem.id}
        role="button"
        aria-pressed={isSelected}
        tabIndex={0}
        onClick={() => setSelectedCoreId(coreItem.id)}
        onKeyDown={(e) => handleCoreOptionKeyDown(e, coreItem)}
        className="relative flex cursor-pointer items-start gap-[var(--space-sm)] rounded-[var(--radius-card)] border p-[var(--space-md)] transition-[border-color,background-color] duration-[var(--dur-short)] hover:bg-paper-3 active:translate-y-[1px]"
        style={{
          backgroundColor: isSelected ? 'var(--color-paper-3)' : 'var(--color-paper-2)',
          borderColor: isSelected ? accentVar : 'var(--color-rule)',
        }}
      >
        {isSelected && (
          <span
            className="pointer-events-none absolute inset-y-[8px] left-0 w-[3px] rounded-full"
            style={{ backgroundColor: accentVar }}
            aria-hidden="true"
          />
        )}

        <ArkIcon
          iconKey={getCoreIconKey(coreItem)}
          fallbackLabel={coreItem.name.ru}
          variant={getCoreIconVariant(coreItem)}
          size={48}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-[var(--space-xs)]">
            <span className="inline-flex items-center gap-[5px] text-xs font-medium text-ink-2">
              {renderSlotGlyph(coreItem.slot, accentVar)}
              <span>
                {slotInfo.labelRu} ({categoryLabel})
              </span>
            </span>

            <div className="flex items-center gap-[var(--space-xs)]">
              {coreItem.code && (
                <span className="font-tabular rounded-[var(--radius-xs)] border border-rule bg-paper-3 px-[6px] py-[1px] text-xs font-semibold text-ink">
                  #{coreItem.code}
                </span>
              )}
              {coreItem.minPointsThreshold !== undefined && (
                <span className={`text-xs ${isSelected ? 'text-ink-2' : 'text-ink-muted'}`}>
                  от{' '}
                  <span className="font-tabular font-semibold text-ink">
                    {coreItem.minPointsThreshold}P
                  </span>
                </span>
              )}
            </div>
          </div>

          <p className="mt-[4px] text-base font-semibold leading-snug text-ink">
            {formatTerm(coreItem.name)}
          </p>

          {(secondary || krLabel) && (
            <p
              className={`mt-[2px] truncate text-xs ${
                isSelected ? 'text-ink-2' : 'text-ink-muted'
              }`}
            >
              {[secondary, krLabel].filter(Boolean).join(' / ')}
            </p>
          )}

          <div className="mt-[var(--space-xs)] flex flex-wrap items-center gap-[var(--space-xs)]">
            {coreItem.thresholds && coreItem.thresholds.length > 0 && (
              <span className="font-tabular text-xs text-ink-2">
                {coreItem.thresholds
                  .map((t) => formatThresholdLabel(t.points, coreItem.thresholds))
                  .join(' / ')}
              </span>
            )}
            {coreItem.localizationStatus === 'community-ru' && (
              <span className="inline-flex items-center gap-[4px] rounded-[var(--radius-xs)] border border-rule bg-paper-3 px-[6px] py-[1px] text-xs text-ink-2">
                <Languages className="h-3 w-3 shrink-0 text-seal" aria-hidden="true" />
                <span>Перевод сообщества</span>
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="ark-grid"
      aria-labelledby="ark-grid-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-2xl)] sm:px-6"
    >
      {/* Section Header */}
      <div className="mb-[var(--space-lg)] flex flex-col gap-[var(--space-md)] lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2
            id="ark-grid-heading"
            className="font-display text-[2rem] font-semibold leading-[1.15] text-ink md:text-[2.5rem]"
          >
            Созвездия А.Р.К.
          </h2>
          <p className="mt-[var(--space-xs)] text-lg font-medium text-ink">
            {formatTerm(arkGrid.title)}
            {getSecondaryTerm(arkGrid.title) ? (
              <span className="ml-[var(--space-xs)] text-sm font-normal text-ink-muted">
                {getSecondaryTerm(arkGrid.title)}
              </span>
            ) : null}
          </p>
          <p className="prose-measure mt-[var(--space-2xs)] text-base leading-relaxed text-ink-2">
            {arkGrid.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[var(--space-sm)] border-y border-rule py-[var(--space-sm)] text-sm">
          <span className="text-ink-2">{specLabel}</span>
          <span className="text-rule" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-ink">
            {coreMeta?.label ?? core}
          </span>
        </div>
      </div>

      {/* Interactive Constellation Board (Left: 6 Sockets, Right: Core Detail Inspector) */}
      <div className="grid grid-cols-1 items-start gap-[var(--space-xl)] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        {/* Left: Order Cores + Chaos Cores + Astrogems */}
        <div className="min-w-0 space-y-[var(--space-lg)]">
          {/* Order Cores Group */}
          <div>
            <div className="mb-[var(--space-sm)] flex flex-wrap items-baseline justify-between gap-[var(--space-xs)]">
              <h3 className="font-display text-2xl font-semibold text-ink">
                Ядра Порядка
              </h3>
              <span className="text-xs text-ink-muted">
                {showEnTerms
                  ? 'Order Cores: Солнце, Луна, Звезда'
                  : 'Солнце, Луна и Звезда'}
              </span>
            </div>

            {isBaseBuild ? (
              /* Helpful Pre-Core Transition Roadmap for core === 'base' */
              <div className="rounded-[var(--radius-card)] border border-rule bg-paper-2 p-[var(--space-lg)]">
                <div className="flex items-start gap-[var(--space-sm)]">
                  <Target
                    className="mt-[2px] h-5 w-5 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h4 className="font-display text-xl font-semibold text-ink">
                      Маршрут перехода к Ядрам Порядка (1700+ ГС)
                    </h4>
                    <p className="prose-measure mt-[var(--space-xs)] text-sm leading-relaxed text-ink-2">
                      В базовой сборке Ядра Порядка ещё не активированы. Начинайте сбор
                      комплекта с рейдов Казероса (Акт IV и Финал) и гаранта за 200 эссенции.
                    </p>
                  </div>
                </div>

                {/* 3 Dormant Order Sockets */}
                <div className="mt-[var(--space-md)] grid grid-cols-1 gap-[var(--space-sm)] border-t border-rule pt-[var(--space-md)] sm:grid-cols-3">
                  {(
                    [
                      {
                        slot: 'moon' as const,
                        step: 'Приоритет 1',
                        milestone: '14P',
                        note: 'Луна запускает эффект «Предназначение».',
                      },
                      {
                        slot: 'sun' as const,
                        step: 'Приоритет 2',
                        milestone: '14P / 17P',
                        note: 'Солнце раскрывает главную механику комплекта.',
                      },
                      {
                        slot: 'star' as const,
                        step: 'Приоритет 3',
                        milestone: '10P / 17P',
                        note: 'Звезда усиливает ключевой скилл и удобство ротации.',
                      },
                    ] as const
                  ).map((item) => {
                    const meta = SLOT_META[item.slot];
                    return (
                      <div
                        key={item.slot}
                        className="flex flex-col gap-[var(--space-xs)] border-l-2 pl-[var(--space-sm)]"
                        style={{ borderColor: meta.accentVar }}
                      >
                        <div className="flex items-center gap-[var(--space-xs)]">
                          <ArkIcon
                            iconKey={`order-${item.slot}-core`}
                            fallbackLabel={meta.labelRu}
                            variant={item.slot}
                            size={36}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-ink-muted">{item.step}</p>
                            <p className="text-sm font-semibold text-ink">
                              {meta.labelRu}{' '}
                              <span className="font-tabular text-xs font-normal text-ink-2">
                                {item.milestone}
                              </span>
                            </p>
                          </div>
                        </div>
                        <p className="text-xs leading-relaxed text-ink-2">{item.note}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Transition Buttons to 111 / 222 / 333 */}
                <div className="mt-[var(--space-md)] border-t border-rule pt-[var(--space-md)]">
                  <p className="mb-[var(--space-sm)] text-xs text-ink-2">
                    Откройте целевой комплект, чтобы изучить точные пороги 10P, 14P и 17P
                    (комплект <span className="font-tabular font-semibold text-ink">222</span>{' '}
                    рекомендуется первым для большинства рейдов):
                  </p>
                  <div className="flex flex-wrap gap-[var(--space-xs)]">
                    {(['111', '222', '333'] as const).map((targetCore) => {
                      const isRecommended = targetCore === recommendedTargetCore;
                      return (
                        <button
                          key={targetCore}
                          type="button"
                          onClick={() => setCore(targetCore)}
                          className="inline-flex min-h-[44px] items-center gap-[var(--space-xs)] whitespace-nowrap rounded-[var(--radius-sm)] border px-[var(--space-md)] py-[10px] text-sm font-medium leading-6 transition-[border-color,background-color] duration-[var(--dur-short)] active:translate-y-[1px]"
                          style={
                            isRecommended
                              ? {
                                  backgroundColor: 'var(--color-accent)',
                                  borderColor: 'var(--color-accent)',
                                  color: 'var(--color-accent-ink)',
                                }
                              : {
                                  backgroundColor: 'var(--color-paper-3)',
                                  borderColor: 'var(--color-rule)',
                                  color: 'var(--color-ink)',
                                }
                          }
                        >
                          <span>Комплект</span>
                          <span className="font-tabular font-semibold">{targetCore}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-[var(--space-sm)]">
                {sortedOrderCores.map((coreItem) => renderCoreSocket(coreItem))}
              </div>
            )}
          </div>

          {/* Chaos Cores Group */}
          <div className="border-t border-rule pt-[var(--space-lg)]">
            <div className="mb-[var(--space-sm)] flex flex-wrap items-baseline justify-between gap-[var(--space-xs)]">
              <h3 className="font-display text-2xl font-semibold text-ink">
                Ядра Хаоса
              </h3>
              <span className="text-xs text-ink-muted">
                {showEnTerms
                  ? 'Chaos Cores: общие BiS-усилители'
                  : 'Рекомендуемые универсальные ядра'}
              </span>
            </div>

            {sortedChaosCores.length > 0 ? (
              <div className="space-y-[var(--space-sm)]">
                {sortedChaosCores.map((coreItem) => renderCoreSocket(coreItem))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                Ядра Хаоса появятся после открытия Созвездий А.Р.К. на 1700+ ГС.
              </p>
            )}
          </div>

          {/* Astrogem (Руниты) & Activation Note */}
          <div className="border-t border-rule pt-[var(--space-md)]">
            <div className="flex items-start gap-[var(--space-sm)]">
              <div className="flex shrink-0 items-center gap-[4px] pt-[2px]">
                <ArkIcon
                  iconKey="astrogem-order-stability"
                  fallbackLabel="Рунит Порядка"
                  variant="sun"
                  size={28}
                />
                <ArkIcon
                  iconKey="astrogem-chaos-destruction"
                  fallbackLabel="Рунит Хаоса"
                  variant="chaos"
                  size={28}
                />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-ink">
                  Приоритет Рунитов и активация «Предназначения»
                </h4>
                <p className="prose-measure mt-[4px] text-sm leading-relaxed text-ink-2">
                  {arkGrid.activationNote}
                </p>
                {arkGrid.astrogemNote && (
                  <p className="prose-measure mt-[var(--space-xs)] text-xs leading-relaxed text-ink-muted">
                    {arkGrid.astrogemNote}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Selected Core Detail Inspector */}
        <aside
          aria-label="Детали выбранного ядра Созвездий А.Р.К."
          className="min-w-0 rounded-[var(--radius-card)] border border-rule bg-paper-2 lg:sticky lg:top-[calc(var(--nav-height)+24px)]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {selectedCore ? (
              <motion.div
                key={`${spec}-${core}-${selectedCore.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: MARTIAL_EASE }}
              >
                {/* Top Accent Hairline */}
                <div
                  className="h-[2px] w-full rounded-t-[var(--radius-card)]"
                  style={{ backgroundColor: getCoreAccentVar(selectedCore) }}
                  aria-hidden="true"
                />

                <div className="p-[var(--space-lg)]">
                  {/* Core Identity Header */}
                  <div className="flex items-start gap-[var(--space-md)]">
                    <ArkIcon
                      iconKey={getCoreIconKey(selectedCore)}
                      fallbackLabel={selectedCore.name.ru}
                      variant={getCoreIconVariant(selectedCore)}
                      size={56}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-[var(--space-xs)] gap-y-[4px] text-xs text-ink-2">
                        <span className="inline-flex items-center gap-[5px] font-medium">
                          {renderSlotGlyph(
                            selectedCore.slot,
                            getCoreAccentVar(selectedCore),
                          )}
                          <span>
                            {selectedCore.category === 'order'
                              ? 'Ядро Порядка'
                              : 'Ядро Хаоса'}
                          </span>
                        </span>
                        <span className="text-rule" aria-hidden="true">
                          /
                        </span>
                        <span>{SLOT_META[selectedCore.slot].labelRu}</span>
                        {selectedCore.code && (
                          <span className="font-tabular font-semibold text-ink">
                            #{selectedCore.code}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-[var(--space-2xs)] font-display text-2xl font-semibold leading-tight text-ink">
                        {formatTerm(selectedCore.name)}
                      </h3>

                      {(getSecondaryTerm(selectedCore.name) || getCoreKrLabel(selectedCore)) && (
                        <p className="mt-[var(--space-2xs)] text-sm text-ink-muted">
                          {[getSecondaryTerm(selectedCore.name), getCoreKrLabel(selectedCore)]
                            .filter(Boolean)
                            .join(' / ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Honest Community Translation Provenance Badge */}
                  {selectedCore.localizationStatus === 'community-ru' && (
                    <div className="mt-[var(--space-md)] flex items-start gap-[var(--space-xs)] border-l-2 border-seal pl-[var(--space-sm)] text-xs leading-relaxed text-ink-2">
                      <Languages
                        className="mt-[2px] h-4 w-4 shrink-0 text-seal"
                        aria-hidden="true"
                      />
                      <span>
                        Название переведено сообществом с верифицированных EN/KR данных — в
                        клиенте Lost Ark RU формулировка может отличаться.
                      </span>
                    </div>
                  )}

                  {/* Summary */}
                  <p className="mt-[var(--space-md)] text-base leading-relaxed text-ink-2">
                    {selectedCore.summary}
                  </p>

                  {/* Interactive Threshold Breakpoints (10P / 14P / 17P / 18-20P) */}
                  {selectedCore.thresholds && selectedCore.thresholds.length > 0 && (
                    <div className="mt-[var(--space-lg)] border-t border-rule pt-[var(--space-md)]">
                      <div className="flex flex-wrap items-center justify-between gap-[var(--space-xs)]">
                        <h4 className="text-sm font-semibold text-ink">
                          Пороги очков Рунитов
                        </h4>
                        {selectedCore.minPointsThreshold !== undefined && (
                          <span className="text-xs text-ink-muted">
                            Рабочий минимум:{' '}
                            <span className="font-tabular font-semibold text-ink">
                              {selectedCore.minPointsThreshold}P
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Clickable Breakpoint Pills */}
                      <div
                        role="group"
                        aria-label="Симуляция порога очков Рунитов"
                        className="mt-[var(--space-sm)] flex flex-wrap gap-[var(--space-xs)]"
                      >
                        <button
                          type="button"
                          aria-pressed={selectedPoints === 'all'}
                          onClick={() => setSelectedPoints('all')}
                          className="min-h-[44px] whitespace-nowrap rounded-[var(--radius-sm)] border px-[var(--space-sm)] py-[10px] text-sm font-medium leading-6 transition-[border-color,background-color,color] duration-[var(--dur-short)] hover:bg-paper-3 active:translate-y-[1px]"
                          style={{
                            backgroundColor:
                              selectedPoints === 'all'
                                ? 'var(--color-paper-3)'
                                : 'transparent',
                            borderColor:
                              selectedPoints === 'all'
                                ? getCoreAccentVar(selectedCore)
                                : 'var(--color-rule)',
                            color:
                              selectedPoints === 'all'
                                ? 'var(--color-ink)'
                                : 'var(--color-ink-2)',
                          }}
                        >
                          Все пороги
                        </button>

                        {selectedCore.thresholds.map((threshold) => {
                          const isSelected = selectedPoints === threshold.points;
                          return (
                            <button
                              key={threshold.points}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedPoints(threshold.points)}
                              className="font-tabular min-h-[44px] whitespace-nowrap rounded-[var(--radius-sm)] border px-[var(--space-sm)] py-[10px] text-sm font-semibold leading-6 transition-[border-color,background-color,color] duration-[var(--dur-short)] hover:bg-paper-3 active:translate-y-[1px]"
                              style={{
                                backgroundColor: isSelected
                                  ? `color-mix(in oklch, ${getCoreAccentVar(selectedCore)} 18%, var(--color-paper-3))`
                                  : 'transparent',
                                borderColor: isSelected
                                  ? getCoreAccentVar(selectedCore)
                                  : 'var(--color-rule)',
                                color: isSelected
                                  ? 'var(--color-ink)'
                                  : 'var(--color-ink-2)',
                              }}
                            >
                              {formatThresholdLabel(threshold.points, selectedCore.thresholds)}
                            </button>
                          );
                        })}
                      </div>

                      {/* Threshold Milestones List */}
                      <ol className="mt-[var(--space-md)] divide-y divide-rule border-t border-rule">
                        {selectedCore.thresholds.map((threshold) => {
                          const isUnlocked =
                            selectedPoints === 'all' || threshold.points <= selectedPoints;
                          const isExactMatch = selectedPoints === threshold.points;

                          return (
                            <li
                              key={threshold.points}
                              className="flex items-start gap-[var(--space-sm)] py-[var(--space-sm)]"
                            >
                              <span
                                className="font-tabular mt-[2px] inline-flex min-w-[52px] shrink-0 items-center justify-center gap-[3px] rounded-[var(--radius-xs)] border px-[6px] py-[2px] text-xs font-semibold"
                                style={{
                                  borderColor: isExactMatch
                                    ? getCoreAccentVar(selectedCore)
                                    : isUnlocked
                                      ? `color-mix(in oklch, ${getCoreAccentVar(selectedCore)} 48%, var(--color-rule))`
                                      : 'var(--color-rule)',
                                  backgroundColor: isExactMatch
                                    ? `color-mix(in oklch, ${getCoreAccentVar(selectedCore)} 20%, var(--color-paper-3))`
                                    : isUnlocked
                                      ? 'var(--color-paper-3)'
                                      : 'var(--color-paper-2)',
                                  color: isUnlocked
                                    ? 'var(--color-ink)'
                                    : 'var(--color-muted)',
                                }}
                              >
                                {isUnlocked && selectedPoints !== 'all' && (
                                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                                )}
                                <span>
                                  {formatThresholdLabel(threshold.points, selectedCore.thresholds)}
                                </span>
                              </span>

                              <p
                                className="text-sm leading-relaxed"
                                style={{
                                  color: isExactMatch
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

                  {/* Gameplay Impact */}
                  <div className="mt-[var(--space-md)] border-t border-rule pt-[var(--space-md)]">
                    <h4 className="flex items-center gap-[var(--space-xs)] text-sm font-semibold text-ink">
                      <Shield
                        className="h-4 w-4 shrink-0"
                        style={{ color: getCoreAccentVar(selectedCore) }}
                        aria-hidden="true"
                      />
                      <span>Влияние на геймплей</span>
                    </h4>
                    <p className="mt-[var(--space-xs)] text-sm leading-relaxed text-ink-2">
                      {selectedCore.gameplayImpact}
                    </p>
                    {selectedCore.name.note && (
                      <p className="mt-[var(--space-sm)] flex items-start gap-[var(--space-xs)] text-xs leading-relaxed text-ink-muted">
                        <Info className="mt-[2px] h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{selectedCore.name.note}</span>
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="p-[var(--space-lg)] text-sm text-ink-muted">
                Выберите любое Ядро Порядка или Хаоса слева, чтобы открыть его эффекты и пороги
                Рунитов.
              </div>
            )}
          </AnimatePresence>
        </aside>
      </div>

      {/* Bottom Synergy + Pros / Cons Band (Lightness Ladder Surface, ZERO Card-in-Card) */}
      <div className="mt-[var(--space-xl)] rounded-[var(--radius-card)] border border-rule bg-paper-2">
        {/* Synergy Summary Row */}
        <div className="border-b border-rule px-[var(--space-md)] py-[var(--space-lg)] sm:px-[var(--space-lg)]">
          <div className="border-l-2 border-accent pl-[var(--space-md)]">
            <h3 className="font-display text-xl font-semibold text-ink">
              Синергия комплекта
            </h3>
            <p className="prose-measure mt-[var(--space-xs)] text-base leading-relaxed text-ink-2">
              {arkGrid.synergySummary}
            </p>
          </div>
        </div>

        {/* 2-Column Pros / Cons Split separated by hairline rule */}
        <div className="grid grid-cols-1 divide-y divide-rule md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="p-[var(--space-md)] sm:p-[var(--space-lg)]">
            <h3 className="flex items-center gap-[var(--space-xs)] font-display text-xl font-semibold text-ink">
              <Plus
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--status-success)' }}
                aria-hidden="true"
              />
              <span>Сильные стороны</span>
            </h3>
            <ul className="mt-[var(--space-sm)] space-y-[var(--space-xs)]">
              {arkGrid.pros.map((item, idx) => (
                <li
                  key={`pro-${idx}`}
                  className="flex items-start gap-[var(--space-xs)] text-sm leading-relaxed text-ink-2"
                >
                  <Check
                    className="mt-[3px] h-4 w-4 shrink-0"
                    style={{ color: 'var(--status-success)' }}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-[var(--space-md)] sm:p-[var(--space-lg)]">
            <h3 className="flex items-center gap-[var(--space-xs)] font-display text-xl font-semibold text-ink">
              <AlertTriangle
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--status-warning)' }}
                aria-hidden="true"
              />
              <span>Ограничения и риски</span>
            </h3>
            <ul className="mt-[var(--space-sm)] space-y-[var(--space-xs)]">
              {arkGrid.cons.map((item, idx) => (
                <li
                  key={`con-${idx}`}
                  className="flex items-start gap-[var(--space-xs)] text-sm leading-relaxed text-ink-2"
                >
                  <AlertTriangle
                    className="mt-[3px] h-4 w-4 shrink-0"
                    style={{ color: 'var(--status-warning)' }}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
