import { renderToStaticMarkup } from "react-dom/server";
import type { IconType } from "react-icons";
import { FaMountain, FaPersonWalkingLuggage } from "react-icons/fa6";
import { GiStoneBridge } from "react-icons/gi";

const PIN_PATH =
  "M18 1C9.2 1 2.5 7.7 2.5 16.5c0 11.5 15.5 24.5 15.5 26S33.5 28 33.5 16.5C33.5 7.7 26.8 1 18 1z";

/** Nest a full icon SVG so viewBox + fill work inside the map pin. */
function nestedIconSvg(Icon: IconType, size = 16, y = 10): string {
  const raw = renderToStaticMarkup(<Icon size={size} color="#ffffff" aria-hidden />);
  const viewBox = raw.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 24 24";
  const open = raw.indexOf(">");
  const close = raw.lastIndexOf("</svg>");
  if (open === -1 || close === -1) return "";

  let paths = raw.slice(open + 1, close);
  paths = paths.replace(/currentColor/g, "#ffffff");

  const x = (36 - size) / 2;
  return `<svg x="${x.toFixed(2)}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}" fill="#ffffff" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
}

function mapPinWithNestedIcon(maps: typeof google.maps, nestedIcon: string): google.maps.Icon {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
    <path d="${PIN_PATH}" fill="#18181b" stroke="#fff" stroke-width="1.5"/>
    ${nestedIcon}
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new maps.Size(36, 44),
    anchor: new maps.Point(18, 42),
  };
}

/** Bus stop #1 — Ráðhúsið City Hall pick-up */
export function pickupStopIcon(maps: typeof google.maps): google.maps.Icon {
  return mapPinWithNestedIcon(maps, nestedIconSvg(FaPersonWalkingLuggage, 15, 11));
}

/** Seltún Geothermal Area — hill */
export function hillStopIcon(maps: typeof google.maps): google.maps.Icon {
  return mapPinWithNestedIcon(maps, nestedIconSvg(FaMountain, 15, 11));
}

/** Bridge Between Continents — connector */
export function bridgeStopIcon(maps: typeof google.maps): google.maps.Icon {
  return mapPinWithNestedIcon(maps, nestedIconSvg(GiStoneBridge, 16, 10));
}

export function meetingStopIcon(
  maps: typeof google.maps,
  marker: "pickup" | "hill" | "bridge",
): google.maps.Icon {
  if (marker === "hill") return hillStopIcon(maps);
  if (marker === "bridge") return bridgeStopIcon(maps);
  return pickupStopIcon(maps);
}
