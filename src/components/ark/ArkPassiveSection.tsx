import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Crown, Info } from 'lucide-react';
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
  compact?: boolean;
}

interface BranchMeta {
  id: ArkPassiveCategory;
  labelRu: string;
  labelEn: string;
  accentVar: string;
}

const BRANCH_ORDER: readonly BranchMeta[] = [
  {
    id: 'evolution',
    labelRu: 'Экспансия',
    labelEn: 'Evolution',
    accentVar: 'var(--ark-evolution)',
  },
  {
    id: 'enlightenment',
    labelRu: 'Становление',
    labelEn: 'Enlightenment',
    accentVar: 'var(--ark-enlightenment)',
  },
  {
    id: 'leap',
    labelRu: 'Прогресс',
    labelEn: 'Leap',
    accentVar: 'var(--ark-leap)',
  },
] as const;

const TIER_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Тир 1',
  2: 'Тир 2',
  3: 'Тир 3',
  4: 'Тир 4',
};

const MARTIAL_EASE = [0.16, 1, 0.3, 1] as const;

function getNodeKey(branchId: ArkPassiveCategory, nodeId: string): string {
  return `${branchId}:${nodeId}`;
}

export function ArkPassiveSection({
  arkPassive,
  buildTitle,
  compact = true,
}: ArkPassiveSectionProps) {
  const { showEnTerms, getSecondaryTerm } = useGuide();
  const [expandedNodeKey, setExpandedNodeKey] = useState<string | null>(null);
  const idPrefix = useId();

  // Reset inline expanded row when switching builds
  useEffect(() => {
    setExpandedNodeKey(null);
  }, [arkPassive, buildTitle]);

  // Collapse active inline detail strip on Escape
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

  const renderNodeRow = (branch: BranchMeta, node: ArkPassiveNode) => {
    const nodeKey = getNodeKey(branch.id, node.id);
    const isExpanded = expandedNodeKey === nodeKey;
    const detailId = `${idPrefix}-${branch.id}-${node.id}-detail`;
    const secondary = getSecondaryTerm(node.name);
    const hasEnInline =
      showEnTerms &&
      Boolean(node.name.en) &&
      node.name.en.toLowerCase() !== node.name.ru.toLowerCase();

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
            {hasEnInline && (
              <span className="ml-1.5 text-xs font-normal text-ink-muted">
                ({node.name.en})
              </span>
            )}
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
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                <span>{TIER_LABELS[node.tier]}</span>
                {node.highlight && (
                  <span className="inline-flex items-center gap-1 font-medium text-seal">
                    <Crown className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Ключевой узел</span>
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
                {(secondary || node.name.kr) && (
                  <span>
                    {[secondary, node.name.kr].filter(Boolean).join(' / ')}
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                {node.effect}
              </p>

              {node.name.note && (
                <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink-muted">
                  <Info className="mt-[2px] h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{node.name.note}</span>
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </li>
    );
  };

  const panelContent = (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {compact ? (
          <h3
            id="ark-passive-heading"
            className="font-display text-xl font-semibold leading-tight text-ink"
          >
            Система А.Р.К.
          </h3>
        ) : (
          <h2
            id="ark-passive-heading"
            className="font-display text-[2rem] font-semibold leading-[1.15] text-ink md:text-[2.5rem]"
          >
            Система А.Р.К.
          </h2>
        )}

        <span className="text-xs text-ink-muted">
          {showEnTerms ? 'Ark Passive' : 'Нажмите на узел для деталей'}
        </span>
      </div>

      {!compact && (
        <p className="prose-measure mt-1.5 text-sm leading-relaxed text-ink-2">
          Распределение очков для сборки «{buildTitle}».
        </p>
      )}

      {/* Top 3 Equal KPI Boxes */}
      <div className="mt-3.5 grid grid-cols-3 divide-x divide-[var(--border-subtle)] overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-paper">
        {BRANCH_ORDER.map((branch) => {
          const pts = arkPassive[branch.id].totalPoints;
          return (
            <div key={branch.id} className="relative min-w-0 px-2.5 py-2 text-center">
              <span
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                style={{ backgroundColor: branch.accentVar }}
                aria-hidden="true"
              />
              <div className="truncate text-xs text-ink-2">{branch.labelRu}</div>
              <div className="font-tabular mt-0.5 text-base font-semibold leading-tight text-ink">
                {pts}
              </div>
            </div>
          );
        })}
      </div>

      {/* All 3 Branches Stacked (or 3-column when standalone on large screens) */}
      <div
        className={
          compact
            ? 'mt-4 space-y-4'
            : 'mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3'
        }
      >
        {BRANCH_ORDER.map((branch) => {
          const branchData = arkPassive[branch.id];
          return (
            <div key={branch.id} className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-block h-3 w-[2px] shrink-0 rounded-full"
                    style={{ backgroundColor: branch.accentVar }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-semibold text-ink">
                    {branch.labelRu}
                    {showEnTerms && (
                      <span className="ml-1.5 text-xs font-normal text-ink-muted">
                        {branch.labelEn}
                      </span>
                    )}
                  </span>
                </div>
                <span className="shrink-0 whitespace-nowrap text-xs text-ink-muted">
                  <span className="font-tabular font-semibold text-ink-2">
                    {branchData.totalPoints}
                  </span>{' '}
                  оч.
                </span>
              </div>

              {branchData.nodes.length === 0 ? (
                <p className="border-t border-[var(--border-subtle)] py-2 text-xs text-ink-muted">
                  Нет активных узлов.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                  {branchData.nodes.map((node) => renderNodeRow(branch, node))}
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
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-xl)] sm:px-6"
    >
      {panelContent}
    </section>
  );
}
