import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export interface SectionErrorBoundaryProps {
  sectionName: string;
  children: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export class SectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error(`[SectionErrorBoundary:${this.props.sectionName}]`, error, info);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 2xl:max-w-[1520px]">
        <div
          role="alert"
          className="anikka-panel flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-danger)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-base font-semibold text-[var(--color-ink)]">
                Не удалось отобразить раздел «{this.props.sectionName}»
              </p>
              <p className="mt-1 text-sm text-[var(--color-ink-2)]">
                Произошла ошибка отрисовки компонента. Попробуйте перезагрузить блок.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold leading-6 text-[var(--color-accent-ink)]"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Повторить</span>
          </button>
        </div>
      </section>
    );
  }
}
