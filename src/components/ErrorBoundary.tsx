import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-cream flex min-h-screen items-center justify-center px-4 py-16">
          <div className="border-border bg-surface max-w-md rounded-3xl border p-8 text-center shadow-[var(--shadow-card)]">
            <div className="bg-accent-soft text-accent mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="text-charcoal mt-4 text-2xl font-bold">Something went wrong</h1>
            <p className="text-charcoal-soft mt-2 text-sm leading-relaxed">
              We hit an unexpected rendering error while displaying restaurant data. Reload the page
              to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-accent hover:bg-accent-hover mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
