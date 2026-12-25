import { Info } from 'lucide-react';
import { Link } from 'react-router';
import type { RestaurantsMeta } from '../types/restaurant';
import { formatFetchedTimestamp } from '../utils/restaurantFilters';
import { GoogleAttribution } from './GoogleAttribution';

interface DataSourceBannerProps {
  meta: RestaurantsMeta | null;
  compact?: boolean;
}

export function DataSourceBanner({ meta, compact = false }: DataSourceBannerProps) {
  const fetchedLabel = formatFetchedTimestamp(meta?.fetchedAt);

  return (
    <div
      role="note"
      className={`border-border bg-surface text-charcoal flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border shadow-xs ${
        compact ? 'px-4 py-2.5 text-xs' : 'px-5 py-3.5 text-sm'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Info className="text-accent mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="text-charcoal-soft leading-relaxed">
          <span className="text-charcoal font-semibold">Live Google Places Data:</span>{' '}
          {meta ? (
            <>
              Showing <strong className="text-charcoal">{meta.allAmalapuramCount}</strong>{' '}
              Amalapuram dining listings from{' '}
              <strong className="text-charcoal">
                {meta.successfulQueries}/{meta.queriesRun}
              </strong>{' '}
              queries
              {meta.rejectedOutOfAreaCount > 0
                ? `, ${meta.rejectedOutOfAreaCount} out-of-area rejected`
                : ''}
              {meta.filteredOutNonDiningCount && meta.filteredOutNonDiningCount > 0
                ? `, ${meta.filteredOutNonDiningCount} hotel/bar-only excluded`
                : ''}
              {fetchedLabel ? ` · Updated ${fetchedLabel}` : ''}. Approximate bounds and address
              validation are used — not an authoritative municipal boundary.
            </>
          ) : (
            <>
              Listings, ratings, hours, and photos are loaded directly from Google Places API (New)
              for Amalapuram, Andhra Pradesh. No sample listings are used.
            </>
          )}{' '}
          <Link
            to="/about#api-setup"
            className="text-accent hover:text-accent-hover font-semibold underline decoration-current/40 underline-offset-2"
          >
            Coverage &amp; API details
          </Link>
        </p>
      </div>

      <GoogleAttribution className="shrink-0" />
    </div>
  );
}
