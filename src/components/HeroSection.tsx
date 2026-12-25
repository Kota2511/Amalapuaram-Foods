import { Compass, MapPin, Search, UtensilsCrossed, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import type { Restaurant, RestaurantCategory } from '../types/restaurant';
import { RestaurantImage } from './RestaurantImage';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onQuickCategory: (category: RestaurantCategory) => void;
  featuredRestaurant: Restaurant | null;
  supportedCategories: RestaurantCategory[];
  totalCount: number | null;
}

export function HeroSection({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onQuickCategory,
  featuredRestaurant,
  supportedCategories,
  totalCount,
}: HeroSectionProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchSubmit();
  };

  const quickCategories = supportedCategories
    .filter((cat) => cat !== 'All Restaurants')
    .slice(0, 4);

  const featuredPhoto = featuredRestaurant?.photos[0];

  return (
    <section className="relative overflow-hidden pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-130 bg-[radial-gradient(ellipse_70%_55%_at_75%_20%,rgba(232,93,4,0.11),transparent_70%)]"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="lg:col-span-7">
          <div className="border-border bg-surface text-charcoal-soft inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-xs">
            <MapPin className="text-accent h-3.5 w-3.5" aria-hidden="true" />
            <span>Exclusively for Amalapuram, Andhra Pradesh</span>
          </div>

          <h1 className="text-charcoal mt-5 text-4xl leading-[1.08] font-bold sm:text-5xl lg:text-[3.5rem]">
            Find Your Next Favourite Food in{' '}
            <span className="text-accent relative inline-block">Amalapuram</span>
          </h1>

          <p className="text-charcoal-soft mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
            Explore local restaurants, compare customer ratings and discover great places to eat.
          </p>

          <form
            onSubmit={handleSubmit}
            role="search"
            aria-label="Search Amalapuram restaurants"
            className="border-border bg-surface focus-within:border-accent mt-7 flex flex-col gap-2 rounded-2xl border p-2 shadow-[var(--shadow-elevated)] transition-colors sm:flex-row sm:items-center"
          >
            <div className="relative flex flex-1 items-center">
              <Search
                className="text-muted pointer-events-none absolute left-3.5 h-5 w-5"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search restaurant name, cuisine, or area..."
                aria-label="Search by restaurant name, cuisine, or Amalapuram area"
                className="text-charcoal placeholder:text-muted w-full bg-transparent py-3 pr-9 pl-11 text-sm focus:outline-none sm:text-base"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search query"
                  className="text-muted hover:text-charcoal hover:bg-cream-deep absolute right-2 inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="bg-accent hover:bg-accent-hover inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white transition-colors sm:text-base"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search</span>
            </button>
          </form>

          {quickCategories.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-muted mr-1 text-xs font-medium">Available categories:</span>
              {quickCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onQuickCategory(category)}
                  className="border-border bg-surface text-charcoal-soft hover:border-accent hover:text-accent rounded-full border px-3 py-1 text-xs font-semibold transition-colors"
                >
                  {category}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-lg lg:max-w-none">
            <div className="border-border bg-surface overflow-hidden rounded-3xl border p-2.5 shadow-[var(--shadow-elevated)]">
              {featuredRestaurant && featuredPhoto ? (
                <Link
                  to={`/restaurants/${encodeURIComponent(featuredRestaurant.placeId)}`}
                  className="bg-cream-deep group relative block aspect-4/3 overflow-hidden rounded-2xl"
                >
                  <RestaurantImage
                    photo={featuredPhoto}
                    alt={`${featuredRestaurant.name} in Amalapuram`}
                    loading="eager"
                    showAttribution
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-black/10 to-transparent"
                  />
                  <div className="pointer-events-none absolute right-4 bottom-8 left-4 flex items-end justify-between gap-3">
                    <div className="text-white">
                      <p className="text-xs font-semibold tracking-wider text-white/85 uppercase">
                        Featured from Google Places
                      </p>
                      <p className="font-display text-lg leading-snug font-bold sm:text-xl">
                        {featuredRestaurant.name}
                      </p>
                    </div>
                    {totalCount !== null && (
                      <span className="bg-surface/95 text-charcoal shrink-0 rounded-full px-3 py-1 text-xs font-bold shadow-sm backdrop-blur-xs">
                        {totalCount} found
                      </span>
                    )}
                  </div>
                </Link>
              ) : (
                <div className="bg-cream-deep/80 flex aspect-4/3 flex-col items-center justify-center rounded-2xl px-8 text-center">
                  <div className="bg-accent-soft text-accent flex h-16 w-16 items-center justify-center rounded-2xl">
                    <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
                  </div>
                  <p className="font-display text-charcoal mt-5 text-2xl font-bold">
                    Amalapuram, AP
                  </p>
                  <p className="text-charcoal-soft mt-2 max-w-xs text-sm leading-relaxed">
                    Genuine restaurant photos load live from Google Places API (New) once your
                    backend key is connected.
                  </p>
                  <span className="border-border bg-surface text-muted mt-5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
                    <Compass className="text-accent h-3.5 w-3.5" aria-hidden="true" />
                    <span>16.5787° N, 82.0061° E</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
