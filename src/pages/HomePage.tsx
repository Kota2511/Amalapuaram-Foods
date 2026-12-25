import { ArrowRight, ArrowUpDown, RefreshCw, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ApiErrorState } from '../components/ApiErrorState';
import { CategorySection } from '../components/CategorySection';
import { DataSourceBanner } from '../components/DataSourceBanner';
import { EmptyState } from '../components/EmptyState';
import { HeroSection } from '../components/HeroSection';
import { MapSection } from '../components/MapSection';
import { RestaurantCard } from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/RestaurantCardSkeleton';
import { WhyChooseUs } from '../components/WhyChooseUs';
import { RESTAURANT_CATEGORIES } from '../data/categories';
import { useRestaurants } from '../hooks/useRestaurants';
import type { RestaurantCategory, SortOption } from '../types/restaurant';
import {
  filterRestaurants,
  getRestaurantCategoriesWithCounts,
  sortRestaurants,
} from '../utils/restaurantFilters';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'weighted-desc', label: 'Bayesian Rank (m = 50)' },
  { value: 'rating-desc', label: 'Highest Google Rating' },
  { value: 'reviews-desc', label: 'Most Reviewed' },
  { value: 'rating-asc', label: 'Lowest Google Rating' },
  { value: 'name-asc', label: 'Name (A–Z)' },
];

export function HomePage() {
  const { restaurants, meta, isLoading, error, reload } = useRestaurants();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<RestaurantCategory>('All Restaurants');
  const [sortBy, setSortBy] = useState<SortOption>('weighted-desc');

  const scrollToCatalog = () => {
    const el = document.getElementById('popular-restaurants');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleQuickCategory = (category: RestaurantCategory) => {
    setActiveCategory(category);
    scrollToCatalog();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setActiveCategory('All Restaurants');
    setSortBy('weighted-desc');
  };

  const supportedCategories = useMemo(
    () =>
      getRestaurantCategoriesWithCounts(
        restaurants,
        RESTAURANT_CATEGORIES.map((item) => item.id),
      ).map((item) => item.category),
    [restaurants],
  );

  // Rank Top Rated using Bayesian weighted score (m = 50), excluding unrated places.
  const topRatedRestaurants = useMemo(() => {
    const eligible = restaurants.filter(
      (item) => typeof item.rankingScore === 'number' && Number.isFinite(item.rankingScore),
    );
    return sortRestaurants(eligible, 'weighted-desc').slice(0, 4);
  }, [restaurants]);

  const featuredRestaurant = useMemo(() => {
    const ratedWithPhoto = topRatedRestaurants.find((item) => item.photos.length > 0);
    if (ratedWithPhoto) return ratedWithPhoto;
    return restaurants.find((item) => item.photos.length > 0) ?? null;
  }, [topRatedRestaurants, restaurants]);

  const filteredRestaurants = useMemo(() => {
    const filtered = filterRestaurants(restaurants, searchQuery, activeCategory);
    return sortRestaurants(filtered, sortBy);
  }, [restaurants, searchQuery, activeCategory, sortBy]);

  const hasActiveFilters = searchQuery.trim() !== '' || activeCategory !== 'All Restaurants';

  return (
    <div>
      <HeroSection
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={scrollToCatalog}
        onQuickCategory={handleQuickCategory}
        featuredRestaurant={featuredRestaurant}
        supportedCategories={supportedCategories}
        totalCount={meta ? meta.allAmalapuramCount : null}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <DataSourceBanner meta={meta} />
      </div>

      {error && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <ApiErrorState error={error} onRetry={() => reload(true)} isRetrying={isLoading} />
        </section>
      )}

      {!error && (
        <>
          <CategorySection
            activeCategory={activeCategory}
            onSelectCategory={handleQuickCategory}
            restaurants={restaurants}
          />

          {/* Top Rated Restaurants */}
          <section id="top-rated" aria-labelledby="top-rated-heading" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-accent inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
                    <Star className="fill-accent h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bayesian Weighted Ranking</span>
                  </p>
                  <h2
                    id="top-rated-heading"
                    className="text-charcoal mt-1 text-3xl font-bold sm:text-4xl"
                  >
                    Top Rated Restaurants
                  </h2>
                  <p className="text-charcoal-soft mt-2 text-sm sm:text-base">
                    Ranked from live Google ratings &amp; review counts using{' '}
                    <span className="font-mono text-xs">(v×R + m×C)/(v + m)</span> with{' '}
                    <strong>m = 50</strong>
                    {meta?.bayesianStats
                      ? ` and C = ${meta.bayesianStats.averageRatingC.toFixed(2)}`
                      : ''}
                    . Original Google ratings are shown unchanged.
                  </p>
                </div>

                <Link
                  to="/top-rated"
                  className="text-accent hover:text-accent-hover inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
                >
                  <span>View full ranking table</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <RestaurantCardSkeleton key={index} />
                  ))
                ) : topRatedRestaurants.length === 0 ? (
                  <p className="text-muted col-span-full text-sm">
                    No rated Amalapuram restaurants were returned by Google Places yet.
                  </p>
                ) : (
                  topRatedRestaurants.map((restaurant, index) => (
                    <RestaurantCard
                      key={restaurant.placeId}
                      restaurant={restaurant}
                      rank={index + 1}
                      showRankScore
                    />
                  ))
                )}
              </div>
            </div>
          </section>

          {/* Popular / Filterable Directory */}
          <section
            id="popular-restaurants"
            aria-labelledby="popular-restaurants-heading"
            className="border-border/80 scroll-mt-20 border-t py-12 sm:py-16"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-accent text-xs font-bold tracking-wider uppercase">
                    Live Directory
                  </p>
                  <h2
                    id="popular-restaurants-heading"
                    className="text-charcoal mt-1 text-3xl font-bold sm:text-4xl"
                  >
                    Popular Restaurants
                  </h2>
                  <p className="text-charcoal-soft mt-2 text-sm sm:text-base">
                    {isLoading
                      ? 'Fetching live Amalapuram listings from Google Places API (New)...'
                      : `Showing ${filteredRestaurants.length} of ${restaurants.length} Amalapuram dining listings${
                          activeCategory !== 'All Restaurants' ? ` in ${activeCategory}` : ''
                        }${searchQuery.trim() ? ` for “${searchQuery.trim()}”` : ''}.`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="border-border bg-surface inline-flex items-center gap-2 rounded-xl border px-3 py-2 shadow-xs">
                    <ArrowUpDown className="text-muted h-4 w-4 shrink-0" aria-hidden="true" />
                    <label htmlFor="home-sort-select" className="text-muted text-xs font-semibold">
                      Sort:
                    </label>
                    <select
                      id="home-sort-select"
                      value={sortBy}
                      onChange={(event) => setSortBy(event.target.value as SortOption)}
                      className="text-charcoal bg-transparent text-sm font-semibold focus:outline-none"
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => reload(true)}
                    disabled={isLoading}
                    className="border-border bg-surface text-charcoal-soft hover:border-accent hover:text-accent inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold shadow-xs transition-colors disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh</span>
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="text-accent hover:text-accent-hover text-sm font-semibold underline underline-offset-4"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-8">
                {isLoading ? (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, index) => (
                      <RestaurantCardSkeleton key={index} />
                    ))}
                  </div>
                ) : filteredRestaurants.length === 0 ? (
                  <EmptyState
                    query={searchQuery.trim()}
                    category={activeCategory}
                    onReset={handleClearFilters}
                  />
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {filteredRestaurants.map((restaurant) => (
                      <RestaurantCard
                        key={restaurant.placeId}
                        restaurant={restaurant}
                        showRankScore={sortBy === 'weighted-desc'}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      <WhyChooseUs />

      {!isLoading && !error && restaurants.length > 0 && (
        <MapSection restaurants={restaurants} bounds={meta?.bounds} />
      )}
    </div>
  );
}
