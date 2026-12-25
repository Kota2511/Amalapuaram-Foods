import {
  AMALAPURAM_CONFIG,
  PLACE_DETAILS_FIELD_MASK,
  PLACE_LIST_FIELD_MASK,
  PLACE_PHOTOS_FIELD_MASK,
  getPlacesApiKey,
} from './config.mjs';

const PLACES_API_BASE = 'https://places.googleapis.com/v1';

export class PlacesApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'PlacesApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function assertApiKey() {
  const key = getPlacesApiKey();
  if (!key) {
    throw new PlacesApiError(
      503,
      'API_NOT_CONFIGURED',
      'Google Places API (New) key is not configured on the backend server. Set GOOGLE_PLACES_API_KEY in .env.',
    );
  }
  return key;
}

function sanitizeText(text, apiKey) {
  if (typeof text !== 'string') return '';
  let clean = text;
  if (apiKey) {
    clean = clean.split(apiKey).join('[REDACTED]');
  }
  // Defensive redaction for any Google API key pattern (AIza...).
  return clean.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
}

async function extractGoogleError(response, apiKey) {
  try {
    const body = await response.json();
    const err = body?.error ?? {};
    const details = Array.isArray(err.details) ? err.details : [];
    const infoDetail = details.find((item) => item && typeof item.reason === 'string');
    const reason = infoDetail?.reason ?? null;
    const googleStatus = typeof err.status === 'string' ? err.status : null;
    const message = sanitizeText(typeof err.message === 'string' ? err.message : '', apiKey);

    return { reason, googleStatus, message };
  } catch {
    return { reason: null, googleStatus: null, message: '' };
  }
}

function diagnoseAuthError(httpStatus, info) {
  const reason = (info.reason ?? '').toUpperCase();
  const msgLower = (info.message ?? '').toLowerCase();

  if (reason === 'API_KEY_INVALID' || msgLower.includes('api key not valid')) {
    return {
      code: 'API_KEY_INVALID',
      message:
        'Google rejected GOOGLE_PLACES_API_KEY as invalid. Copy the exact active API key from Google Cloud Console > Credentials into your root .env file.',
    };
  }

  if (
    reason === 'SERVICE_DISABLED' ||
    msgLower.includes('has not been used in project') ||
    msgLower.includes('is disabled')
  ) {
    return {
      code: 'PLACES_API_NOT_ENABLED',
      message:
        'Places API (New) is not enabled in this Google Cloud project. Enable "Places API (New)" (places.googleapis.com) in Google Cloud Console > APIs & Services > Library.',
    };
  }

  if (reason === 'BILLING_DISABLED' || msgLower.includes('billing')) {
    return {
      code: 'BILLING_NOT_ENABLED',
      message:
        'Google Cloud billing is not enabled or is inactive for this project. Enable an active billing account in Google Cloud Console > Billing to use Places API (New).',
    };
  }

  if (reason === 'API_KEY_HTTP_REFERRER_BLOCKED' || msgLower.includes('referer')) {
    return {
      code: 'API_KEY_REFERRER_RESTRICTED',
      message:
        'Your API key uses HTTP referrer restrictions, which block server-side backend calls. For this backend key, switch application restrictions to "IP addresses" (or "None" temporarily during local testing) and keep API restrictions set to "Places API (New)".',
    };
  }

  if (reason === 'API_KEY_IP_ADDRESS_BLOCKED' || msgLower.includes('ip address')) {
    return {
      code: 'API_KEY_IP_RESTRICTED',
      message:
        "Your API key's IP address restrictions do not allow requests from this machine/server IP. Add your current outbound IP in Google Cloud Console > Credentials.",
    };
  }

  if (reason === 'API_KEY_SERVICE_BLOCKED' || msgLower.includes('requests to this api')) {
    return {
      code: 'API_KEY_SERVICE_RESTRICTED',
      message:
        'Your API key restrictions do not permit Places API (New). Under API restrictions in Google Cloud Console, allow "Places API (New)" (not only the legacy Places API).',
    };
  }

  if (httpStatus === 401) {
    return {
      code: 'UPSTREAM_UNAUTHORIZED',
      message:
        info.message ||
        'Google Places API (New) returned HTTP 401 Unauthorized. Check that GOOGLE_PLACES_API_KEY is valid and active.',
    };
  }

  return {
    code: 'UPSTREAM_AUTH_ERROR',
    message:
      info.message ||
      'Google Places API authentication failed (HTTP 403). Verify billing, Places API (New) activation, and key restrictions.',
  };
}

function mapUpstreamError(status, info) {
  if (status === 400) {
    return new PlacesApiError(
      400,
      'UPSTREAM_BAD_REQUEST',
      info.message || 'Google Places API rejected the request parameters.',
      { googleStatus: info.googleStatus, reason: info.reason },
    );
  }
  if (status === 401 || status === 403) {
    const diagnosed = diagnoseAuthError(status, info);
    return new PlacesApiError(502, diagnosed.code, diagnosed.message, {
      httpStatus: status,
      googleStatus: info.googleStatus,
      reason: info.reason,
    });
  }
  if (status === 404) {
    return new PlacesApiError(404, 'PLACE_NOT_FOUND', 'Restaurant not found in Google Places.');
  }
  if (status === 429) {
    return new PlacesApiError(
      429,
      'UPSTREAM_RATE_LIMITED',
      info.message || 'Google Places API quota or rate limit was reached. Please retry shortly.',
      { googleStatus: info.googleStatus, reason: info.reason },
    );
  }
  return new PlacesApiError(
    502,
    'UPSTREAM_ERROR',
    info.message || 'Unable to reach Google Places API (New) right now. Please try again.',
    { httpStatus: status, googleStatus: info.googleStatus, reason: info.reason },
  );
}

async function placesFetch(path, options) {
  const apiKey = assertApiKey();
  const method = options.method ?? 'GET';
  const safePath = path.split('?')[0];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(`${PLACES_API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'X-Goog-Api-Key': apiKey,
        ...(options.headers ?? {}),
      },
    });

    if (!response.ok) {
      const errorInfo = await extractGoogleError(response, apiKey);
      console.error(
        `[Places API] ${method} ${safePath} -> HTTP ${response.status} status=${errorInfo.googleStatus ?? 'unknown'} reason=${errorInfo.reason ?? 'none'} message="${errorInfo.message || 'No message returned'}"`,
      );
      throw mapUpstreamError(response.status, errorInfo);
    }

    return response;
  } catch (error) {
    if (error instanceof PlacesApiError) {
      throw error;
    }
    const errMsg = sanitizeText(error instanceof Error ? error.message : String(error), apiKey);
    console.error(`[Places API] ${method} ${safePath} -> network error: ${errMsg}`);
    throw new PlacesApiError(
      502,
      'NETWORK_ERROR',
      'Network error while communicating with Google Places API (New).',
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchTextPlaces(textQuery, fieldMask = PLACE_LIST_FIELD_MASK) {
  const response = await placesFetch('/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask': fieldMask,
    },
    body: JSON.stringify({
      textQuery,
      languageCode: 'en',
      regionCode: AMALAPURAM_CONFIG.countryCode,
      maxResultCount: 20,
      locationBias: {
        circle: {
          center: AMALAPURAM_CONFIG.center,
          radius: AMALAPURAM_CONFIG.searchRadiusMeters,
        },
      },
    }),
  });

  const data = await response.json();
  return Array.isArray(data.places) ? data.places : [];
}

export async function searchNearbyPlaces(fieldMask = PLACE_LIST_FIELD_MASK) {
  const response = await placesFetch('/places:searchNearby', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask': fieldMask,
    },
    body: JSON.stringify({
      includedTypes: AMALAPURAM_CONFIG.nearbyTypes,
      maxResultCount: 20,
      languageCode: 'en',
      regionCode: AMALAPURAM_CONFIG.countryCode,
      locationRestriction: {
        circle: {
          center: AMALAPURAM_CONFIG.center,
          radius: AMALAPURAM_CONFIG.searchRadiusMeters,
        },
      },
    }),
  });

  const data = await response.json();
  return Array.isArray(data.places) ? data.places : [];
}

export async function getPlaceDetailsById(placeId, fieldMask = PLACE_DETAILS_FIELD_MASK) {
  const encodedId = encodeURIComponent(placeId);
  const response = await placesFetch(`/places/${encodedId}?languageCode=en&regionCode=IN`, {
    method: 'GET',
    headers: {
      'X-Goog-FieldMask': fieldMask,
    },
  });

  return response.json();
}

export async function getPlacePhotosById(placeId) {
  return getPlaceDetailsById(placeId, PLACE_PHOTOS_FIELD_MASK);
}

export async function fetchPlacePhotoMedia(placeId, photoId, maxWidthPx = 800) {
  const safeWidth = Math.min(Math.max(Math.round(maxWidthPx) || 800, 100), 1600);
  const resourcePath = `/places/${encodeURIComponent(placeId)}/photos/${encodeURIComponent(photoId)}/media?maxWidthPx=${safeWidth}`;
  const response = await placesFetch(resourcePath, {
    method: 'GET',
    redirect: 'follow',
  });

  const contentType = response.headers.get('content-type') || 'image/jpeg';
  const buffer = Buffer.from(await response.arrayBuffer());
  return { contentType, buffer };
}
