import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { fetchRecommendation, type RecommendationOccasion } from '@/lib/api/recommendations';

export type LocationState =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'ready'; lat: number; lon: number };

/** Permission de géolocalisation requise par GET /recommendations?lat=&lon=&occasion=. */
export function useDeviceLocation() {
  const [state, setState] = useState<LocationState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        if (!cancelled) setState({ status: 'denied' });
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      if (!cancelled) {
        setState({
          status: 'ready',
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

export function useRecommendation(location: LocationState, occasion: RecommendationOccasion, attempt = 0) {
  const ready = location.status === 'ready';
  return useQuery({
    queryKey: ['recommendation', ready ? location.lat : null, ready ? location.lon : null, occasion, attempt],
    queryFn: () => {
      if (location.status !== 'ready') throw new Error('Position indisponible.');
      return fetchRecommendation(location.lat, location.lon, occasion);
    },
    enabled: ready,
  });
}
