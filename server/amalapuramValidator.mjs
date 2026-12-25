import { AMALAPURAM_CONFIG, EXCLUDED_NEARBY_TOWNS } from './config.mjs';

const FOOD_TYPES = new Set([
  'restaurant',
  'cafe',
  'bakery',
  'fast_food_restaurant',
  'food_court',
  'family_restaurant',
  'buffet_restaurant',
  'soup_restaurant',
  'meal_takeaway',
  'meal_delivery',
  'food',
  'coffee_shop',
  'tea_house',
  'dessert_shop',
  'ice_cream_shop',
  'cake_shop',
  'confectionery',
  'pizza_restaurant',
  'hamburger_restaurant',
  'sandwich_shop',
  'chinese_restaurant',
  'indian_restaurant',
  'south_indian_restaurant',
  'north_indian_restaurant',
  'western_restaurant',
  'vegetarian_restaurant',
  'vegan_restaurant',
  'seafood_restaurant',
  'barbecue_restaurant',
  'diner',
  'bistro',
  'breakfast_restaurant',
  'brunch_restaurant',
]);

// Hotel/lodging-only and bar/alcohol-oriented primary types must not appear as restaurants.
const EXCLUDED_PRIMARY_TYPES = new Set([
  'hotel',
  'lodging',
  'motel',
  'guest_house',
  'resort_hotel',
  'bed_and_breakfast',
  'hostel',
  'extended_stay_hotel',
  'campground',
  'rv_park',
  'inn',
  'bar',
  'night_club',
  'liquor_store',
  'pub',
  'wine_store',
  'cocktail_bar',
  'beer_hall',
  'winery',
  'brewery',
]);

const ALCOHOL_NAME_PATTERN =
  /\b(wine\s*shop|liquor|wines|beer\s*parlou?r|bar\s*&\s*restaurant|restaurant\s*&\s*bar|bar\s+and\s+restaurant|restaurant\s+and\s+bar)\b/i;

const GENERIC_AREA_LABELS = new Set(['amalapuram', 'centre', 'center', 'main', 'town']);

function normalize(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function getAddressComponent(components, type) {
  if (!Array.isArray(components)) return null;
  return (
    components.find(
      (component) => Array.isArray(component.types) && component.types.includes(type),
    ) ?? null
  );
}

function isWithinAmalapuramBounds(location) {
  if (
    !location ||
    typeof location.latitude !== 'number' ||
    typeof location.longitude !== 'number'
  ) {
    return false;
  }

  const { minLat, maxLat, minLng, maxLng } = AMALAPURAM_CONFIG.bounds;
  return (
    location.latitude >= minLat &&
    location.latitude <= maxLat &&
    location.longitude >= minLng &&
    location.longitude <= maxLng
  );
}

export function isExcludedNonDiningVenue(place) {
  const primaryType = normalize(place?.primaryType);
  if (primaryType && EXCLUDED_PRIMARY_TYPES.has(primaryType)) {
    return true;
  }

  const types = Array.isArray(place?.types) ? place.types.map(normalize) : [];
  if (types.includes('liquor_store') || types.includes('night_club')) {
    return true;
  }

  const name = typeof place?.displayName?.text === 'string' ? place.displayName.text : '';
  if (ALCOHOL_NAME_PATTERN.test(name)) {
    return true;
  }

  return false;
}

export function isFoodEstablishment(place) {
  if (isExcludedNonDiningVenue(place)) {
    return false;
  }

  const types = Array.isArray(place.types) ? place.types : [];
  if (place.primaryType && FOOD_TYPES.has(place.primaryType)) {
    return true;
  }
  return types.some((type) => FOOD_TYPES.has(type));
}

/**
 * Validates geography only (Amalapuram, Andhra Pradesh, India).
 * Rejects neighboring towns even if they fall inside the search radius.
 */
export function isWithinAmalapuramArea(place) {
  if (!place || typeof place.id !== 'string' || !place.id) {
    return false;
  }

  if (place.businessStatus === 'CLOSED_PERMANENTLY') {
    return false;
  }

  if (!isWithinAmalapuramBounds(place.location)) {
    return false;
  }

  const components = Array.isArray(place.addressComponents) ? place.addressComponents : [];
  const locality = getAddressComponent(components, 'locality');
  const adminArea3 = getAddressComponent(components, 'administrative_area_level_3');
  const adminArea1 = getAddressComponent(components, 'administrative_area_level_1');
  const country = getAddressComponent(components, 'country');
  const formatted = normalize(place.formattedAddress);

  if (country) {
    const shortCountry = normalize(country.shortText);
    const longCountry = normalize(country.longText);
    if (shortCountry && shortCountry !== 'in' && longCountry !== 'india') {
      return false;
    }
  }

  if (adminArea1) {
    const longState = normalize(adminArea1.longText);
    const shortState = normalize(adminArea1.shortText);
    if (longState && !longState.includes('andhra pradesh') && shortState !== 'ap') {
      return false;
    }
  }

  const localityText = normalize(locality?.longText ?? locality?.shortText);
  const subDistrictText = normalize(adminArea3?.longText ?? adminArea3?.shortText);

  if (localityText) {
    return localityText === 'amalapuram';
  }

  const hasAmalapuramMention =
    subDistrictText === 'amalapuram' || /\bamalapuram\b/i.test(formatted);

  if (!hasAmalapuramMention) {
    return false;
  }

  const mentionsNeighborTown = EXCLUDED_NEARBY_TOWNS.some((town) =>
    new RegExp(`\\b${town}\\b\\s*,\\s*andhra\\s+pradesh`, 'i').test(formatted),
  );

  return !mentionsNeighborTown;
}

/**
 * Strictly validates that a Google Places result is a genuine food-serving venue
 * inside Amalapuram, Andhra Pradesh, India (excluding hotel-only and bar-only venues).
 */
export function isVerifiedAmalapuramPlace(place) {
  return isWithinAmalapuramArea(place) && isFoodEstablishment(place);
}

export function extractAreaLabel(place) {
  const components = Array.isArray(place.addressComponents) ? place.addressComponents : [];
  const preferredTypes = [
    'sublocality_level_2',
    'sublocality_level_1',
    'sublocality',
    'neighborhood',
    'route',
  ];

  for (const type of preferredTypes) {
    const match = getAddressComponent(components, type);
    const text = match?.longText ?? match?.shortText;
    if (text && !GENERIC_AREA_LABELS.has(normalize(text))) {
      return text;
    }
  }

  return null;
}
