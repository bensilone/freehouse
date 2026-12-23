/** Plan coordinates: origin at the southwest corner of the 80×50 house, +X east, +Y north, feet. */

export const WALL_T = 0.5;
export const WALL_H = 10;
export const HOUSE = { w: 80, d: 50 };
export const GREENHOUSE = { x: 0, y: 50, w: 15, d: 15 };

export type ThermalRole = "producer" | "consumer" | "buffer" | "source" | "neutral";

export interface Room {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  d: number;
  kind: "living" | "sleep" | "wet" | "service" | "garage" | "outdoor" | "glass";
  thermal: ThermalRole;
  finish: string;
  summary: string;
  specs: string[];
}

export interface Opening {
  /** Distance from the segment start, feet. */
  at: number;
  width: number;
  kind: "door" | "slider" | "garage" | "window" | "passage";
  height?: number;
  sill?: number;
  /** Bathroom glass sits higher and reads as frosted. */
  frosted?: boolean;
}

export interface WallSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  exterior?: boolean;
  openings?: Opening[];
}

export interface DoorSwing {
  x: number;
  y: number;
  width: number;
  /** Plan angle of the closed leaf, degrees, 0 = east. */
  angle: number;
  swing: 1 | -1;
}

export const ROOMS: Room[] = [
  {
    id: "greenhouse",
    name: "Greenhouse",
    x: 0,
    y: 50,
    w: 15,
    d: 15,
    kind: "glass",
    thermal: "consumer",
    finish: "Glass & aluminum",
    summary: "North-west glass house heated by a dedicated hydronic loop off the compute buffer.",
    specs: ["15' × 15'", "Hydronic unit heater + bench loop", "Door from Kitchen / Dining"],
  },
  {
    id: "kitchen",
    name: "Kitchen / Dining",
    x: 0,
    y: 21,
    w: 25,
    d: 29,
    kind: "living",
    thermal: "consumer",
    finish: "Sealed concrete / large-format tile",
    summary: "Open kitchen with island and dining. The sketch label “garage” between the island and table is treated as a typo; this room is Kitchen / Dining.",
    specs: ["25' × 29'", "Island with 3 stools", "8-seat dining table", "Radiant floor", "Patio sliders, greenhouse door, living, and garage"],
  },
  {
    id: "utility",
    name: "Utility",
    x: 0,
    y: 0,
    w: 3,
    d: 21,
    kind: "service",
    thermal: "buffer",
    finish: "Concrete",
    summary: "West chase for hydronic risers, condensate, and electrical homeruns beside the garage mechanical bay.",
    specs: ["3' × 21'", "Hydronic riser chase", "Service access from garage"],
  },
  {
    id: "garage",
    name: "Garage",
    x: 3,
    y: 0,
    w: 22,
    d: 21,
    kind: "garage",
    thermal: "producer",
    finish: "Polished concrete",
    summary: "EV-ready garage. The mechanical bay along the utility wall holds the B300 rack, CDU, buffer tank, and switchgear.",
    specs: ["22' × 21'", "B300 8-GPU liquid-cooled rack", "CDU + buffer tank", "Dual EV chargers", "Humanoid robot dock", "400A-class switchgear"],
  },
  {
    id: "patio",
    name: "Patio",
    x: 25,
    y: 25,
    w: 30,
    d: 25,
    kind: "outdoor",
    thermal: "consumer",
    finish: "Thermal pavers",
    summary: "Open patio around the pool, with a spa and sauna deck served by the compute hydronic loop.",
    specs: ["30' × 25'", "Pool 20' × 14'", "Spa + sauna", "Sliding glass doors from Living, Kitchen / Dining, and Primary Bedroom"],
  },
  {
    id: "pool",
    name: "Pool",
    x: 30,
    y: 32,
    w: 20,
    d: 14,
    kind: "outdoor",
    thermal: "consumer",
    finish: "Water",
    summary: "Pool heated through a titanium plate exchanger on the warm hydronic loop.",
    specs: ["20' × 14'", "Compute-loop heat exchanger", "Target 82–86°F when heat is available"],
  },
  {
    id: "living",
    name: "Living",
    x: 25,
    y: 0,
    w: 30,
    d: 25,
    kind: "living",
    thermal: "consumer",
    finish: "White oak",
    summary: "Main living room opening to the patio and pool through barrier-free glass sliders.",
    specs: ["30' × 25'", "Radiant floor", "Multi-panel glass sliders to patio", "Flat threshold for household robot"],
  },
  {
    id: "primary",
    name: "Primary Bedroom",
    x: 55,
    y: 35,
    w: 17,
    d: 15,
    kind: "sleep",
    thermal: "consumer",
    finish: "White oak",
    summary: "Primary suite at the north-east corner, with radiant floor, a hall door, and sliding glass doors to the patio.",
    specs: ["17' × 15'", "Radiant floor", "Patio sliding glass doors", "ERV supply"],
  },
  {
    id: "primaryBath",
    name: "Primary Bath",
    x: 72,
    y: 41,
    w: 8,
    d: 9,
    kind: "wet",
    thermal: "consumer",
    finish: "Porcelain tile",
    summary: "Primary bath with hydronic towel warmer and domestic hot water from the compute buffer.",
    specs: ["8' × 9'", "DHW from buffer tank", "Radiant floor"],
  },
  {
    id: "primaryCloset",
    name: "Primary Closet",
    x: 72,
    y: 35,
    w: 8,
    d: 6,
    kind: "service",
    thermal: "neutral",
    finish: "White oak",
    summary: "Walk-in closet south of the primary bath.",
    specs: ["8' × 6'"],
  },
  {
    id: "hall",
    name: "Bedroom Hall",
    x: 55,
    y: 9,
    w: 3,
    d: 26,
    kind: "living",
    thermal: "consumer",
    finish: "White oak",
    summary: "Three-foot barrier-free hall along the west edge of the bedroom wing.",
    specs: ["3' × 26'", "Flat thresholds", "Robot-clear width"],
  },
  {
    id: "bed1",
    name: "Bedroom 1",
    x: 58,
    y: 25,
    w: 22,
    d: 10,
    kind: "sleep",
    thermal: "consumer",
    finish: "White oak",
    summary: "East bedroom with an inset closet.",
    specs: ["22' × 10'", "Closet 1 inset 5' × 6'", "Radiant floor"],
  },
  {
    id: "closet1",
    name: "Closet 1",
    x: 58,
    y: 25,
    w: 5,
    d: 6,
    kind: "service",
    thermal: "neutral",
    finish: "White oak",
    summary: "Closet inset at the hall side of Bedroom 1.",
    specs: ["5' × 6'"],
  },
  {
    id: "laundry",
    name: "Laundry",
    x: 58,
    y: 21,
    w: 10,
    d: 4,
    kind: "service",
    thermal: "consumer",
    finish: "Tile",
    summary: "Laundry with a hydronic heat-exchanger dryer using compute waste heat.",
    specs: ["10' × 4'", "Hydronic dryer coil", "Washer on cold / DHW"],
  },
  {
    id: "landing",
    name: "Hall Landing",
    x: 58,
    y: 18,
    w: 10,
    d: 3,
    kind: "living",
    thermal: "neutral",
    finish: "White oak",
    summary: "Circulation landing between Laundry and Bedroom 2, left by the 4' laundry depth inside the 7' bath band.",
    specs: ["10' × 3'", "Connects hall, laundry, and Bedroom 2"],
  },
  {
    id: "bath2",
    name: "Bathroom 2",
    x: 68,
    y: 18,
    w: 12,
    d: 7,
    kind: "wet",
    thermal: "consumer",
    finish: "Porcelain tile",
    summary: "Hall bath serving Bedrooms 1 and 2.",
    specs: ["12' × 7'", "DHW", "Radiant floor"],
  },
  {
    id: "bed2",
    name: "Bedroom 2",
    x: 58,
    y: 9,
    w: 22,
    d: 9,
    kind: "sleep",
    thermal: "consumer",
    finish: "White oak",
    summary: "East bedroom with an inset closet.",
    specs: ["22' × 9'", "Closet 2 inset 5' × 6'", "Radiant floor"],
  },
  {
    id: "closet2",
    name: "Closet 2",
    x: 58,
    y: 12,
    w: 5,
    d: 6,
    kind: "service",
    thermal: "neutral",
    finish: "White oak",
    summary: "Closet inset at the hall side of Bedroom 2.",
    specs: ["5' × 6'"],
  },
  {
    id: "bed3",
    name: "Bedroom 3",
    x: 55,
    y: 0,
    w: 17,
    d: 9,
    kind: "sleep",
    thermal: "consumer",
    finish: "White oak",
    summary: "South-east bedroom opening from the living room side of the wing.",
    specs: ["17' × 9'", "Radiant floor"],
  },
  {
    id: "closet3",
    name: "Closet 3",
    x: 72,
    y: 5,
    w: 8,
    d: 4,
    kind: "service",
    thermal: "neutral",
    finish: "White oak",
    summary: "Closet north of Bath 3.",
    specs: ["8' × 4'"],
  },
  {
    id: "bath3",
    name: "Bath 3",
    x: 72,
    y: 0,
    w: 8,
    d: 5,
    kind: "wet",
    thermal: "consumer",
    finish: "Porcelain tile",
    summary: "Bath for Bedroom 3.",
    specs: ["8' × 5'", "DHW", "Radiant floor"],
  },
];

/** Standard residential door leaf height on the 10 ft walls. */
export const DOOR_H = 7;
/** Patio sliders run from the finished floor to an 8 ft header. */
export const SLIDER_H = 8;
export const WINDOW_SILL = 3;
export const WINDOW_H = 4.75;
export const BATH_SILL = 5;
export const BATH_WINDOW_H = 2.5;

export const WALLS: WallSeg[] = [
  // Exterior south
  { x1: 0, y1: 0, x2: 80, y2: 0, exterior: true, openings: [
    { at: 6, width: 14, kind: "garage", height: 8 },
    { at: 36.25, width: 3.5, kind: "door", height: DOOR_H },
    { at: 60, width: 5, kind: "window", height: WINDOW_H, sill: WINDOW_SILL },
  ]},
  // Exterior east
  { x1: 80, y1: 0, x2: 80, y2: 50, exterior: true, openings: [
    { at: 1.4, width: 2.6, kind: "window", height: BATH_WINDOW_H, sill: BATH_SILL, frosted: true },
    { at: 12, width: 5, kind: "window", height: WINDOW_H, sill: WINDOW_SILL },
    { at: 28, width: 5, kind: "window", height: WINDOW_H, sill: WINDOW_SILL },
    { at: 43.2, width: 2.8, kind: "window", height: BATH_WINDOW_H, sill: BATH_SILL, frosted: true },
  ]},
  // Exterior north of enclosed house, excluding patio
  { x1: 0, y1: 50, x2: 25, y2: 50, exterior: true, openings: [
    { at: 5.4, width: 3.2, kind: "door", height: DOOR_H },
  ]},
  { x1: 55, y1: 50, x2: 80, y2: 50, exterior: true, openings: [
    { at: 4, width: 6, kind: "window", height: WINDOW_H, sill: WINDOW_SILL },
    { at: 18.2, width: 2.8, kind: "window", height: BATH_WINDOW_H, sill: BATH_SILL, frosted: true },
  ]},
  // Exterior west
  { x1: 0, y1: 0, x2: 0, y2: 50, exterior: true, openings: [
    { at: 28, width: 6, kind: "window", height: WINDOW_H, sill: WINDOW_SILL },
    { at: 40, width: 5, kind: "window", height: WINDOW_H, sill: WINDOW_SILL },
  ]},
  // Greenhouse
  { x1: 0, y1: 50, x2: 0, y2: 65, exterior: true },
  { x1: 0, y1: 65, x2: 15, y2: 65, exterior: true },
  { x1: 15, y1: 50, x2: 15, y2: 65, exterior: true },

  // Kitchen / garage / utility
  { x1: 0, y1: 21, x2: 25, y2: 21, openings: [{ at: 12, width: 3.5, kind: "door", height: DOOR_H }] },
  { x1: 3, y1: 0, x2: 3, y2: 21, openings: [{ at: 8, width: 3, kind: "door", height: DOOR_H }] },
  { x1: 25, y1: 0, x2: 25, y2: 21, openings: [{ at: 8, width: 6, kind: "passage", height: 8 }] },
  { x1: 25, y1: 21, x2: 25, y2: 25, openings: [{ at: 0.4, width: 3.2, kind: "door", height: DOOR_H }] },
  // Kitchen / Dining west wall of the patio
  { x1: 25, y1: 25, x2: 25, y2: 50, exterior: true, openings: [
    { at: 6.5, width: 12, kind: "slider", height: SLIDER_H },
  ]},

  // Living / patio sliders and living / bedroom wing
  { x1: 25, y1: 25, x2: 55, y2: 25, exterior: true, openings: [{ at: 5, width: 20, kind: "slider", height: SLIDER_H }] },
  { x1: 55, y1: 0, x2: 55, y2: 25, openings: [
    { at: 11, width: 3.5, kind: "door", height: DOOR_H },
    { at: 2, width: 3, kind: "door", height: DOOR_H },
  ]},

  // Patio: north courtyard wall stays a low enclosure; east wall is full height
  { x1: 25, y1: 50, x2: 55, y2: 50, exterior: true },
  { x1: 55, y1: 25, x2: 55, y2: 50, exterior: true, openings: [
    { at: 2.6, width: 5, kind: "window", height: WINDOW_H, sill: WINDOW_SILL },
    { at: 12.5, width: 10, kind: "slider", height: SLIDER_H },
  ]},

  // Primary suite
  { x1: 55, y1: 35, x2: 80, y2: 35, openings: [{ at: 1, width: 3, kind: "door", height: DOOR_H }] },
  { x1: 72, y1: 35, x2: 72, y2: 50, openings: [
    { at: 1.5, width: 2.5, kind: "door", height: DOOR_H },
    { at: 8, width: 2.5, kind: "door", height: DOOR_H },
  ]},
  { x1: 72, y1: 41, x2: 80, y2: 41 },

  // Hall west is the living/wing wall already; hall east
  { x1: 58, y1: 9, x2: 58, y2: 35, openings: [
    { at: 1.2, width: 2.6, kind: "door", height: DOOR_H },
    { at: 10.2, width: 2.6, kind: "door", height: DOOR_H },
    { at: 17.2, width: 2.6, kind: "door", height: DOOR_H },
  ]},
  { x1: 58, y1: 25, x2: 80, y2: 25, openings: [{ at: 12, width: 2.5, kind: "door", height: DOOR_H }] },
  { x1: 58, y1: 18, x2: 80, y2: 18 },
  { x1: 68, y1: 18, x2: 68, y2: 25, openings: [{ at: 2, width: 2.5, kind: "door", height: DOOR_H }] },
  { x1: 58, y1: 21, x2: 68, y2: 21, openings: [{ at: 3, width: 2.5, kind: "door", height: DOOR_H }] },
  { x1: 58, y1: 9, x2: 80, y2: 9, openings: [{ at: 8, width: 3, kind: "door", height: DOOR_H }] },

  // Closet 1 and 2
  { x1: 63, y1: 25, x2: 63, y2: 31, openings: [{ at: 1.5, width: 2.4, kind: "door", height: DOOR_H }] },
  { x1: 58, y1: 31, x2: 63, y2: 31 },
  { x1: 63, y1: 12, x2: 63, y2: 18, openings: [{ at: 1.5, width: 2.4, kind: "door", height: DOOR_H }] },
  { x1: 58, y1: 12, x2: 63, y2: 12 },

  // Bedroom 3 suite
  { x1: 72, y1: 0, x2: 72, y2: 9, openings: [
    { at: 1, width: 2.4, kind: "door", height: DOOR_H },
    { at: 5.6, width: 2.2, kind: "door", height: DOOR_H },
  ]},
  { x1: 72, y1: 5, x2: 80, y2: 5 },
  { x1: 55, y1: 9, x2: 58, y2: 9 },
];

export const DOORS: DoorSwing[] = [
  { x: 36.25, y: 0.3, width: 3.5, angle: 0, swing: 1 },
  { x: 12, y: 21, width: 3.5, angle: 0, swing: 1 },
  { x: 3, y: 8, width: 3, angle: 90, swing: 1 },
  { x: 25, y: 21.4, width: 3.2, angle: 90, swing: -1 },
  { x: 55, y: 11, width: 3.5, angle: 90, swing: 1 },
  { x: 55, y: 2, width: 3, angle: 90, swing: 1 },
  { x: 56, y: 35, width: 3, angle: 0, swing: 1 },
  { x: 72, y: 36.5, width: 2.5, angle: 90, swing: 1 },
  { x: 72, y: 43, width: 2.5, angle: 90, swing: 1 },
  { x: 58, y: 10.2, width: 2.6, angle: 90, swing: 1 },
  { x: 58, y: 19.2, width: 2.6, angle: 90, swing: 1 },
  { x: 58, y: 26.2, width: 2.6, angle: 90, swing: 1 },
  { x: 61, y: 21, width: 2.5, angle: 0, swing: 1 },
  { x: 68, y: 20, width: 2.5, angle: 90, swing: 1 },
  { x: 63, y: 26.5, width: 2.4, angle: 90, swing: -1 },
  { x: 63, y: 13.5, width: 2.4, angle: 90, swing: -1 },
  { x: 72, y: 1, width: 2.4, angle: 90, swing: 1 },
  { x: 72, y: 5.6, width: 2.2, angle: 90, swing: 1 },
  { x: 5.4, y: 50, width: 3.2, angle: 0, swing: 1 },
];

export interface SliderRun {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Patio sliding-glass openings, derived from wall data for the 2D plan. */
export const SLIDERS: SliderRun[] = WALLS.flatMap((wall) => {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const len = Math.hypot(dx, dy) || 1;
  return (wall.openings ?? [])
    .filter((op) => op.kind === "slider")
    .map((op) => ({
      x1: wall.x1 + (dx / len) * op.at,
      y1: wall.y1 + (dy / len) * op.at,
      x2: wall.x1 + (dx / len) * (op.at + op.width),
      y2: wall.y1 + (dy / len) * (op.at + op.width),
    }));
});


export interface Equipment {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  thermal: ThermalRole;
  summary: string;
  specs: string[];
}

export const EQUIPMENT: Equipment[] = [
  {
    id: "b300",
    name: "B300 Compute Rack",
    x: 4.2,
    y: 15.2,
    w: 2.4,
    d: 4.2,
    h: 7.2,
    thermal: "producer",
    summary: "Liquid-cooled 8-GPU B300 node. Primary heat source for the house.",
    specs: ["8 GPUs, configurable", "Direct liquid cooling", "Warm water to CDU", "Dedicated electrical feed"],
  },
  {
    id: "cdu",
    name: "Coolant Distribution Unit",
    x: 7.2,
    y: 15.4,
    w: 2.2,
    d: 3.2,
    h: 6.4,
    thermal: "producer",
    summary: "Isolates the server loop from the house hydronic loop and sets supply temperature.",
    specs: ["Plate heat exchanger", "House supply ~95–115°F", "Redundant pumps"],
  },
  {
    id: "buffer",
    name: "Hydronic Buffer Tank",
    x: 10.2,
    y: 15.6,
    w: 2.6,
    d: 2.6,
    h: 6,
    thermal: "buffer",
    summary: "Stores compute heat and feeds radiant, DHW, dryer, pool, spa, sauna, and greenhouse loops.",
    specs: ["Thermal buffer", "Priority: DHW, then space heat, then pool / spa / greenhouse"],
  },
  {
    id: "switchgear",
    name: "Main Switchgear",
    x: 4.4,
    y: 10.2,
    w: 1.4,
    d: 3.2,
    h: 6.5,
    thermal: "neutral",
    summary: "High-capacity service gear feeding the rack, EV chargers, robot dock, and house panels.",
    specs: ["400A-class service", "Dedicated rack feeder", "Solar / battery interconnect"],
  },
  {
    id: "battery",
    name: "Battery & Inverters",
    x: 4.4,
    y: 5.6,
    w: 1.2,
    d: 3.4,
    h: 5.2,
    thermal: "neutral",
    summary: "Rooftop PV lands here before the main switchgear.",
    specs: ["Hybrid inverters", "Wall battery", "Critical-load backup"],
  },
  {
    id: "ev1",
    name: "EV Charger A",
    x: 22.6,
    y: 4,
    w: 0.6,
    d: 1.2,
    h: 4,
    thermal: "neutral",
    summary: "Level 2 charger on the east garage wall.",
    specs: ["EV-ready", "Load-managed with compute"],
  },
  {
    id: "ev2",
    name: "EV Charger B",
    x: 22.6,
    y: 8,
    w: 0.6,
    d: 1.2,
    h: 4,
    thermal: "neutral",
    summary: "Second Level 2 charger.",
    specs: ["EV-ready", "Load-managed with compute"],
  },
  {
    id: "robot",
    name: "Humanoid Robot Dock",
    x: 5.2,
    y: 2.2,
    w: 2.2,
    d: 2.2,
    h: 5.6,
    thermal: "neutral",
    summary: "Charging and docking bay with a barrier-free path into the house.",
    specs: ["Dedicated circuit", "Flat threshold route to hall and living"],
  },
  {
    id: "dhw",
    name: "Domestic Hot Water",
    x: 1.1,
    y: 16.5,
    w: 1.4,
    d: 1.4,
    h: 5,
    thermal: "consumer",
    summary: "Indirect tank charged by the compute hydronic loop.",
    specs: ["Indirect DHW", "Utility chase"],
  },
  {
    id: "dryer",
    name: "Hydronic Dryer",
    x: 59.2,
    y: 21.6,
    w: 2.4,
    d: 2.4,
    h: 3.2,
    thermal: "consumer",
    summary: "Clothes dryer with a hydronic coil instead of electric resistance heat.",
    specs: ["Laundry", "Heat from buffer loop"],
  },
  {
    id: "spa",
    name: "Spa",
    x: 50.2,
    y: 33.2,
    w: 4.2,
    d: 6.2,
    h: 2.4,
    thermal: "consumer",
    summary: "Patio spa heated by the compute loop.",
    specs: ["Hydronic spa exchanger"],
  },
  {
    id: "sauna",
    name: "Sauna",
    x: 50.1,
    y: 40.4,
    w: 4.4,
    d: 6.4,
    h: 7.2,
    thermal: "consumer",
    summary: "Sauna cabin on the patio deck. Hydronic heater covers the base load; a small electric boost covers peak.",
    specs: ["Patio deck", "Hydronic preheat"],
  },
  {
    id: "drycooler",
    name: "Summer Dry Cooler",
    x: -5.2,
    y: 8,
    w: 3.2,
    d: 6,
    h: 4.5,
    thermal: "neutral",
    summary: "Rejects surplus compute heat outdoors when the house, pool, and greenhouse cannot take it.",
    specs: ["West of Utility", "Summer heat-rejection loop"],
  },
];

export function roomById(id: string): Room | undefined {
  return ROOMS.find((r) => r.id === id);
}

export function areaOf(room: Room): number {
  return room.w * room.d;
}

/** Enclosed roof plates that carry the solar array. Patio and pool stay open. */
export const ROOF_PLATES = [
  { x: 0, y: 0, w: 25, d: 50 },
  { x: 25, y: 0, w: 30, d: 25 },
  { x: 55, y: 0, w: 25, d: 50 },
];
