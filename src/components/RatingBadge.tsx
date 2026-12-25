import { Star } from 'lucide-react';

interface RatingBadgeProps {
  rating: number | null;
  reviewCount: number | null;
  size?: 'sm' | 'md';
  showSeparateReviews?: boolean;
}

export function RatingBadge({
  rating,
  reviewCount,
  size = 'sm',
  showSeparateReviews = true,
}: RatingBadgeProps) {
  const isMedium = size === 'md';

  if (rating === null) {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <span
          className={`border-border bg-cream text-muted inline-flex items-center gap-1 rounded-full border font-semibold ${
            isMedium ? 'px-3 py-1 text-sm' : 'px-2.5 py-0.5 text-xs'
          }`}
        >
          <Star className={isMedium ? 'h-4 w-4' : 'h-3.5 w-3.5'} aria-hidden="true" />
          <span>Rating not available</span>
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span
        className={`border-border bg-cream text-charcoal inline-flex items-center gap-1 rounded-full border font-bold ${
          isMedium ? 'px-3 py-1 text-sm' : 'px-2.5 py-0.5 text-xs'
        }`}
        title="Original rating reported by Google Places"
      >
        <Star
          className={`text-amber-star fill-amber-star ${isMedium ? 'h-4 w-4' : 'h-3.5 w-3.5'}`}
          aria-hidden="true"
        />
        <span>{rating.toFixed(1)}</span>
      </span>

      {showSeparateReviews && (
        <span className={`text-muted ${isMedium ? 'text-sm' : 'text-xs'}`}>
          {reviewCount !== null
            ? `${reviewCount.toLocaleString('en-IN')} reviews`
            : 'Reviews not available'}
        </span>
      )}
    </div>
  );
}
