import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { BookOpen, Check, Link2, Menu, X } from 'lucide-react';
import { CORE_OPTIONS, useGuide } from '@/context/GuideContext';
import type { CoreId, SpecId } from '@/types/soulfist';
import { GameIcon } from './GameIcon';

export interface NavSectionItem {
  id: string;
  label: string;
}

export const NAVBAR_HEIGHT_PX = 52;

export const NAV_SECTIONS: readonly NavSectionItem[] = [
  { id: 'skills', label: 'Сборка' },
  { id: 'cores', label: 'Ядра' },
  { id: 'rotations', label: 'Ротации' },
  { id: 'raid-tips', label: 'Рейды' },
  { id: 'pantheon-chaos', label: 'Пантеон' },
  { id: 'codes', label: 'Коды' },
] as const;

const SPEC_SWITCH_OPTIONS: readonly {
  id: SpecId;
  shortLabel: 'RS' | 'SA';
  fullLabel: string;
}[] = [
  { id: 'rs', shortLabel: 'RS', fullLabel: 'Воплощение Силы' },
  { id: 'eo', shortLabel: 'SA', fullLabel: 'Путь Отрешения' },
] as const;

export interface NavbarProps {
  onOpenGlossary: () => void;
  activeSection?: string;
  onSectionClick?: (sectionId: string) => void;
}

export function scrollToGuideSection(
  sectionId: string,
  spec: SpecId,
  core: CoreId,
): void {
  if (typeof window === 'undefined') return;

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

  if (sectionId === 'overview') {
    window.scrollTo({ top: 0, behavior });
    const nextHash = `#${spec}-${core}`;
    const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextUrl);
    }
    return;
  }

  const target = document.getElementById(sectionId);
  if (target) {
    const rect = target.getBoundingClientRect();
    const header = document.querySelector('header');
    const headerHeight = header ? header.getBoundingClientRect().height : NAVBAR_HEIGHT_PX;
    const targetTop = Math.max(0, window.scrollY + rect.top - headerHeight - 8);
    window.scrollTo({ top: targetTop, behavior });
  }

  const nextHash = `#${spec}-${core}/${sectionId}`;
  const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
  if (window.location.hash !== nextHash) {
    window.history.replaceState(null, '', nextUrl);
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }

  if (typeof document === 'undefined') return false;

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function Navbar({ onOpenGlossary, activeSection, onSectionClick }: NavbarProps) {
  const { spec, core, setSpec, setCore, getShareUrl } = useGuide();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const activeSpecName = spec === 'rs' ? 'Воплощение Силы' : 'Путь Отрешения';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const handleShareClick = async () => {
    const ok = await copyTextToClipboard(getShareUrl());
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2500);
  };

  const handleSectionLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    event.preventDefault();
    if (drawerOpen) {
      setDrawerOpen(false);
    }
    onSectionClick?.(sectionId === 'overview' ? 'skills' : sectionId);
    scrollToGuideSection(sectionId, spec, core);
  };

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 h-[52px] border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]"
        style={{ zIndex: 'var(--z-sticky-nav)' }}
      >
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-2 px-4 sm:px-6 xl:gap-3 2xl:max-w-[1520px]">
          {/* Brand mark */}
          <a
            href={`#${spec}-${core}`}
            onClick={(e) => handleSectionLinkClick(e, 'overview')}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] py-1 text-[var(--color-ink)] transition-colors duration-[var(--dur-short)] hover:text-[var(--color-accent)] sm:gap-2"
          >
            <GameIcon
              iconKey="class-soulfist"
              category="skills"
              label="Эмблема Ки-мастера"
              size={26}
              priority
            />
            <span className="font-display-anikka text-base font-semibold leading-none text-[var(--color-ink)] sm:text-lg xl:text-[1.2rem]">
              Ки-мастер
            </span>
          </a>

          {/* Primary desktop section links (6 concise non-wrapping RU links, never resetting active spec/core) */}
          <nav
            aria-label="Разделы руководства"
            className="hidden lg:flex lg:min-w-0 lg:items-center lg:gap-0.5 xl:gap-1"
          >
            {NAV_SECTIONS.map((item) => {
              const isCurrent = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${spec}-${core}/${item.id}`}
                  onClick={(e) => handleSectionLinkClick(e, item.id)}
                  aria-current={isCurrent ? 'location' : undefined}
                  className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-[var(--radius-sm)] px-2 py-1 text-[13px] font-medium leading-6 transition-colors duration-[var(--dur-short)] xl:px-2.5 xl:text-sm 2xl:px-3 ${
                    isCurrent
                      ? 'bg-[var(--accent-muted)] text-[var(--color-ink)]'
                      : 'text-[var(--color-ink-2)] hover:bg-[var(--color-paper-3)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right control cluster: Dual Interactive Switchers (RS|SA + 111|222|333) + Glossary + Share */}
          <div className="flex shrink-0 items-center gap-1.5 xl:gap-2">
            {/* Switcher 1: Spec (RS | SA) */}
            <div
              role="group"
              aria-label="Выбор стойки Ки-мастера"
              className="inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--accent-border)] bg-[var(--color-paper)] p-0.5"
            >
              {SPEC_SWITCH_OPTIONS.map((option) => {
                const isActive = spec === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSpec(option.id)}
                    aria-pressed={isActive}
                    aria-label={`${option.fullLabel} (${option.shortLabel})`}
                    title={option.fullLabel}
                    className={`inline-flex min-h-8 items-center justify-center whitespace-nowrap rounded-[var(--radius-pill)] px-2 py-0.5 font-tabular text-xs font-semibold leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px xl:px-2.5 ${
                      isActive
                        ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                        : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Switcher 2: Core Build (111 | 222 | 333) */}
            <div
              role="group"
              aria-label="Выбор ядер Порядка"
              className="hidden sm:inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-0.5"
            >
              {CORE_OPTIONS.map((option) => {
                const isActive = core === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setCore(option.id)}
                    aria-pressed={isActive}
                    aria-label={`Ядра ${option.shortLabel}`}
                    className={`inline-flex min-h-8 items-center justify-center whitespace-nowrap rounded-[var(--radius-pill)] px-2 py-0.5 font-tabular text-xs font-semibold leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px xl:px-2.5 ${
                      isActive
                        ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                        : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Glossary modal trigger (tablet & desktop) */}
            <button
              type="button"
              onClick={onOpenGlossary}
              className="hidden md:inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-1 text-[13px] font-medium leading-6 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)] active:translate-y-px xl:px-3 xl:text-sm"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
              <span>Словарь</span>
            </button>

            {/* Share build link trigger (tablet & desktop) */}
            <button
              type="button"
              onClick={handleShareClick}
              aria-label="Скопировать ссылку на текущую сборку"
              className={`hidden md:inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-2 py-1 text-[13px] font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px xl:px-3 xl:text-sm ${
                copied
                  ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                  : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
              }`}
            >
              {copied ? (
                <Check
                  className="h-4 w-4 shrink-0 text-[var(--status-success)]"
                  aria-hidden="true"
                />
              ) : (
                <Link2 className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
              )}
              <span>{copied ? 'Скопировано' : 'Ссылка'}</span>
            </button>

            {/* Mobile & tablet drawer toggle */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="mobile-guide-nav"
              aria-label={drawerOpen ? 'Закрыть меню навигации' : 'Открыть меню навигации'}
              className="inline-flex min-h-10 min-w-10 items-center justify-center whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-1.5 text-sm font-medium leading-6 text-[var(--color-ink)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] active:translate-y-px lg:hidden"
            >
              {drawerOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Reserve exact 52px flow height for the fixed top bar */}
      <div className="h-[52px] shrink-0" aria-hidden="true" />

      {/* Polite status announcer for clipboard copy */}
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Ссылка на активную сборку скопирована в буфер обмена.' : ''}
      </span>

      {/* Mobile / tablet slide-down navigation drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-x-0 top-[52px] bottom-0 lg:hidden"
          style={{ zIndex: 'var(--z-dropdown)' }}
        >
          <div
            className="absolute inset-0 bg-[color-mix(in_oklch,var(--color-paper)_76%,transparent)]"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <nav
            id="mobile-guide-nav"
            aria-label="Мобильная навигация"
            className="relative border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-4 sm:px-6"
          >
            <div className="mx-auto max-w-[1360px]">
              {/* Interactive Spec + Core Switchers inside mobile drawer */}
              <div className="mb-3.5 space-y-2.5 border-b border-[var(--color-rule)] pb-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--color-ink-2)]">
                    Стойка:{' '}
                    <strong className="font-semibold text-[var(--color-ink)]">
                      {activeSpecName}
                    </strong>
                  </span>
                  <div
                    role="group"
                    aria-label="Переключение стойки в меню"
                    className="inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--accent-border)] bg-[var(--color-paper)] p-0.5"
                  >
                    {SPEC_SWITCH_OPTIONS.map((option) => {
                      const isActive = spec === option.id;
                      return (
                        <button
                          key={`mobile-spec-${option.id}`}
                          type="button"
                          onClick={() => setSpec(option.id)}
                          aria-pressed={isActive}
                          aria-label={`${option.fullLabel} (${option.shortLabel})`}
                          className={`inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-[var(--radius-pill)] px-3.5 py-1 font-tabular text-xs font-semibold leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                            isActive
                              ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                              : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {option.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--color-ink-2)]">
                    Ядра Порядка
                  </span>
                  <div
                    role="group"
                    aria-label="Переключение ядер Порядка в меню"
                    className="inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-0.5"
                  >
                    {CORE_OPTIONS.map((option) => {
                      const isActive = core === option.id;
                      return (
                        <button
                          key={`mobile-core-${option.id}`}
                          type="button"
                          onClick={() => setCore(option.id)}
                          aria-pressed={isActive}
                          aria-label={`Ядра ${option.shortLabel}`}
                          className={`inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-[var(--radius-pill)] px-3.5 py-1 font-tabular text-xs font-semibold leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                            isActive
                              ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                              : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {option.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {NAV_SECTIONS.map((item) => {
                  const isCurrent = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${spec}-${core}/${item.id}`}
                        onClick={(e) => handleSectionLinkClick(e, item.id)}
                        aria-current={isCurrent ? 'location' : undefined}
                        className={`flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius-sm)] border px-3.5 py-2 text-sm font-medium leading-6 transition-colors duration-[var(--dur-short)] ${
                          isCurrent
                            ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--color-rule)] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenGlossary();
                  }}
                  className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 py-2 text-sm font-medium leading-6 text-[var(--color-ink)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] active:translate-y-px"
                >
                  <BookOpen
                    className="h-4 w-4 shrink-0 text-[var(--color-seal)]"
                    aria-hidden="true"
                  />
                  <span>Словарь терминов</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareClick}
                  className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 py-2 text-sm font-medium leading-6 text-[var(--color-ink)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] active:translate-y-px"
                >
                  {copied ? (
                    <Check
                      className="h-4 w-4 shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Link2
                      className="h-4 w-4 shrink-0 text-[var(--color-accent)]"
                      aria-hidden="true"
                    />
                  )}
                  <span>{copied ? 'Скопировано' : 'Копировать ссылку'}</span>
                </button>
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
