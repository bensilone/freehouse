import { BEDS, RADIANT_ZONES, serpentine } from "./mep";
import { DOORS, EQUIPMENT, GREENHOUSE, ROOMS, SLIDERS, WALL_T, WALLS, type Opening, type WallSeg } from "./plan";

export type PlanOverlay = "hydronics" | "electrical" | "hvac";

const SCALE = 8;
const M = 56;

function sx(x: number): number {
  return M + x * SCALE;
}
function sy(y: number): number {
  return M + (65 - y) * SCALE;
}

export function renderPlanSvg(overlays: Record<PlanOverlay, boolean>): string {
  const width = M * 2 + 80 * SCALE + 24;
  const height = M * 2 + 68 * SCALE;
  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="FreeHouse floor plan">`);
  parts.push(`<rect width="100%" height="100%" fill="#f7f3eb"/>`);
  parts.push(`<style>
    .room { fill: #fffdf8; stroke: none; }
    .label { font: 11px "Segoe UI", sans-serif; fill: #2a3138; text-anchor: middle; }
    .label.small { font-size: 9px; }
    .dim { font: 10px "Segoe UI", sans-serif; fill: #5c5348; text-anchor: middle; }
    .wall { stroke: #1d232b; stroke-width: ${WALL_T * SCALE}; stroke-linecap: square; fill: none; }
    .door { stroke: #8a5a32; stroke-width: 1.2; fill: none; }
    .window { stroke: #3d6f86; stroke-width: 1.4; fill: none; }
    .slider { stroke: #1f4f63; stroke-width: 1.6; fill: none; }
    .gap { stroke: #f7f3eb; stroke-width: ${WALL_T * SCALE + 1.2}; stroke-linecap: butt; fill: none; }
    .hydro { stroke: #d4652f; stroke-width: 1.6; fill: none; }
    .hydro-r { stroke: #1f8ea0; stroke-width: 1.4; fill: none; }
    .pex { stroke: #e23b2f; stroke-width: 1.15; fill: none; opacity: 0.95; }
    .elec { stroke: #c49212; stroke-width: 2.3; fill: none; }
    .elec-lt { stroke: #d4a400; stroke-width: 1.6; fill: none; }
    .elec-br { stroke: #e06a00; stroke-width: 1.5; fill: none; }
    .hvac { stroke: #5d7388; stroke-width: 3; fill: none; opacity: 0.8; }
    .bed { fill: #efe6d6; stroke: #6d6256; stroke-width: 1; }
    .cab { fill: none; stroke: #8a8175; }
  </style>`);

  for (const room of ROOMS) {
    const fill = room.id === "pool" ? "#b9dde4" : room.kind === "outdoor" ? "#efe4d4" : room.kind === "glass" ? "#e5f2ea" : "#fffdf8";
    parts.push(
      `<rect class="room" x="${sx(room.x)}" y="${sy(room.y + room.d)}" width="${room.w * SCALE}" height="${room.d * SCALE}" fill="${fill}"/>`,
    );
  }

  for (const wall of WALLS) parts.push(...wallPaths(wall));

  // Pool outline
  parts.push(`<rect x="${sx(30)}" y="${sy(46)}" width="${20 * SCALE}" height="${14 * SCALE}" fill="#8ec9d4" stroke="#1d232b" stroke-width="1.5"/>`);
  // Kitchen island, dining table, perimeter bases clear of the greenhouse door, and beds
  parts.push(`<rect class="cab" x="${sx(8.4)}" y="${sy(41.6)}" width="${8.2 * SCALE}" height="${3.2 * SCALE}"/>`);
  parts.push(`<rect class="cab" x="${sx(8.5)}" y="${sy(29.7)}" width="${8 * SCALE}" height="${3.4 * SCALE}"/>`);
  parts.push(`<rect class="cab" x="${sx(0.7)}" y="${sy(49.6)}" width="${3.6 * SCALE}" height="${2.15 * SCALE}"/>`);
  parts.push(`<rect class="cab" x="${sx(9.6)}" y="${sy(49.6)}" width="${14.2 * SCALE}" height="${2.15 * SCALE}"/>`);
  parts.push(`<rect class="cab" x="${sx(0.4)}" y="${sy(27.6)}" width="${2.15 * SCALE}" height="${5.2 * SCALE}"/>`);
  parts.push(`<rect class="cab" x="${sx(0.4)}" y="${sy(39.3)}" width="${2.15 * SCALE}" height="${4.6 * SCALE}"/>`);
  for (const bed of BEDS) {
    parts.push(
      `<rect class="bed" x="${sx(bed.x - bed.w / 2)}" y="${sy(bed.y + bed.d / 2)}" width="${bed.w * SCALE}" height="${bed.d * SCALE}"/>`,
    );
    const headY = bed.head === "south" ? bed.y - bed.d / 2 + 0.15 : bed.y + bed.d / 2 - 0.15;
    parts.push(
      `<rect x="${sx(bed.x - bed.w / 2)}" y="${sy(headY + 0.12)}" width="${bed.w * SCALE}" height="${0.28 * SCALE}" fill="#cbb28f" stroke="#6d6256" stroke-width="0.6"/>`,
    );
  }

  for (const door of DOORS) {
    const x = sx(door.x);
    const y = sy(door.y);
    const r = door.width * SCALE;
    const rad = (door.angle * Math.PI) / 180;
    const x2 = x + Math.cos(rad) * r;
    const y2 = y - Math.sin(rad) * r;
    const sweep = door.swing > 0 ? 1 : 0;
    const x3 = x + Math.cos(rad + (door.swing * Math.PI) / 2) * r;
    const y3 = y - Math.sin(rad + (door.swing * Math.PI) / 2) * r;
    parts.push(`<path class="door" d="M ${x} ${y} L ${x2} ${y2} A ${r} ${r} 0 0 ${sweep} ${x3} ${y3}"/>`);
  }

  for (const slider of SLIDERS) {
    const dx = slider.x2 - slider.x1;
    const dy = slider.y2 - slider.y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 0.28;
    const ny = (dx / len) * 0.28;
    parts.push(
      `<line class="slider" x1="${sx(slider.x1 + nx)}" y1="${sy(slider.y1 + ny)}" x2="${sx(slider.x2 + nx)}" y2="${sy(slider.y2 + ny)}"/>`,
    );
    parts.push(
      `<line class="slider" x1="${sx(slider.x1 - nx)}" y1="${sy(slider.y1 - ny)}" x2="${sx(slider.x2 - nx)}" y2="${sy(slider.y2 - ny)}"/>`,
    );
    const mx = (slider.x1 + slider.x2) / 2;
    const my = (slider.y1 + slider.y2) / 2;
    parts.push(`<line class="slider" x1="${sx(mx + nx)}" y1="${sy(my + ny)}" x2="${sx(mx - nx)}" y2="${sy(my - ny)}"/>`);
  }

  for (const room of ROOMS) {
    const spot = labelSpot(room);
    const cls = room.w < 6 || room.d < 6 ? "label small" : "label";
    if (spot.rotate) {
      parts.push(`<text class="${cls}" x="${spot.x}" y="${spot.y}" transform="rotate(-90 ${spot.x} ${spot.y})">${escapeXml(room.name)}</text>`);
      parts.push(`<text class="dim" x="${spot.x + 12}" y="${spot.y}" transform="rotate(-90 ${spot.x + 12} ${spot.y})">${room.w}' × ${room.d}'</text>`);
    } else {
      parts.push(`<text class="${cls}" x="${spot.x}" y="${spot.y}">${escapeXml(shortName(room))}</text>`);
      if (room.w >= 8 && room.d >= 6) {
        parts.push(`<text class="dim" x="${spot.x}" y="${spot.y + 12}">${room.w}' × ${room.d}'</text>`);
      }
    }
  }

  if (overlays.hydronics) {
    parts.push(`<path class="hydro" d="M ${sx(5.4)} ${sy(17)} L ${sx(11.4)} ${sy(17)} L ${sx(20)} ${sy(16)}"/>`);
    parts.push(`<path class="hydro-r" d="M ${sx(20)} ${sy(16)} L ${sx(11.4)} ${sy(16.4)}"/>`);
    parts.push(`<path class="hydro" d="M ${sx(11.4)} ${sy(17)} L ${sx(1.6)} ${sy(17.2)}"/>`);
    parts.push(`<path class="hydro" d="M ${sx(20)} ${sy(16)} L ${sx(60)} ${sy(22)}"/>`);
    parts.push(`<path class="hydro" d="M ${sx(20)} ${sy(18)} L ${sx(40)} ${sy(34)} L ${sx(52)} ${sy(38)}"/>`);
    parts.push(`<path class="hydro" d="M ${sx(12)} ${sy(17)} L ${sx(8)} ${sy(40)} L ${sx(7.2)} ${sy(51.2)}"/>`);
    for (const zone of RADIANT_ZONES) {
      const loop = serpentine(zone, zone.id === "hall" ? 0.7 : 1.2);
      if (loop.length < 2) continue;
      const d = loop.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${sx(x)} ${sy(y)}`).join(" ");
      parts.push(`<path class="pex" d="${d}"/>`);
    }
  }
  if (overlays.electrical) {
    parts.push(`<path class="elec" d="M ${sx(8)} ${sy(12)} L ${sx(8)} ${sy(44)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(18)} ${sy(8)} L ${sx(18)} ${sy(42)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(40)} ${sy(6)} L ${sx(40)} ${sy(18)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(62)} ${sy(10)} L ${sx(62)} ${sy(44)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(74)} ${sy(8)} L ${sx(74)} ${sy(42)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(8)} ${sy(12)} L ${sx(18)} ${sy(12)} L ${sx(18)} ${sy(6)} L ${sx(5)} ${sy(7.2)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(40)} ${sy(6)} L ${sx(40)} ${sy(3.2)} L ${sx(5)} ${sy(7.2)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(62)} ${sy(10)} L ${sx(74)} ${sy(10)} L ${sx(74)} ${sy(3.2)} L ${sx(5)} ${sy(7.2)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(5)} ${sy(7.2)} L ${sx(5.1)} ${sy(11.6)} L ${sx(5.4)} ${sy(17.2)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(5.1)} ${sy(11.6)} L ${sx(22.6)} ${sy(4.5)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(5.1)} ${sy(11.6)} L ${sx(22.6)} ${sy(8.5)}"/>`);
    parts.push(`<path class="elec" d="M ${sx(5.1)} ${sy(11.6)} L ${sx(6.3)} ${sy(3.3)}"/>`);
    parts.push(`<path class="elec-lt" d="M ${sx(5.1)} ${sy(11.6)} L ${sx(12)} ${sy(11.6)} L ${sx(12)} ${sy(40)}"/>`);
    parts.push(`<path class="elec-lt" d="M ${sx(12)} ${sy(22)} L ${sx(7.5)} ${sy(22)} L ${sx(7.5)} ${sy(57.5)}"/>`);
    parts.push(`<path class="elec-lt" d="M ${sx(12)} ${sy(16)} L ${sx(40)} ${sy(16)} L ${sx(40)} ${sy(8)}"/>`);
    parts.push(`<path class="elec-lt" d="M ${sx(40)} ${sy(16)} L ${sx(32)} ${sy(27)} L ${sx(48)} ${sy(27)}"/>`);
    parts.push(`<path class="elec-lt" d="M ${sx(40)} ${sy(16)} L ${sx(56.5)} ${sy(22)} L ${sx(64)} ${sy(42)} L ${sx(76)} ${sy(45.5)}"/>`);
    parts.push(`<path class="elec-lt" d="M ${sx(56.5)} ${sy(22)} L ${sx(70)} ${sy(30)} L ${sx(70)} ${sy(13)} L ${sx(63)} ${sy(4)}"/>`);
    parts.push(`<path class="elec-br" d="M ${sx(5.1)} ${sy(11.6)} L ${sx(2.2)} ${sy(22)} L ${sx(2.2)} ${sy(48)} L ${sx(22.2)} ${sy(48.2)}"/>`);
    parts.push(`<path class="elec-br" d="M ${sx(26.4)} ${sy(2.2)} L ${sx(53.6)} ${sy(2.2)} L ${sx(53.6)} ${sy(22)}"/>`);
    parts.push(`<path class="elec-br" d="M ${sx(56.4)} ${sy(36.4)} L ${sx(56.4)} ${sy(42)} L ${sx(70.6)} ${sy(48.6)}"/>`);
    parts.push(`<path class="elec-br" d="M ${sx(64.4)} ${sy(26.2)} L ${sx(78.6)} ${sy(33.6)}"/>`);
    parts.push(`<path class="elec-br" d="M ${sx(64.4)} ${sy(10.2)} L ${sx(78.6)} ${sy(16.6)}"/>`);
    parts.push(`<path class="elec-br" d="M ${sx(56.4)} ${sy(1.2)} L ${sx(70.6)} ${sy(7.6)}"/>`);
    parts.push(`<path class="elec-br" d="M ${sx(5.1)} ${sy(11.6)} L ${sx(40)} ${sy(22)} L ${sx(63.2)} ${sy(22.6)}"/>`);
  }
  if (overlays.hvac) {
    parts.push(`<path class="hvac" d="M ${sx(4)} ${sy(24)} L ${sx(22)} ${sy(24)}"/>`);
    parts.push(`<path class="hvac" d="M ${sx(40)} ${sy(4)} L ${sx(40)} ${sy(22)}"/>`);
    parts.push(`<path class="hvac" d="M ${sx(56.5)} ${sy(10)} L ${sx(56.5)} ${sy(34)}"/>`);
    parts.push(`<path class="hvac" d="M ${sx(60)} ${sy(30)} L ${sx(76)} ${sy(30)}"/>`);
  }

  for (const eq of EQUIPMENT.filter((e) => ["b300", "cdu", "buffer", "spa", "sauna"].includes(e.id))) {
    parts.push(
      `<rect x="${sx(eq.x)}" y="${sy(eq.y + eq.d)}" width="${eq.w * SCALE}" height="${eq.d * SCALE}" fill="none" stroke="#5c5348" stroke-dasharray="2 2"/>`,
    );
  }

  // Dimension strings
  dimH(parts, 0, 80, -2.2, `80'-0"`);
  dimV(parts, 0, 50, -3.2, `50'-0"`);
  dimH(parts, GREENHOUSE.x, GREENHOUSE.x + GREENHOUSE.w, 66.6, `15'-0"`);
  dimV(parts, 50, 65, -1.6, `15'-0"`);
  dimH(parts, 25, 55, 51.6, `30'-0" patio`);
  dimH(parts, 30, 50, 47.2, `20'-0" pool`);

  parts.push(`<text class="dim" x="${sx(40)}" y="${height - 16}">FreeHouse preliminary plan · 1 unit = 1 ft · wall thickness 6 in shown · not for construction</text>`);
  parts.push(`</svg>`);
  return parts.join("");
}

function shortName(room: { id: string; name: string }): string {
  if (room.id === "utility") return "Util.";
  if (room.id === "landing") return "Landing";
  if (room.id === "primaryCloset") return "P. Closet";
  if (room.id === "primaryBath") return "P. Bath";
  return room.name;
}

function labelSpot(room: { id: string; x: number; y: number; w: number; d: number }): { x: number; y: number; rotate?: boolean } {
  if (room.id === "utility") return { x: sx(-2.4), y: sy(10.5), rotate: true };
  if (room.id === "patio") return { x: sx(40), y: sy(28.2) };
  if (room.id === "pool") return { x: sx(40), y: sy(39) };
  if (room.id === "closet1") return { x: sx(60.5), y: sy(28) };
  if (room.id === "bed1") return { x: sx(71), y: sy(30) };
  if (room.id === "closet2") return { x: sx(60.5), y: sy(15) };
  if (room.id === "bed2") return { x: sx(71), y: sy(13.5) };
  if (room.id === "laundry") return { x: sx(63), y: sy(23) };
  if (room.id === "landing") return { x: sx(63), y: sy(19.5) };
  if (room.id === "hall") return { x: sx(56.5), y: sy(22), rotate: true };
  return { x: sx(room.x + room.w / 2), y: sy(room.y + room.d / 2) };
}

function wallPaths(wall: WallSeg): string[] {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return [];
  const ux = dx / len;
  const uy = dy / len;
  const openings = [...(wall.openings ?? [])].sort((a, b) => a.at - b.at);
  const parts: string[] = [];
  let cursor = 0;
  const point = (dist: number) => ({ x: wall.x1 + ux * dist, y: wall.y1 + uy * dist });
  const solid = (a: number, b: number) => {
    if (b - a < 0.04) return;
    const p = point(a);
    const q = point(b);
    parts.push(`<line class="wall" x1="${sx(p.x)}" y1="${sy(p.y)}" x2="${sx(q.x)}" y2="${sy(q.y)}"/>`);
  };
  for (const op of openings) {
    const a = Math.max(0, op.at);
    const b = Math.min(len, op.at + op.width);
    solid(cursor, a);
    const p = point(a);
    const q = point(b);
    parts.push(`<line class="gap" x1="${sx(p.x)}" y1="${sy(p.y)}" x2="${sx(q.x)}" y2="${sy(q.y)}"/>`);
    if (op.kind === "window") parts.push(...windowMark(p.x, p.y, q.x, q.y, op));
    cursor = b;
  }
  solid(cursor, len);
  return parts;
}

function windowMark(x1: number, y1: number, x2: number, y2: number, op: Opening): string[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 0.18;
  const ny = (dx / len) * 0.18;
  const marks = [
    `<line class="window" x1="${sx(x1 + nx)}" y1="${sy(y1 + ny)}" x2="${sx(x2 + nx)}" y2="${sy(y2 + ny)}"/>`,
    `<line class="window" x1="${sx(x1 - nx)}" y1="${sy(y1 - ny)}" x2="${sx(x2 - nx)}" y2="${sy(y2 - ny)}"/>`,
  ];
  if (op.frosted) {
    marks.push(
      `<line class="window" x1="${sx((x1 + x2) / 2 + nx)}" y1="${sy((y1 + y2) / 2 + ny)}" x2="${sx((x1 + x2) / 2 - nx)}" y2="${sy((y1 + y2) / 2 - ny)}"/>`,
    );
  }
  return marks;
}

function dimH(parts: string[], x1: number, x2: number, y: number, label: string): void {
  parts.push(`<line x1="${sx(x1)}" y1="${sy(y)}" x2="${sx(x2)}" y2="${sy(y)}" stroke="#5c5348" stroke-width="0.8"/>`);
  parts.push(`<text class="dim" x="${(sx(x1) + sx(x2)) / 2}" y="${sy(y) - 4}">${label}</text>`);
}

function dimV(parts: string[], y1: number, y2: number, x: number, label: string): void {
  parts.push(`<line x1="${sx(x)}" y1="${sy(y1)}" x2="${sx(x)}" y2="${sy(y2)}" stroke="#5c5348" stroke-width="0.8"/>`);
  parts.push(`<text class="dim" x="${sx(x) - 8}" y="${(sy(y1) + sy(y2)) / 2}" transform="rotate(-90 ${sx(x) - 8} ${(sy(y1) + sy(y2)) / 2})">${label}</text>`);
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function downloadText(filename: string, text: string, type: string): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
