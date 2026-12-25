import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError, fetchRestaurantMenu } from '../services/placesApi';
import type { RestaurantOrderingConfig } from '../types/ordering';

interface UseRestaurantMenuResult {
  ordering: RestaurantOrderingConfig | null;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

interface MenuState {
  targetKey: string;
  ordering: RestaurantOrderingConfig | null;
  error: string | null;
}

/**
 * Fetches verified menu & WhatsApp ordering config directly from
 * GET /api/restaurants/:placeId/menu (no extra Google Places API calls).
 */
export function useRestaurantMenu(placeId: string | undefined): UseRestaurantMenuResult {
  const [requestVersion, setRequestVersion] = useState(0);
  const currentKey = placeId ? `${placeId}:${requestVersion}` : '';

  const [state, setState] = useState<MenuState>({
    targetKey: '',
    ordering: null,
    error: null,
  });

  const reload = useCallback(() => {
    setRequestVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!placeId) return;

    const controller = new AbortController();
    const requestKey = `${placeId}:${requestVersion}`;

    fetchRestaurantMenu(placeId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setState({
          targetKey: requestKey,
          ordering: res.ordering,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          targetKey: requestKey,
          ordering: null,
          error:
            err instanceof ApiRequestError
              ? err.message
              : 'Unable to load the restaurant menu right now.',
        });
      });

    return () => controller.abort();
  }, [placeId, requestVersion]);

  if (!placeId) {
    return {
      ordering: null,
      isLoading: false,
      error: null,
      reload,
    };
  }

  const isLoading = state.targetKey !== currentKey;
  return {
    ordering: isLoading ? null : state.ordering,
    isLoading,
    error: isLoading ? null : state.error,
    reload,
  };
}
