import { AlertTriangle, KeyRound, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import type { ApiErrorInfo } from '../types/restaurant';

interface ApiErrorStateProps {
  error: ApiErrorInfo;
  onRetry: () => void;
  isRetrying?: boolean;
}

export function ApiErrorState({ error, onRetry, isRetrying = false }: ApiErrorStateProps) {
  const isUnconfigured = error.code === 'API_NOT_CONFIGURED';

  return (
    <div
      role="alert"
      className="border-accent-border bg-surface flex flex-col items-center justify-center rounded-3xl border px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-10"
    >
      <div className="bg-accent-soft text-accent flex h-14 w-14 items-center justify-center rounded-2xl">
        {isUnconfigured ? (
          <KeyRound className="h-7 w-7" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        )}
      </div>

      <h3 className="text-charcoal mt-4 text-xl font-bold sm:text-2xl">
        {isUnconfigured
          ? 'Google Places API (New) is not configured yet'
          : 'Unable to load live restaurant data'}
      </h3>

      <p className="text-charcoal-soft mt-2.5 max-w-xl text-sm leading-relaxed sm:text-base">
        {error.message}
      </p>

      {isUnconfigured && (
        <p className="text-muted mt-3 max-w-xl text-xs leading-relaxed">
          No fake or sample restaurant listings are shown. Configure{' '}
          <code className="text-charcoal bg-cream-deep rounded px-1.5 py-0.5 font-semibold">
            GOOGLE_PLACES_API_KEY
          </code>{' '}
          in your backend <code className="text-charcoal font-semibold">.env</code> file, start the
          API server, and click Retry.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="bg-accent hover:bg-accent-hover inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isRetrying ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
        </button>

        <Link
          to="/about#api-setup"
          className="border-border text-charcoal hover:border-accent hover:text-accent inline-flex items-center justify-center rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors"
        >
          View setup requirements
        </Link>
      </div>
    </div>
  );
}
