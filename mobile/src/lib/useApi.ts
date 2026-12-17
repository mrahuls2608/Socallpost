import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from './api';

// Loads a GET endpoint, reloads whenever the screen regains focus, and exposes refresh state.
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'silent') => {
    if (!path) return;
      if (mode === 'refresh') setRefreshing(true);
      try {
        const d = await api.get<T>(path);
        if (mounted.current) {
          setData(d);
          setError(null);
        }
      } catch (e) {
        if (mounted.current) setError((e as Error).message);
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [path],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Load when mounted (focus events are not always delivered for the first screen after sign-in)…
  const focusedOnce = useRef(false);
  useEffect(() => {
    focusedOnce.current = false;
    // Fetching from the API is the external sync this effect exists for; state is only set after the response.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load('silent');
  }, [load]);

  // …and reload whenever the screen is focused again, so data stays fresh after edits elsewhere.
  useFocusEffect(
    useCallback(() => {
      if (focusedOnce.current) load('silent');
      focusedOnce.current = true;
    }, [load]),
  );

  return { data, error, loading, refreshing, reload: () => load('silent'), refresh: () => load('refresh'), setData };
}
