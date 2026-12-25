import { ArrowRight, Info, Navigation, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ApiErrorState } from '../components/ApiErrorState';
import { DataSourceBanner } from '../components/DataSourceBanner';
import { RatingBadge } from '../components/RatingBadge';
import { RestaurantCard } from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/RestaurantCardSkeleton';
import { useRestaurants } from '../hooks/useRestaurants';
import type { SortOption } from '../types/restaurant';
import {
  getDirectionsUrl,
  getRestaurantLocationLabel,
  sortRestaurants,
} from '../utils/restaurantFilters';

export function TopRatedPage() {
  const { restaurants, meta, isLoading, error, reload } = useRestaurants();
  const [sortMode, setSortMode] = useState<SortOption>('weighted-desc');

  const rated = useMemo(
    () =>
      sortRestaurants(
        restaurants.filter((item) => item.rating !== null),
        sortMode,
      ),
    [restaurants, sortMode],
  );

  const unrated = useMemo(
    () =>
      restaurants
        .filter((item) => item.rating === null)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [restaurants],
  );

  const stats = meta?.bayesianStats;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-accent inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
            <Star className="fill-accent h-3.5 w-3.5" aria-hidden="true" />
            <span>Live Google Ratings &amp; Bayesian Ranking</span>
          </p>
          <h1 className="text-charcoal mt-1 text-3xl font-bold sm:text-4xl">
            Top Rated Restaurants
          </h1>
          <p className="text-charcoal-soft mt-2 max-w-2xl text-sm sm:text-base">
            Original Google ratings and review counts are preserved verbatim alongside a calculated
            Bayesian weighted ranking score so places with only 2–3 reviews don&apos;t unfairly
            outrank established dining spots.
          </p>
        </div>

        <div className="border-border bg-surface inline-flex flex-wrap rounded-xl border p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSortMode('weighted-desc')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              sortMode === 'weighted-desc'
                ? 'bg-accent text-white'
                : 'text-charcoal-soft hover:text-charcoal'
            }`}
          >
            Bayesian Rank
          </button>
          <button
            type="button"
            onClick={() => setSortMode('rating-desc')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              sortMode === 'rating-desc'
                ? 'bg-accent text-white'
                : 'text-charcoal-soft hover:text-charcoal'
            }`}
          >
            By Google Rating
          </button>
          <button
            type="button"
            onClick={() => setSortMode('reviews-desc')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              sortMode === 'reviews-desc'
                ? 'bg-accent text-white'
                : 'text-charcoal-soft hover:text-charcoal'
            }`}
          >
            By Review Count
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <DataSourceBanner meta={meta} compact />

        {stats && stats.eligibleCount > 0 && (
          <div className="border-accent-border bg-accent-soft/60 text-charcoal-soft flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs leading-relaxed sm:text-sm">
            <Info className="text-accent mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <strong className="text-charcoal">Ranking methodology:</strong> Calculated from
              available Google ratings and review counts using{' '}
              <code className="text-charcoal bg-surface rounded px-1.5 py-0.5 font-semibold">
                score = (v × R + m × C) / (v + m)
              </code>{' '}
              where <strong>R</strong> is the original Google rating, <strong>v</strong> is the
              review count, <strong>C = {stats.averageRatingC.toFixed(2)}</strong> (average across{' '}
              {stats.eligibleCount} eligible listings), and <strong>m = {stats.minReviewsM}</strong>
              . Missing ratings are never treated as zero.
            </p>
          </div>
        )}
      </div>

      {error ? (
        <div className="mt-8">
          <ApiErrorState error={error} onRetry={() => reload(true)} isRetrying={isLoading} />
        </div>
      ) : (
        <>
          {!isLoading && rated.length > 0 && (
            <div className="border-border bg-surface mt-8 overflow-x-auto rounded-2xl border shadow-[var(--shadow-card)]">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-border bg-cream-deep/60 text-muted border-b text-xs font-bold uppercase">
                    <th className="px-5 py-3.5">Rank</th>
                    <th className="px-5 py-3.5">Restaurant</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Location</th>
                    <th className="px-5 py-3.5">Google Rating</th>
                    <th className="px-5 py-3.5">Reviews</th>
                    <th className="px-5 py-3.5">Rank Score</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rated.map((restaurant, idx) => {
                    const directionsUrl = getDirectionsUrl(restaurant);
                    return (
                      <tr
                        key={restaurant.placeId}
                        className="border-border/70 hover:bg-cream/50 border-b last:border-b-0"
                      >
                        <td className="text-charcoal px-5 py-3.5 font-bold">#{idx + 1}</td>
                        <td className="px-5 py-3.5">
                          <Link
                            to={`/restaurants/${encodeURIComponent(restaurant.placeId)}`}
                            className="text-charcoal hover:text-accent font-semibold transition-colors"
                          >
                            {restaurant.name}
                          </Link>
                        </td>
                        <td className="text-charcoal-soft px-5 py-3.5">
                          {restaurant.categories[0] ??
                            restaurant.primaryTypeDisplayName ??
                            'Not available'}
                        </td>
                        <td className="text-muted px-5 py-3.5">
                          {getRestaurantLocationLabel(restaurant)}
                        </td>
                        <td className="px-5 py-3.5">
                          <RatingBadge
                            rating={restaurant.rating}
                            reviewCount={restaurant.userRatingCount}
                            showSeparateReviews={false}
                          />
                        </td>
                        <td className="text-charcoal-soft px-5 py-3.5 font-medium">
                          {restaurant.userRatingCount !== null
                            ? restaurant.userRatingCount.toLocaleString('en-IN')
                            : 'Not available'}
                        </td>
                        <td className="text-accent px-5 py-3.5 font-bold">
                          {typeof restaurant.rankingScore === 'number'
                            ? restaurant.rankingScore.toFixed(2)
                            : 'Not available'}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-3">
                            {directionsUrl && (
                              <a
                                href={directionsUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Directions to ${restaurant.name}`}
                                className="text-charcoal-soft hover:text-accent transition-colors"
                              >
                                <Navigation className="h-4 w-4" aria-hidden="true" />
                              </a>
                            )}
                            <Link
                              to={`/restaurants/${encodeURIComponent(restaurant.placeId)}`}
                              className="text-accent hover:text-accent-hover inline-flex items-center gap-1 font-semibold"
                            >
                              <span>View</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }).map((_, index) => <RestaurantCardSkeleton key={index} />)
              : rated.map((restaurant, idx) => (
                  <RestaurantCard
                    key={restaurant.placeId}
                    restaurant={restaurant}
                    rank={idx + 1}
                    showRankScore
                  />
                ))}
          </div>

          {!isLoading && unrated.length > 0 && (
            <section className="border-border mt-14 border-t pt-10">
              <h2 className="text-charcoal text-2xl font-bold">
                Listings without a Google rating yet ({unrated.length})
              </h2>
              <p className="text-charcoal-soft mt-1 text-sm">
                Google Places returned no numeric rating for these listings, so they are excluded
                from ranked order.
              </p>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {unrated.map((restaurant) => (
                  <RestaurantCard key={restaurant.placeId} restaurant={restaurant} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
