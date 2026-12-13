import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Flame,
  Info,
  Layers,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useGuide } from '@/context/GuideContext';
import type {
  ArkPassiveCategory,
  ArkPassiveNode,
  ArkPassiveTreeData,
} from '@/types/soulfist';
import { ArkIcon } from './ArkIcon';

export interface ArkPassiveSectionProps {
  arkPassive: ArkPassiveTreeData;
  buildTitle: string;
}

interface BranchMeta {
  id: ArkPassiveCategory;
  labelRu: string;
  labelEn: string;
  accentVar: string;
  description: string;
}

const BRANCH_ORDER: readonly BranchMeta[] = [
  {
    id: 'evolution',
    labelRu: 'Экспансия',
    labelEn: 'Evolution',
    accentVar: 'var(--ark-evolution)',
    description: 'Характеристики Т1, критический шанс, оверкап скорости и базовые множители Т4.',
  },
  {
    id: 'enlightenment',
    labelRu: 'Становление',
    labelEn: 'Enlightenment',
    accentVar: 'var(--ark-enlightenment)',
    description: 'Классовая механика Ки-мастера, ступени Силы или удары Пути Отрешения.',
  },
  {
    id: 'leap',
    labelRu: 'Прогресс',
    labelEn: 'Leap',
    accentVar: 'var(--ark-leap)',
    description: 'Усиление Архиумения (T-навыка) и Архипробуждения под выбранный комплект ядер.',
  },
] as const;

const TIER_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Тир 1',
  2: 'Тир 2',
  3: 'Тир 3',
  4: 'Тир 4',
};

const MARTIAL_EASE = [0.16, 1, 0.3, 1] as const;

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  placement: 'above' | 'below';
}

function getDefaultNodeId(nodes: ArkPassiveNode[]): string {
  const highlighted = nodes.find((node) => node.highlight);
  return highlighted?.id ?? nodes[0]?.id ?? '';
}

function renderBranchGlyph(branch: ArkPassiveCategory, color: string) {
  switch (branch) {
    case 'evolution':
      return <Compass className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />;
    case 'enlightenment':
      return <Sparkles className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />;
    case 'leap':
      return <Flame className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />;
  }
}

export function ArkPassiveSection({ arkPassive, buildTitle }: ArkPassiveSectionProps) {
  const { formatTerm, getSecondaryTerm, showEnTerms } = useGuide();
  const [activeBranchId, setActiveBranchId] = useState<ArkPassiveCategory>('enlightenment');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() =>
    getDefaultNodeId(arkPassive.enlightenment.nodes),
  );

  // WCAG 1.4.13 Hoverable & Escape-dismissible floating quick-peek popover state
  const [hoveredNode, setHoveredNode] = useState<ArkPassiveNode | null>(null);
  const [popoverCoords, setPopoverCoords] = useState<PopoverCoords | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const dismissedNodeIdRef = useRef<string | null>(null);

  const tabIdPrefix = useId();
  const tabRefs = useRef<Record<ArkPassiveCategory, HTMLButtonElement | null>>({
    evolution: null,
    enlightenment: null,
    leap: null,
  });

  const activeBranch = arkPassive[activeBranchId];
  const activeMeta =
    BRANCH_ORDER.find((item) => item.id === activeBranchId) ?? BRANCH_ORDER[0];

  // Keep selected node valid whenever active build or branch changes
  useEffect(() => {
    const exists = activeBranch.nodes.some((n) => n.id === selectedNodeId);
    if (!exists) {
      setSelectedNodeId(getDefaultNodeId(activeBranch.nodes));
    }
  }, [activeBranch, selectedNodeId]);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const dismissPopover = useCallback(
    (suppressNodeId?: string) => {
      clearTimers();
      if (suppressNodeId) {
        dismissedNodeIdRef.current = suppressNodeId;
      }
      setHoveredNode(null);
      setPopoverCoords(null);
    },
    [clearTimers],
  );

  // Escape dismisses floating popover immediately (WCAG 1.4.13)
  useEffect(() => {
    if (!hoveredNode) return;

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissPopover(hoveredNode.id);
      }
    };

    const handleScrollOrResize = () => {
      dismissPopover();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [dismissPopover, hoveredNode]);

  useEffect(() => clearTimers, [clearTimers]);

  const computePopoverPosition = (anchorEl: HTMLElement): PopoverCoords => {
    const rect = anchorEl.getBoundingClientRect();
    const popoverWidth = Math.min(340, window.innerWidth - 32);
    const estimatedHeight = 200;
    const margin = 16;

    const spaceAbove = rect.top - margin;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const placement: 'above' | 'below' =
      spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove ? 'below' : 'above';

    const idealLeft = rect.left + rect.width / 2 - popoverWidth / 2;
    const clampedLeft = Math.max(
      margin,
      Math.min(idealLeft, window.innerWidth - popoverWidth - margin),
    );

    const top =
      placement === 'below'
        ? Math.min(rect.bottom + 10, window.innerHeight - margin - 120)
        : Math.max(margin + 120, rect.top - 10);

    return { top, left: clampedLeft, width: popoverWidth, placement };
  };

  const handleNodeMouseEnter = (node: ArkPassiveNode, el: HTMLElement) => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (dismissedNodeIdRef.current === node.id) return;

    clearTimers();
    openTimerRef.current = window.setTimeout(() => {
      setHoveredNode(node);
      setPopoverCoords(computePopoverPosition(el));
    }, 180);
  };

  const handleNodeMouseLeave = (nodeId: string) => {
    if (dismissedNodeIdRef.current === nodeId) {
      dismissedNodeIdRef.current = null;
    }
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    closeTimerRef.current = window.setTimeout(() => {
      setHoveredNode(null);
      setPopoverCoords(null);
    }, 220);
  };

  const handlePopoverMouseEnter = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handlePopoverMouseLeave = () => {
    closeTimerRef.current = window.setTimeout(() => {
      setHoveredNode(null);
      setPopoverCoords(null);
    }, 160);
  };

  const tiers = useMemo(() => {
    const grouped = new Map<1 | 2 | 3 | 4, ArkPassiveNode[]>();
    for (const node of activeBranch.nodes) {
      const existing = grouped.get(node.tier) ?? [];
      existing.push(node);
      grouped.set(node.tier, existing);
    }
    return ([1, 2, 3, 4] as const)
      .filter((tier) => (grouped.get(tier)?.length ?? 0) > 0)
      .map((tier) => ({
        tier,
        nodes: grouped.get(tier) ?? [],
        tierPoints: (grouped.get(tier) ?? []).reduce((sum, n) => sum + n.points, 0),
      }));
  }, [activeBranch.nodes]);

  const branchStats = useMemo(() => {
    let totalCrit = 0;
    let totalCdr = 0;

    for (const node of activeBranch.nodes) {
      if (node.critBonusPct) totalCrit += node.critBonusPct;
      if (node.cdrBonusPct) totalCdr += node.cdrBonusPct;
    }

    return {
      totalCrit: Number(totalCrit.toFixed(1)),
      totalCdr: Number(totalCdr.toFixed(1)),
    };
  }, [activeBranch.nodes]);

  const selectedNode = useMemo(() => {
    return (
      activeBranch.nodes.find((n) => n.id === selectedNodeId) ??
      activeBranch.nodes[0] ??
      null
    );
  }, [activeBranch.nodes, selectedNodeId]);

  const selectedNodeIndex = selectedNode
    ? activeBranch.nodes.findIndex((n) => n.id === selectedNode.id)
    : -1;

  const handleBranchTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % BRANCH_ORDER.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + BRANCH_ORDER.length) % BRANCH_ORDER.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = BRANCH_ORDER.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextBranch = BRANCH_ORDER[nextIndex];
    setActiveBranchId(nextBranch.id);
    setSelectedNodeId(getDefaultNodeId(arkPassive[nextBranch.id].nodes));
    dismissPopover();
    tabRefs.current[nextBranch.id]?.focus();
  };

  const handleNodeSelect = (node: ArkPassiveNode) => {
    setSelectedNodeId(node.id);
    dismissPopover();
  };

  const handleNodeOptionKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    node: ArkPassiveNode,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleNodeSelect(node);
    } else if (event.key === 'Escape') {
      dismissPopover(node.id);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const idx = activeBranch.nodes.findIndex((n) => n.id === node.id);
      const next = activeBranch.nodes[(idx + 1) % activeBranch.nodes.length];
      if (next) setSelectedNodeId(next.id);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const idx = activeBranch.nodes.findIndex((n) => n.id === node.id);
      const prev =
        activeBranch.nodes[(idx - 1 + activeBranch.nodes.length) % activeBranch.nodes.length];
      if (prev) setSelectedNodeId(prev.id);
    }
  };

  const stepSelectedNode = (delta: -1 | 1) => {
    if (activeBranch.nodes.length === 0) return;
    const currentIdx = selectedNodeIndex >= 0 ? selectedNodeIndex : 0;
    const nextIdx =
      (currentIdx + delta + activeBranch.nodes.length) % activeBranch.nodes.length;
    setSelectedNodeId(activeBranch.nodes[nextIdx].id);
  };

  return (
    <section
      id="ark-passive"
      aria-labelledby="ark-passive-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-2xl)] sm:px-6"
    >
      <div className="mb-[var(--space-lg)] flex flex-col gap-[var(--space-md)] lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2
            id="ark-passive-heading"
            className="font-display text-[2rem] font-semibold leading-[1.15] text-ink md:text-[2.5rem]"
          >
            Система А.Р.К.
          </h2>
          <p className="prose-measure mt-[var(--space-sm)] text-base leading-relaxed text-ink-2">
            Распределение очков Экспансии, Становления и Прогресса для сборки «{buildTitle}».
            Наведите курсор или выберите узел, чтобы изучить эффект и вклад в характеристики.
          </p>
        </div>

        {/* Flat hairline summary of branch point totals */}
        <div className="flex flex-wrap items-center gap-x-[var(--space-lg)] gap-y-[var(--space-xs)] border-y border-rule py-[var(--space-sm)]">
          {BRANCH_ORDER.map((branch) => {
            const pts = arkPassive[branch.id].totalPoints;
            return (
              <div key={branch.id} className="flex items-center gap-[var(--space-xs)]">
                <span
                  className="inline-block h-3 w-[3px] rounded-[1px]"
                  style={{ backgroundColor: branch.accentVar }}
                  aria-hidden="true"
                />
                <span className="text-sm text-ink-2">{branch.labelRu}</span>
                <span className="font-tabular text-sm font-semibold text-ink">{pts}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Branch Tabs */}
      <div
        role="tablist"
        aria-label="Ветки Системы А.Р.К."
        className="mb-[var(--space-lg)] flex flex-wrap gap-[var(--space-xs)] border-b border-rule pb-[var(--space-sm)]"
      >
        {BRANCH_ORDER.map((branch, index) => {
          const isSelected = activeBranchId === branch.id;
          const pts = arkPassive[branch.id].totalPoints;

          return (
            <button
              key={branch.id}
              ref={(el) => {
                tabRefs.current[branch.id] = el;
              }}
              type="button"
              role="tab"
              id={`${tabIdPrefix}-${branch.id}`}
              aria-selected={isSelected}
              aria-controls={`${tabIdPrefix}-panel`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => {
                setActiveBranchId(branch.id);
                setSelectedNodeId(getDefaultNodeId(arkPassive[branch.id].nodes));
                dismissPopover();
              }}
              onKeyDown={(e) => handleBranchTabKeyDown(e, index)}
              className="relative inline-flex min-h-[44px] items-center gap-[var(--space-xs)] whitespace-nowrap rounded-[var(--radius-sm)] border px-[var(--space-md)] py-[10px] text-sm font-medium leading-6 transition-[border-color,background-color,color] duration-[var(--dur-short)] hover:bg-paper-3 active:translate-y-[1px]"
              style={{
                backgroundColor: isSelected ? 'var(--color-paper-3)' : 'var(--color-paper-2)',
                borderColor: isSelected
                  ? `color-mix(in oklch, ${branch.accentVar} 65%, var(--color-rule))`
                  : 'var(--color-rule)',
                color: isSelected ? 'var(--color-ink)' : 'var(--color-ink-2)',
              }}
            >
              {renderBranchGlyph(branch.id, branch.accentVar)}
              <span>{branch.labelRu}</span>
              <span
                className="font-tabular rounded-[var(--radius-xs)] px-[6px] py-[1px] text-xs font-semibold text-ink"
                style={{
                  backgroundColor: `color-mix(in oklch, ${branch.accentVar} 18%, var(--color-paper))`,
                }}
              >
                {pts}
              </span>
              {isSelected && (
                <motion.span
                  layoutId="ark-passive-branch-bar"
                  transition={{ duration: 0.22, ease: MARTIAL_EASE }}
                  className="absolute inset-x-[var(--space-sm)] bottom-0 h-[2px] rounded-full"
                  style={{ backgroundColor: branch.accentVar }}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Branch Workspace: Canvas Tree (Left) + Elevated Inspector (Right) */}
      <div
        id={`${tabIdPrefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${tabIdPrefix}-${activeBranchId}`}
        className="grid grid-cols-1 items-start gap-[var(--space-xl)] lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)]"
      >
        {/* Left: Tiered Tree directly on canvas (zero card-in-card nesting) */}
        <div className="min-w-0">
          {/* Branch Summary Header */}
          <div className="flex flex-col gap-[var(--space-sm)] pb-[var(--space-md)]">
            <div className="flex flex-wrap items-center justify-between gap-[var(--space-sm)]">
              <div className="flex flex-wrap items-baseline gap-[var(--space-xs)]">
                {renderBranchGlyph(activeMeta.id, activeMeta.accentVar)}
                <h3 className="font-display text-2xl font-semibold text-ink">
                  {activeMeta.labelRu}
                  {showEnTerms ? ` (${activeMeta.labelEn})` : ''}
                </h3>
                {!showEnTerms && (
                  <span className="text-sm text-ink-muted">{activeMeta.labelEn}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-[var(--space-md)] text-sm">
                <span className="text-ink-2">
                  Очки ветки:{' '}
                  <span className="font-tabular font-semibold text-ink">
                    {activeBranch.totalPoints}
                  </span>
                </span>
                {branchStats.totalCrit > 0 && (
                  <span className="text-ink-2">
                    Крит:{' '}
                    <span className="font-tabular font-semibold text-ink">
                      +{branchStats.totalCrit}%
                    </span>
                  </span>
                )}
                {branchStats.totalCdr > 0 && (
                  <span className="text-ink-2">
                    Снижение КД:{' '}
                    <span className="font-tabular font-semibold text-ink">
                      -{branchStats.totalCdr}%
                    </span>
                  </span>
                )}
              </div>
            </div>

            <p className="prose-measure text-sm leading-relaxed text-ink-2">
              {activeBranch.summary || activeMeta.description}
            </p>
          </div>

          {/* Tiers 1-4 separated by clean 1px hairlines */}
          {tiers.length === 0 ? (
            <div className="border-t border-rule py-[var(--space-lg)] text-sm text-ink-muted">
              В этой ветке не заданы активные узлы для текущей сборки.
            </div>
          ) : (
            <div className="divide-y divide-rule border-t border-rule">
              {tiers.map(({ tier, nodes, tierPoints }) => (
                <div
                  key={tier}
                  role="group"
                  aria-label={`${activeMeta.labelRu}, ${TIER_LABELS[tier]}`}
                  className="py-[var(--space-md)]"
                >
                  <div className="mb-[var(--space-sm)] flex items-center justify-between gap-[var(--space-sm)]">
                    <div className="flex items-center gap-[var(--space-xs)]">
                      <Layers
                        className="h-4 w-4 shrink-0"
                        style={{ color: activeMeta.accentVar }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-ink">
                        {TIER_LABELS[tier]}
                      </span>
                    </div>
                    <span className="text-xs text-ink-muted">
                      Вложено:{' '}
                      <span className="font-tabular font-semibold text-ink-2">
                        {tierPoints}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-[var(--space-sm)] sm:grid-cols-2">
                    {nodes.map((node) => {
                      const isSelected = selectedNode?.id === node.id;
                      const secondary = getSecondaryTerm(node.name);
                      const rankRatio =
                        node.maxPoints > 0
                          ? Math.max(0, Math.min(1, node.points / node.maxPoints))
                          : 1;

                      return (
                        <div
                          key={node.id}
                          role="button"
                          aria-pressed={isSelected}
                          tabIndex={0}
                          onClick={() => handleNodeSelect(node)}
                          onKeyDown={(e) => handleNodeOptionKeyDown(e, node)}
                          onMouseEnter={(e) => handleNodeMouseEnter(node, e.currentTarget)}
                          onMouseLeave={() => handleNodeMouseLeave(node.id)}
                          className="relative flex cursor-pointer items-start gap-[var(--space-sm)] rounded-[var(--radius-card)] border p-[var(--space-md)] transition-[border-color,background-color] duration-[var(--dur-short)] hover:bg-paper-3 active:translate-y-[1px]"
                          style={{
                            backgroundColor: isSelected
                              ? 'var(--color-paper-3)'
                              : 'var(--color-paper-2)',
                            borderColor: isSelected
                              ? activeMeta.accentVar
                              : node.highlight
                                ? 'color-mix(in oklch, var(--color-seal) 55%, var(--color-rule))'
                                : 'var(--color-rule)',
                          }}
                        >
                          {node.highlight && (
                            <span
                              className="pointer-events-none absolute inset-y-[8px] left-0 w-[2px] rounded-full bg-seal"
                              aria-hidden="true"
                            />
                          )}

                          <ArkIcon
                            iconKey={node.iconKey}
                            fallbackLabel={node.name.ru}
                            variant={activeBranchId}
                            size={44}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-[var(--space-xs)]">
                              <span className="text-sm font-semibold leading-snug text-ink">
                                {formatTerm(node.name)}
                              </span>
                              <span
                                className="font-tabular shrink-0 rounded-[var(--radius-xs)] border px-[6px] py-[1px] text-xs font-semibold text-ink"
                                style={{
                                  borderColor: isSelected
                                    ? activeMeta.accentVar
                                    : 'var(--color-rule)',
                                  backgroundColor: isSelected
                                    ? `color-mix(in oklch, ${activeMeta.accentVar} 18%, var(--color-paper-2))`
                                    : 'var(--color-paper-3)',
                                }}
                              >
                                {node.points}/{node.maxPoints}
                              </span>
                            </div>

                            {secondary && (
                              <p
                                className={`mt-[2px] truncate text-xs ${
                                  isSelected ? 'text-ink-2' : 'text-ink-muted'
                                }`}
                              >
                                {secondary}
                              </p>
                            )}

                            {/* Rank progress bar (GPU scaleX only) */}
                            <div
                              className="mt-[var(--space-xs)] h-[4px] w-full overflow-hidden rounded-[var(--radius-pill)] bg-paper"
                              aria-hidden="true"
                            >
                              <div
                                className="h-full w-full origin-left rounded-[var(--radius-pill)] transition-transform duration-[var(--dur-short)]"
                                style={{
                                  transform: `scaleX(${rankRatio})`,
                                  backgroundColor: node.highlight
                                    ? 'var(--color-seal)'
                                    : activeMeta.accentVar,
                                }}
                              />
                            </div>

                            {/* Keystone & Stat Contribution Badges */}
                            {(node.highlight ||
                              (node.critBonusPct !== undefined && node.critBonusPct > 0) ||
                              (node.cdrBonusPct !== undefined && node.cdrBonusPct > 0)) && (
                              <div className="mt-[var(--space-xs)] flex flex-wrap items-center gap-x-[var(--space-sm)] gap-y-[2px] text-xs">
                                {node.highlight && (
                                  <span className="inline-flex items-center gap-[4px] font-medium text-seal">
                                    <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>Ключевой</span>
                                  </span>
                                )}
                                {node.critBonusPct !== undefined && node.critBonusPct > 0 && (
                                  <span className="text-ink-2">
                                    Крит{' '}
                                    <span className="font-tabular font-semibold text-ink">
                                      +{node.critBonusPct}%
                                    </span>
                                  </span>
                                )}
                                {node.cdrBonusPct !== undefined && node.cdrBonusPct > 0 && (
                                  <span className="text-ink-2">
                                    КД{' '}
                                    <span className="font-tabular font-semibold text-ink">
                                      -{node.cdrBonusPct}%
                                    </span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Persistent Selected Node Inspector (offset cleanly below sticky nav) */}
        <aside
          aria-label="Инспектор выбранного узла Системы А.Р.К."
          className="min-w-0 rounded-[var(--radius-card)] border border-rule bg-paper-2 lg:sticky lg:top-[calc(var(--nav-height)+24px)]"
        >
          <div
            className="h-[2px] w-full rounded-t-[var(--radius-card)]"
            style={{ backgroundColor: activeMeta.accentVar }}
            aria-hidden="true"
          />

          <AnimatePresence mode="wait" initial={false}>
            {selectedNode ? (
              <motion.div
                key={`${activeBranchId}-${selectedNode.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: MARTIAL_EASE }}
                className="p-[var(--space-lg)]"
              >
                <div className="flex items-start gap-[var(--space-md)]">
                  <ArkIcon
                    iconKey={selectedNode.iconKey}
                    fallbackLabel={selectedNode.name.ru}
                    variant={activeBranchId}
                    size={56}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-[var(--space-xs)] gap-y-[2px] text-xs text-ink-muted">
                      <span>{activeMeta.labelRu}</span>
                      <span>/</span>
                      <span>{TIER_LABELS[selectedNode.tier]}</span>
                      {selectedNode.highlight && (
                        <span className="inline-flex items-center gap-[4px] font-medium text-seal">
                          <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Ключевой узел</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-[var(--space-2xs)] font-display text-2xl font-semibold leading-tight text-ink">
                      {formatTerm(selectedNode.name)}
                    </h3>

                    {(getSecondaryTerm(selectedNode.name) || selectedNode.name.kr) && (
                      <p className="mt-[var(--space-2xs)] text-sm text-ink-muted">
                        {[getSecondaryTerm(selectedNode.name), selectedNode.name.kr]
                          .filter(Boolean)
                          .join(' / ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Rank & Numeric Contributions (flat hairline layout, no nested cards) */}
                <div className="mt-[var(--space-lg)] border-t border-rule pt-[var(--space-md)]">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink-2">Уровень прокачки в сборке</span>
                    <span className="font-tabular font-semibold text-ink">
                      {selectedNode.points} / {selectedNode.maxPoints}
                    </span>
                  </div>
                  <div
                    className="mt-[var(--space-xs)] h-[6px] w-full overflow-hidden rounded-[var(--radius-pill)] bg-paper"
                    aria-hidden="true"
                  >
                    <motion.div
                      initial={false}
                      animate={{
                        scaleX:
                          selectedNode.maxPoints > 0
                            ? Math.min(1, selectedNode.points / selectedNode.maxPoints)
                            : 1,
                      }}
                      transition={{ duration: 0.24, ease: MARTIAL_EASE }}
                      className="h-full w-full origin-left rounded-[var(--radius-pill)]"
                      style={{
                        backgroundColor: selectedNode.highlight
                          ? 'var(--color-seal)'
                          : activeMeta.accentVar,
                      }}
                    />
                  </div>

                  {((selectedNode.critBonusPct !== undefined && selectedNode.critBonusPct > 0) ||
                    (selectedNode.cdrBonusPct !== undefined && selectedNode.cdrBonusPct > 0)) && (
                    <dl className="mt-[var(--space-md)] flex flex-wrap gap-x-[var(--space-lg)] gap-y-[var(--space-xs)] text-sm">
                      {selectedNode.critBonusPct !== undefined &&
                        selectedNode.critBonusPct > 0 && (
                          <div className="flex items-center gap-[var(--space-xs)]">
                            <Zap className="h-4 w-4 shrink-0 text-seal" aria-hidden="true" />
                            <dt className="text-ink-2">Шанс крита</dt>
                            <dd className="font-tabular font-semibold text-ink">
                              +{selectedNode.critBonusPct}%
                            </dd>
                          </div>
                        )}
                      {selectedNode.cdrBonusPct !== undefined &&
                        selectedNode.cdrBonusPct > 0 && (
                          <div className="flex items-center gap-[var(--space-xs)]">
                            <Zap className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                            <dt className="text-ink-2">Снижение КД</dt>
                            <dd className="font-tabular font-semibold text-ink">
                              -{selectedNode.cdrBonusPct}%
                            </dd>
                          </div>
                        )}
                    </dl>
                  )}
                </div>

                {/* Gameplay Rationale */}
                <div className="mt-[var(--space-md)] border-t border-rule pt-[var(--space-md)]">
                  <h4 className="text-sm font-semibold text-ink">Эффект и роль в билде</h4>
                  <p className="mt-[var(--space-xs)] text-base leading-relaxed text-ink-2">
                    {selectedNode.effect}
                  </p>
                  {selectedNode.name.note && (
                    <p className="mt-[var(--space-sm)] flex items-start gap-[var(--space-xs)] text-xs leading-relaxed text-ink-muted">
                      <Info className="mt-[2px] h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{selectedNode.name.note}</span>
                    </p>
                  )}
                </div>

                {/* Quick Step Controls */}
                {activeBranch.nodes.length > 1 && (
                  <div className="mt-[var(--space-lg)] flex items-center justify-between gap-[var(--space-sm)] border-t border-rule pt-[var(--space-md)]">
                    <button
                      type="button"
                      onClick={() => stepSelectedNode(-1)}
                      className="inline-flex min-h-[44px] items-center gap-[var(--space-2xs)] whitespace-nowrap rounded-[var(--radius-sm)] border border-rule bg-paper-3 px-[var(--space-sm)] py-[10px] text-sm font-medium leading-6 text-ink transition-colors duration-[var(--dur-short)] hover:border-accent active:translate-y-[1px]"
                    >
                      <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Назад</span>
                    </button>

                    <span className="font-tabular text-xs text-ink-muted">
                      {selectedNodeIndex + 1} / {activeBranch.nodes.length}
                    </span>

                    <button
                      type="button"
                      onClick={() => stepSelectedNode(1)}
                      className="inline-flex min-h-[44px] items-center gap-[var(--space-2xs)] whitespace-nowrap rounded-[var(--radius-sm)] border border-rule bg-paper-3 px-[var(--space-sm)] py-[10px] text-sm font-medium leading-6 text-ink transition-colors duration-[var(--dur-short)] hover:border-accent active:translate-y-[1px]"
                    >
                      <span>Далее</span>
                      <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </motion.div>
            ) : (
              <div className="p-[var(--space-lg)] text-sm text-ink-muted">
                Выберите узел дерева для просмотра деталей.
              </div>
            )}
          </AnimatePresence>
        </aside>
      </div>

      {/* WCAG 1.4.13 Hoverable & Escape-Dismissible Floating Quick Inspector */}
      <AnimatePresence>
        {hoveredNode && popoverCoords && (
          <div
            className="fixed z-[var(--z-tooltip)]"
            style={{
              left: `${popoverCoords.left}px`,
              top: `${popoverCoords.top}px`,
              width: `${popoverCoords.width}px`,
              transform:
                popoverCoords.placement === 'above' ? 'translateY(-100%)' : undefined,
            }}
            onMouseEnter={handlePopoverMouseEnter}
            onMouseLeave={handlePopoverMouseLeave}
          >
            <motion.div
              key={`popover-${hoveredNode.id}`}
              role="region"
              aria-label={`Подсказка узла ${hoveredNode.name.ru}`}
              initial={{ opacity: 0, y: popoverCoords.placement === 'below' ? -4 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: MARTIAL_EASE }}
              className="rounded-[var(--radius-card)] border bg-paper-3 p-[var(--space-md)]"
              style={{
                borderColor: activeMeta.accentVar,
              }}
            >
              <div className="flex items-start justify-between gap-[var(--space-sm)]">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {formatTerm(hoveredNode.name)}
                  </p>
                  {getSecondaryTerm(hoveredNode.name) && (
                    <p className="text-xs text-ink-2">
                      {getSecondaryTerm(hoveredNode.name)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissPopover(hoveredNode.id)}
                  aria-label="Закрыть подсказку"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-rule bg-paper-2 leading-6 text-ink-2 transition-colors duration-[var(--dur-micro)] hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-[var(--space-xs)] flex flex-wrap items-center gap-[var(--space-sm)] text-xs text-ink-2">
                <span>{TIER_LABELS[hoveredNode.tier]}</span>
                <span className="font-tabular font-semibold text-ink">
                  {hoveredNode.points}/{hoveredNode.maxPoints}
                </span>
                {hoveredNode.critBonusPct !== undefined && hoveredNode.critBonusPct > 0 && (
                  <span>
                    Крит{' '}
                    <span className="font-tabular font-semibold text-ink">
                      +{hoveredNode.critBonusPct}%
                    </span>
                  </span>
                )}
                {hoveredNode.cdrBonusPct !== undefined && hoveredNode.cdrBonusPct > 0 && (
                  <span>
                    КД{' '}
                    <span className="font-tabular font-semibold text-ink">
                      -{hoveredNode.cdrBonusPct}%
                    </span>
                  </span>
                )}
              </div>

              <p className="mt-[var(--space-xs)] text-sm leading-relaxed text-ink-2">
                {hoveredNode.effect}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
