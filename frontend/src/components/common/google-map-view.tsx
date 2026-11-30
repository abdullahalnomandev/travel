'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  IconCamera,
  IconChevronRight,
  IconCurrentLocation,
  IconLoader2,
  IconMapPin,
  IconNavigation,
  IconSearch,
  IconX,
} from '@tabler/icons-react';
import MapSearchBox from '@/components/common/map-search-box';

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

/** Hides the business / community POI clutter Google shows by default. */
const CLEAN_MAP_STYLES = [
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];

let loaderPromise = null;

function loadGoogleMaps() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.maps) return Promise.resolve(window.google.maps);

  loaderPromise ??= new Promise((resolve, reject) => {
    // Google's recommended async pattern: the callback fires once the API is ready.
    const callbackName = '__initGoogleMapsView';

    window[callbackName] = () => {
      resolve(window.google.maps);
      delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places,geocoding&loading=async&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      loaderPromise = null;
      delete window[callbackName];
      reject(new Error('Failed to load Google Maps'));
    };
    document.head.appendChild(script);
  });

  return loaderPromise;
}

/** Teardrop pin, numbered to match the itinerary steps. */
const PIN_PATH = 'M12 0C5.373 0 0 5.373 0 12c0 8.4 10.05 20.4 11.1 21.6a1.2 1.2 0 0 0 1.8 0C13.95 32.4 24 20.4 24 12 24 5.373 18.627 0 12 0z';

/** Pixels the focused pin sits below centre, so its card clears the top edge. */
const HOVER_CARD_CLEARANCE = 110;

/**
 * Frames every point. Called on load and again once the container has real
 * dimensions, so the map never opens on an arbitrary spot in the ocean.
 */
function fitAllPoints(maps, map, points, zoom) {
  if (!map || points.length === 0) return false;

  if (points.length === 1) {
    map.setCenter({ lat: Number(points[0].lat), lng: Number(points[0].lng) });
    map.setZoom(Math.max(zoom, 13));

    return true;
  }

  const bounds = new maps.LatLngBounds();
  points.forEach((point) => bounds.extend({ lat: Number(point.lat), lng: Number(point.lng) }));
  map.fitBounds(bounds, 64);

  return true;
}

function pinIcon(maps, highlighted) {
  return {
    path: PIN_PATH,
    fillColor: highlighted ? '#030712' : '#111827',
    fillOpacity: 1,
    strokeColor: '#ffffff',
    strokeWeight: 3,
    scale: highlighted ? 1.45 : 1.15,
    anchor: new maps.Point(12, 34),
    labelOrigin: new maps.Point(12, 12),
  };
}

/** Google's own signal for a place worth flagging on the card. */
function isPopular(place) {
  if (!place?.rating) return false;

  return place.rating >= 4.3 && (place.ratingCount ?? 0) >= 500;
}

function summarize(text, limit = 150) {
  const plain = String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  if (!plain) return '';

  return plain.length > limit ? `${plain.slice(0, limit).trimEnd()}…` : plain;
}

/**
 * Google map rendered through the Maps JavaScript API so POI labels can be
 * styled away.
 *
 * Optionally renders numbered pins, lets a click drop a new one (`onMapClick`),
 * and reports hover so a caller can show that pin's details.
 */
export default function GoogleMapView({
  place,
  zoom = 10,
  points = [],
  onMapClick,
  onPointClick,
  onPointHover,
  activePointNumber = null,
  focusPointNumber = null,
  fitToPoints = true,
  showHoverCard = false,
  showSearch = false,
  /** How-it-works embed: no zoom, camera, or gesture chrome */
  compact = false,
}) {
  const shellRef = useRef(null);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const overlayRef = useRef(null);
  const handlersRef = useRef({});
  const pointsRef = useRef(points);
  const hasFittedRef = useRef(false);
  const [status, setStatus] = useState('loading');
  // Mirrors the map instance into state so overlays (the search box) mount once
  // the async API has actually created it.
  const [mapInstance, setMapInstance] = useState(null);
  // The card lives in one of Google's own map panes, so it is moved by the same
  // transform as the markers instead of being re-positioned by React each frame.
  const cardOverlayRef = useRef(null);
  const [cardNode, setCardNode] = useState(null);
  const [cardVisible, setCardVisible] = useState(false);
  // Lags behind the active point so the card keeps showing the previous stop
  // until it has faded out, instead of swapping content mid-fade.
  const [displayNumber, setDisplayNumber] = useState(null);
  const lastFocusRef = useRef(null);
  // The place picked from the search box, marked on the map until it is used.
  const [searchPlace, setSearchPlace] = useState(null);
  const searchOverlayRef = useRef(null);
  const [searchNode, setSearchNode] = useState(null);

  // Keeps map listeners pointing at the latest callbacks without re-creating them.
  useEffect(() => {
    handlersRef.current = { onMapClick, onPointClick, onPointHover };
    pointsRef.current = points;
  }, [onMapClick, onPointClick, onPointHover, points]);

  // Create the map once, centring on the tour's place.
  useEffect(() => {
    if (!containerRef.current) return undefined;

    let cancelled = false;
    setStatus('loading');

    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;

        const initialPoints = pointsRef.current;
        const firstPoint = initialPoints[0];

        mapRef.current ??= new maps.Map(containerRef.current, {
          zoom,
          center: firstPoint
            ? { lat: Number(firstPoint.lat), lng: Number(firstPoint.lng) }
            : { lat: 20, lng: 0 },
          styles: CLEAN_MAP_STYLES,
          clickableIcons: false,
          ...(compact
            ? {
                disableDefaultUI: true,
                zoomControl: false,
                mapTypeControl: false,
                scaleControl: false,
                streetViewControl: false,
                rotateControl: false,
                fullscreenControl: false,
                keyboardShortcuts: false,
                scrollwheel: false,
                gestureHandling: 'none',
                draggable: false,
                cameraControl: false,
              }
            : {
                mapTypeControl: false,
                streetViewControl: false,
                fullscreenControl: false,
                scrollwheel: true,
                gestureHandling: 'greedy',
              }),
        });

        setMapInstance(mapRef.current);

        // Projection helper: converts between coordinates and container pixels.
        if (!overlayRef.current) {
          const overlay = new maps.OverlayView();
          overlay.onAdd = () => { };
          overlay.draw = () => { };
          overlay.onRemove = () => { };
          overlay.setMap(mapRef.current);
          overlayRef.current = overlay;
        }

        mapRef.current.addListener('dragstart', () => {
          hasFittedRef.current = true;
        });

        mapRef.current.addListener('click', (event) => {
          // Placing a pin by hand means this view is deliberate: stop re-framing
          // to fit every point, which would zoom straight back out.
          hasFittedRef.current = true;

          handlersRef.current.onMapClick?.({
            lat: event.latLng.lat(),
            lng: event.latLng.lng(),
          });
        });

        // Points already position the map; otherwise geocode the place name.
        if (initialPoints.length > 0) {
          hasFittedRef.current = fitAllPoints(maps, mapRef.current, initialPoints, zoom);

          // Re-frame once the container has its real size: fitBounds is a no-op
          // while the map is still 0×0, which is what left it on open water.
          maps.event.addListenerOnce(mapRef.current, 'idle', () => {
            fitAllPoints(maps, mapRef.current, pointsRef.current, zoom);
            hasFittedRef.current = true;
          });

          setStatus('ready');
          return;
        }

        const query = String(place || '').trim();

        if (!query) {
          setStatus('ready');
          return;
        }

        new maps.Geocoder().geocode({ address: query }, (results, geocodeStatus) => {
          if (cancelled || !mapRef.current) return;

          if (geocodeStatus === 'OK' && results?.[0]) {
            mapRef.current.setCenter(results[0].geometry.location);
            mapRef.current.setZoom(zoom);
            setStatus('ready');
          } else {
            // Still usable for dropping pins, just not centred on the place.
            setStatus('ready');
          }
        });
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [place, zoom, compact]);

  // Let Google Maps handle wheel zoom, but don't bubble the event to the page.
  useEffect(() => {
    const map = mapRef.current;

    if (!map || status !== 'ready') return undefined;

    const mapDiv = map.getDiv?.();
    const shell = shellRef.current;

    if (!mapDiv) return undefined;

    const stopPageScroll = (event) => {
      event.stopPropagation();
    };

    const shellOptions = { passive: true };
    const mapOptions = { passive: true };

    mapDiv.addEventListener('wheel', stopPageScroll, mapOptions);
    shell?.addEventListener('wheel', stopPageScroll, shellOptions);

    return () => {
      mapDiv.removeEventListener('wheel', stopPageScroll, mapOptions);
      shell?.removeEventListener('wheel', stopPageScroll, shellOptions);
    };
  }, [status, mapInstance]);

  // Redraw pins whenever the list or the highlighted pin changes.
  useEffect(() => {
    const maps = window.google?.maps;

    if (!maps || !mapRef.current) return;

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = points.map((point) => {
      const highlighted = point.number === activePointNumber;

      const marker = new maps.Marker({
        position: { lat: Number(point.lat), lng: Number(point.lng) },
        map: mapRef.current,
        icon: pinIcon(maps, highlighted),
        label: {
          text: String(point.number),
          color: '#ffffff',
          fontSize: '11px',
          fontWeight: '700',
        },
        title: point.title || `Point ${point.number}`,
        zIndex: highlighted ? 999 : point.number,
      });

      marker.addListener('click', () => handlersRef.current.onPointClick?.(point));
      marker.addListener('mouseover', () => handlersRef.current.onPointHover?.(point));
      marker.addListener('mouseout', () => handlersRef.current.onPointHover?.(null));

      return marker;
    });

    // Re-frame when the set of points changes (a pin added or removed).
    if (fitToPoints && points.length > 0 && !hasFittedRef.current) {
      hasFittedRef.current = fitAllPoints(maps, mapRef.current, points, zoom);
    }
  }, [points, activePointNumber, fitToPoints, zoom, showHoverCard, status]);

  /**
   * Switching stops runs as a sequence rather than all at once: the current card
   * fades out, the map glides to the next pin, then that pin's card fades in.
   */
  useEffect(() => {
    const maps = window.google?.maps;
    const activeNumber = focusPointNumber ?? activePointNumber;

    if (!maps || !mapRef.current || activeNumber === null) {
      const hide = setTimeout(() => setCardVisible(false), 0);

      return () => clearTimeout(hide);
    }

    const target = points.find((point) => point.number === activeNumber);

    if (!target) return undefined;

    const shouldPan = focusPointNumber !== null && focusPointNumber !== lastFocusRef.current;
    lastFocusRef.current = focusPointNumber;

    const timers = [];

    // 1. Hide whatever card is showing.
    timers.push(setTimeout(() => setCardVisible(false), 0));

    // 2. Swap in the target's content while hidden, then glide to it.
    timers.push(setTimeout(() => {
      setDisplayNumber(activeNumber);

      if (!shouldPan || !mapRef.current) return;

      const position = new maps.LatLng(Number(target.lat), Number(target.lng));
      const projection = overlayRef.current?.getProjection();

      if (!projection) {
        mapRef.current.panTo(position);

        return;
      }

      const pixel = projection.fromLatLngToContainerPixel(position);
      const targetCentre = projection.fromContainerPixelToLatLng(
        new maps.Point(pixel.x, pixel.y - HOVER_CARD_CLEARANCE),
      );

      mapRef.current.panTo(targetCentre ?? position);
    }, shouldPan ? 170 : 0));

    // 3. Reveal the target's card once the map has settled.
    timers.push(setTimeout(() => setCardVisible(true), shouldPan ? 620 : 140));

    return () => timers.forEach(clearTimeout);
  }, [focusPointNumber, activePointNumber, points, status]);

  // Mount the card into the map's float pane once, then just move its anchor.
  useEffect(() => {
    const maps = window.google?.maps;

    if (!maps || !mapRef.current || !showHoverCard || cardOverlayRef.current) return;

    const overlay = new maps.OverlayView();

    overlay.onAdd = function onAdd() {
      const node = document.createElement('div');
      node.style.position = 'absolute';
      node.style.willChange = 'transform';
      this.getPanes().floatPane.appendChild(node);
      overlay.node = node;
      setCardNode(node);
    };

    overlay.draw = function draw() {
      if (!overlay.node || !overlay.anchor) return;

      const pixel = this.getProjection()?.fromLatLngToDivPixel(overlay.anchor);

      if (!pixel) return;

      overlay.node.style.transform = `translate(${pixel.x}px, ${pixel.y}px)`;
    };

    overlay.onRemove = function onRemove() {
      overlay.node?.remove();
      overlay.node = null;
      setCardNode(null);
    };

    overlay.setMap(mapRef.current);
    cardOverlayRef.current = overlay;
  }, [showHoverCard, status]);

  // Point the card's anchor at the displayed stop.
  useEffect(() => {
    const maps = window.google?.maps;
    const overlay = cardOverlayRef.current;

    if (!maps || !overlay) return;

    const point = points.find((item) => item.number === displayNumber);

    overlay.anchor = point
      ? new maps.LatLng(Number(point.lat), Number(point.lng))
      : null;

    overlay.draw?.();
  }, [points, displayNumber, status]);

  // Mount the searched-place marker into the same float pane as the card.
  useEffect(() => {
    const maps = window.google?.maps;

    if (!maps || !mapRef.current || !showSearch || searchOverlayRef.current) return;

    const overlay = new maps.OverlayView();

    overlay.onAdd = function onAdd() {
      const node = document.createElement('div');
      node.style.position = 'absolute';
      node.style.willChange = 'transform';
      this.getPanes().floatPane.appendChild(node);
      overlay.node = node;
      setSearchNode(node);
    };

    overlay.draw = function draw() {
      if (!overlay.node || !overlay.anchor) return;

      const pixel = this.getProjection()?.fromLatLngToDivPixel(overlay.anchor);

      if (!pixel) return;

      overlay.node.style.transform = `translate(${pixel.x}px, ${pixel.y}px)`;
    };

    overlay.onRemove = function onRemove() {
      overlay.node?.remove();
      overlay.node = null;
      setSearchNode(null);
    };

    overlay.setMap(mapRef.current);
    searchOverlayRef.current = overlay;
  }, [showSearch, status]);

  // Google needs a resize nudge when the container grows (entering full screen).
  useEffect(() => {
    if (!containerRef.current || typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(() => {
      const maps = window.google?.maps;

      if (!mapRef.current || !maps) return;

      const center = mapRef.current.getCenter();
      maps.event.trigger(mapRef.current, 'resize');

      if (!hasFittedRef.current && pointsRef.current.length > 0) {
        hasFittedRef.current = fitAllPoints(maps, mapRef.current, pointsRef.current, zoom);
      } else {
        mapRef.current.setCenter(center);
      }
    });

    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, [zoom]);

  const activePoint = showHoverCard
    ? points.find((point) => point.number === displayNumber) ?? null
    : null;

  // Shared by the needle and the card's button.
  const addSearchedPoint = () => {
    if (!searchPlace) return;

    hasFittedRef.current = true;
    handlersRef.current.onMapClick?.({
      lat: searchPlace.lat,
      lng: searchPlace.lng,
      title: searchPlace.name,
    });
  };

  const selectPlace = (found) => {
    // A search result is a chosen view too — keep the map where it landed.
    if (found) hasFittedRef.current = true;

    setSearchPlace(found);
  };

  // Once a pin exists on the searched spot the marker has done its job.
  const searchPin = searchPlace && points.some((point) => (
    Math.abs(Number(point.lat) - searchPlace.lat) < 1e-6
    && Math.abs(Number(point.lng) - searchPlace.lng) < 1e-6
  )) ? null : searchPlace;

  useEffect(() => {
    const maps = window.google?.maps;
    const overlay = searchOverlayRef.current;

    if (!maps || !overlay) return;

    overlay.anchor = searchPin ? new maps.LatLng(searchPin.lat, searchPin.lng) : null;
    overlay.draw?.();
  }, [searchPin, status]);


  return (
    <div
      ref={shellRef}
      className={`relative h-full w-full overflow-hidden overscroll-contain touch-manipulation${
        compact
          ? " [&_.gm-bundled-control]:hidden [&_.gm-svpc]:hidden [&_.gmnoprint button]:hidden"
          : ""
      }`}
    >
      <div ref={containerRef} className={`h-full w-full ${onMapClick ? 'cursor-crosshair' : ''}`} />

      {showSearch && mapInstance ? (
        <MapSearchBox map={mapInstance} onPlaceSelected={selectPlace} />
      ) : null}

      {activePoint && cardNode
        ? createPortal(
          <div
            className={`pointer-events-none absolute bottom-[46px] left-0 w-[248px] transition-[opacity,transform] duration-300 ease-out ${cardVisible ? 'opacity-100' : 'opacity-0'
              }`}
            style={{
              // Only opacity and scale animate; the pane transform handles
              // movement, so the card tracks its pin exactly while panning.
              transform: `translate(-50%, 0) scale(${cardVisible ? 1 : 0.96})`,
              transformOrigin: 'bottom center',
            }}
          >
            <div className="map-hover-card overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[0_12px_32px_-8px_rgba(15,23,42,0.28)]">
              {activePoint.image ? (
                <div className="relative h-[112px] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={activePoint.image} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0" />
                </div>
              ) : null}

              <div className="p-3.5">
                <p className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-900 text-[10px] font-bold text-white">
                    {activePoint.number}
                  </span>
                  <span className="truncate text-[13px] font-bold leading-tight text-gray-900">
                    {activePoint.title || `Point ${activePoint.number}`}
                  </span>
                </p>
                {activePoint.description ? (
                  <p className="mt-2 line-clamp-3 text-[12px] leading-[1.65] text-gray-500">
                    {summarize(activePoint.description)}
                  </p>
                ) : null}
              </div>
            </div>

            <span className="mx-auto -mt-1 block h-3 w-3 rotate-45 rounded-[3px] border-b border-r border-black/5 bg-white shadow-[3px_3px_8px_-4px_rgba(15,23,42,0.28)]" />
          </div>,
          cardNode,
        )
        : null}

      {searchPin && searchNode
        ? createPortal(
          <div className="group absolute left-0 top-0 h-0 w-0">
            {/*
              Every animated element is wrapped in a plain positioning span:
              keyframes set `transform`, which would otherwise wipe out the
              centring translate and drift the pulse off the actual spot.
            */}
            {/* Tight ground glow — small enough to read as light, not smear. */}
            <span className="pointer-events-none absolute left-0 top-0 z-0 block h-[44px] w-[44px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(17,24,39,0.28)_0%,rgba(17,24,39,0.08)_55%,rgba(17,24,39,0)_75%)]" />

            {/*
              Ripples. The centring translate is a static utility and the
              keyframes only touch size/opacity, so the rings stay pinned to the
              coordinates while they spread.

              `pointer-events-none` is load-bearing: without it an expanding ring
              sweeps under a resting cursor and flickers the group's hover state
              on and off, and swallows map clicks around the pin.
            */}
            {['', 'map-pin-ripple--2', 'map-pin-ripple--3'].map((lag) => (
              <span
                key={lag || 'lead'}
                className={`map-pin-ripple ${lag} pointer-events-none absolute left-0 top-0 z-0 block h-0 w-0 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gray-900/35`}
              />
            ))}

            {/* Ground shadow, sitting exactly under the pin's tip. */}
            <span className="pointer-events-none absolute left-0 top-0 z-0 block -translate-x-1/2 -translate-y-1/2">
              <span className="map-pin-shadow block h-[6px] w-[20px] rounded-[50%] bg-gray-900 blur-[3px]" />
            </span>

            {/*
              Card and pin are one stacked column whose bottom edge is the
              coordinates — so they cannot drift apart, and they arrive together.
            */}
            <div className="absolute bottom-0 left-0 z-10 -translate-x-1/2">
              <div className="map-pin-drop origin-bottom">
                {/*
                  The column is as wide as the card, so it must not take the
                  pointer — only the card and the pin itself do, leaving the
                  empty space beside the pin clickable as map.
                */}
                <div className="pointer-events-none flex flex-col items-center">
                  <div className="pointer-events-auto relative w-[312px] overflow-hidden rounded-[22px] border border-black/5 bg-white p-2.5 shadow-[0_24px_50px_-18px_rgba(15,23,42,0.6)]">
                    <span className="map-pin-sheen pointer-events-none absolute inset-y-0 left-0 block w-16 bg-gradient-to-r from-transparent via-gray-900/8 to-transparent" />

                    <button
                      type="button"
                      aria-label="Dismiss this result"
                      className="absolute right-2.5 top-2.5 z-10 rounded-full bg-gray-100 p-1.5 text-gray-400 transition hover:bg-gray-200 hover:text-gray-700"
                      onMouseDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSearchPlace(null);
                      }}
                    >
                      <IconX className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </button>

                    <div className="relative flex gap-2.5">
                      {searchPin.photo ? (
                        <span className="relative block h-[92px] w-[92px] shrink-0 overflow-hidden rounded-2xl bg-gray-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={searchPin.photo} alt="" className="h-full w-full object-cover" />
                          {isPopular(searchPin) ? (
                            <span className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1 rounded-full bg-gray-900/85 px-1.5 py-[3px] text-[8px] font-bold text-white backdrop-blur-sm">
                              <IconCamera className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">Popular spot</span>
                            </span>
                          ) : null}
                        </span>
                      ) : null}

                      <div className="min-w-0 flex-1 pr-6">
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-[3px] text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-gray-800">
                          <IconSearch className="h-2.5 w-2.5 shrink-0" strokeWidth={3} />
                          Search result
                        </span>

                        <p className="mt-1.5 truncate text-[16px] font-extrabold leading-tight tracking-[-0.01em] text-gray-900">
                          {searchPin.name || 'Searched place'}
                        </p>

                        {searchPin.address ? (
                          <p className="mt-1 flex items-start gap-1 text-[10.5px] leading-[1.45] text-gray-500">
                            <IconMapPin className="mt-[1px] h-3 w-3 shrink-0 text-gray-400" />
                            <span className="line-clamp-2">{searchPin.address}</span>
                          </p>
                        ) : null}

                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-[3px] text-[10px] font-semibold text-gray-500">
                          <IconCurrentLocation className="h-3 w-3 shrink-0 text-gray-400" />
                          {searchPin.lat.toFixed(5)}, {searchPin.lng.toFixed(5)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="relative mt-2.5 flex w-full items-center gap-2 rounded-full bg-gray-900 px-3.5 py-2.5 text-white shadow-[0_10px_20px_-10px_rgba(15,23,42,0.45)] transition-[filter,transform] duration-300 hover:bg-gray-800 active:scale-[0.99]"
                      onMouseDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        addSearchedPoint();
                      }}
                    >
                      <IconNavigation className="h-4 w-4 shrink-0 fill-current" />
                      <span className="flex-1 text-center text-[13px] font-extrabold tracking-[-0.01em]">
                        Add as map point
                      </span>
                      <IconChevronRight className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`Add ${searchPin.name || 'this place'} as a map point`}
                    className="pointer-events-auto mt-2.5 block"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      addSearchedPoint();
                    }}
                  >
                    <svg
                      width="38"
                      height="55.1"
                      viewBox="0 0 40 58"
                      fill="none"
                      // `block`: an inline svg leaves descender space below it,
                      // which would lift the tip off the coordinates.
                      //
                      // Deliberately no hover transform: scaling the svg makes
                      // the browser re-render its drop-shadow filter heavier, so
                      // the pin appeared to darken whenever the cursor crossed it.
                      className="block"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <defs>
                        <linearGradient id="mapSearchPinBody" x1="8" y1="6" x2="32" y2="40" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#4b5563" />
                          <stop offset="0.5" stopColor="#111827" />
                          <stop offset="1" stopColor="#030712" />
                        </linearGradient>
                        <filter id="mapSearchPinShadow" x="-60%" y="-20%" width="220%" height="170%">
                          <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#0f172a" floodOpacity="0.42" />
                        </filter>
                      </defs>

                      {/*
                        White rim and gold body are two fills, not a stroke: the
                        rim is the larger teardrop showing through around the
                        smaller one, so there is no seam anywhere on the outline.
                      */}
                      <path
                        d="M4.31 26.25 20 58l15.69-31.75a17.5 17.5 0 1 0-31.38 0z"
                        fill="#ffffff"
                        filter="url(#mapSearchPinShadow)"
                      />
                      <path
                        d="M6.72 24.32 20 54.6l13.28-30.28a14.5 14.5 0 1 0-26.56 0z"
                        fill="url(#mapSearchPinBody)"
                      />
                      <path d="M20 11.7v13.6M13.2 18.5h13.6" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          searchNode,
        )
        : null}

      {status !== 'ready' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gray-50 text-sm text-gray-400">
          {status === 'loading' ? (
            <>
              <IconLoader2 className="h-5 w-5 animate-spin" />
              Loading map…
            </>
          ) : (
            <>
              <IconMapPin className="h-5 w-5" />
              Map could not be loaded.
            </>
          )}
        </div>
      )}
    </div>
  );
}
