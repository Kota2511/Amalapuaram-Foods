import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Ensure root .env is loaded even if the server is started directly with `node server/index.mjs`.
const rootEnvPath = resolve(process.cwd(), '.env');
if (
  !process.env.GOOGLE_PLACES_API_KEY &&
  existsSync(rootEnvPath) &&
  typeof process.loadEnvFile === 'function'
) {
  process.loadEnvFile(rootEnvPath);
}

const DEFAULT_PORT = 8787;
const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function getPort() {
  const parsed = Number.parseInt(process.env.PORT ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 65536 ? parsed : DEFAULT_PORT;
}

export function getCacheTtlMs() {
  const parsed = Number.parseInt(process.env.CACHE_TTL_MS ?? '', 10);
  // Enforce a sensible upper bound (30 min) to respect Google Places data freshness policies.
  if (Number.isFinite(parsed) && parsed >= 30_000 && parsed <= 30 * 60 * 1000) {
    return parsed;
  }
  return DEFAULT_CACHE_TTL_MS;
}

/**
 * Returns the backend-only Google Places API (New) key.
 * Never expose or log this value.
 */
export function getPlacesApiKey() {
  const raw = process.env.GOOGLE_PLACES_API_KEY?.trim() ?? '';
  if (!raw || raw.toLowerCase().includes('your_') || raw.toLowerCase().includes('placeholder')) {
    return '';
  }
  return raw;
}

export function hasPlacesApiKey() {
  return getPlacesApiKey().length > 0;
}

export function getAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS?.trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Geographic configuration for Amalapuram, Andhra Pradesh, India.
 *
 * NOTE: Google Places does not ship an authoritative municipal GIS polygon for
 * Amalapuram. We combine multiple targeted queries centered on the town with
 * strict address-component locality validation and a conservative coordinate box
 * to exclude nearby towns.
 */
export const AMALAPURAM_CONFIG = {
  city: 'Amalapuram',
  state: 'Andhra Pradesh',
  country: 'India',
  countryCode: 'IN',
  center: {
    latitude: 16.5787,
    longitude: 82.0061,
  },
  // 4.5 km focused radius to avoid pulling distant towns before strict address checks.
  searchRadiusMeters: 4500,
  // Approximate bounding box covering Amalapuram town core (not an official municipal polygon).
  bounds: {
    minLat: 16.545,
    maxLat: 16.612,
    minLng: 81.97,
    maxLng: 82.045,
  },
  coverageNote:
    'Listings are fetched live from Google Places API (New) using multiple Amalapuram-focused searches, deduplicated by Place ID, and filtered using address components plus an approximate coordinate bounding box. Because an authoritative municipal GIS boundary polygon is not configured, this is not guaranteed to be an exhaustive list of every restaurant within Amalapuram municipal limits.',
  nearbyTypes: ['restaurant', 'cafe', 'bakery', 'fast_food_restaurant', 'meal_takeaway'],
  textSearchQueries: [
    'restaurants in Amalapuram, Andhra Pradesh',
    'biryani restaurants in Amalapuram, Andhra Pradesh',
    'Andhra meals restaurants in Amalapuram, Andhra Pradesh',
    'South Indian tiffin and dosa in Amalapuram, Andhra Pradesh',
    'vegetarian restaurants in Amalapuram, Andhra Pradesh',
    'non vegetarian restaurants in Amalapuram, Andhra Pradesh',
    'Chinese restaurants in Amalapuram, Andhra Pradesh',
    'fast food restaurants in Amalapuram, Andhra Pradesh',
    'cafes and bakeries in Amalapuram, Andhra Pradesh',
  ],
};

// Known neighboring towns / mandals that must never leak in due to search radius spillover.
export const EXCLUDED_NEARBY_TOWNS = [
  'ambajipeta',
  'mummidivaram',
  'kothapeta',
  'ravulapalem',
  'razole',
  'allavaram',
  'uppalaguptam',
  'katrenikona',
  'polavaram',
  'ainavilli',
  'malkipuram',
  'palakollu',
  'rajahmundry',
  'rajamahendravaram',
  'kakinada',
  'tanuku',
  'yanam',
  'mandapeta',
  'ramachandrapuram',
];

export const PLACE_LIST_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.shortFormattedAddress',
  'places.addressComponents',
  'places.location',
  'places.rating',
  'places.userRatingCount',
  'places.photos',
  'places.types',
  'places.primaryType',
  'places.primaryTypeDisplayName',
  'places.regularOpeningHours',
  'places.currentOpeningHours',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.googleMapsUri',
  'places.googleMapsLinks',
  'places.priceLevel',
  'places.businessStatus',
  'places.servesVegetarianFood',
].join(',');

export const PLACE_DETAILS_FIELD_MASK = [
  'id',
  'displayName',
  'formattedAddress',
  'shortFormattedAddress',
  'addressComponents',
  'location',
  'rating',
  'userRatingCount',
  'photos',
  'types',
  'primaryType',
  'primaryTypeDisplayName',
  'regularOpeningHours',
  'currentOpeningHours',
  'nationalPhoneNumber',
  'internationalPhoneNumber',
  'googleMapsUri',
  'googleMapsLinks',
  'priceLevel',
  'businessStatus',
  'servesVegetarianFood',
  'websiteUri',
  'editorialSummary',
].join(',');

export const PLACE_PHOTOS_FIELD_MASK = [
  'id',
  'displayName',
  'addressComponents',
  'location',
  'formattedAddress',
  'googleMapsUri',
  'googleMapsLinks',
  'types',
  'primaryType',
  'businessStatus',
  'photos',
].join(',');
