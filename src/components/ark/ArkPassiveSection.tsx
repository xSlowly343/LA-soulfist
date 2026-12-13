import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Crown } from 'lucide-react';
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
  label: string;
  accentVar: string;
}

const BRANCH_ORDER: readonly BranchMeta[] = [
  {
    id: 'evolution',
    label: 'Экспансия',
    accentVar: 'var(--ark-evolution)',
  },
  {
    id: 'enlightenment',
    label: 'Становление',
    accentVar: 'var(--ark-enlightenment)',
  },
  {
    id: 'leap',
    label: 'Прогресс',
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
  const [expandedNodeKey, setExpandedNodeKey] = useState<string | null>(null);
  const idPrefix = useId();

  // Сброс раскрытого узла при смене сборки
  useEffect(() => {
    setExpandedNodeKey(null);
  }, [arkPassive, buildTitle]);

  // Закрытие раскрытой строки по Escape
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
                    Шанс крита{' '}
                    <span className="font-tabular font-semibold text-ink">
                      +{node.critBonusPct}%
                    </span>
                  </span>
                )}
                {node.cdrBonusPct !== undefined && node.cdrBonusPct > 0 && (
                  <span className="text-ink-2">
                    Откат{' '}
                    <span className="font-tabular font-semibold text-ink">
                      −{node.cdrBonusPct}%
                    </span>
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                {node.effect}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </li>
    );
  };

  const panelContent = (
    <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      {/* Заголовок */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {compact ? (
          <h3
            id="ark-passive-heading"
            className="font-display-anikka text-xl font-semibold leading-tight text-ink"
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

        <span className="text-xs text-ink-muted">Нажмите на узел</span>
      </div>

      {!compact && (
        <p className="prose-measure mt-1.5 text-sm leading-relaxed text-ink-2">
          Распределение очков для сборки «{buildTitle}».
        </p>
      )}

      {/* Три равных счётчика очков (Экспансия 140 / Становление 101 / Прогресс 70) */}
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
              <div className="truncate text-xs text-ink-2">{branch.label}</div>
              <div className="font-tabular mt-0.5 text-base font-semibold leading-tight text-ink">
                {pts}
              </div>
            </div>
          );
        })}
      </div>

      {/* Три ветки системы А.Р.К. */}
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
                    {branch.label}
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
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-lg)] sm:px-6"
    >
      {panelContent}
    </section>
  );
}
