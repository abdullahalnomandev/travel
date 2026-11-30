/** Google Maps JS loader + shared embed helpers. */

export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

export const CLEAN_MAP_STYLES = [
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
];

let loaderPromise: Promise<typeof google.maps> | null = null;

declare global {
  interface Window {
    __initGoogleMapsClient?: () => void;
  }
}

export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }
  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }

  loaderPromise ??= new Promise((resolve, reject) => {
    const callbackName = "__initGoogleMapsClient";
    window[callbackName] = () => {
      resolve(window.google.maps);
      delete window[callbackName];
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geocoding,geometry&loading=async&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      loaderPromise = null;
      delete window[callbackName];
      reject(new Error("Failed to load Google Maps"));
    };
    document.head.appendChild(script);
  });

  return loaderPromise;
}

export const COMPACT_MAP_OPTIONS: google.maps.MapOptions = {
  disableDefaultUI: true,
  zoomControl: false,
  mapTypeControl: false,
  scaleControl: false,
  streetViewControl: false,
  rotateControl: false,
  fullscreenControl: false,
  keyboardShortcuts: false,
  scrollwheel: false,
  gestureHandling: "none",
  draggable: false,
  clickableIcons: false,
};

export function carMarkerIcon(maps: typeof google.maps, heading: number): google.maps.Icon {
  return {
    path: maps.SymbolPath.FORWARD_CLOSED_ARROW,
    scale: 5,
    fillColor: "#0b2a1f",
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 1.5,
    rotation: heading,
  };
}

/** Top-down car in ink circle (matches step 3 live vehicle marker). */
export function journeyVehicleMarkerIcon(maps: typeof google.maps, heading: number): google.maps.Icon {
  const h = ((heading % 360) + 360) % 360;
  /* Extra viewBox padding so rotation never clips the circle on the Maps canvas. */
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
    <g transform="translate(20 20) rotate(${h})">
      <circle r="13" fill="#09090b" stroke="#ffffff" stroke-width="2.5"/>
      <g transform="translate(-12 -14)">
        <rect x="5" y="4" width="14" height="20" rx="3.5" fill="#ffffff"/>
        <rect x="7" y="7" width="10" height="5.5" rx="1.2" fill="#52525b" opacity="0.85"/>
        <rect x="7" y="17" width="10" height="4.5" rx="1.2" fill="#52525b" opacity="0.65"/>
      </g>
    </g>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new maps.Size(40, 40),
    anchor: new maps.Point(20, 20),
  };
}

export { meetingStopIcon, pickupStopIcon, hillStopIcon, bridgeStopIcon } from "@/lib/how-it-works-map-marker-icons";
