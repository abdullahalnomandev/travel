"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { weatherApiCityName } from "@/lib/weather-api-city";

export type LiveWeather = {
  city: string;
  country: string;
  timezone?: string;
  temperatureC: number;
  weatherCode?: number;
  condition: string;
  windKmh: number;
  humidity: number;
  updatedAt?: string;
};

const REFRESH_MS = 15 * 60 * 1000;

async function fetchWeather(city: string, signal?: AbortSignal): Promise<LiveWeather> {
  const query = weatherApiCityName(city);
  const res = await fetch(`/api/weather?city=${encodeURIComponent(query)}`, {
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw new Error(`weather ${res.status}`);
  return res.json() as Promise<LiveWeather>;
}

export function useLiveWeather(city: string) {
  const [data, setData] = useState<LiveWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const cityRef = useRef(city);

  const load = useCallback(async (targetCity: string, opts?: { silent?: boolean }) => {
    if (!opts?.silent) {
      setLoading(true);
      setError(false);
    }
    try {
      const json = await fetchWeather(targetCity);
      if (cityRef.current !== targetCity) return;
      setData(json);
      setError(false);
    } catch {
      if (cityRef.current !== targetCity) return;
      if (!opts?.silent) {
        setData(null);
        setError(true);
      }
    } finally {
      if (cityRef.current === targetCity) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    cityRef.current = city;
    setData(null);
    const controller = new AbortController();
    void (async () => {
      try {
        const json = await fetchWeather(city, controller.signal);
        if (cityRef.current !== city) return;
        setData(json);
        setError(false);
      } catch {
        if (controller.signal.aborted || cityRef.current !== city) return;
        setData(null);
        setError(true);
      } finally {
        if (cityRef.current === city) setLoading(false);
      }
    })();

    const refreshId = window.setInterval(() => {
      void load(city, { silent: true });
    }, REFRESH_MS);

    return () => {
      controller.abort();
      window.clearInterval(refreshId);
    };
  }, [city, load]);

  const retry = useCallback(() => {
    void load(city);
  }, [city, load]);

  return { data, loading, error, retry };
}
