import { RotateCcw, SearchX } from 'lucide-react';

interface EmptyStateProps {
  query: string;
  category: string;
  onReset: () => void;
}

export function EmptyState({ query, category, onReset }: EmptyStateProps) {
  return (
    <div className="border-border bg-surface flex flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-14 text-center">
      <div className="bg-accent-soft text-accent flex h-14 w-14 items-center justify-center rounded-2xl">
        <SearchX className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-charcoal mt-4 text-xl font-bold">No matching restaurants found</h3>
      <p className="text-charcoal-soft mt-2 max-w-md text-sm leading-relaxed">
        No verified Amalapuram restaurants matched
        {query ? (
          <>
            {' '}
            <span className="text-charcoal font-semibold">&ldquo;{query}&rdquo;</span>
          </>
        ) : (
          ' your current filters'
        )}
        {category !== 'All Restaurants' ? (
          <>
            {' '}
            in <span className="text-charcoal font-semibold">{category}</span>
          </>
        ) : null}
        . Try another search term or clear your filters.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="bg-accent hover:bg-accent-hover mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        <span>Clear Filters</span>
      </button>
    </div>
  );
}
