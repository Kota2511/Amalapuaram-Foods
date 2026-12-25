import { MessageCircle, Minus, Plus, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useCart } from '../hooks/useCart';
import { getFoodInspirationForRestaurant } from '../data/foodInspiration';
import { FoodImage } from './FoodImage';
import type { Restaurant } from '../types/restaurant';
import type { MenuCategory, MenuItem, RestaurantOrderingConfig } from '../types/ordering';
import { formatInr } from '../utils/whatsapp';

interface MenuSectionProps {
  placeId: string;
  restaurantName: string;
  ordering: RestaurantOrderingConfig | undefined;
  restaurant: Restaurant;
  isLoading: boolean;
}

const ORDERED_CATEGORIES: MenuCategory[] = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Biryani',
  'Meals',
  'Starters',
  'Snacks',
  'Beverages',
  'Desserts',
];

const MENU_FALLBACK_IMAGES: Record<MenuCategory, string> = {
  Breakfast: '/images/inspiration/south-indian.jpg',
  Lunch: '/images/inspiration/veg-meals.jpg',
  Dinner: '/images/inspiration/veg-meals.jpg',
  Biryani: '/images/inspiration/biryani.jpg',
  Meals: '/images/inspiration/veg-meals.jpg',
  Starters: '/images/inspiration/andhra-specials.jpg',
  Snacks: '/images/inspiration/south-indian.jpg',
  Beverages: '/images/inspiration/cafe-bakery.jpg',
  Desserts: '/images/inspiration/cafe-bakery.jpg',
};

function DietaryBadge({ dietary }: { dietary: MenuItem['dietary'] }) {
  if (dietary === 'veg') {
    return (
      <span className="bg-leaf-soft text-leaf border-leaf/25 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold">
        <span className="bg-leaf h-1.5 w-1.5 rounded-full" aria-hidden="true" />
        Veg
      </span>
    );
  }

  if (dietary === 'non-veg') {
    return (
      <span className="bg-spice-soft text-spice border-spice/25 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold">
        <span className="bg-spice h-1.5 w-1.5 rounded-full" aria-hidden="true" />
        Non-Veg
      </span>
    );
  }

  return (
    <span className="bg-cream-deep text-muted border-border inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold">
      Dietary: Unknown
    </span>
  );
}

export function MenuSection({
  placeId,
  restaurantName,
  ordering,
  restaurant,
  isLoading,
}: MenuSectionProps) {
  const {
    addItem,
    decrementItem,
    incrementItem,
    getItemQuantity,
    openDrawer,
    restaurant: cartRestaurant,
    totalQuantity,
  } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');

  const menu = useMemo(() => ordering?.menu ?? [], [ordering?.menu]);
  const inspirationItems = useMemo(() => getFoodInspirationForRestaurant(restaurant), [restaurant]);

  const whatsappEnabled = Boolean(ordering?.whatsappEnabled);
  const isCurrentRestaurantCart = cartRestaurant?.placeId === placeId && totalQuantity > 0;

  const availableCategories = useMemo(() => {
    const present = new Set(menu.map((item) => item.category));
    return ORDERED_CATEGORIES.filter((category) => present.has(category));
  }, [menu]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return menu;
    return menu.filter((item) => item.category === selectedCategory);
  }, [menu, selectedCategory]);

  return (
    <section
      id="menu"
      aria-labelledby="menu-heading"
      className="border-border mt-12 scroll-mt-24 border-t pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-accent text-xs font-bold tracking-wider uppercase">
            Menu &amp; Ordering
          </p>
          <h2 id="menu-heading" className="text-charcoal mt-1 text-2xl font-bold sm:text-3xl">
            Food Menu
          </h2>

          {ordering?.menuLastUpdated && (
            <p className="text-muted mt-1 text-xs">Last updated: {ordering.menuLastUpdated}</p>
          )}
        </div>

        {isCurrentRestaurantCart ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openDrawer}
              className="border-border bg-surface text-charcoal hover:border-accent hover:text-accent inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>View Cart ({totalQuantity})</span>
            </button>

            <Link
              to="/checkout"
              className="bg-accent hover:bg-accent-hover inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-white transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Order on WhatsApp</span>
            </Link>
          </div>
        ) : (
          <button
            type="button"
            disabled={!whatsappEnabled || menu.length === 0}
            onClick={() => {
              if (whatsappEnabled && menu.length > 0) {
                document.getElementById('menu-items-grid')?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="bg-accent hover:bg-accent-hover inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Order on WhatsApp</span>
          </button>
        )}
      </div>

      {!whatsappEnabled && (
        <div
          role="note"
          className="border-border bg-surface text-charcoal-soft mt-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm"
        >
          <MessageCircle className="text-muted mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong className="text-charcoal">
              WhatsApp ordering is not available for this restaurant yet.
            </strong>{' '}
            We only enable ordering once the restaurant confirms an authorized WhatsApp number.
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="border-border bg-surface h-64 animate-pulse rounded-2xl border"
            />
          ))}
        </div>
      ) : menu.length === 0 ? (
        <div className="border-border bg-surface mt-6 flex flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-10 text-center">
          <div className="bg-accent-soft text-accent flex h-14 w-14 items-center justify-center rounded-2xl">
            <UtensilsCrossed className="h-7 w-7" aria-hidden="true" />
          </div>

          <h3 className="text-charcoal mt-4 text-xl font-bold">Verified menu coming soon</h3>

          <p className="text-charcoal-soft mt-2 max-w-md text-sm leading-relaxed">
            A verified menu with confirmed prices has not been provided by{' '}
            <strong className="text-charcoal">{restaurantName}</strong> yet. We never invent menu
            items, prices, or availability.
          </p>
        </div>
      ) : (
        <>
          {availableCategories.length > 1 && (
            <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                aria-pressed={selectedCategory === 'All'}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === 'All'
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-surface text-charcoal-soft hover:border-accent hover:text-accent'
                }`}
              >
                All ({menu.length})
              </button>

              {availableCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  aria-pressed={selectedCategory === category}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                    selectedCategory === category
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-surface text-charcoal-soft hover:border-accent hover:text-accent'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          )}

          <div id="menu-items-grid" className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const qtyInCart = getItemQuantity(placeId, item.id);
              const canOrder = whatsappEnabled && item.available;

              return (
                <article
                  key={item.id}
                  className="border-border bg-surface flex flex-col overflow-hidden rounded-2xl border shadow-[var(--shadow-card)]"
                >
                  <FoodImage
                    src={item.imageUrl}
                    alt={
                      item.imageType === 'verified'
                        ? `Photo of ${item.name}`
                        : `Illustrative food image; not a verified photo of ${item.name}.`
                    }
                    fallbackSrc={MENU_FALLBACK_IMAGES[item.category]}
                    fallbackAlt={`Illustrative food image; not a photo of ${item.name}.`}
                    illustrative={item.imageType !== 'verified'}
                  />

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <DietaryBadge dietary={item.dietary} />
                      <span className="bg-cream text-muted rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                        {item.category}
                      </span>
                    </div>

                    <h3 className="text-charcoal mt-3 text-lg font-bold leading-snug">
                      {item.name}
                    </h3>

                    {item.description && (
                      <p className="text-charcoal-soft mt-1.5 text-sm leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                      <div>
                        <p className="text-charcoal text-lg font-bold">
                          {formatInr(item.priceInr)}
                        </p>

                        {!item.available && (
                          <p className="text-spice text-[11px] font-semibold">Unavailable</p>
                        )}
                      </div>

                      {qtyInCart > 0 ? (
                        <div className="border-accent bg-accent-soft inline-flex items-center rounded-xl border">
                          <button
                            type="button"
                            onClick={() => decrementItem(item.id)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="text-accent hover:bg-accent/15 flex h-9 w-9 items-center justify-center rounded-l-xl"
                          >
                            <Minus className="h-4 w-4" />
                          </button>

                          <span className="text-charcoal min-w-8 text-center text-sm font-bold">
                            {qtyInCart}
                          </span>

                          <button
                            type="button"
                            onClick={() => incrementItem(item.id)}
                            disabled={!canOrder || qtyInCart >= 50}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="text-accent hover:bg-accent/15 flex h-9 w-9 items-center justify-center rounded-r-xl disabled:opacity-40"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canOrder}
                          onClick={() => addItem({ placeId, name: restaurantName }, item, 1)}
                          className="bg-accent hover:bg-accent-hover inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Illustrative food inspiration: never orderable and no invented prices */}
      {inspirationItems.length > 0 && (
        <div className="mt-12">
          <div className="mb-5">
            <p className="text-accent text-xs font-bold tracking-wider uppercase">
              Food Inspiration
            </p>
            <h3 className="text-charcoal mt-1 text-2xl font-bold">Explore Popular Food</h3>
            <p className="text-charcoal-soft mt-2 text-sm">
              Sample food images for inspiration. These are not confirmed dishes or menu items from
              this restaurant.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {inspirationItems.map((item) => (
              <article
                key={item.id}
                className="border-border bg-surface overflow-hidden rounded-2xl border shadow-[var(--shadow-card)]"
              >
                <FoodImage
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  fallbackSrc={
                    item.imageUrl === '/images/inspiration/veg-meals.jpg'
                      ? '/images/inspiration/south-indian.jpg'
                      : '/images/inspiration/veg-meals.jpg'
                  }
                  fallbackAlt="Illustrative food image; the original inspiration photo is unavailable."
                  illustrative
                />

                <div className="p-4">
                  <span className="text-accent text-xs font-bold">{item.category}</span>
                  <h4 className="text-charcoal mt-1 text-base font-bold">{item.title}</h4>
                  <p className="text-charcoal-soft mt-1 text-sm leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
