import type { Restaurant } from '../types/restaurant';

export interface FoodInspirationItem {
  id: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  /** Strictly non-orderable marker */
  isIllustrativeOnly: true;
}

const INSPIRATION_LIBRARY = {
  biryani: {
    id: 'insp-biryani',
    title: 'Biryani Style Inspiration',
    category: 'Biryani',
    description:
      'Fragrant spiced rice inspiration — check the restaurant directly for actual biryani varieties and pricing.',
    imageUrl: '/images/inspiration/biryani.jpg',
    imageAlt: 'Illustrative photograph of spiced biryani in a traditional clay pot',
    isIllustrativeOnly: true as const,
  },
  vegMeals: {
    id: 'insp-veg-meals',
    title: 'Vegetarian Meals & Thali Inspiration',
    category: 'Meals · Vegetarian',
    description:
      'Classic banana-leaf vegetarian meals inspiration common across Konaseema — not a confirmed menu item.',
    imageUrl: '/images/inspiration/veg-meals.jpg',
    imageAlt: 'Illustrative photograph of a traditional Andhra vegetarian banana-leaf thali',
    isIllustrativeOnly: true as const,
  },
  southIndian: {
    id: 'insp-south-indian',
    title: 'South Indian Tiffin & Feast Inspiration',
    category: 'South Indian',
    description:
      'Dosa, chutney, sambar, and regional platter inspiration — verify actual availability with the restaurant.',
    imageUrl: '/images/inspiration/south-indian.jpg',
    imageAlt: 'Illustrative photograph of South Indian dosa, chutneys, sambar, and rice platter',
    isIllustrativeOnly: true as const,
  },
  andhraSpecials: {
    id: 'insp-andhra-specials',
    title: 'Spicy Andhra Specials Inspiration',
    category: 'Andhra · Non-Vegetarian',
    description:
      'Coastal Andhra spice-forward dish inspiration — not confirmed for this specific restaurant.',
    imageUrl: '/images/inspiration/andhra-specials.jpg',
    imageAlt: 'Illustrative photograph of spicy Andhra fry and layered flatbread',
    isIllustrativeOnly: true as const,
  },
  cafeBakery: {
    id: 'insp-cafe-bakery',
    title: 'Coffee, Bakery & Desserts Inspiration',
    category: 'Cafes · Bakery',
    description:
      'Filter coffee, latte, and baked pastry inspiration — check directly for actual cafe items and prices.',
    imageUrl: '/images/inspiration/cafe-bakery.jpg',
    imageAlt: 'Illustrative photograph of filter coffee, latte art, and a golden croissant',
    isIllustrativeOnly: true as const,
  },
} satisfies Record<string, FoodInspirationItem>;

/**
 * Selects relevant, clearly illustrative food inspiration cards based strictly
 * on the restaurant's verified Google Places categories/types/name.
 * Never claims a restaurant serves a specific item or price.
 * Never shows non-vegetarian inspiration for Pure Vegetarian venues.
 */
export function getFoodInspirationForRestaurant(restaurant: Restaurant): FoodInspirationItem[] {
  const isPureVeg = restaurant.vegetarianStatus === 'vegetarian-only';
  const categories = new Set(restaurant.categories);
  const types = new Set(restaurant.types.map((t) => t.toLowerCase()));
  const text = `${restaurant.name} ${restaurant.primaryTypeDisplayName ?? ''}`.toLowerCase();

  const picked = new Map<string, FoodInspirationItem>();
  const add = (item: FoodInspirationItem) => {
    if (isPureVeg && item.id === INSPIRATION_LIBRARY.andhraSpecials.id) return;
    if (isPureVeg && item.id === INSPIRATION_LIBRARY.biryani.id) return;
    picked.set(item.id, item);
  };

  if (categories.has('Biryani') || /\bbiryani\b|\bbiriyani\b/.test(text)) {
    add(INSPIRATION_LIBRARY.biryani);
    add(INSPIRATION_LIBRARY.andhraSpecials);
    add(INSPIRATION_LIBRARY.southIndian);
  }

  if (
    categories.has('South Indian') ||
    types.has('south_indian_restaurant') ||
    types.has('breakfast_restaurant') ||
    /\btiffin\b|\bdosa\b|\bidli\b/.test(text)
  ) {
    add(INSPIRATION_LIBRARY.southIndian);
    add(INSPIRATION_LIBRARY.vegMeals);
  }

  if (
    categories.has('Vegetarian') ||
    types.has('vegetarian_restaurant') ||
    types.has('vegan_restaurant') ||
    isPureVeg
  ) {
    add(INSPIRATION_LIBRARY.vegMeals);
    add(INSPIRATION_LIBRARY.southIndian);
  }

  if (
    categories.has('Cafes') ||
    types.has('cafe') ||
    types.has('coffee_shop') ||
    types.has('bakery') ||
    types.has('ice_cream_shop') ||
    types.has('dessert_shop') ||
    types.has('cake_shop') ||
    types.has('confectionery') ||
    /\bcafe\b|\bcoffee\b|\bbakery\b|\bbakers\b|\bcake\b|\blassi\b/.test(text)
  ) {
    add(INSPIRATION_LIBRARY.cafeBakery);
  }

  if (
    categories.has('Andhra') ||
    types.has('indian_restaurant') ||
    types.has('north_indian_restaurant') ||
    types.has('family_restaurant') ||
    types.has('food_court')
  ) {
    add(INSPIRATION_LIBRARY.southIndian);
    add(INSPIRATION_LIBRARY.vegMeals);
    if (!isPureVeg) {
      add(INSPIRATION_LIBRARY.andhraSpecials);
      add(INSPIRATION_LIBRARY.biryani);
    }
  }

  if (
    categories.has('Non-Vegetarian') ||
    categories.has('Fast Food') ||
    categories.has('Chinese') ||
    types.has('fast_food_restaurant') ||
    types.has('pizza_restaurant') ||
    types.has('seafood_restaurant')
  ) {
    if (!isPureVeg) {
      add(INSPIRATION_LIBRARY.andhraSpecials);
      add(INSPIRATION_LIBRARY.biryani);
    }
    add(INSPIRATION_LIBRARY.southIndian);
  }

  // Honest regional fallback so every restaurant detail page has a useful discovery section.
  if (picked.size < 3) {
    add(INSPIRATION_LIBRARY.southIndian);
    add(INSPIRATION_LIBRARY.vegMeals);
    if (isPureVeg) {
      add(INSPIRATION_LIBRARY.cafeBakery);
    } else {
      add(INSPIRATION_LIBRARY.biryani);
      add(INSPIRATION_LIBRARY.andhraSpecials);
    }
  }

  return Array.from(picked.values()).slice(0, 4);
}
