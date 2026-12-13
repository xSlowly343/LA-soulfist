import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  MessageSquare,
  PlayCircle,
} from 'lucide-react';
import type {
  BuildCodeGroup,
  BuildCodeGroupItem,
  BuildCodeVariant,
  ExternalResource,
  ExternalResourceKind,
} from '@/types/soulfist';
import { isNumericToken, useCopyFeedback } from './shared';

export interface CodesAndSourcesSectionProps {
  codeGroups: BuildCodeGroup[];
  resources: ExternalResource[];
}

function getResourceIcon(kind: ExternalResourceKind) {
  switch (kind) {
    case 'doc':
      return FileText;
    case 'board':
      return Globe;
    case 'video':
      return PlayCircle;
    case 'discord':
      return MessageSquare;
    case 'guide':
    default:
      return BookOpen;
  }
}

function getEvoVariantBadgeStyle(evoT5: BuildCodeVariant['evoT5']) {
  if (evoT5 === 'boundless-power') {
    return {
      color: 'var(--status-info)',
      borderColor: 'color-mix(in oklch, var(--status-info) 46%, var(--color-rule))',
      backgroundColor: 'color-mix(in oklch, var(--status-info) 12%, var(--color-paper))',
    };
  }
  return {
    color: 'var(--color-seal)',
    borderColor: 'color-mix(in oklch, var(--color-seal) 46%, var(--color-rule))',
    backgroundColor: 'color-mix(in oklch, var(--color-seal) 12%, var(--color-paper))',
  };
}

interface BuildCodeRowProps {
  item: BuildCodeGroupItem;
  variant: BuildCodeVariant;
  isMultiVariant: boolean;
  isCopied: boolean;
  onCopy: (key: string, code: string, announcement: string) => void;
}

function BuildCodeRow({
  item,
  variant,
  isMultiVariant,
  isCopied,
  onCopy,
}: BuildCodeRowProps) {
  const rowKey = `${item.id}-${variant.id}`;
  const copyAnnouncement = `Код сборки ${item.title} (${variant.label}) скопирован`;

  return (
    <div className="min-w-0">
      {/* Top Meta Line: Badge/Variant Label + Author Discord Pill + Optional Guide/Video Link */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {!isMultiVariant ? (
            <>
              <span
                className={`shrink-0 rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 text-xs font-semibold leading-none text-[var(--color-accent)] ${
                  isNumericToken(item.badge) ? 'font-tabular' : ''
                }`}
              >
                {item.badge}
              </span>
              <span className="truncate text-sm font-semibold text-[var(--color-ink)]">
                {item.title}
              </span>
            </>
          ) : (
            <span
              className="shrink-0 rounded-[var(--radius-xs)] border px-2 py-0.5 text-xs font-semibold leading-none"
              style={getEvoVariantBadgeStyle(variant.evoT5)}
            >
              {variant.label}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href={variant.authorDiscordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium leading-5 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]"
          >
            <span>Автор: {variant.author}</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>

          {variant.guideUrl && variant.guideLabel && (
            <a
              href={variant.guideUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium leading-5 text-[var(--color-accent)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)]"
            >
              <span>{variant.guideLabel}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {/* Monospace Truncated Hex Code + 1-Click Copy Button */}
      <div className="mt-1.5 flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1 overflow-hidden rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-2.5 py-1.5">
          <code
            title={variant.code}
            className="font-tabular block truncate font-mono text-xs leading-5 text-[var(--color-ink-2)] select-all"
          >
            {variant.code}
          </code>
        </div>

        <button
          type="button"
          onClick={() => onCopy(rowKey, variant.code, copyAnnouncement)}
          aria-label={`Скопировать код ${item.title} ${variant.label}`}
          className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-xs)] border px-2.5 py-1 text-xs font-semibold leading-5 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
            isCopied
              ? 'border-[var(--status-success)] bg-[var(--color-paper)] text-[var(--status-success)]'
              : 'border-[var(--color-rule)] bg-[var(--color-paper-3)] text-[var(--color-ink)] hover:border-[var(--accent-border)]'
          }`}
        >
          {isCopied ? (
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{isCopied ? 'Скопировано' : 'Скопировать'}</span>
        </button>
      </div>

      {variant.note && (
        <p className="mt-1 text-[11px] leading-snug text-[var(--color-muted)]">
          {variant.note}
        </p>
      )}
    </div>
  );
}

interface BuildCodeGroupCardProps {
  group: BuildCodeGroup;
  copiedKey: string | null;
  onCopy: (key: string, code: string, announcement: string) => void;
}

function BuildCodeGroupCard({ group, copiedKey, onCopy }: BuildCodeGroupCardProps) {
  return (
    <article className="anikka-panel min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-rule)] pb-2.5">
        <h3 className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)]">
          {group.title}
        </h3>
        <p className="text-xs text-[var(--color-muted)]">{group.subtitle}</p>
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {group.items.map((item) => {
          if (item.variants.length === 0) {
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-2.5 py-3"
              >
                <span
                  className={`shrink-0 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-semibold leading-none text-[var(--color-muted)] ${
                    isNumericToken(item.badge) ? 'font-tabular' : ''
                  }`}
                >
                  {item.badge}
                </span>
                <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--color-muted)]">
                  {item.unavailableNote ?? 'Код для этой сборки не публикуется.'}
                </p>
              </div>
            );
          }

          const isMultiVariant = item.variants.length > 1;

          return (
            <div key={item.id} className="space-y-2.5 py-3">
              {isMultiVariant && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`shrink-0 rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 text-xs font-semibold leading-none text-[var(--color-accent)] ${
                        isNumericToken(item.badge) ? 'font-tabular' : ''
                      }`}
                    >
                      {item.badge}
                    </span>
                    <h4 className="truncate text-sm font-semibold text-[var(--color-ink)]">
                      {item.title}
                    </h4>
                  </div>

                  {item.choiceGuideUrl && (
                    <a
                      href={item.choiceGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium leading-5 text-[var(--color-accent)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)]"
                    >
                      <span>{item.choiceGuideLabel ?? 'Выбор варианта'}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                {item.variants.map((variant) => {
                  const rowKey = `${item.id}-${variant.id}`;
                  return (
                    <BuildCodeRow
                      key={rowKey}
                      item={item}
                      variant={variant}
                      isMultiVariant={isMultiVariant}
                      isCopied={copiedKey === rowKey}
                      onCopy={onCopy}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

export function CodesAndSourcesSection({
  codeGroups,
  resources,
}: CodesAndSourcesSectionProps) {
  const { copiedKey, statusMessage, copy } = useCopyFeedback(1800);

  // Left column: Воплощение Силы (111 / 222 / 333) + Пантеон героев
  // Right column: Путь Отрешения (222 / 333 + 111 note)
  const leftGroups = codeGroups.filter((group) => group.id !== 'eo');
  const rightGroups = codeGroups.filter((group) => group.id === 'eo');

  return (
    <section
      id="codes"
      aria-labelledby="codes-heading"
      className="scroll-mt-[64px] mx-auto max-w-[1360px] 2xl:max-w-[1520px] px-4 py-[var(--space-xl)] sm:px-6"
    >
      <div className="anikka-divider mb-8" aria-hidden="true" />

      {/* Live region for clipboard copy confirmations */}
      <span className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </span>

      {/* Section Header */}
      <div className="mb-5 flex flex-col gap-1.5">
        <h2
          id="codes-heading"
          className="font-display-anikka text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
        >
          Коды сборок и источники
        </h2>
        <p className="prose-measure text-sm leading-relaxed text-[var(--color-ink-2)]">
          Нажмите на имя автора, чтобы перейти к сообщению в Discord с дополнительными
          пояснениями
        </p>
      </div>

      {/* External Guides Row (5 crisp minimalist link cards) */}
      {resources.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {resources.map((resource) => {
            const Icon = getResourceIcon(resource.kind);
            return (
              <a
                key={resource.id}
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="anikka-panel anikka-panel-interactive group flex min-w-0 flex-col p-3 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-[var(--color-muted)]">
                    <Icon
                      className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                      aria-hidden="true"
                    />
                    <span className="truncate">{resource.sourceLabel}</span>
                  </span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted)] transition-colors duration-[var(--dur-short)] group-hover:text-[var(--color-accent)]"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-2 text-sm font-semibold leading-snug text-[var(--color-ink)]">
                  {resource.shortTitle}
                </h3>

                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                  {resource.description}
                </p>
              </a>
            );
          })}
        </div>
      )}

      {/* All Build Codes 2-Column Grid */}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          {leftGroups.map((group) => (
            <BuildCodeGroupCard
              key={group.id}
              group={group}
              copiedKey={copiedKey}
              onCopy={(key, code, announcement) => void copy(key, code, announcement)}
            />
          ))}
        </div>

        <div className="min-w-0 space-y-4">
          {rightGroups.map((group) => (
            <BuildCodeGroupCard
              key={group.id}
              group={group}
              copiedKey={copiedKey}
              onCopy={(key, code, announcement) => void copy(key, code, announcement)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
