import type {
  PrepareOrderRequest,
  PreparedOrderResponse,
  RestaurantOrderingConfig,
} from '../types/ordering';
import type {
  ApiErrorInfo,
  RestaurantDetailApiResponse,
  RestaurantsApiResponse,
} from '../types/restaurant';

export class ApiRequestError extends Error {
  info: ApiErrorInfo;

  constructor(info: ApiErrorInfo) {
    super(info.message);
    this.name = 'ApiRequestError';
    this.info = info;
  }
}

async function parseErrorResponse(response: Response): Promise<ApiErrorInfo> {
  try {
    const body = (await response.json()) as { code?: string; error?: string };
    return {
      code: body.code ?? 'API_ERROR',
      message: body.error ?? `Request failed with status ${response.status}.`,
      status: response.status,
    };
  } catch {
    return {
      code: 'BACKEND_UNREACHABLE',
      message:
        'Could not reach the Amalapuram Food Finder backend API. Make sure the API server is running.',
      status: response.status,
    };
  }
}

export async function fetchAmalapuramRestaurants(
  options: { refresh?: boolean; signal?: AbortSignal } = {},
): Promise<RestaurantsApiResponse> {
  const params = new URLSearchParams();
  if (options.refresh) {
    params.set('refresh', '1');
  }
  const query = params.toString() ? `?${params.toString()}` : '';

  let response: Response;
  try {
    response = await fetch(`/api/restaurants${query}`, {
      signal: options.signal,
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiRequestError({
      code: 'NETWORK_ERROR',
      message:
        'Unable to connect to the backend API server. Start the backend server with "npm run dev:api" and retry.',
      status: 0,
    });
  }

  if (!response.ok) {
    throw new ApiRequestError(await parseErrorResponse(response));
  }

  return (await response.json()) as RestaurantsApiResponse;
}

export async function fetchRestaurantDetails(
  placeId: string,
  signal?: AbortSignal,
): Promise<RestaurantDetailApiResponse> {
  let response: Response;
  try {
    response = await fetch(`/api/restaurants/${encodeURIComponent(placeId)}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiRequestError({
      code: 'NETWORK_ERROR',
      message:
        'Unable to connect to the backend API server to load restaurant details. Please retry.',
      status: 0,
    });
  }

  if (!response.ok) {
    throw new ApiRequestError(await parseErrorResponse(response));
  }

  return (await response.json()) as RestaurantDetailApiResponse;
}

export async function fetchRestaurantMenu(
  placeId: string,
  signal?: AbortSignal,
): Promise<{ placeId: string; ordering: RestaurantOrderingConfig; fetchedAt: string }> {
  let response: Response;
  try {
    response = await fetch(`/api/restaurants/${encodeURIComponent(placeId)}/menu`, {
      signal,
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiRequestError({
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the backend server to verify menu items and prices.',
      status: 0,
    });
  }

  if (!response.ok) {
    throw new ApiRequestError(await parseErrorResponse(response));
  }

  return (await response.json()) as {
    placeId: string;
    ordering: RestaurantOrderingConfig;
    fetchedAt: string;
  };
}

export async function prepareOrderOnServer(
  payload: PrepareOrderRequest,
): Promise<PreparedOrderResponse> {
  let response: Response;
  try {
    response = await fetch('/api/orders/prepare', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiRequestError({
      code: 'NETWORK_ERROR',
      message: 'Unable to connect to the backend server to prepare your WhatsApp order.',
      status: 0,
    });
  }

  if (!response.ok) {
    throw new ApiRequestError(await parseErrorResponse(response));
  }

  return (await response.json()) as PreparedOrderResponse;
}
