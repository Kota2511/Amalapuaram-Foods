import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import {
  extractAreaLabel,
  isFoodEstablishment,
  isVerifiedAmalapuramPlace,
  isWithinAmalapuramArea,
} from './amalapuramValidator.mjs';
import { TtlCache } from './cache.mjs';
import { deriveSupportedCategories, deriveVegetarianStatus } from './categoryMapper.mjs';
import {
  AMALAPURAM_CONFIG,
  getAllowedOrigins,
  getCacheTtlMs,
  getPort,
  hasPlacesApiKey,
} from './config.mjs';
import {
  getRestaurantOrderingConfig,
  getRestaurantOrderingSummary,
  prepareWhatsAppOrder,
} from './orderingConfig.mjs';
import {
  PlacesApiError,
  fetchPlacePhotoMedia,
  getPlaceDetailsById,
  getPlacePhotosById,
  searchNearbyPlaces,
  searchTextPlaces,
} from './placesClient.mjs';

const PLACE_ID_REGEX = /^[A-Za-z0-9_-]{8,255}$/;
const PHOTO_ID_REGEX = /^[A-Za-z0-9._-]{8,1024}$/;
const BAYESIAN_MIN_REVIEWS_M = 50;

const DIST_DIR = resolve(process.cwd(), 'dist');
const cache = new TtlCache(120);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function mapPriceLevel(priceLevel) {
  switch (priceLevel) {
    case 'PRICE_LEVEL_FREE':
      return 'Free';
    case 'PRICE_LEVEL_INEXPENSIVE':
      return '₹';
    case 'PRICE_LEVEL_MODERATE':
      return '₹₹';
    case 'PRICE_LEVEL_EXPENSIVE':
      return '₹₹₹';
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return '₹₹₹₹';
    default:
      return null;
  }
}

function mapPhotos(placeId, photos) {
  if (!Array.isArray(photos)) return [];
  const mapped = [];

  for (const photo of photos) {
    const resourceName = typeof photo?.name === 'string' ? photo.name : '';
    const prefix = `places/${placeId}/photos/`;
    if (!resourceName.startsWith(prefix)) continue;

    const photoId = resourceName.slice(prefix.length);
    if (!PHOTO_ID_REGEX.test(photoId)) continue;

    const attributions = Array.isArray(photo.authorAttributions)
      ? photo.authorAttributions
          .filter((attr) => attr && typeof attr.displayName === 'string' && attr.displayName.trim())
          .map((attr) => ({
            displayName: attr.displayName.trim(),
            uri: typeof attr.uri === 'string' ? attr.uri : null,
            photoUri: typeof attr.photoUri === 'string' ? attr.photoUri : null,
          }))
      : [];

    mapped.push({
      photoId,
      resourceName,
      proxyUrl: `/api/restaurants/${encodeURIComponent(placeId)}/photos/${encodeURIComponent(photoId)}/media?maxWidthPx=800`,
      widthPx: typeof photo.widthPx === 'number' ? photo.widthPx : null,
      heightPx: typeof photo.heightPx === 'number' ? photo.heightPx : null,
      authorAttributions: attributions,
    });
  }

  return mapped;
}

function mapOpeningHours(place) {
  const source = place.currentOpeningHours ?? place.regularOpeningHours;
  if (!source) return null;

  return {
    openNow: typeof source.openNow === 'boolean' ? source.openNow : null,
    weekdayDescriptions: Array.isArray(source.weekdayDescriptions)
      ? source.weekdayDescriptions.filter((line) => typeof line === 'string')
      : [],
  };
}

function mapGoogleMapsLinks(links) {
  if (!links || typeof links !== 'object') return null;
  return {
    placeUri: typeof links.placeUri === 'string' ? links.placeUri : null,
    photosUri: typeof links.photosUri === 'string' ? links.photosUri : null,
    reviewsUri: typeof links.reviewsUri === 'string' ? links.reviewsUri : null,
    directionsUri: typeof links.directionsUri === 'string' ? links.directionsUri : null,
  };
}

function mapPlaceToRestaurant(place, includeDetails = false) {
  const placeId = place.id;
  const photos = mapPhotos(placeId, place.photos);

  const base = {
    placeId,
    name: place.displayName?.text?.trim() || 'Unnamed place',
    formattedAddress: place.formattedAddress ?? null,
    shortAddress: place.shortFormattedAddress ?? null,
    area: extractAreaLabel(place),
    latitude: place.location?.latitude,
    longitude: place.location?.longitude,
    rating: typeof place.rating === 'number' ? place.rating : null,
    userRatingCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : null,
    primaryTypeDisplayName: place.primaryTypeDisplayName?.text ?? null,
    types: Array.isArray(place.types) ? place.types : [],
    categories: deriveSupportedCategories(place),
    vegetarianStatus: deriveVegetarianStatus(place),
    photos: includeDetails ? photos : photos.slice(0, 3),
    openingHours: mapOpeningHours(place),
    phoneNumber: place.nationalPhoneNumber ?? place.internationalPhoneNumber ?? null,
    googleMapsUri: typeof place.googleMapsUri === 'string' ? place.googleMapsUri : null,
    googleMapsLinks: mapGoogleMapsLinks(place.googleMapsLinks),
    priceLevel: mapPriceLevel(place.priceLevel),
    businessStatus: typeof place.businessStatus === 'string' ? place.businessStatus : null,
    dataSource: 'google-places-new',
    ordering: includeDetails
      ? getRestaurantOrderingConfig(placeId)
      : getRestaurantOrderingSummary(placeId),
  };

  if (includeDetails) {
    return {
      ...base,
      websiteUri: typeof place.websiteUri === 'string' ? place.websiteUri : null,
      editorialSummary:
        typeof place.editorialSummary?.text === 'string' ? place.editorialSummary.text : null,
    };
  }

  return base;
}

function setSecurityAndCorsHeaders(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const requestOrigin = req.headers.origin;
  const allowedOrigins = getAllowedOrigins();
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

function readJsonBody(req, maxBytes = 32_768) {
  return new Promise((resolveBody, rejectBody) => {
    let total = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        rejectBody(new PlacesApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolveBody(raw ? JSON.parse(raw) : {});
      } catch {
        rejectBody(new PlacesApiError(400, 'INVALID_JSON', 'Request body must be valid JSON.'));
      }
    });

    req.on('error', () => {
      rejectBody(new PlacesApiError(400, 'READ_ERROR', 'Unable to read request body.'));
    });
  });
}

function sendJson(res, statusCode, payload, cacheControl = 'no-store') {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.end(JSON.stringify(payload));
}

function applyBayesianRanking(restaurants, m = BAYESIAN_MIN_REVIEWS_M) {
  const eligible = restaurants.filter(
    (item) =>
      typeof item.rating === 'number' &&
      Number.isFinite(item.rating) &&
      typeof item.userRatingCount === 'number' &&
      Number.isFinite(item.userRatingCount) &&
      item.userRatingCount > 0,
  );

  const averageRatingC =
    eligible.length > 0
      ? eligible.reduce((sum, item) => sum + item.rating, 0) / eligible.length
      : 0;

  const ranked = restaurants.map((item) => {
    const isEligible =
      typeof item.rating === 'number' &&
      Number.isFinite(item.rating) &&
      typeof item.userRatingCount === 'number' &&
      Number.isFinite(item.userRatingCount) &&
      item.userRatingCount > 0;

    if (!isEligible || eligible.length === 0) {
      return { ...item, rankingScore: null };
    }

    const v = item.userRatingCount;
    const R = item.rating;
    const score = (v * R + m * averageRatingC) / (v + m);
    return { ...item, rankingScore: Number(score.toFixed(4)) };
  });

  return {
    restaurants: ranked,
    bayesianStats: {
      averageRatingC: Number(averageRatingC.toFixed(4)),
      minReviewsM: m,
      eligibleCount: eligible.length,
    },
  };
}

function sortPlaces(list, sortBy) {
  const copy = [...list];

  switch (sortBy) {
    case 'weighted-desc':
      return copy.sort((a, b) => {
        if (a.rankingScore === null && b.rankingScore === null) return a.name.localeCompare(b.name);
        if (a.rankingScore === null) return 1;
        if (b.rankingScore === null) return -1;
        return (
          b.rankingScore - a.rankingScore ||
          (b.rating ?? -1) - (a.rating ?? -1) ||
          (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0)
        );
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
        const aCount = a.userRatingCount;
        const bCount = b.userRatingCount;
        if (aCount === null && bCount === null) return a.name.localeCompare(b.name);
        if (aCount === null) return 1;
        if (bCount === null) return -1;
        return bCount - aCount || (b.rating ?? -1) - (a.rating ?? -1);
      });
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'rating-desc':
    default:
      return copy.sort((a, b) => {
        if (a.rating === null && b.rating === null) return a.name.localeCompare(b.name);
        if (a.rating === null) return 1;
        if (b.rating === null) return -1;
        return b.rating - a.rating || (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0);
      });
  }
}

function filterPlaces(list, query, category) {
  const normalizedQuery = query.trim().toLowerCase();

  return list.filter((restaurant) => {
    const matchesCategory =
      !category || category === 'All Restaurants' || restaurant.categories.includes(category);

    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;

    const fields = [
      restaurant.name,
      restaurant.formattedAddress ?? '',
      restaurant.area ?? '',
      restaurant.primaryTypeDisplayName ?? '',
      ...restaurant.categories,
    ];

    return fields.some((field) => field.toLowerCase().includes(normalizedQuery));
  });
}

async function fetchAllAmalapuramRestaurants(forceRefresh = false) {
  const cacheKey = 'amalapuram:restaurants:all:v3';
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }
  }

  const tasks = [
    ...AMALAPURAM_CONFIG.textSearchQueries.map((query) => ({
      label: `text:${query}`,
      run: () => searchTextPlaces(query),
    })),
    {
      label: 'nearby:amalapuram-food',
      run: () => searchNearbyPlaces(),
    },
  ];

  const settled = await Promise.allSettled(tasks.map((task) => task.run()));

  const uniqueById = new Map();
  let successfulQueries = 0;
  let partialFailures = 0;

  for (const result of settled) {
    if (result.status === 'fulfilled') {
      successfulQueries += 1;
      for (const place of result.value) {
        if (place && typeof place.id === 'string' && !uniqueById.has(place.id)) {
          uniqueById.set(place.id, place);
        }
      }
    } else {
      partialFailures += 1;
    }
  }

  if (successfulQueries === 0) {
    const firstRejected = settled.find((item) => item.status === 'rejected');
    if (firstRejected && firstRejected.reason instanceof PlacesApiError) {
      throw firstRejected.reason;
    }
    throw new PlacesApiError(
      502,
      'UPSTREAM_ERROR',
      'Unable to fetch restaurant listings from Google Places API (New).',
    );
  }

  let rejectedOutOfAreaCount = 0;
  let filteredOutNonDiningCount = 0;
  const rawRestaurants = [];

  for (const place of uniqueById.values()) {
    if (!isWithinAmalapuramArea(place)) {
      rejectedOutOfAreaCount += 1;
      continue;
    }
    if (!isFoodEstablishment(place)) {
      filteredOutNonDiningCount += 1;
      continue;
    }
    rawRestaurants.push(mapPlaceToRestaurant(place, false));
  }

  const { restaurants, bayesianStats } = applyBayesianRanking(
    rawRestaurants,
    BAYESIAN_MIN_REVIEWS_M,
  );

  const payload = {
    restaurants: sortPlaces(restaurants, 'weighted-desc'),
    fetchedAt: new Date().toISOString(),
    queriesRun: tasks.length,
    successfulQueries,
    partialFailures,
    rejectedOutOfAreaCount,
    filteredOutNonDiningCount,
    bayesianStats,
  };

  cache.set(cacheKey, payload, getCacheTtlMs());
  return { ...payload, cached: false };
}

function serveStaticFile(req, res, pathname) {
  if (!existsSync(DIST_DIR)) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const resolvedPath = resolve(DIST_DIR, `.${requestedPath}`);

  // Prevent path traversal outside dist/
  if (!resolvedPath.startsWith(DIST_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  let targetFile = resolvedPath;
  if (!existsSync(targetFile) || statSync(targetFile).isDirectory()) {
    // SPA fallback for client routes (non-API paths)
    if (extname(pathname)) {
      sendJson(res, 404, { error: 'Asset not found' });
      return;
    }
    targetFile = join(DIST_DIR, 'index.html');
  }

  const mime = MIME_TYPES[extname(targetFile).toLowerCase()] ?? 'application/octet-stream';
  res.statusCode = 200;
  res.setHeader('Content-Type', mime);
  res.setHeader(
    'Cache-Control',
    extname(targetFile) === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  );
  createReadStream(targetFile).pipe(res);
}

async function handleApiRequest(req, res, url) {
  const { pathname, searchParams } = url;

  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      apiConfigured: hasPlacesApiKey(),
      city: AMALAPURAM_CONFIG.city,
      state: AMALAPURAM_CONFIG.state,
      dataSource: 'google-places-new',
    });
    return;
  }

  // GET /api/restaurants
  if (pathname === '/api/restaurants' && req.method === 'GET') {
    const query = searchParams.get('q') ?? '';
    const category = searchParams.get('category') ?? 'All Restaurants';
    const sortBy = searchParams.get('sort') ?? 'weighted-desc';
    const forceRefresh = searchParams.get('refresh') === '1';

    const data = await fetchAllAmalapuramRestaurants(forceRefresh);
    // Attach fresh server-side ordering config so admin edits take effect immediately.
    const withFreshOrdering = data.restaurants.map((item) => ({
      ...item,
      ordering: getRestaurantOrderingSummary(item.placeId),
    }));
    const filtered = sortPlaces(filterPlaces(withFreshOrdering, query, category), sortBy);

    const hasAnyPhotos = filtered.some((item) => item.photos.length > 0);
    const cacheSeconds = Math.floor(getCacheTtlMs() / 1000);
    sendJson(
      res,
      200,
      {
        restaurants: filtered,
        meta: {
          totalCount: filtered.length,
          allAmalapuramCount: data.restaurants.length,
          fetchedAt: data.fetchedAt,
          dataSource: 'google-places-new',
          cached: data.cached,
          boundaryType: 'approximate-bounds-and-address-validation',
          bounds: AMALAPURAM_CONFIG.bounds,
          center: AMALAPURAM_CONFIG.center,
          coverageNote: AMALAPURAM_CONFIG.coverageNote,
          queriesRun: data.queriesRun,
          successfulQueries: data.successfulQueries,
          partialFailures: data.partialFailures,
          rejectedOutOfAreaCount: data.rejectedOutOfAreaCount,
          filteredOutNonDiningCount: data.filteredOutNonDiningCount,
          bayesianStats: data.bayesianStats,
        },
      },
      hasAnyPhotos ? 'no-store' : `private, max-age=${cacheSeconds}`,
    );
    return;
  }

  // GET /api/restaurants/:placeId/menu
  // Returns fresh authoritative menu and WhatsApp ordering configuration for a restaurant.
  const menuMatch = pathname.match(/^\/api\/restaurants\/([^/]+)\/menu$/);
  if (menuMatch && req.method === 'GET') {
    const placeId = decodeURIComponent(menuMatch[1]);
    if (!PLACE_ID_REGEX.test(placeId)) {
      sendJson(res, 400, { code: 'INVALID_PLACE_ID', error: 'Invalid Google Place ID.' });
      return;
    }

    const ordering = getRestaurantOrderingConfig(placeId);
    sendJson(
      res,
      200,
      {
        placeId,
        ordering,
        fetchedAt: new Date().toISOString(),
      },
      'no-store',
    );
    return;
  }

  // POST /api/orders/prepare
  // Validates cart items, prices, availability, and authorized WhatsApp number server-side.
  if (pathname === '/api/orders/prepare' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const requestedPlaceId = typeof body?.placeId === 'string' ? body.placeId.trim() : '';

    // Resolve authoritative restaurant name from cached Amalapuram list or fresh Place Details.
    let resolvedName = '';
    if (PLACE_ID_REGEX.test(requestedPlaceId)) {
      const cachedList = cache.get('amalapuram:restaurants:all:v3');
      const match = cachedList?.restaurants?.find((item) => item.placeId === requestedPlaceId);
      if (match?.name) {
        resolvedName = match.name;
      } else if (hasPlacesApiKey()) {
        try {
          const place = await getPlaceDetailsById(
            requestedPlaceId,
            'id,displayName,addressComponents,location,formattedAddress,types,primaryType,businessStatus',
          );
          if (isVerifiedAmalapuramPlace(place)) {
            resolvedName = place.displayName?.text?.trim() ?? '';
          }
        } catch {
          // Fall back safely; orderingConfig still validates placeId and authorized WhatsApp number.
        }
      }
    }

    const result = prepareWhatsAppOrder(body, () => resolvedName);
    if (!result.ok) {
      sendJson(res, result.status, {
        code: result.code,
        error: result.error,
      });
      return;
    }

    // Privacy: do NOT log customer phone numbers or delivery addresses.
    sendJson(
      res,
      200,
      {
        status: result.status,
        whatsappUrl: result.whatsappUrl,
        message: result.message,
        orderSummary: result.orderSummary,
      },
      'no-store',
    );
    return;
  }

  // GET /api/restaurants/:placeId/photos/:photoId/media
  // Always stream freshly from Place Photos (New) without persisting expiring photo resources.
  const photoMediaMatch = pathname.match(/^\/api\/restaurants\/([^/]+)\/photos\/([^/]+)\/media$/);
  if (photoMediaMatch && req.method === 'GET') {
    const placeId = decodeURIComponent(photoMediaMatch[1]);
    const photoId = decodeURIComponent(photoMediaMatch[2]);

    if (!PLACE_ID_REGEX.test(placeId) || !PHOTO_ID_REGEX.test(photoId)) {
      sendJson(res, 400, { code: 'INVALID_PARAMETERS', error: 'Invalid place or photo ID.' });
      return;
    }

    const maxWidthPx = Number.parseInt(searchParams.get('maxWidthPx') ?? '800', 10);
    const media = await fetchPlacePhotoMedia(placeId, photoId, maxWidthPx);

    res.statusCode = 200;
    res.setHeader('Content-Type', media.contentType);
    res.setHeader('Cache-Control', 'no-store');
    res.end(media.buffer);
    return;
  }

  // GET /api/restaurants/:placeId/photos
  // Fetch photo metadata freshly — never persist or cache expiring photo resource names.
  const photosListMatch = pathname.match(/^\/api\/restaurants\/([^/]+)\/photos$/);
  if (photosListMatch && req.method === 'GET') {
    const placeId = decodeURIComponent(photosListMatch[1]);
    if (!PLACE_ID_REGEX.test(placeId)) {
      sendJson(res, 400, { code: 'INVALID_PLACE_ID', error: 'Invalid Google Place ID.' });
      return;
    }

    const place = await getPlacePhotosById(placeId);
    if (!isVerifiedAmalapuramPlace(place)) {
      sendJson(res, 404, {
        code: 'OUTSIDE_AMALAPURAM',
        error: 'This place is outside Amalapuram, Andhra Pradesh.',
      });
      return;
    }

    const photos = mapPhotos(placeId, place.photos);
    const googleMapsLinks = mapGoogleMapsLinks(place.googleMapsLinks);
    sendJson(
      res,
      200,
      {
        placeId,
        photos,
        googleMapsUri: typeof place.googleMapsUri === 'string' ? place.googleMapsUri : null,
        googleMapsLinks,
        fetchedAt: new Date().toISOString(),
      },
      'no-store',
    );
    return;
  }

  // GET /api/restaurants/:placeId
  // Fetch fresh details & photo references so expiring photo resource names are never cached.
  const detailMatch = pathname.match(/^\/api\/restaurants\/([^/]+)$/);
  if (detailMatch && req.method === 'GET') {
    const placeId = decodeURIComponent(detailMatch[1]);
    if (!PLACE_ID_REGEX.test(placeId)) {
      sendJson(res, 400, { code: 'INVALID_PLACE_ID', error: 'Invalid Google Place ID.' });
      return;
    }

    const place = await getPlaceDetailsById(placeId);
    if (!isVerifiedAmalapuramPlace(place)) {
      sendJson(res, 404, {
        code: 'OUTSIDE_AMALAPURAM',
        error: 'Restaurant not found inside Amalapuram, Andhra Pradesh.',
      });
      return;
    }

    const restaurant = mapPlaceToRestaurant(place, true);
    sendJson(
      res,
      200,
      {
        restaurant,
        meta: {
          fetchedAt: new Date().toISOString(),
          dataSource: 'google-places-new',
          cached: false,
        },
      },
      'no-store',
    );
    return;
  }

  sendJson(res, 404, { code: 'NOT_FOUND', error: 'API endpoint not found.' });
}

const server = createServer(async (req, res) => {
  setSecurityAndCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApiRequest(req, res, url);
    } catch (error) {
      if (error instanceof PlacesApiError) {
        sendJson(res, error.status, {
          code: error.code,
          error: error.message,
          ...(error.details ? { details: error.details } : {}),
        });
        return;
      }

      sendJson(res, 500, {
        code: 'INTERNAL_ERROR',
        error: 'An unexpected server error occurred.',
      });
    }
    return;
  }

  serveStaticFile(req, res, url.pathname);
});

const port = getPort();
server.listen(port, () => {
  const status = hasPlacesApiKey()
    ? 'configured'
    : 'NOT configured (set GOOGLE_PLACES_API_KEY in .env)';
  console.log(`Amalapuram Food Finder server listening on http://localhost:${port}`);
  console.log(`Google Places API (New): ${status}`);
});
