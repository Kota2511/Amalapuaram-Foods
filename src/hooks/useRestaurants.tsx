import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ApiRequestError, fetchAmalapuramRestaurants } from '../services/placesApi';
import type { ApiErrorInfo, Restaurant, RestaurantsMeta } from '../types/restaurant';
import {
  BAYESIAN_MIN_REVIEWS_M,
  computeBayesianRanking,
  deduplicateRestaurantsByPlaceId,
  isValidRestaurantRecord,
} from '../utils/restaurantFilters';

interface RestaurantsContextValue {
  restaurants: Restaurant[];
  meta: RestaurantsMeta | null;
  isLoading: boolean;
  error: ApiErrorInfo | null;
  reload: (forceRefresh?: boolean) => void;
}

const RestaurantsContext = createContext<RestaurantsContextValue | null>(null);

export function RestaurantsProvider({ children }: { children: ReactNode }) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [meta, setMeta] = useState<RestaurantsMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [requestState, setRequestState] = useState({ version: 0, refresh: false });

  const reload = useCallback((forceRefresh = false) => {
    setIsLoading(true);
    setError(null);
    setRequestState((prev) => ({ version: prev.version + 1, refresh: forceRefresh }));
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchAmalapuramRestaurants({
      refresh: requestState.refresh,
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        const validated = Array.isArray(data.restaurants)
          ? data.restaurants.filter(isValidRestaurantRecord)
          : [];
        const deduped = deduplicateRestaurantsByPlaceId(validated);
        const { restaurants: ranked, stats } = computeBayesianRanking(
          deduped,
          BAYESIAN_MIN_REVIEWS_M,
        );

        setRestaurants(ranked);
        setMeta({
          ...data.meta,
          allAmalapuramCount: deduped.length,
          bayesianStats: stats,
        });
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setRestaurants([]);
        setMeta(null);
        if (err instanceof ApiRequestError) {
          setError(err.info);
        } else {
          setError({
            code: 'UNKNOWN_ERROR',
            message: 'Unable to load live Amalapuram restaurant data right now.',
            status: 0,
          });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [requestState]);

  return (
    <RestaurantsContext.Provider value={{ restaurants, meta, isLoading, error, reload }}>
      {children}
    </RestaurantsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRestaurants(): RestaurantsContextValue {
  const context = useContext(RestaurantsContext);
  if (!context) {
    throw new Error('useRestaurants must be used inside RestaurantsProvider.');
  }
  return context;
}
