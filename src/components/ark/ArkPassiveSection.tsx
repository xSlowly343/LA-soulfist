import { useEffect, useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Crown, X } from 'lucide-react';
import type {
  ArkPassiveBranch,
  ArkPassiveCategory,
  ArkPassiveNode,
  ArkPassiveTreeData,
  EvolutionT5VariantData,
} from '@/types/soulfist';
import { ArkIcon } from './ArkIcon';

export interface ArkPassiveSectionProps {
  arkPassive: ArkPassiveTreeData;
  buildTitle: string;
  compact?: boolean;
  evoT5Variant?: EvolutionT5VariantData;
}

interface BranchMeta {
  id: ArkPassiveCategory;
  label: string;
  accentVar: string;
  maxBudget: number;
}

const BRANCH_ORDER: readonly BranchMeta[] = [
  {
    id: 'evolution',
    label: 'Экспансия',
    accentVar: 'var(--ark-evolution)',
    maxBudget: 140,
  },
  {
    id: 'enlightenment',
    label: 'Становление',
    accentVar: 'var(--ark-enlightenment)',
    maxBudget: 101,
  },
  {
    id: 'leap',
    label: 'Прогресс',
    accentVar: 'var(--ark-leap)',
    maxBudget: 70,
  },
] as const;

const TIER_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Ступень 1',
  2: 'Ступень 2',
  3: 'Ступень 3',
  4: 'Ступень 4',
  5: 'Ступень 5',
};

const MARTIAL_EASE = [0.16, 1, 0.3, 1] as const;

function getTierLabel(tier: ArkPassiveNode['tier']): string {
  return TIER_LABELS[tier];
}

function getNodeKey(branchId: ArkPassiveCategory, nodeId: string): string {
  return `${branchId}:${nodeId}`;
}

function getNodeSpentPoints(node: ArkPassiveNode): number | undefined {
  if (typeof node.spentPoints === 'number' && Number.isFinite(node.spentPoints)) {
    return node.spentPoints;
  }
  if (
    typeof node.pointCostPerRank === 'number' &&
    Number.isFinite(node.pointCostPerRank)
  ) {
    return node.points * node.pointCostPerRank;
  }
  return undefined;
}

function getBranchBudget(
  branchData: ArkPassiveBranch,
  defaultCap: number,
): { spent: number; cap: number } {
  const cap =
    typeof branchData.maxBudget === 'number' && Number.isFinite(branchData.maxBudget)
      ? branchData.maxBudget
      : defaultCap;

  const nodeCosts = branchData.nodes.map(getNodeSpentPoints);
  const allNodesHaveCosts =
    nodeCosts.length > 0 && nodeCosts.every((value): value is number => value !== undefined);

  const spent = allNodesHaveCosts
    ? nodeCosts.reduce((sum, value) => sum + value, 0)
    : branchData.totalPoints;

  return { spent, cap };
}

export function ArkPassiveSection({
  arkPassive,
  buildTitle,
  compact = true,
  evoT5Variant,
}: ArkPassiveSectionProps) {
  const [expandedNodeKey, setExpandedNodeKey] = useState<string | null>(null);
  const idPrefix = useId();

  // Полная подмена ветки Экспансии («Пламя войны» / «Безграничная мощь») с сохранением 140/140 оч.
  const resolvedArkPassive = useMemo<ArkPassiveTreeData>(() => {
    if (!evoT5Variant) {
      return arkPassive;
    }
    if (evoT5Variant.evolutionBranch) {
      return {
        ...arkPassive,
        evolution: evoT5Variant.evolutionBranch,
      };
    }
    const evoNodes = arkPassive.evolution.nodes;
    const hasTier5 = evoNodes.some((node) => node.tier === 5);
    const nextNodes = hasTier5
      ? evoNodes.map((node) => (node.tier === 5 ? evoT5Variant.node : node))
      : [...evoNodes, evoT5Variant.node];

    return {
      ...arkPassive,
      evolution: {
        ...arkPassive.evolution,
        nodes: nextNodes,
      },
    };
  }, [arkPassive, evoT5Variant]);

  // Сброс раскрытого узла при смене сборки
  useEffect(() => {
    setExpandedNodeKey(null);
  }, [buildTitle]);

  // Синхронизация раскрытого узла при переключении T5-варианта (замена T5 или закрытие отсутствующего узла)
  useEffect(() => {
    if (!evoT5Variant) return;
    setExpandedNodeKey((prev) => {
      if (!prev) return null;
      if (prev === 'evolution:evo-war-flame' || prev === 'evolution:evo-boundless-power') {
        return getNodeKey('evolution', evoT5Variant.node.id);
      }
      if (prev.startsWith('evolution:')) {
        const nodeId = prev.slice('evolution:'.length);
        const stillExists = resolvedArkPassive.evolution.nodes.some((n) => n.id === nodeId);
        return stillExists ? prev : null;
      }
      return prev;
    });
  }, [evoT5Variant, resolvedArkPassive.evolution.nodes]);

  // Закрытие раскрытой карточки по Escape
  useEffect(() => {
    if (!expandedNodeKey) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setExpandedNodeKey(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expandedNodeKey]);

  const toggleNode = (branchId: ArkPassiveCategory, nodeId: string) => {
    const key = getNodeKey(branchId, nodeId);
    setExpandedNodeKey((prev) => (prev === key ? null : key));
  };

  const renderNodeDetailBody = (branch: BranchMeta, node: ArkPassiveNode, showHeader: boolean) => {
    const spentPts = getNodeSpentPoints(node);

    return (
      <>
        {showHeader && (
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <ArkIcon
                iconKey={node.iconKey}
                fallbackLabel={node.name.ru}
                variant={branch.id}
                size={24}
              />
              <span className="truncate text-xs font-semibold text-ink">{node.name.ru}</span>
            </div>

            <button
              type="button"
              onClick={() => setExpandedNodeKey(null)}
              aria-label={`Свернуть описание узла «${node.name.ru}»`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-ink-muted transition-colors duration-[var(--dur-micro)] hover:bg-paper-3 hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          <span>{getTierLabel(node.tier)}</span>
          <span className="text-ink-2">
            Уровень{' '}
            <span className="font-tabular font-semibold text-ink">
              {node.points}/{node.maxPoints}
            </span>
          </span>
          {spentPts !== undefined && (
            <span className="text-ink-2">
              <span className="font-tabular font-semibold text-ink">{spentPts}</span> оч.
            </span>
          )}
          {node.highlight && (
            <span className="inline-flex items-center gap-1 font-medium text-seal">
              <Crown className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Ключевой узел</span>
            </span>
          )}
          {node.critBonusPct !== undefined && node.critBonusPct > 0 && (
            <span className="text-ink-2">
              Шанс крита{' '}
              <span className="font-tabular font-semibold text-ink">+{node.critBonusPct}%</span>
            </span>
          )}
          {node.cdrBonusPct !== undefined && node.cdrBonusPct > 0 && (
            <span className="text-ink-2">
              Откат{' '}
              <span className="font-tabular font-semibold text-ink">−{node.cdrBonusPct}%</span>
            </span>
          )}
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{node.effect}</p>

        {branch.id === 'evolution' &&
          node.tier === 5 &&
          evoT5Variant &&
          node.id === evoT5Variant.node.id && (
            <div className="mt-2 space-y-1 border-t border-[var(--border-subtle)] pt-1.5 text-xs leading-relaxed text-ink-2">
              <p>
                <span className="font-semibold text-ink">Когда брать: </span>
                {evoT5Variant.whenToPick}
              </p>
              <p>
                <span className="font-semibold text-ink">Характеристики: </span>
                {evoT5Variant.statNote}
              </p>
            </div>
          )}
      </>
    );
  };

  const renderCompactNodeTile = (
    branch: BranchMeta,
    node: ArkPassiveNode,
    branchDetailId: string,
    spanFull: boolean,
  ) => {
    const nodeKey = getNodeKey(branch.id, node.id);
    const isExpanded = expandedNodeKey === nodeKey;

    return (
      <li key={node.id} className={`min-w-0 ${spanFull ? 'xl:col-span-2' : ''}`}>
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? branchDetailId : undefined}
          title={`${node.name.ru} — уровень ${node.points}/${node.maxPoints} (${getTierLabel(node.tier)})`}
          onClick={() => toggleNode(branch.id, node.id)}
          className="relative flex w-full items-center gap-1.5 rounded-[var(--radius-xs)] py-[2px] pl-2 pr-1.5 text-left leading-5 transition-colors duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
          style={{
            backgroundColor: isExpanded ? 'var(--color-paper-3)' : 'transparent',
          }}
        >
          {node.highlight && (
            <span
              className="pointer-events-none absolute inset-y-[4px] left-0 w-[2px] rounded-full"
              style={{ backgroundColor: branch.accentVar }}
              aria-hidden="true"
            />
          )}

          <ArkIcon
            iconKey={node.iconKey}
            fallbackLabel={node.name.ru}
            variant={branch.id}
            size={22}
          />

          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">
            {node.name.ru}
          </span>

          <span className="flex shrink-0 items-center gap-1">
            <span
              className="font-tabular whitespace-nowrap text-[11px] font-semibold text-ink-2"
              aria-label={`Уровень ${node.points} из ${node.maxPoints}`}
            >
              {node.points}/{node.maxPoints}
            </span>
            <ChevronDown
              className={`h-3 w-3 shrink-0 text-ink-muted transition-transform duration-[var(--dur-micro)] ${
                isExpanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>
      </li>
    );
  };

  const renderExpandedListRow = (branch: BranchMeta, node: ArkPassiveNode) => {
    const nodeKey = getNodeKey(branch.id, node.id);
    const isExpanded = expandedNodeKey === nodeKey;
    const detailId = `${idPrefix}-${branch.id}-${node.id}-detail`;

    return (
      <li key={node.id} className="min-w-0">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={detailId}
          onClick={() => toggleNode(branch.id, node.id)}
          className="relative flex w-full items-center gap-2.5 py-[6px] pl-2 pr-1 text-left leading-6 transition-colors duration-[var(--dur-micro)] hover:bg-paper-3 active:translate-y-[1px]"
          style={{
            backgroundColor: isExpanded ? 'var(--color-paper-3)' : 'transparent',
          }}
        >
          {node.highlight && (
            <span
              className="pointer-events-none absolute inset-y-[5px] left-0 w-[2px] rounded-full"
              style={{ backgroundColor: branch.accentVar }}
              aria-hidden="true"
            />
          )}

          <ArkIcon
            iconKey={node.iconKey}
            fallbackLabel={node.name.ru}
            variant={branch.id}
            size={26}
          />

          <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
            {node.name.ru}
          </span>

          <span className="flex shrink-0 items-center gap-1.5">
            <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
              <span className="text-xs text-ink-muted">ур.</span>
              <span className="font-tabular text-xs font-semibold text-ink">
                {node.points}/{node.maxPoints}
              </span>
            </span>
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
              id={detailId}
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.16, ease: MARTIAL_EASE }}
              className="border-t border-[var(--border-subtle)] bg-paper px-3 py-2.5"
            >
              {renderNodeDetailBody(branch, node, false)}
            </motion.div>
          )}
        </AnimatePresence>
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
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {compact ? (
          <h3
            id="ark-passive-heading"
            className="font-display-anikka text-[18px] font-semibold leading-tight text-ink"
          >
            Система А.Р.К.
          </h3>
        ) : (
          <h2
            id="ark-passive-heading"
            className="font-display-anikka text-[2rem] font-semibold leading-[1.15] text-ink md:text-[2.5rem]"
          >
            Система А.Р.К.
          </h2>
        )}

        <span className="text-[11px] text-ink-muted">Нажмите на узел</span>
      </div>

      {!compact && (
        <p className="prose-measure mt-1.5 text-sm leading-relaxed text-ink-2">
          Распределение очков для сборки «{buildTitle}».
        </p>
      )}

      {/* Три счётчика вложенных и доступных очков (140 / 140, 100 / 101, 70 / 70) */}
      <div
        className={
          compact
            ? 'mt-2 grid grid-cols-3 divide-x divide-[var(--border-subtle)] overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-paper'
            : 'mt-3.5 grid grid-cols-3 divide-x divide-[var(--border-subtle)] overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-paper'
        }
      >
        {BRANCH_ORDER.map((branch) => {
          const { spent, cap } = getBranchBudget(resolvedArkPassive[branch.id], branch.maxBudget);
          const isOverCap = spent > cap;
          return (
            <div
              key={branch.id}
              className={
                compact
                  ? 'relative flex min-w-0 flex-col items-center justify-center gap-0.5 px-2 py-1.5 text-center xl:flex-row xl:items-baseline xl:justify-between xl:gap-1 xl:px-2.5 xl:text-left'
                  : 'relative min-w-0 px-2.5 py-2 text-center'
              }
            >
              <span
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                style={{ backgroundColor: branch.accentVar }}
                aria-hidden="true"
              />
              <div
                className={
                  compact
                    ? 'truncate text-[11px] leading-tight text-ink-2'
                    : 'truncate text-xs text-ink-2'
                }
              >
                {branch.label}
              </div>
              <div
                className={
                  compact
                    ? 'font-tabular shrink-0 whitespace-nowrap text-[12px] font-semibold leading-tight text-ink'
                    : 'font-tabular mt-0.5 text-base font-semibold leading-tight text-ink'
                }
                style={isOverCap ? { color: 'var(--status-danger)' } : undefined}
              >
                {spent}
                <span className="font-normal text-ink-muted">/{cap}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Три ветки системы А.Р.К. */}
      <div
        className={
          compact ? 'mt-2.5 space-y-2' : 'mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3'
        }
      >
        {BRANCH_ORDER.map((branch) => {
          const branchData = resolvedArkPassive[branch.id];
          const { spent, cap } = getBranchBudget(branchData, branch.maxBudget);
          const branchDetailId = `${idPrefix}-${branch.id}-detail`;
          const expandedNode = compact
            ? branchData.nodes.find(
                (node) => getNodeKey(branch.id, node.id) === expandedNodeKey,
              )
            : undefined;

          return (
            <div key={branch.id} className="min-w-0">
              <div
                className={
                  compact
                    ? 'mb-1 flex items-center justify-between gap-2'
                    : 'mb-1.5 flex items-center justify-between gap-2'
                }
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="inline-block h-3 w-[2px] shrink-0 rounded-full"
                    style={{ backgroundColor: branch.accentVar }}
                    aria-hidden="true"
                  />
                  <span
                    className={
                      compact
                        ? 'truncate text-xs font-semibold text-ink'
                        : 'truncate text-sm font-semibold text-ink'
                    }
                  >
                    {branch.label}
                  </span>
                </div>
                <span className="font-tabular shrink-0 whitespace-nowrap text-[11px] text-ink-muted">
                  <span className="font-semibold text-ink-2">{spent}</span>/{cap} оч.
                </span>
              </div>

              {branchData.nodes.length === 0 ? (
                <p className="border-t border-[var(--border-subtle)] py-1.5 text-xs text-ink-muted">
                  Нет активных узлов.
                </p>
              ) : compact ? (
                <>
                  <ul className="grid grid-cols-1 gap-x-2 gap-y-[2px] border-t border-[var(--border-subtle)] pt-1 xl:grid-cols-2">
                    {branchData.nodes.map((node, index) => {
                      const isOddLast =
                        branchData.nodes.length % 2 === 1 &&
                        index === branchData.nodes.length - 1;
                      return renderCompactNodeTile(branch, node, branchDetailId, isOddLast);
                    })}
                  </ul>

                  <AnimatePresence initial={false}>
                    {expandedNode && (
                      <motion.div
                        key={expandedNode.id}
                        id={branchDetailId}
                        role="region"
                        aria-label={`Описание узла «${expandedNode.name.ru}»`}
                        initial={{ opacity: 0, y: -3 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -2 }}
                        transition={{ duration: 0.16, ease: MARTIAL_EASE }}
                        className="mt-1.5 border-l-2 bg-paper px-3 py-2"
                        style={{ borderLeftColor: branch.accentVar }}
                      >
                        {renderNodeDetailBody(branch, expandedNode, true)}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                  {branchData.nodes.map((node) => renderExpandedListRow(branch, node))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  if (compact) {
    return (
      <section
        id="ark-passive"
        aria-labelledby="ark-passive-heading"
        className="min-w-0"
      >
        <span className="sr-only">Сборка: {buildTitle}</span>
        {panelContent}
      </section>
    );
  }

  return (
    <section
      id="ark-passive"
      aria-labelledby="ark-passive-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-lg)] sm:px-6 2xl:max-w-[1520px]"
    >
      {panelContent}
    </section>
  );
}
