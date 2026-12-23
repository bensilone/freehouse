/** Shared plan geometry for radiant loops and electrical overlays. Feet, +X east, +Y north. */

export interface RadiantZone {
  id: string;
  x: number;
  y: number;
  w: number;
  d: number;
}

/** Conditioned slabs that get serpentine PEX. Closets stay off the loops. */
export const RADIANT_ZONES: RadiantZone[] = [
  { id: "kitchen", x: 1.2, y: 22.2, w: 22.4, d: 26.4 },
  { id: "living", x: 26.4, y: 1.2, w: 27.2, d: 22.4 },
  { id: "primary", x: 56.2, y: 36.2, w: 14.6, d: 12.6 },
  { id: "primaryBath", x: 73.1, y: 42.1, w: 5.8, d: 6.8 },
  { id: "bed1", x: 64.2, y: 26.1, w: 14.6, d: 7.8 },
  { id: "bed2", x: 64.2, y: 10.1, w: 14.6, d: 6.8 },
  { id: "bed3", x: 56.2, y: 1.1, w: 14.6, d: 6.8 },
  { id: "bath2", x: 69.1, y: 19.1, w: 9.8, d: 4.8 },
  { id: "bath3", x: 73.1, y: 1.0, w: 5.8, d: 3.2 },
  { id: "hall", x: 55.6, y: 10.2, w: 1.8, d: 23.6 },
  { id: "greenhouse", x: 1.1, y: 51.1, w: 12.8, d: 12.8 },
];

export const BEDS = [
  { id: "primary", x: 66.4, y: 38.9, w: 6.6, d: 7.1, head: "south" as const },
  { id: "bed1", x: 72.0, y: 32.15, w: 6.1, d: 5.1, head: "north" as const },
  { id: "bed2", x: 72.0, y: 15.15, w: 6.1, d: 5.1, head: "north" as const },
  { id: "bed3", x: 65.4, y: 6.4, w: 6.1, d: 4.6, head: "north" as const },
];

export function serpentine(zone: RadiantZone, spacing = 1.15): [number, number][] {
  const x0 = zone.x + 0.35;
  const x1 = zone.x + zone.w - 0.35;
  const y0 = zone.y + 0.35;
  const y1 = zone.y + zone.d - 0.35;
  if (x1 - x0 < 0.8 || y1 - y0 < 0.8) return [];
  const pts: [number, number][] = [];
  const vertical = zone.d >= zone.w;
  if (vertical) {
    let x = x0;
    let north = true;
    while (x <= x1 + 0.01) {
      pts.push([x, north ? y0 : y1], [x, north ? y1 : y0]);
      x += spacing;
      north = !north;
    }
  } else {
    let y = y0;
    let east = true;
    while (y <= y1 + 0.01) {
      pts.push([east ? x0 : x1, y], [east ? x1 : x0, y]);
      y += spacing;
      east = !east;
    }
  }
  return pts;
}

export const LIGHTS: [number, number][] = [
  [12, 30],
  [12, 40],
  [12.5, 28],
  [40, 8],
  [40, 16],
  [32, 27],
  [48, 27],
  [64, 42],
  [76, 45.5],
  [70, 30],
  [70, 13],
  [63, 4],
  [74, 21.5],
  [76, 2.4],
  [56.5, 22],
  [14, 10],
  [7.5, 57.5],
];

export const RECEPTACLES: [number, number][] = [
  [2.2, 36.5],
  [16.5, 48.4],
  [22.2, 48.4],
  [12.5, 40],
  [12.5, 28],
  [26.2, 8],
  [40, 2.2],
  [53.6, 12],
  [56.4, 42],
  [70.6, 42],
  [78.6, 45],
  [78.6, 30],
  [78.6, 13],
  [70.6, 2.2],
  [78.6, 2.2],
  [60.2, 22.6],
  [63.2, 22.6],
  [22.6, 4.5],
  [22.6, 8.5],
  [6.3, 3.3],
];
