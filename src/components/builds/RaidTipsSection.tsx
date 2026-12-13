import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Flame,
  Info,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { CoreId, RaidTip, RaidTipCategory, SpecId } from '@/types/soulfist';

export interface RaidTipsSectionProps {
  tips: RaidTip[];
  spec: SpecId;
  core: CoreId;
}

type TipFilterId = 'all' | RaidTipCategory;

const TIP_CATEGORIES: readonly { id: TipFilterId; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'hype-management', label: 'Хайп и Шэнь' },
  { id: 'burst-windows', label: 'Окна бурста' },
  { id: 'stagger-destruction', label: 'Изнурение' },
  { id: 'counters-survival', label: 'Выживание' },
  { id: 'common-mistakes', label: 'Ошибки' },
] as const;

const CATEGORY_LABEL_MAP: Record<RaidTipCategory, string> = {
  'hype-management': 'Хайп и Шэнь',
  'burst-windows': 'Окна бурста',
  'stagger-destruction': 'Изнурение',
  'counters-survival': 'Выживание',
  'common-mistakes': 'Ошибки',
};

const SEVERITY_META: Record<
  RaidTip['severity'],
  { label: string; colorVar: string; Icon: typeof ShieldCheck }
> = {
  essential: {
    label: 'Ключевое правило',
    colorVar: 'var(--color-accent)',
    Icon: ShieldCheck,
  },
  advanced: {
    label: 'Оптимизация',
    colorVar: 'var(--color-seal)',
    Icon: Flame,
  },
  mistake: {
    label: 'Частая ошибка',
    colorVar: 'var(--status-danger)',
    Icon: AlertTriangle,
  },
};

export function RaidTipsSection({ tips, spec, core }: RaidTipsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<TipFilterId>('all');

  const counts = useMemo(() => {
    const map: Record<TipFilterId, number> = {
      all: tips.length,
      'hype-management': 0,
      'burst-windows': 0,
      'stagger-destruction': 0,
      'counters-survival': 0,
      'common-mistakes': 0,
    };
    for (const tip of tips) {
      map[tip.category] += 1;
    }
    return map;
  }, [tips]);

  const filteredTips = useMemo(
    () =>
      activeCategory === 'all'
        ? tips
        : tips.filter((tip) => tip.category === activeCategory),
    [tips, activeCategory],
  );

  const specTitle = spec === 'rs' ? 'Воплощение Силы' : 'Путь Отрешения';

  return (
    <section
      id="raid-tips"
      aria-labelledby="raid-tips-heading"
      className="mx-auto max-w-[1360px] px-4 pt-10 pb-14 sm:px-6 sm:pt-12 sm:pb-16"
    >
      <div className="anikka-divider mb-8" aria-hidden="true" />

      <div className="mb-5 flex flex-col gap-3.5">
        <div className="max-w-[720px]">
          <h2
            id="raid-tips-heading"
            className="font-display-anikka text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
          >
            Рейдовые советы: Казерос Акт IV и Финал
          </h2>
          <p className="prose-measure mt-2 text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
            Практические правила и разбор ошибок для стойки {specTitle} (ядра {core}).
          </p>
        </div>

        {/* Category filter pills on their own clean single row */}
        <div
          role="group"
          aria-label="Фильтр рейдовых советов по категории"
          className="flex flex-wrap items-center gap-1.5"
        >
          {TIP_CATEGORIES.map((category) => {
            const isSelected = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                aria-pressed={isSelected}
                className={`inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                  isSelected
                    ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                }`}
              >
                <span>{category.label}</span>
                <span
                  className={`font-tabular text-[11px] ${
                    isSelected ? 'text-[var(--color-accent-ink)]' : 'text-[var(--color-muted)]'
                  }`}
                >
                  {counts[category.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty filter state */}
      {filteredTips.length === 0 ? (
        <div className="anikka-panel flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-seal)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--color-ink)]">
                В этой категории нет специфичных заметок для текущей сборки
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-2)]">
                Сбросьте фильтр, чтобы открыть весь список рекомендаций.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold leading-6 text-[var(--color-accent-ink)] transition-colors duration-[var(--dur-short)] active:translate-y-px"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Показать все</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredTips.map((tip) => {
            const severity = SEVERITY_META[tip.severity];
            const SeverityIcon = severity.Icon;

            return (
              <article
                key={tip.id}
                className="anikka-panel flex flex-col justify-between p-4 sm:p-5"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: severity.colorVar }}
                    >
                      <SeverityIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{severity.label}</span>
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] text-[var(--color-ink-2)]">
                        {CATEGORY_LABEL_MAP[tip.category]}
                      </span>
                      {tip.cores && tip.cores.length > 0 && (
                        <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2 py-0.5 text-[11px] text-[var(--color-ink)]">
                          {tip.cores.join(' / ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display-anikka text-xl font-semibold leading-snug text-[var(--color-ink)]">
                    {tip.title}
                  </h3>

                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {tip.summary}
                  </p>

                  {tip.details.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {tip.details.map((line) => (
                        <li key={line} className="flex items-start gap-1.5">
                          <ChevronRight
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]"
                            aria-hidden="true"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {(tip.doAction || tip.dontAction) && (
                  <div className="mt-3.5 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs leading-relaxed">
                    {tip.doAction && (
                      <div className="flex items-start gap-2 rounded-[var(--radius-xs)] border-l-2 border-[var(--status-success)] bg-[var(--color-paper)] px-3 py-2">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                          aria-hidden="true"
                        />
                        <p className="text-[var(--color-ink-2)]">
                          <span className="font-semibold text-[var(--status-success)]">
                            Делать:{' '}
                          </span>
                          {tip.doAction}
                        </p>
                      </div>
                    )}

                    {tip.dontAction && (
                      <div className="flex items-start gap-2 rounded-[var(--radius-xs)] border-l-2 border-[var(--status-danger)] bg-[var(--color-paper)] px-3 py-2">
                        <XCircle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-danger)]"
                          aria-hidden="true"
                        />
                        <p className="text-[var(--color-ink-2)]">
                          <span className="font-semibold text-[var(--status-danger)]">
                            Не делать:{' '}
                          </span>
                          {tip.dontAction}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
