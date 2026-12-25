import type { RestaurantOrderingConfig, RestaurantOrderingSummary } from './ordering';

export type RestaurantCategory =
  | 'All Restaurants'
  | 'Biryani'
  | 'Andhra'
  | 'South Indian'
  | 'Vegetarian'
  | 'Non-Vegetarian'
  | 'Chinese'
  | 'Fast Food'
  | 'Cafes';

export type RestaurantTag = Exclude<RestaurantCategory, 'All Restaurants'>;

export type SortOption =
  'weighted-desc' | 'rating-desc' | 'rating-asc' | 'reviews-desc' | 'name-asc';

export type VegetarianStatus = 'vegetarian-only' | 'serves-vegetarian' | 'unknown';

export interface PhotoAuthorAttribution {
  displayName: string;
  uri: string | null;
  photoUri: string | null;
}

export interface PlacePhoto {
  photoId: string;
  resourceName: string;
  proxyUrl: string;
  widthPx: number | null;
  heightPx: number | null;
  authorAttributions: PhotoAuthorAttribution[];
}

export interface OpeningHoursInfo {
  openNow: boolean | null;
  weekdayDescriptions: string[];
}

export interface GoogleMapsLinks {
  placeUri: string | null;
  photosUri: string | null;
  reviewsUri: string | null;
  directionsUri: string | null;
}

export interface Restaurant {
  placeId: string;
  name: string;
  formattedAddress: string | null;
  shortAddress: string | null;
  area: string | null;
  latitude: number;
  longitude: number;
  rating: number | null;
  userRatingCount: number | null;
  /** Bayesian weighted score calculated from Google rating and review count (m = 50). Never replaces rating. */
  rankingScore?: number | null;
  primaryTypeDisplayName: string | null;
  types: string[];
  categories: RestaurantTag[];
  vegetarianStatus: VegetarianStatus;
  photos: PlacePhoto[];
  openingHours: OpeningHoursInfo | null;
  phoneNumber: string | null;
  googleMapsUri: string | null;
  googleMapsLinks?: GoogleMapsLinks | null;
  priceLevel: string | null;
  businessStatus: string | null;
  dataSource: 'google-places-new';
  websiteUri?: string | null;
  editorialSummary?: string | null;
  ordering?: RestaurantOrderingSummary | RestaurantOrderingConfig;
}

export interface MapBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export interface BayesianStats {
  averageRatingC: number;
  minReviewsM: number;
  eligibleCount: number;
}

export interface RestaurantsMeta {
  totalCount: number;
  allAmalapuramCount: number;
  fetchedAt: string;
  dataSource: 'google-places-new';
  cached: boolean;
  boundaryType: string;
  bounds: MapBounds;
  center: { latitude: number; longitude: number };
  coverageNote: string;
  queriesRun: number;
  successfulQueries: number;
  partialFailures: number;
  rejectedOutOfAreaCount: number;
  filteredOutNonDiningCount?: number;
  bayesianStats?: BayesianStats;
}

export interface RestaurantsApiResponse {
  restaurants: Restaurant[];
  meta: RestaurantsMeta;
}

export interface RestaurantDetailApiResponse {
  restaurant: Restaurant;
  meta: {
    fetchedAt: string;
    dataSource: 'google-places-new';
    cached: boolean;
  };
}

export interface ApiErrorInfo {
  code: string;
  message: string;
  status: number;
}
