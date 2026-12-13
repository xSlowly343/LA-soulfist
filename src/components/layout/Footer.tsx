import { BookOpen } from 'lucide-react';
import { CORE_OPTIONS, useGuide } from '@/context/GuideContext';
import type { CoreId, SpecId } from '@/types/soulfist';
import { GameIcon } from './GameIcon';
import { NAV_SECTIONS } from './Navbar';

export interface FooterProps {
  onOpenGlossary: () => void;
}

export function Footer({ onOpenGlossary }: FooterProps) {
  const { spec, core, selectBuild } = useGuide();

  const handleQuickBuild = (nextSpec: SpecId, nextCore: CoreId) => {
    selectBuild(nextSpec, nextCore);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper-2)]">
      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)_minmax(0,1.1fr)]">
          {/* Guide info & disclaimer */}
          <div>
            <div className="flex items-center gap-2.5">
              <GameIcon
                iconKey="class-soulfist"
                category="skills"
                label="Ки-мастер"
                size={32}
              />
              <span className="font-display-anikka text-xl font-semibold text-[var(--color-ink)]">
                Ки-мастер (Lost Ark RU)
              </span>
            </div>

            <p className="prose-measure mt-3 text-sm leading-relaxed text-[var(--color-ink-2)]">
              Интерактивное эндгейм-руководство по классу Ки-мастер (Soulfist) для серверов Lost
              Ark RU: актуализация на декабрь 2026 года, патч «Повелитель времени» после реворка
              16 сентября 2026.
            </p>

            <p className="prose-measure mt-3 text-xs leading-relaxed text-[var(--color-muted)]">
              Некоммерческое фанатское руководство. Lost Ark, игровые иконки и торговые марки
              принадлежат Smilegate RPG и Astrum Entertainment (в регионе RU). Все формулы и
              рекомендации носят справочный характер и проверяются по актуальным патчноутам.
            </p>
          </div>

          {/* Section quick anchors */}
          <nav aria-label="Навигация по разделам в подвале">
            <p className="font-display-anikka text-lg font-semibold text-[var(--color-ink)]">
              Навигация по разделам
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {NAV_SECTIONS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="inline-block py-1 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:text-[var(--color-accent)]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onOpenGlossary}
              className="mt-4 inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 py-2 text-sm font-medium leading-6 text-[var(--color-ink)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] active:translate-y-px"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[var(--color-seal)]" aria-hidden="true" />
              <span>Открыть словарь RU / EN</span>
            </button>
          </nav>

          {/* Direct build jump matrix */}
          <div>
            <p className="font-display-anikka text-lg font-semibold text-[var(--color-ink)]">
              Быстрый переход к сборкам
            </p>

            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--color-ink-2)]">
                  Воплощение Силы (RS)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CORE_OPTIONS.map((opt) => {
                    const isActive = spec === 'rs' && core === opt.id;
                    return (
                      <button
                        key={`footer-rs-${opt.id}`}
                        type="button"
                        onClick={() => handleQuickBuild('rs', opt.id)}
                        aria-pressed={isActive}
                        className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-2 font-tabular text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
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

              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--color-ink-2)]">
                  Путь Отрешения (SA / ex-Медитация)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CORE_OPTIONS.map((opt) => {
                    const isActive = spec === 'eo' && core === opt.id;
                    return (
                      <button
                        key={`footer-eo-${opt.id}`}
                        type="button"
                        onClick={() => handleQuickBuild('eo', opt.id)}
                        aria-pressed={isActive}
                        className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-2 font-tabular text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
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
