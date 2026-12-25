import { ArrowUpDown, Leaf, RefreshCw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ApiErrorState } from '../components/ApiErrorState';
import { DataSourceBanner } from '../components/DataSourceBanner';
import { EmptyState } from '../components/EmptyState';
import { RestaurantCard } from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/RestaurantCardSkeleton';
import { RESTAURANT_CATEGORIES } from '../data/categories';
import { useRestaurants } from '../hooks/useRestaurants';
import type { RestaurantCategory, SortOption } from '../types/restaurant';
import {
  filterRestaurants,
  getRestaurantCategoriesWithCounts,
  sortRestaurants,
} from '../utils/restaurantFilters';

function parseCategory(value: string | null): RestaurantCategory {
  const match = RESTAURANT_CATEGORIES.find((cat) => cat.id === value);
  return match ? match.id : 'All Restaurants';
}

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { restaurants, meta, isLoading, error, reload } = useRestaurants();

  const activeCategory = parseCategory(searchParams.get('category'));
  const searchQuery = searchParams.get('q') ?? '';
  const [sortBy, setSortBy] = useState<SortOption>('weighted-desc');
  const [vegOnly, setVegOnly] = useState(false);

  const supportedCategories = useMemo(
    () =>
      getRestaurantCategoriesWithCounts(
        restaurants,
        RESTAURANT_CATEGORIES.map((item) => item.id),
      ),
    [restaurants],
  );

  const hasKnownVegListings = useMemo(
    () =>
      restaurants.some(
        (item) =>
          item.vegetarianStatus === 'vegetarian-only' ||
          item.vegetarianStatus === 'serves-vegetarian',
      ),
    [restaurants],
  );

  const updateParams = (nextCategory: RestaurantCategory, nextQuery: string) => {
    const params = new URLSearchParams();
    if (nextCategory !== 'All Restaurants') params.set('category', nextCategory);
    if (nextQuery.trim()) params.set('q', nextQuery);
    setSearchParams(params, { replace: true });
  };

  const resetAll = () => {
    setVegOnly(false);
    setSortBy('weighted-desc');
    setSearchParams({}, { replace: true });
  };

  const results = useMemo(() => {
    let list = filterRestaurants(restaurants, searchQuery, activeCategory);
    if (vegOnly) {
      list = list.filter(
        (item) =>
          item.vegetarianStatus === 'vegetarian-only' ||
          item.vegetarianStatus === 'serves-vegetarian',
      );
    }
    return sortRestaurants(list, sortBy);
  }, [restaurants, searchQuery, activeCategory, vegOnly, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div>
        <p className="text-accent text-xs font-bold tracking-wider uppercase">
          Amalapuram Directory
        </p>
        <h1 className="text-charcoal mt-1 text-3xl font-bold sm:text-4xl">Explore Restaurants</h1>
        <p className="text-charcoal-soft mt-2 max-w-2xl text-sm sm:text-base">
          Search by restaurant name, cuisine, or Amalapuram area using live Google Places API (New)
          results.
        </p>
      </div>

      <div className="mt-6">
        <DataSourceBanner meta={meta} compact />
      </div>

      {error ? (
        <div className="mt-8">
          <ApiErrorState error={error} onRetry={() => reload(true)} isRetrying={isLoading} />
        </div>
      ) : (
        <>
          <div className="border-border bg-surface mt-6 rounded-2xl border p-4 shadow-[var(--shadow-card)] sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search
                  className="text-muted pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => updateParams(activeCategory, event.target.value)}
                  placeholder="Search restaurant name, cuisine, or Amalapuram address..."
                  aria-label="Search Amalapuram restaurants"
                  className="border-border bg-cream/60 text-charcoal placeholder:text-muted focus:border-accent w-full rounded-xl border py-2.5 pr-9 pl-10 text-sm focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => updateParams(activeCategory, '')}
                    aria-label="Clear search"
                    className="text-muted hover:text-charcoal absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {hasKnownVegListings && (
                  <button
                    type="button"
                    onClick={() => setVegOnly((prev) => !prev)}
                    aria-pressed={vegOnly}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      vegOnly
                        ? 'border-leaf bg-leaf-soft text-leaf'
                        : 'border-border bg-surface text-charcoal-soft hover:border-leaf hover:text-leaf'
                    }`}
                  >
                    <Leaf className="h-4 w-4" aria-hidden="true" />
                    <span>Veg Supported</span>
                  </button>
                )}

                <div className="border-border bg-surface inline-flex items-center gap-2 rounded-xl border px-3 py-2.5">
                  <ArrowUpDown className="text-muted h-4 w-4" aria-hidden="true" />
                  <select
                    aria-label="Sort restaurants"
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as SortOption)}
                    className="text-charcoal bg-transparent text-sm font-semibold focus:outline-none"
                  >
                    <option value="weighted-desc">Bayesian Rank (m = 50)</option>
                    <option value="rating-desc">Highest Google Rating</option>
                    <option value="reviews-desc">Most Reviewed</option>
                    <option value="rating-asc">Lowest Google Rating</option>
                    <option value="name-asc">Name (A–Z)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => reload(true)}
                  disabled={isLoading}
                  aria-label="Refresh live listings"
                  className="border-border bg-surface text-charcoal-soft hover:border-accent hover:text-accent inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {supportedCategories.length > 1 && (
              <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
                {supportedCategories.map(({ category, count }) => {
                  const isActive = activeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => updateParams(category, searchQuery)}
                      aria-pressed={isActive}
                      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-accent bg-accent text-white'
                          : 'border-border bg-cream/60 text-charcoal-soft hover:border-accent hover:text-accent'
                      }`}
                    >
                      {category} ({count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <p className="text-muted mt-6 text-sm font-medium">
            {isLoading
              ? 'Loading live Amalapuram listings...'
              : `${results.length} ${results.length === 1 ? 'restaurant' : 'restaurants'} found`}
          </p>

          <div className="mt-4">
            {isLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <RestaurantCardSkeleton key={index} />
                ))}
              </div>
            ) : results.length === 0 ? (
              <EmptyState query={searchQuery} category={activeCategory} onReset={resetAll} />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {results.map((restaurant) => (
                  <RestaurantCard
                    key={restaurant.placeId}
                    restaurant={restaurant}
                    showRankScore={sortBy === 'weighted-desc'}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
