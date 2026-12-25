import type {
  BayesianStats,
  MapBounds,
  Restaurant,
  RestaurantCategory,
  SortOption,
} from '../types/restaurant';

export const BAYESIAN_MIN_REVIEWS_M = 50;

/**
 * Validates that an API record contains the minimum trustworthy structure
 * before rendering it in the UI.
 */
export function isValidRestaurantRecord(value: unknown): value is Restaurant {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Restaurant>;

  if (typeof item.placeId !== 'string' || item.placeId.trim().length < 5) return false;
  if (typeof item.name !== 'string' || item.name.trim().length === 0) return false;
  if (typeof item.latitude !== 'number' || !Number.isFinite(item.latitude)) return false;
  if (typeof item.longitude !== 'number' || !Number.isFinite(item.longitude)) return false;

  if (
    item.rating !== null &&
    (typeof item.rating !== 'number' ||
      !Number.isFinite(item.rating) ||
      item.rating < 1 ||
      item.rating > 5)
  ) {
    return false;
  }

  if (
    item.userRatingCount !== null &&
    (typeof item.userRatingCount !== 'number' ||
      !Number.isFinite(item.userRatingCount) ||
      item.userRatingCount < 0)
  ) {
    return false;
  }

  return Array.isArray(item.photos) && Array.isArray(item.categories);
}

/** Deduplicates restaurants strictly by Google Place ID, preserving the first valid record. */
export function deduplicateRestaurantsByPlaceId(restaurants: Restaurant[]): Restaurant[] {
  const seen = new Map<string, Restaurant>();
  for (const restaurant of restaurants) {
    if (!seen.has(restaurant.placeId)) {
      seen.set(restaurant.placeId, restaurant);
    }
  }
  return Array.from(seen.values());
}

/**
 * Computes Bayesian weighted ranking without modifying original Google ratings:
 *   score = (v * R + m * C) / (v + m)
 * where R = Google rating, v = review count, C = mean rating of eligible listings, m = 50.
 * Missing ratings or zero-review listings receive rankingScore = null (never treated as 0).
 */
export function computeBayesianRanking(
  restaurants: Restaurant[],
  m = BAYESIAN_MIN_REVIEWS_M,
): { restaurants: Restaurant[]; stats: BayesianStats } {
  const eligible = restaurants.filter(
    (item): item is Restaurant & { rating: number; userRatingCount: number } =>
      item.rating !== null && item.userRatingCount !== null && item.userRatingCount > 0,
  );

  const averageRatingC =
    eligible.length > 0
      ? eligible.reduce((sum, item) => sum + item.rating, 0) / eligible.length
      : 0;

  const ranked = restaurants.map((item) => {
    if (
      item.rating === null ||
      item.userRatingCount === null ||
      item.userRatingCount <= 0 ||
      eligible.length === 0
    ) {
      return { ...item, rankingScore: null };
    }

    const score =
      (item.userRatingCount * item.rating + m * averageRatingC) / (item.userRatingCount + m);
    return { ...item, rankingScore: Number(score.toFixed(4)) };
  });

  return {
    restaurants: ranked,
    stats: {
      averageRatingC: Number(averageRatingC.toFixed(4)),
      minReviewsM: m,
      eligibleCount: eligible.length,
    },
  };
}

export function filterRestaurants(
  restaurants: Restaurant[],
  query: string,
  category: RestaurantCategory,
): Restaurant[] {
  const normalizedQuery = query.trim().toLowerCase();

  return restaurants.filter((restaurant) => {
    const matchesCategory =
      category === 'All Restaurants' || restaurant.categories.includes(category);

    if (!matchesCategory) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const searchableFields = [
      restaurant.name,
      restaurant.formattedAddress ?? '',
      restaurant.shortAddress ?? '',
      restaurant.area ?? '',
      restaurant.primaryTypeDisplayName ?? '',
      ...restaurant.categories,
    ];

    return searchableFields.some((field) => field.toLowerCase().includes(normalizedQuery));
  });
}

/**
 * Sorts restaurants honestly: missing ratings/scores (null) are NEVER treated as zero
 * and always appear after rated restaurants.
 */
export function sortRestaurants(restaurants: Restaurant[], sortBy: SortOption): Restaurant[] {
  const copy = [...restaurants];

  switch (sortBy) {
    case 'weighted-desc':
      return copy.sort((a, b) => {
        const aScore = a.rankingScore ?? null;
        const bScore = b.rankingScore ?? null;
        if (aScore === null && bScore === null) return a.name.localeCompare(b.name);
        if (aScore === null) return 1;
        if (bScore === null) return -1;
        return (
          bScore - aScore ||
          (b.rating ?? -1) - (a.rating ?? -1) ||
          (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0)
        );
      });
    case 'rating-desc':
      return copy.sort((a, b) => {
        if (a.rating === null && b.rating === null) return a.name.localeCompare(b.name);
        if (a.rating === null) return 1;
        if (b.rating === null) return -1;
        return b.rating - a.rating || (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0);
      });
    case 'rating-asc':
      return copy.sort((a, b) => {
        if (a.rating === null && b.rating === null) return a.name.localeCompare(b.name);
        if (a.rating === null) return 1;
        if (b.rating === null) return -1;
        return a.rating - b.rating || (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0);
      });
    case 'reviews-desc':
      return copy.sort((a, b) => {
        if (a.userRatingCount === null && b.userRatingCount === null) {
          return a.name.localeCompare(b.name);
        }
        if (a.userRatingCount === null) return 1;
        if (b.userRatingCount === null) return -1;
        return b.userRatingCount - a.userRatingCount || (b.rating ?? -1) - (a.rating ?? -1);
      });
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return copy;
  }
}

export function getRestaurantCategoriesWithCounts(
  restaurants: Restaurant[],
  allCategories: RestaurantCategory[],
): { category: RestaurantCategory; count: number }[] {
  return allCategories
    .map((category) => ({
      category,
      count:
        category === 'All Restaurants'
          ? restaurants.length
          : restaurants.filter((item) => item.categories.includes(category)).length,
    }))
    .filter(({ category, count }) => category === 'All Restaurants' || count > 0);
}

export function getRestaurantLocationLabel(restaurant: Restaurant): string {
  if (restaurant.area) return `${restaurant.area}, Amalapuram`;
  if (restaurant.shortAddress) return restaurant.shortAddress;
  if (restaurant.formattedAddress) return restaurant.formattedAddress;
  return 'Not available';
}

export function getDirectionsUrl(restaurant: Restaurant): string | null {
  if (restaurant.googleMapsUri) {
    return restaurant.googleMapsUri;
  }
  if (Number.isFinite(restaurant.latitude) && Number.isFinite(restaurant.longitude)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${restaurant.latitude},${restaurant.longitude}`,
    )}`;
  }
  return null;
}

export function formatFetchedTimestamp(isoString: string | null | undefined): string | null {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function projectToMapPercent(
  lat: number,
  lng: number,
  bounds: MapBounds,
): { x: number; y: number } {
  const latSpan = bounds.maxLat - bounds.minLat || 0.05;
  const lngSpan = bounds.maxLng - bounds.minLng || 0.05;

  const rawX = ((lng - bounds.minLng) / lngSpan) * 100;
  const rawY = ((bounds.maxLat - lat) / latSpan) * 100;

  return {
    x: Math.min(92, Math.max(8, rawX)),
    y: Math.min(88, Math.max(12, rawY)),
  };
}
