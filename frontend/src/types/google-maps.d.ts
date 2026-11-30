export {};

declare global {
  interface Window {
    google?: typeof google;
  }
}

declare namespace google {
  namespace maps {
    class Map {
      constructor(el: Element, opts?: unknown);
      fitBounds(bounds: unknown): void;
      setCenter(latLng: unknown): void;
      setZoom(zoom: number): void;
    }
    class Marker {
      constructor(opts?: unknown);
      setMap(map: Map | null): void;
    }
    class LatLng {
      constructor(lat: number, lng: number);
    }
    class LatLngBounds {
      extend(point: LatLng): void;
    }
    namespace places {
      class Autocomplete {
        constructor(input: HTMLInputElement, opts?: unknown);
        addListener(event: string, handler: () => void): void;
        getPlace(): unknown;
      }
    }
    namespace event {
      function clearInstanceListeners(instance: unknown): void;
    }
  }
}
