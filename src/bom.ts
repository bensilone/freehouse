export interface BomItem {
  id: string;
  category: BomCategory;
  item: string;
  qty: number;
  unit: string;
  unitCost: number;
  notes: string;
}

export type BomCategory =
  | "Structure & Envelope"
  | "AI Compute & Hydronic Cooling"
  | "Solar & Electrical"
  | "Plumbing / Pool / Spa / Sauna / Greenhouse"
  | "EV & Humanoid Robot Infrastructure";

export const BOM_CATEGORIES: BomCategory[] = [
  "Structure & Envelope",
  "AI Compute & Hydronic Cooling",
  "Solar & Electrical",
  "Plumbing / Pool / Spa / Sauna / Greenhouse",
  "EV & Humanoid Robot Infrastructure",
];

/** Baseline rolls up to about $400k house, $50k cooling, $550k compute. */
export const DEFAULT_BOM: BomItem[] = [
  { id: "slab", category: "Structure & Envelope", item: "Slab-on-grade, insulated, 80×50 + greenhouse", qty: 4225, unit: "sf", unitCost: 12, notes: "Radiant-ready slab" },
  { id: "framing", category: "Structure & Envelope", item: "High-efficiency wall and flat-roof framing", qty: 4000, unit: "sf", unitCost: 18, notes: "Low-cost modern assembly" },
  { id: "envelope", category: "Structure & Envelope", item: "Envelope, windows, sliders, flat roofing", qty: 1, unit: "ls", unitCost: 62000, notes: "Barrier-free thresholds" },
  { id: "interior", category: "Structure & Envelope", item: "Interior finishes, kitchen, baths, doors", qty: 1, unit: "ls", unitCost: 51300, notes: "Durable, low-cost finishes" },
  { id: "garage-shell", category: "Structure & Envelope", item: "Garage door, utility chase, site flatwork", qty: 1, unit: "ls", unitCost: 18000, notes: "" },

  { id: "b300", category: "AI Compute & Hydronic Cooling", item: "B300 8-GPU liquid-cooled system", qty: 1, unit: "ea", unitCost: 550000, notes: "Ballpark hardware CapEx" },
  { id: "cdu", category: "AI Compute & Hydronic Cooling", item: "Coolant distribution unit and server loop", qty: 1, unit: "ea", unitCost: 14000, notes: "" },
  { id: "buffer", category: "AI Compute & Hydronic Cooling", item: "Hydronic buffer tank, pumps, plate exchangers", qty: 1, unit: "ls", unitCost: 12000, notes: "" },
  { id: "radiant", category: "AI Compute & Hydronic Cooling", item: "Radiant floor loops and manifolds", qty: 1, unit: "ls", unitCost: 11000, notes: "Conditioned rooms" },
  { id: "reject", category: "AI Compute & Hydronic Cooling", item: "Dry cooler and summer heat-rejection loop", qty: 1, unit: "ea", unitCost: 8000, notes: "" },
  { id: "controls", category: "AI Compute & Hydronic Cooling", item: "Heat-reuse controls and sensors", qty: 1, unit: "ls", unitCost: 5000, notes: "" },

  { id: "pv", category: "Solar & Electrical", item: "Flat-roof solar PV array", qty: 36, unit: "kW", unitCost: 900, notes: "Enclosed roof plates" },
  { id: "battery", category: "Solar & Electrical", item: "Hybrid inverters and battery wall", qty: 1, unit: "ls", unitCost: 14000, notes: "" },
  { id: "service", category: "Solar & Electrical", item: "400A-class switchgear and rack feeder", qty: 1, unit: "ls", unitCost: 12000, notes: "" },
  { id: "branch", category: "Solar & Electrical", item: "House branch circuits, lighting, ERV power", qty: 1, unit: "ls", unitCost: 9600, notes: "" },

  { id: "dhw", category: "Plumbing / Pool / Spa / Sauna / Greenhouse", item: "Indirect DHW tank and house plumbing", qty: 1, unit: "ls", unitCost: 16000, notes: "" },
  { id: "pool", category: "Plumbing / Pool / Spa / Sauna / Greenhouse", item: "Pool 20×14, equipment, heat exchanger", qty: 1, unit: "ls", unitCost: 28000, notes: "" },
  { id: "spa", category: "Plumbing / Pool / Spa / Sauna / Greenhouse", item: "Spa and patio sauna", qty: 1, unit: "ls", unitCost: 12000, notes: "" },
  { id: "gh", category: "Plumbing / Pool / Spa / Sauna / Greenhouse", item: "Greenhouse 15×15 with hydronic heat", qty: 1, unit: "ls", unitCost: 9000, notes: "" },
  { id: "dryer", category: "Plumbing / Pool / Spa / Sauna / Greenhouse", item: "Hydronic clothes dryer and laundry set", qty: 1, unit: "ls", unitCost: 3000, notes: "" },

  { id: "ev", category: "EV & Humanoid Robot Infrastructure", item: "Dual Level 2 EV chargers", qty: 2, unit: "ea", unitCost: 1800, notes: "" },
  { id: "robot", category: "EV & Humanoid Robot Infrastructure", item: "Humanoid robot dock, charging, clearances", qty: 1, unit: "ls", unitCost: 4400, notes: "Dock hardware only" },
  { id: "route", category: "EV & Humanoid Robot Infrastructure", item: "Barrier-free route hardware and garage power", qty: 1, unit: "ls", unitCost: 2000, notes: "" },
];

export function lineTotal(item: BomItem): number {
  return item.qty * item.unitCost;
}

export function categoryTotal(items: BomItem[], category: BomCategory): number {
  return items.filter((i) => i.category === category).reduce((s, i) => s + lineTotal(i), 0);
}

export function bomRollup(items: BomItem[]) {
  const compute = items.filter((i) => i.id === "b300").reduce((s, i) => s + lineTotal(i), 0);
  const cooling = items
    .filter((i) => i.category === "AI Compute & Hydronic Cooling" && i.id !== "b300")
    .reduce((s, i) => s + lineTotal(i), 0);
  const house = items
    .filter((i) => i.category !== "AI Compute & Hydronic Cooling")
    .reduce((s, i) => s + lineTotal(i), 0);
  const total = items.reduce((s, i) => s + lineTotal(i), 0);
  return { house, cooling, compute, total };
}

export function bomToCsv(items: BomItem[]): string {
  const header = ["Category", "Item", "Qty", "Unit", "Unit Cost", "Line Total", "Notes"];
  const rows = items.map((i) =>
    [i.category, i.item, String(i.qty), i.unit, String(i.unitCost), String(lineTotal(i)), i.notes]
      .map(csvEscape)
      .join(","),
  );
  const roll = bomRollup(items);
  rows.push("");
  rows.push(["Rollup", "House", "", "", "", String(roll.house), ""].map(csvEscape).join(","));
  rows.push(["Rollup", "Cooling & hydronics", "", "", "", String(roll.cooling), ""].map(csvEscape).join(","));
  rows.push(["Rollup", "Compute", "", "", "", String(roll.compute), ""].map(csvEscape).join(","));
  rows.push(["Rollup", "Total", "", "", "", String(roll.total), ""].map(csvEscape).join(","));
  return [header.join(","), ...rows].join("\n");
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
