import {
  Coffee,
  Flame,
  Leaf,
  Sandwich,
  Soup,
  Sparkles,
  Store,
  Utensils,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { RESTAURANT_CATEGORIES } from '../data/categories';
import type { Restaurant, RestaurantCategory } from '../types/restaurant';
import { getRestaurantCategoriesWithCounts } from '../utils/restaurantFilters';

interface CategorySectionProps {
  activeCategory: RestaurantCategory;
  onSelectCategory: (category: RestaurantCategory) => void;
  restaurants: Restaurant[];
  heading?: string;
}

const CATEGORY_ICONS: Record<RestaurantCategory, LucideIcon> = {
  'All Restaurants': Store,
  Biryani: Flame,
  Andhra: Sparkles,
  'South Indian': Utensils,
  Vegetarian: Leaf,
  'Non-Vegetarian': UtensilsCrossed,
  Chinese: Soup,
  'Fast Food': Sandwich,
  Cafes: Coffee,
};

export function CategorySection({
  activeCategory,
  onSelectCategory,
  restaurants,
  heading = 'Explore by Category',
}: CategorySectionProps) {
  const supported = getRestaurantCategoriesWithCounts(
    restaurants,
    RESTAURANT_CATEGORIES.map((item) => item.id),
  );

  // Only render category filter cards when actual Google Places records support them.
  if (restaurants.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="categories-heading" className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-accent text-xs font-bold tracking-wider uppercase">
              Browse Cuisines
            </p>
            <h2
              id="categories-heading"
              className="text-charcoal mt-1 text-2xl font-bold sm:text-3xl"
            >
              {heading}
            </h2>
            <p className="text-muted mt-1 text-xs sm:text-sm">
              Categories shown are derived strictly from live Google Places data.
            </p>
          </div>
          {activeCategory !== 'All Restaurants' && (
            <button
              type="button"
              onClick={() => onSelectCategory('All Restaurants')}
              className="text-accent hover:text-accent-hover text-sm font-semibold underline underline-offset-4 transition-colors"
            >
              Show all restaurants
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9">
          {supported.map(({ category, count }) => {
            const Icon = CATEGORY_ICONS[category];
            const isActive = activeCategory === category;

            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                aria-pressed={isActive}
                className={`group flex flex-col items-center justify-center gap-2 rounded-2xl border px-3 py-4 text-center transition-all ${
                  isActive
                    ? 'border-accent bg-accent text-white shadow-md'
                    : 'border-border bg-surface text-charcoal hover:border-accent-border hover:bg-accent-soft/60 shadow-[var(--shadow-card)]'
                }`}
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-cream-deep text-accent group-hover:bg-accent-soft'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs leading-tight font-bold sm:text-[13px]">{category}</span>
                <span
                  className={`text-[11px] font-medium ${isActive ? 'text-white/85' : 'text-muted'}`}
                >
                  {count} {count === 1 ? 'place' : 'places'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
