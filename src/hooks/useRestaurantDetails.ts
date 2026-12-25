import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError, fetchRestaurantDetails } from '../services/placesApi';
import type { ApiErrorInfo, Restaurant } from '../types/restaurant';

interface UseRestaurantDetailsResult {
  restaurant: Restaurant | null;
  fetchedAt: string | null;
  isLoading: boolean;
  error: ApiErrorInfo | null;
  reload: () => void;
}

interface DetailsState {
  targetKey: string;
  restaurant: Restaurant | null;
  fetchedAt: string | null;
  error: ApiErrorInfo | null;
}

const MISSING_PLACE_ID_ERROR: ApiErrorInfo = {
  code: 'INVALID_PLACE_ID',
  message: 'Missing Google Place ID in the URL.',
  status: 400,
};

export function useRestaurantDetails(placeId: string | undefined): UseRestaurantDetailsResult {
  const [requestVersion, setRequestVersion] = useState(0);
  const currentKey = placeId ? `${placeId}:${requestVersion}` : '';

  const [state, setState] = useState<DetailsState>({
    targetKey: '',
    restaurant: null,
    fetchedAt: null,
    error: null,
  });

  const reload = useCallback(() => {
    setRequestVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!placeId) return;

    const controller = new AbortController();
    const requestKey = `${placeId}:${requestVersion}`;

    fetchRestaurantDetails(placeId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({
          targetKey: requestKey,
          restaurant: data.restaurant,
          fetchedAt: data.meta.fetchedAt,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          targetKey: requestKey,
          restaurant: null,
          fetchedAt: null,
          error:
            err instanceof ApiRequestError
              ? err.info
              : {
                  code: 'UNKNOWN_ERROR',
                  message: 'Unable to load restaurant details right now.',
                  status: 0,
                },
        });
      });

    return () => controller.abort();
  }, [placeId, requestVersion]);

  if (!placeId) {
    return {
      restaurant: null,
      fetchedAt: null,
      isLoading: false,
      error: MISSING_PLACE_ID_ERROR,
      reload,
    };
  }

  const isLoading = state.targetKey !== currentKey;
  return {
    restaurant: isLoading ? null : state.restaurant,
    fetchedAt: isLoading ? null : state.fetchedAt,
    isLoading,
    error: isLoading ? null : state.error,
    reload,
  };
}
