import type { MouseEvent } from 'react';
import { BookOpen } from 'lucide-react';
import { CORE_OPTIONS, useGuide } from '@/context/GuideContext';
import type { CoreId, SpecId } from '@/types/soulfist';
import { GameIcon } from './GameIcon';
import { scrollToGuideSection } from './Navbar';

export interface FooterProps {
  onOpenGlossary: () => void;
  onSectionClick?: (sectionId: string) => void;
}

const FOOTER_SECTIONS: readonly { id: string; label: string }[] = [
  { id: 'skills', label: 'Сборка' },
  { id: 'cores', label: 'Ядра' },
  { id: 'rotations', label: 'Ротации' },
  { id: 'raid-tips', label: 'Рейды' },
  { id: 'pantheon-chaos', label: 'Пантеон и Хаос' },
  { id: 'codes', label: 'Коды и источники' },
] as const;

export function Footer({ onOpenGlossary, onSectionClick }: FooterProps) {
  const { spec, core, selectBuild } = useGuide();

  const handleQuickBuild = (nextSpec: SpecId, nextCore: CoreId) => {
    selectBuild(nextSpec, nextCore);
  };

  const handleFooterSectionClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    event.preventDefault();
    onSectionClick?.(sectionId);
    scrollToGuideSection(sectionId, spec, core);
  };

  return (
    <footer
      id="guide-footer"
      className="border-t border-[var(--color-rule)] bg-[var(--color-paper-2)]"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:py-8 2xl:max-w-[1520px]">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.05fr)_minmax(0,1fr)]">
          {/* Guide info & disclaimer */}
          <div>
            <div className="flex items-center gap-2.5">
              <GameIcon
                iconKey="class-soulfist"
                category="skills"
                label="Ки-мастер"
                size={28}
              />
              <span className="font-display-anikka text-lg font-semibold text-[var(--color-ink)]">
                Ки-мастер
              </span>
            </div>

            <p className="prose-measure mt-2 text-sm leading-relaxed text-[var(--color-ink-2)]">
              Рейдовое руководство по классу Ки-мастер для русской версии: декабрь 2026,
              обновление «Повелитель времени» после переработки 16 сентября.
            </p>

            <p className="prose-measure mt-1.5 text-xs leading-relaxed text-[var(--color-muted)]">
              Некоммерческое фанатское руководство. Все игровые материалы и иконки принадлежат
              их законным правообладателям.
            </p>
          </div>

          {/* Section quick anchors (preserve active spec & core on click) */}
          <nav aria-label="Навигация по разделам в подвале">
            <p className="font-display-anikka text-base font-semibold text-[var(--color-ink)]">
              Разделы
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              {FOOTER_SECTIONS.map((item) => (
                <li key={item.id} className="min-w-0">
                  <a
                    href={`#${spec}-${core}/${item.id}`}
                    onClick={(e) => handleFooterSectionClick(e, item.id)}
                    className="inline-block whitespace-nowrap py-1 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:text-[var(--color-accent)]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onOpenGlossary}
              className="mt-3 inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-1.5 text-sm font-medium leading-6 text-[var(--color-ink)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] active:translate-y-px"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
              <span>Словарь терминов</span>
            </button>
          </nav>

          {/* Direct build jump matrix (111 / 222 / 333) */}
          <div>
            <p className="font-display-anikka text-base font-semibold text-[var(--color-ink)]">
              Сборки по ядрам
            </p>

            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--color-ink-2)]">
                  Воплощение Силы
                </span>
                <div className="flex items-center gap-1.5">
                  {CORE_OPTIONS.map((opt) => {
                    const isActive = spec === 'rs' && core === opt.id;
                    return (
                      <button
                        key={`footer-rs-${opt.id}`}
                        type="button"
                        onClick={() => handleQuickBuild('rs', opt.id)}
                        aria-pressed={isActive}
                        aria-label={`Воплощение Силы, ядра ${opt.shortLabel}`}
                        className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-1 font-tabular text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                          isActive
                            ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--color-ink-2)]">
                  Путь Отрешения
                </span>
                <div className="flex items-center gap-1.5">
                  {CORE_OPTIONS.map((opt) => {
                    const isActive = spec === 'eo' && core === opt.id;
                    return (
                      <button
                        key={`footer-eo-${opt.id}`}
                        type="button"
                        onClick={() => handleQuickBuild('eo', opt.id)}
                        aria-pressed={isActive}
                        aria-label={`Путь Отрешения, ядра ${opt.shortLabel}`}
                        className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-1 font-tabular text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                          isActive
                            ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
