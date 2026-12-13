import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, RotateCcw, Search, X } from 'lucide-react';
import type { GlossaryEntry, IconCategory } from '@/types/soulfist';
import { GameIcon } from './GameIcon';

export interface GlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: GlossaryEntry[];
}

type GlossaryFilterId = 'all' | GlossaryEntry['category'];

const GLOSSARY_CATEGORIES: readonly { id: GlossaryFilterId; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'spec', label: 'Стойки' },
  { id: 'mechanic', label: 'Механики' },
  { id: 'skill', label: 'Умения' },
  { id: 'engraving', label: 'Гравировки' },
  { id: 'rune', label: 'Руны' },
  { id: 'ark-passive', label: 'Система А.Р.К.' },
  { id: 'ark-grid', label: 'Созвездия' },
  { id: 'stat', label: 'Характеристики' },
] as const;

const CATEGORY_LABELS: Record<GlossaryEntry['category'], string> = {
  spec: 'Стойка',
  mechanic: 'Механика',
  skill: 'Умение',
  engraving: 'Гравировка',
  rune: 'Руна',
  'ark-passive': 'Система А.Р.К.',
  'ark-grid': 'Созвездия А.Р.К.',
  stat: 'Характеристика',
};

function mapGlossaryCategoryToIconCategory(
  category: GlossaryEntry['category'],
): IconCategory {
  switch (category) {
    case 'engraving':
      return 'engravings';
    case 'rune':
      return 'runes';
    case 'ark-passive':
    case 'ark-grid':
      return 'ark';
    case 'skill':
    case 'spec':
    case 'mechanic':
    case 'stat':
    default:
      return 'skills';
  }
}

export function GlossaryModal({ isOpen, onClose, entries }: GlossaryModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GlossaryFilterId>('all');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  const filteredEntries = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (category !== 'all' && entry.category !== category) {
        return false;
      }
      if (!normalized) return true;

      const haystack = [entry.name.ru, entry.name.slang ?? '', entry.description]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalized);
    });
  }, [entries, category, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-3 sm:p-5"
      style={{ zIndex: 'var(--z-modal)' }}
    >
      {/* Backdrop scrim */}
      <div
        className="absolute inset-0 bg-[color-mix(in_oklch,var(--color-paper)_84%,transparent)]"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Minimalist flat-surface dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="glossary-modal-title"
        className="relative flex max-h-[86svh] w-full max-w-[820px] flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]"
      >
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--color-rule)] px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <BookOpen
              className="h-5 w-5 shrink-0 text-[var(--color-seal)]"
              aria-hidden="true"
            />
            <h2
              id="glossary-modal-title"
              className="font-display-anikka text-xl font-semibold text-[var(--color-ink)] sm:text-2xl"
            >
              Словарь терминов Ки-мастера
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть словарь терминов"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)] active:translate-y-px"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Category Filter Well */}
        <div className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-3.5 sm:px-5">
          <div className="flex flex-col gap-2.5">
            <div>
              <label
                htmlFor="glossary-search-input"
                className="mb-1.5 block text-xs font-medium text-[var(--color-ink-2)]"
              >
                Поиск по названию, сокращению или описанию
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="glossary-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Например: Воплощение Силы, энергия шэнь, Моргенштерн..."
                  className="min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--color-muted)] bg-[var(--color-paper-2)] py-2 pr-4 pl-10 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-focus)] sm:text-base"
                />
              </div>
            </div>

            <div
              role="group"
              aria-label="Фильтр словаря по категории"
              className="flex flex-wrap items-center gap-1.5"
            >
              {GLOSSARY_CATEGORIES.map((item) => {
                const isSelected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    aria-pressed={isSelected}
                    className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                      isSelected
                        ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                        : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Term list */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5">
          <div className="mb-2.5 flex items-center justify-between text-xs text-[var(--color-muted)]">
            <span role="status" aria-live="polite" className="font-tabular">
              Найдено терминов: {filteredEntries.length} из {entries.length}
            </span>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[var(--color-ink-2)]">
                По запросу ничего не найдено. Попробуйте другой термин или сбросьте фильтры.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3.5 py-2 text-sm font-semibold leading-6 text-[var(--color-accent-ink)]"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Сбросить</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {filteredEntries.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                  {entry.iconKey && (
                    <GameIcon
                      iconKey={entry.iconKey}
                      category={mapGlossaryCategoryToIconCategory(entry.category)}
                      label={entry.name.ru}
                      size={34}
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--color-ink)] sm:text-base">
                        {entry.name.ru}
                      </span>

                      <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] text-[var(--color-ink-2)]">
                        {CATEGORY_LABELS[entry.category]}
                      </span>
                    </div>

                    {entry.name.slang && (
                      <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                        Сокращение: {entry.name.slang}
                      </p>
                    )}

                    <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-2)]">
                      {entry.description}
                    </p>

                    {entry.name.note && (
                      <p className="mt-1 text-xs text-[var(--color-muted)]">{entry.name.note}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
