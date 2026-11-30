'use client';

import { useEffect, useRef, useState } from 'react';
import { IconLoader2, IconSearch, IconX } from '@tabler/icons-react';

const DEBOUNCE_MS = 220;
const MAX_SUGGESTIONS = 6;

/** Google hands back coordinates as LatLng objects or plain numbers, depending on the API. */
function coords(location) {
  if (!location) return null;

  const lat = typeof location.lat === 'function' ? location.lat() : location.lat;
  const lng = typeof location.lng === 'function' ? location.lng() : location.lng;

  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

/** Mercator helper for working out what zoom a viewport needs. */
function latRad(lat) {
  const sin = Math.sin((lat * Math.PI) / 180);

  return Math.log((1 + sin) / (1 - sin)) / 2;
}

/** The zoom that frames a place's own viewport, or a close street-level default. */
function zoomForViewport(map, viewport) {
  if (!viewport) return 17;

  const div = map.getDiv();
  const northEast = viewport.getNorthEast();
  const southWest = viewport.getSouthWest();
  const latFraction = (latRad(northEast.lat()) - latRad(southWest.lat())) / Math.PI;
  let lngDiff = northEast.lng() - southWest.lng();

  if (lngDiff < 0) lngDiff += 360;

  const lngFraction = lngDiff / 360;
  const height = (div?.clientHeight || 420) * 0.8;
  const width = (div?.clientWidth || 640) * 0.8;
  const latZoom = Math.log(height / 256 / latFraction) / Math.LN2;
  const lngZoom = Math.log(width / 256 / lngFraction) / Math.LN2;

  return Math.max(4, Math.min(Math.floor(Math.min(latZoom, lngZoom)), 18));
}

function distanceKm(from, to) {
  const R = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos((from.lat * Math.PI) / 180) * Math.cos((to.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(a));
}

/** How far to pull back before crossing: the longer the hop, the wider the arc. */
function cruiseZoom(km, startZoom, targetZoom) {
  const ceiling = Math.min(startZoom, targetZoom);

  if (km < 3) return ceiling;
  if (km < 25) return Math.max(11, ceiling - 2);
  if (km < 150) return Math.max(8, ceiling - 4);
  if (km < 900) return Math.max(6, ceiling - 6);

  return 4;
}

/**
 * Cinematic move to a place: pull back, glide across, then dive in.
 *
 * `panTo` only eases when the destination is close to the current view, which
 * is exactly what the pull-back buys — so long hops glide instead of cutting.
 * Returns how long the flight takes, so the marker can land with it.
 */
function flyTo(map, target, viewport, timersRef) {
  timersRef.current.forEach(clearTimeout);
  timersRef.current = [];

  const startCentre = map.getCenter();
  const startZoom = map.getZoom() ?? 12;
  const targetZoom = zoomForViewport(map, viewport);
  const km = startCentre
    ? distanceKm({ lat: startCentre.lat(), lng: startCentre.lng() }, target)
    : 0;
  const cruise = cruiseZoom(km, startZoom, targetZoom);
  const out = Math.max(0, startZoom - cruise);
  const back = Math.max(0, targetZoom - cruise);
  const outStep = out > 0 ? Math.min(120, Math.round(520 / out)) : 0;
  const backStep = back > 0 ? Math.min(130, Math.round(900 / back)) : 0;
  const glide = km < 3 ? 340 : 620;

  let elapsed = 0;
  const at = (delay, run) => timersRef.current.push(setTimeout(run, delay));

  for (let step = 1; step <= out; step += 1) {
    elapsed += outStep;
    const level = startZoom - step;
    at(elapsed, () => map.setZoom(level));
  }

  // Let the pull-back settle before crossing, so the two moves read separately.
  elapsed += out > 0 ? 120 : 0;
  at(elapsed, () => map.panTo(target));
  elapsed += glide;

  for (let step = 1; step <= back; step += 1) {
    elapsed += backStep;
    const level = cruise + step;
    at(elapsed, () => {
      map.setZoom(level);
      map.panTo(target);
    });
  }

  return elapsed;
}

/**
 * Autocomplete predictions for what the user typed.
 *
 * Keys issued after March 2025 only have the new Places API, older ones only
 * the legacy service, so both are tried before giving up (Enter then falls back
 * to plain geocoding).
 */
async function fetchSuggestions(maps, map, input, tokenRef) {
  const places = maps.places;
  const bounds = map.getBounds?.();

  if (places?.AutocompleteSuggestion?.fetchAutocompleteSuggestions) {
    try {
      tokenRef.current ??= new places.AutocompleteSessionToken();

      const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input,
        sessionToken: tokenRef.current,
        ...(bounds ? { locationBias: bounds } : {}),
      });

      return (suggestions ?? [])
        .map((item) => item.placePrediction)
        .filter(Boolean)
        .slice(0, MAX_SUGGESTIONS)
        .map((prediction) => ({
          id: prediction.placeId,
          main: prediction.mainText?.text ?? prediction.text?.text ?? '',
          secondary: prediction.secondaryText?.text ?? '',
          prediction,
        }));
    } catch {
      // Places (new) is not enabled on this key — try the legacy service.
    }
  }

  if (places?.AutocompleteService) {
    return new Promise((resolve) => {
      new places.AutocompleteService().getPlacePredictions(
        { input, ...(bounds ? { bounds } : {}) },
        (predictions, status) => {
          if (status !== places.PlacesServiceStatus.OK || !predictions) {
            resolve([]);

            return;
          }

          resolve(predictions.slice(0, MAX_SUGGESTIONS).map((prediction) => ({
            id: prediction.place_id,
            placeId: prediction.place_id,
            main: prediction.structured_formatting?.main_text ?? prediction.description,
            secondary: prediction.structured_formatting?.secondary_text ?? '',
          })));
        },
      );
    });
  }

  return [];
}

/** First photo of a place, from whichever Places API answered. */
function photoUrl(photo) {
  if (!photo) return '';

  try {
    const options = { maxWidth: 320, maxHeight: 320 };

    // `getURI` is the new API, `getUrl` the legacy one.
    return photo.getURI?.(options) || photo.getUrl?.(options) || '';
  } catch {
    return '';
  }
}

/** Turns a chosen suggestion into coordinates. */
async function resolveSuggestion(maps, map, item) {
  if (item.prediction?.toPlace) {
    const place = item.prediction.toPlace();

    await place.fetchFields({
      fields: [
        'location',
        'viewport',
        'displayName',
        'formattedAddress',
        'photos',
        'rating',
        'userRatingCount',
      ],
    });

    return {
      location: place.location,
      viewport: place.viewport,
      name: place.displayName || item.main,
      address: place.formattedAddress || item.secondary,
      photo: photoUrl(place.photos?.[0]),
      rating: place.rating ?? null,
      ratingCount: place.userRatingCount ?? null,
    };
  }

  if (maps.places?.PlacesService && item.placeId) {
    return new Promise((resolve) => {
      new maps.places.PlacesService(map).getDetails(
        {
          placeId: item.placeId,
          fields: ['geometry', 'name', 'formatted_address', 'photos', 'rating', 'user_ratings_total'],
        },
        (place, status) => {
          if (status !== maps.places.PlacesServiceStatus.OK || !place?.geometry) {
            resolve(null);

            return;
          }

          resolve({
            location: place.geometry.location,
            viewport: place.geometry.viewport,
            name: place.name || item.main,
            address: place.formatted_address || item.secondary,
            photo: photoUrl(place.photos?.[0]),
            rating: place.rating ?? null,
            ratingCount: place.user_ratings_total ?? null,
          });
        },
      );
    });
  }

  return null;
}

/** Free-text search for when autocomplete is unavailable or nothing was picked. */
function geocode(maps, geocoderRef, address) {
  geocoderRef.current ??= new maps.Geocoder();

  return new Promise((resolve) => {
    geocoderRef.current.geocode({ address }, (results, status) => {
      if (status !== 'OK' || !results?.[0]) {
        resolve(null);

        return;
      }

      resolve({
        location: results[0].geometry.location,
        viewport: results[0].geometry.viewport,
        name: results[0].formatted_address?.split(',')[0] || address,
        address: results[0].formatted_address || '',
      });
    });
  });
}

/**
 * Place search overlaid on a Google map: type a place, pick a suggestion (or
 * press Enter) and the map flies there.
 */
export default function MapSearchBox({ map, onPlaceSelected, placeholder = 'Search a place' }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [highlighted, setHighlighted] = useState(-1);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const tokenRef = useRef(null);
  const geocoderRef = useRef(null);
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const flightRef = useRef([]);
  // Guards against a slow request overwriting the results of a newer one.
  const requestRef = useRef(0);

  // Debounced: predictions are only asked for once typing pauses.
  const search = (value) => {
    clearTimeout(timerRef.current);

    const maps = window.google?.maps;
    const input = value.trim();

    if (!maps || !map || input.length < 2) {
      // Bumping the id discards anything already in flight.
      requestRef.current += 1;
      setSuggestions([]);
      setHighlighted(-1);

      return;
    }

    timerRef.current = setTimeout(() => {
      const requestId = ++requestRef.current;

      fetchSuggestions(maps, map, input, tokenRef).then((next) => {
        if (requestRef.current !== requestId) return;

        setSuggestions(next);
        setHighlighted(-1);
      });
    }, DEBOUNCE_MS);
  };

  useEffect(() => () => {
    clearTimeout(timerRef.current);
    flightRef.current.forEach(clearTimeout);
  }, []);

  const applyResult = (result) => {
    const position = coords(result?.location);

    if (!result || !position) {
      setMessage('No place found');

      return;
    }

    setMessage('');
    // Clear any marker still standing before the flight, then land the new one
    // as the map arrives, so the pin drops onto a settled view.
    onPlaceSelected?.(null);

    const flight = flyTo(map, position, result.viewport, flightRef);

    flightRef.current.push(setTimeout(() => {
      // The marker is what actually answers "where is this?" — moving the map
      // alone leaves the place somewhere mid-screen, unmarked.
      onPlaceSelected?.({
        ...position,
        name: result.name || '',
        address: result.address || '',
        photo: result.photo || '',
        rating: result.rating ?? null,
        ratingCount: result.ratingCount ?? null,
      });
    }, Math.max(0, flight - 120)));

    setOpen(false);
    inputRef.current?.blur();
  };

  const choose = async (item) => {
    const maps = window.google?.maps;

    if (!maps || !map) return;

    setQuery([item.main, item.secondary].filter(Boolean).join(', '));
    setOpen(false);
    setBusy(true);

    let result = await resolveSuggestion(maps, map, item);

    // A suggestion Places could not expand still resolves by name.
    result ??= await geocode(maps, geocoderRef, [item.main, item.secondary].filter(Boolean).join(', '));

    // Session tokens cover one search, from typing through to the pick.
    tokenRef.current = null;
    setBusy(false);
    applyResult(result);
  };

  const submit = async () => {
    const maps = window.google?.maps;
    const input = query.trim();

    if (!maps || !map || !input) return;

    if (highlighted >= 0 && suggestions[highlighted]) {
      choose(suggestions[highlighted]);

      return;
    }

    setBusy(true);
    const result = suggestions[0]
      ? await resolveSuggestion(maps, map, suggestions[0])
      : null;
    setBusy(false);
    applyResult(result ?? await geocode(maps, geocoderRef, input));
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submit();

      return;
    }

    if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();

      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (suggestions.length === 0) return;

    event.preventDefault();
    setOpen(true);
    setHighlighted((current) => {
      const step = event.key === 'ArrowDown' ? 1 : -1;

      return (current + step + suggestions.length) % suggestions.length;
    });
  };

  const clear = () => {
    flightRef.current.forEach(clearTimeout);
    flightRef.current = [];
    setQuery('');
    search('');
    setMessage('');
    onPlaceSelected?.(null);
    inputRef.current?.focus();
  };

  const showList = open && suggestions.length > 0;

  return (
    <div
      className="absolute left-3 top-3 z-20 w-[min(340px,calc(100%-24px))]"
      // Clicks here must not reach the map, which would drop a pin behind it.
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <div
        className={`flex items-center gap-2 border border-black/5 bg-white px-3 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.45)] transition-[border-radius] ${
          showList ? 'rounded-t-xl' : 'rounded-xl'
        }`}
      >
        {busy ? (
          <IconLoader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
        ) : (
          <IconSearch className="h-4 w-4 shrink-0 text-gray-400" />
        )}

        <input
          ref={inputRef}
          type="text"
          value={query}
          placeholder={placeholder}
          aria-label="Search a place on the map"
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            search(event.target.value);
            setMessage('');
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className="h-10 min-w-0 flex-1 bg-transparent text-[13px] text-gray-900 outline-none placeholder:text-gray-400"
        />

        {query ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="shrink-0 rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <IconX className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {showList ? (
        <ul className="max-h-[260px] overflow-y-auto rounded-b-xl border border-t-0 border-black/5 bg-white py-1 shadow-[0_18px_36px_-16px_rgba(15,23,42,0.45)]">
          {suggestions.map((item, index) => (
            <li key={item.id ?? `${item.main}-${index}`}>
              <button
                type="button"
                // mousedown fires before the input's blur closes this list.
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(item);
                }}
                onMouseEnter={() => setHighlighted(index)}
                className={`flex w-full items-start gap-2 px-3 py-2 text-left transition-colors ${
                  highlighted === index ? 'bg-primary/5' : 'hover:bg-gray-50'
                }`}
              >
                <IconSearch className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-300" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-semibold text-gray-900">
                    {item.main}
                  </span>
                  {item.secondary ? (
                    <span className="block truncate text-[11px] text-gray-400">{item.secondary}</span>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {message && !showList ? (
        <p className="mt-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-[11px] font-medium text-gray-500 shadow-sm">
          {message}
        </p>
      ) : null}
    </div>
  );
}
