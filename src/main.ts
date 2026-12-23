import "./styles.css";
import {
  BOM_CATEGORIES,
  DEFAULT_BOM,
  bomRollup,
  bomToCsv,
  categoryTotal,
  lineTotal,
  type BomItem,
} from "./bom";
import {
  DEFAULT_ECON,
  computeEconomics,
  formatMoney,
  formatPayback,
  type EconInputs,
} from "./economics";
import { downloadText, renderPlanSvg, type PlanOverlay } from "./plan2d";
import { createViewer, type LayerId, type Season, type TimeOfDay, type ViewerHandle } from "./viewer";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Missing #app");

app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <strong>FreeHouse</strong>
        <span>Compute heat pays for the house</span>
      </div>
      <nav class="tabs" aria-label="Views">
        <button data-view="3d" class="active">3D Explorer</button>
        <button data-view="econ">Economics</button>
        <button data-view="plan">Floor Plan</button>
        <button data-view="bom">Bill of Materials</button>
      </nav>
    </header>

    <section id="view-3d" class="view active">
      <aside class="side">
        <h2>Layers</h2>
        <div class="stack" id="layer-toggles"></div>
        <h2>Camera</h2>
        <div class="stack" id="camera-presets"></div>
        <h2>Lighting</h2>
        <div class="stack" id="time-presets"></div>
        <label class="toggle sun-slider">Sun angle
          <input type="range" id="sun-angle" min="0" max="100" value="72" />
        </label>
        <h2>Season</h2>
        <div class="stack" id="season-presets"></div>
        <p class="note" id="season-note"></p>
        <div class="stack">
          <button id="walk-toggle">Walkthrough</button>
        </div>
        <label class="toggle"><input type="checkbox" id="cutaway" /> Roof cutaway</label>
        <h2 style="margin-top:16px">Legend</h2>
        <div class="legend">
          <div><i class="swatch" style="background:#e07a3d"></i>Hot hydronic supply</div>
          <div><i class="swatch" style="background:#3db8c5"></i>Cool return</div>
          <div><i class="swatch" style="background:#e23b2f"></i>Radiant PEX loops</div>
          <div><i class="swatch" style="background:#e0a31a"></i>Solar / DC / heavy feeders</div>
          <div><i class="swatch" style="background:#ffe14a"></i>Lighting circuits</div>
          <div><i class="swatch" style="background:#ff9a2e"></i>Receptacle circuits</div>
          <div><i class="swatch" style="background:#8aa0b8"></i>HVAC / heat rejection</div>
        </div>
        <p class="note">Concept model. Dimensions follow the 80×50 plan plus the 15×15 greenhouse. Not construction documents.</p>
      </aside>
      <div class="stage" id="stage">
        <canvas id="viewport"></canvas>
        <div class="labels" id="labels"></div>
        <div class="hint">Drag to orbit · right-drag or two-finger pan · scroll to zoom · click a room or system</div>
      </div>
      <aside class="inspector" id="inspector">
        <h2>Inspector</h2>
        <p>Select a room, the pool, the rack, or another system.</p>
      </aside>
    </section>

    <section id="view-econ" class="view">
      <aside class="side" id="econ-controls"></aside>
      <div class="econ-main">
        <div class="metrics" id="econ-metrics"></div>
        <svg class="chart" id="econ-chart" viewBox="0 0 720 280" role="img" aria-label="Five-year cumulative cash flow"></svg>
        <p class="note">Payback uses net compute income after marketplace fee, minus electricity net of solar, plus the annual heating, hot-water, dryer, pool, and greenhouse offset. Figures are a planning model, not a revenue guarantee.</p>
      </div>
    </section>

    <section id="view-plan" class="view">
      <aside class="side">
        <h2>Drawing overlays</h2>
        <div class="stack">
          <label class="toggle"><input type="checkbox" data-overlay="hydronics" /> Hydronics</label>
          <label class="toggle"><input type="checkbox" data-overlay="electrical" /> Electrical</label>
          <label class="toggle"><input type="checkbox" data-overlay="hvac" /> HVAC</label>
        </div>
        <div class="stack">
          <button class="primary" id="export-svg">Export SVG</button>
          <button class="ghost" id="print-plan">Print plan</button>
        </div>
        <p class="note">Scaled architectural drawing with 6 inch walls, door swings, and dimension strings. Foundation for later construction sheets.</p>
      </aside>
      <div class="plan-main">
        <div class="plan-frame" id="plan-frame"></div>
      </div>
    </section>

    <section id="view-bom" class="view">
      <aside class="side">
        <h2>BOM</h2>
        <p class="note">Edit quantities and unit costs. Totals roll up to the house, cooling, and compute baselines. Changes stay in this browser.</p>
        <div class="stack">
          <button class="primary" id="export-csv">Export CSV</button>
          <button class="ghost" id="reset-bom">Reset baseline</button>
        </div>
        <div id="bom-side-rollup"></div>
      </aside>
      <div class="bom-main">
        <div class="rollup" id="bom-rollup"></div>
        <div id="bom-table"></div>
      </div>
    </section>
  </div>
`;

const canvas = document.querySelector<HTMLCanvasElement>("#viewport")!;
const labels = document.querySelector<HTMLElement>("#labels")!;
const inspector = document.querySelector<HTMLElement>("#inspector")!;

const viewer: ViewerHandle = createViewer(canvas, labels, (info) => {
  if (!info) {
    inspector.innerHTML = `<h2>Inspector</h2><p>Select a room, the pool, the rack, or another system.</p>`;
    return;
  }
  inspector.innerHTML = `<h2>${escapeHtml(info.title)}</h2><ul>${info.lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>`;
});

const layerState: Record<LayerId, boolean> = {
  realistic: true,
  wireframe: false,
  plumbing: false,
  electrical: false,
  hvac: false,
  dimensions: true,
  landscape: true,
};

const layerBox = document.querySelector("#layer-toggles")!;
const layerNames: [LayerId, string][] = [
  ["realistic", "Clay Model"],
  ["wireframe", "Wireframe"],
  ["plumbing", "Plumbing & Hydronics"],
  ["electrical", "Electrical"],
  ["hvac", "HVAC & Thermal"],
  ["dimensions", "Dimensions & Labels"],
  ["landscape", "Landscaping & Site"],
];
for (const [id, name] of layerNames) {
  const label = document.createElement("label");
  label.className = "toggle";
  label.innerHTML = `<input type="checkbox" data-layer="${id}" ${layerState[id] ? "checked" : ""}/> ${name}`;
  layerBox.appendChild(label);
}
layerBox.addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  const id = input.dataset.layer as LayerId | undefined;
  if (!id) return;
  layerState[id] = input.checked;
  viewer.setLayer(id, input.checked);
});

const presets: [string, string][] = [
  ["isometric", "Isometric"],
  ["top", "Top-Down"],
  ["pool", "Pool & Patio"],
  ["compute", "Compute & Utility Bay"],
  ["solar", "Solar Roof"],
  ["interior", "Interior Cutaway"],
];
const presetBox = document.querySelector("#camera-presets")!;
for (const [id, name] of presets) {
  const btn = document.createElement("button");
  btn.textContent = name;
  btn.dataset.preset = id;
  presetBox.appendChild(btn);
}
presetBox.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("button");
  if (!btn?.dataset.preset) return;
  viewer.setPreset(btn.dataset.preset);
  if (btn.dataset.preset === "interior" || btn.dataset.preset === "compute") {
    const cut = document.querySelector<HTMLInputElement>("#cutaway")!;
    cut.checked = true;
  }
});

document.querySelector("#cutaway")!.addEventListener("change", (e) => {
  viewer.setCutaway((e.target as HTMLInputElement).checked);
});

const timeBox = document.querySelector("#time-presets")!;
const timeModes: [TimeOfDay, string, number][] = [
  ["day", "Day", 72],
  ["golden", "Golden Hour", 28],
  ["night", "Night", 8],
];
for (const [id, name] of timeModes) {
  const btn = document.createElement("button");
  btn.textContent = name;
  btn.dataset.time = id;
  if (id === "day") btn.classList.add("active-time");
  timeBox.appendChild(btn);
}
const sunSlider = document.querySelector<HTMLInputElement>("#sun-angle")!;
timeBox.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("button");
  const mode = btn?.dataset.time as TimeOfDay | undefined;
  if (!mode) return;
  viewer.setTimeOfDay(mode);
  const preset = timeModes.find(([id]) => id === mode);
  if (preset) sunSlider.value = String(preset[2]);
  timeBox.querySelectorAll("button").forEach((b) => b.classList.toggle("active-time", b === btn));
});
sunSlider.addEventListener("input", () => {
  viewer.setSunAngle(Number(sunSlider.value) / 100);
  timeBox.querySelectorAll("button").forEach((b) => b.classList.remove("active-time"));
});

const seasonBox = document.querySelector("#season-presets")!;
const seasonNote = document.querySelector("#season-note")!;
const seasons: [Season, string, string][] = [
  ["spring", "Spring", "Mild sun. Balanced radiant floors with pool and greenhouse heat reuse."],
  ["summer", "Summer", "High sun. Compute heat goes to DHW, pool/spa, and dryer; surplus rejects through the dry cooler."],
  ["fall", "Fall", "Lower golden sun. Radiant slab and greenhouse heating reuse increase."],
  ["winter", "Winter", "Low sun. Maximum waste-heat reuse across radiant floors, greenhouse, DHW, and the heated pool."],
];
function showSeason(season: Season): void {
  const row = seasons.find(([id]) => id === season);
  seasonNote.textContent = row?.[2] ?? "";
  seasonBox.querySelectorAll("button").forEach((b) => b.classList.toggle("active-time", (b as HTMLButtonElement).dataset.season === season));
}
for (const [id, name] of seasons) {
  const btn = document.createElement("button");
  btn.textContent = name;
  btn.dataset.season = id;
  seasonBox.appendChild(btn);
}
seasonBox.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("button");
  const season = btn?.dataset.season as Season | undefined;
  if (!season) return;
  viewer.setSeason(season);
  showSeason(season);
});
showSeason("summer");
viewer.setSeason("summer");

const walkBtn = document.querySelector<HTMLButtonElement>("#walk-toggle")!;
const hint = document.querySelector(".hint")!;
let walking = false;
function setWalking(on: boolean): void {
  walking = on;
  viewer.setWalkthrough(on);
  walkBtn.textContent = on ? "Exit Walkthrough" : "Walkthrough";
  walkBtn.classList.toggle("active-time", on);
  hint.textContent = on
    ? "Arrow keys to walk · Drag to look · Esc to exit"
    : "Drag to orbit · right-drag or two-finger pan · scroll to zoom · click a room or system";
}
walkBtn.addEventListener("click", () => setWalking(!walking));
canvas.addEventListener("freehouse-walk", ((e: CustomEvent<boolean>) => {
  setWalking(Boolean(e.detail));
}) as EventListener);

const views = ["3d", "econ", "plan", "bom"] as const;
document.querySelector(".tabs")!.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("button");
  const view = btn?.dataset.view;
  if (!view) return;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b === btn));
  for (const id of views) {
    document.querySelector(`#view-${id}`)!.classList.toggle("active", id === view);
  }
  if (view === "3d") requestAnimationFrame(() => viewer.resize());
});

window.addEventListener("resize", () => viewer.resize());

// Economics
const econ: EconInputs = loadJson("freehouse-econ", { ...DEFAULT_ECON });
const econControls = document.querySelector("#econ-controls")!;
econControls.innerHTML = `<h2>Scenario</h2>` + econFields(econ);
econControls.addEventListener("input", (e) => {
  const input = e.target as HTMLInputElement;
  const key = input.dataset.key as keyof EconInputs | undefined;
  if (!key) return;
  const raw = Number(input.value);
  if (!Number.isFinite(raw)) return;
  if (key === "utilization" || key === "fee" || key === "solarOffset") econ[key] = raw / 100;
  else econ[key] = raw;
  const pair = econControls.querySelectorAll<HTMLInputElement>(`[data-key="${key}"]`);
  pair.forEach((el) => {
    if (el !== input) el.value = input.value;
  });
  const readout = econControls.querySelector(`[data-readout="${key}"]`);
  if (readout) readout.textContent = formatField(key, econ[key]);
  saveJson("freehouse-econ", econ);
  renderEcon();
});

function econFields(values: EconInputs): string {
  const fields: [keyof EconInputs, string, number, number, number, boolean][] = [
    ["hardwareCapex", "Compute hardware CapEx ($)", 100000, 1200000, 5000, false],
    ["gpuCount", "GPU count", 1, 64, 1, false],
    ["ratePerGpuHour", "On-demand rate ($ / GPU / hr)", 1, 30, 0.1, false],
    ["utilization", "Utilization (%)", 10, 100, 1, true],
    ["fee", "Platform fee (%)", 0, 40, 0.5, true],
    ["houseCost", "House construction ($)", 100000, 900000, 5000, false],
    ["coolingCost", "Cooling & hydronic reuse ($)", 10000, 150000, 1000, false],
    ["rackKw", "Rack power draw (kW)", 2, 80, 0.1, false],
    ["electricityRate", "Electricity ($ / kWh)", 0.04, 0.5, 0.01, false],
    ["solarOffset", "Solar PV offset (%)", 0, 100, 1, true],
    ["heatOffset", "Annual heat / pool / DHW offset ($)", 0, 20000, 100, false],
  ];
  return fields
    .map(([key, label, min, max, step, pct]) => {
      const shown = pct ? values[key] * 100 : values[key];
      return `<div class="field">
        <label>${label}<span data-readout="${key}">${formatField(key, values[key])}</span></label>
        <input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${shown}" />
        <input type="number" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${shown}" />
      </div>`;
    })
    .join("");
}

function formatField(key: keyof EconInputs, value: number): string {
  if (key === "utilization" || key === "fee" || key === "solarOffset") return `${Math.round(value * 1000) / 10}%`;
  if (key === "gpuCount" || key === "rackKw" || key === "ratePerGpuHour" || key === "electricityRate") return String(value);
  return formatMoney(value);
}

function renderEcon(): void {
  const r = computeEconomics(econ);
  const metrics = document.querySelector("#econ-metrics")!;
  metrics.innerHTML = [
    metric("Gross annual compute", formatMoney(r.grossAnnual)),
    metric("Net compute income", formatMoney(r.netComputeIncome)),
    metric("Power cost, net of solar", formatMoney(r.powerCost)),
    metric("Waste-heat savings", formatMoney(r.heatSavings)),
    metric("Combined CapEx", formatMoney(r.totalCapex)),
    metric("FreeHouse cash flow / yr", formatMoney(r.freehouseCashFlow)),
    metric("Compute payback", formatPayback(r.computePaybackYears), true),
    metric("FreeHouse break-even", formatPayback(r.freehousePaybackYears), true),
    metric("Annual energy", `${Math.round(r.energyKwh).toLocaleString()} kWh`),
  ].join("");
  drawChart(r.computeSeries, r.freehouseSeries);
}

function metric(label: string, value: string, hero = false): string {
  return `<div class="metric ${hero ? "hero" : ""}"><span>${label}</span><strong>${value}</strong></div>`;
}

function drawChart(compute: number[], house: number[]): void {
  const svg = document.querySelector<SVGSVGElement>("#econ-chart")!;
  const w = 720;
  const h = 280;
  const pad = { l: 64, r: 16, t: 18, b: 36 };
  const all = [...compute, ...house, 0];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const x = (i: number) => pad.l + (i / 5) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + ((max - v) / (max - min || 1)) * (h - pad.t - pad.b);
  const path = (series: number[]) => series.map((v, i) => `${i ? "L" : "M"} ${x(i)} ${y(v)}`).join(" ");
  const zero = y(0);
  svg.innerHTML = `
    <rect width="${w}" height="${h}" fill="#1a1f27"/>
    <line x1="${pad.l}" y1="${zero}" x2="${w - pad.r}" y2="${zero}" stroke="#5c6570" stroke-dasharray="3 3"/>
    <path d="${path(compute)}" fill="none" stroke="#3db8c5" stroke-width="2.5"/>
    <path d="${path(house)}" fill="none" stroke="#c4a574" stroke-width="2.5"/>
    <text x="${pad.l}" y="14" fill="#a39a8c" font-size="11">Cumulative cash flow ($)</text>
    <text x="${w - 210}" y="14" fill="#3db8c5" font-size="11">Compute only</text>
    <text x="${w - 120}" y="14" fill="#c4a574" font-size="11">House + cooling + compute</text>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<text x="${x(i)}" y="${h - 12}" fill="#a39a8c" font-size="11" text-anchor="middle">Y${i}</text>`).join("")}
    <text x="8" y="${y(max)}" fill="#a39a8c" font-size="10">${formatMoney(max)}</text>
    <text x="8" y="${y(min)}" fill="#a39a8c" font-size="10">${formatMoney(min)}</text>
  `;
}

renderEcon();

// Plan
const overlays: Record<PlanOverlay, boolean> = { hydronics: false, electrical: false, hvac: false };
const planFrame = document.querySelector("#plan-frame")!;
function drawPlan(): void {
  planFrame.innerHTML = renderPlanSvg(overlays);
}
drawPlan();
document.querySelector("#view-plan")!.addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  const key = input.dataset.overlay as PlanOverlay | undefined;
  if (!key) return;
  overlays[key] = input.checked;
  drawPlan();
});
document.querySelector("#export-svg")!.addEventListener("click", () => {
  downloadText("freehouse-floor-plan.svg", renderPlanSvg(overlays), "image/svg+xml");
});
document.querySelector("#print-plan")!.addEventListener("click", () => window.print());

// BOM
let bom: BomItem[] = loadJson("freehouse-bom", DEFAULT_BOM.map((i) => ({ ...i })));
function renderBom(): void {
  const roll = bomRollup(bom);
  const rollupHtml = [
    metric("House", formatMoney(roll.house)),
    metric("Cooling & hydronics", formatMoney(roll.cooling)),
    metric("Compute", formatMoney(roll.compute)),
    metric("Total", formatMoney(roll.total), true),
  ].join("");
  document.querySelector("#bom-rollup")!.innerHTML = rollupHtml;
  document.querySelector("#bom-side-rollup")!.innerHTML = BOM_CATEGORIES.map(
    (c) => `<p class="note">${c}: <strong>${formatMoney(categoryTotal(bom, c))}</strong></p>`,
  ).join("");

  const rows = bom
    .map(
      (item, idx) => `<tr>
        <td>${escapeHtml(item.category)}</td>
        <td><input data-bom="${idx}" data-field="item" value="${escapeAttr(item.item)}" /></td>
        <td><input data-bom="${idx}" data-field="qty" type="number" step="0.1" value="${item.qty}" /></td>
        <td>${escapeHtml(item.unit)}</td>
        <td><input data-bom="${idx}" data-field="unitCost" type="number" step="1" value="${item.unitCost}" /></td>
        <td>${formatMoney(lineTotal(item))}</td>
      </tr>`,
    )
    .join("");
  document.querySelector("#bom-table")!.innerHTML = `<table>
    <thead><tr><th>Category</th><th>Item</th><th>Qty</th><th>Unit</th><th>Unit cost</th><th>Line total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}
renderBom();

document.querySelector("#bom-table")!.addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  const idx = Number(input.dataset.bom);
  const field = input.dataset.field as "item" | "qty" | "unitCost" | undefined;
  if (!Number.isInteger(idx) || !field || !bom[idx]) return;
  if (field === "item") bom[idx].item = input.value;
  else {
    const n = Number(input.value);
    if (!Number.isFinite(n)) return;
    bom[idx][field] = n;
  }
  saveJson("freehouse-bom", bom);
  renderBom();
});
document.querySelector("#export-csv")!.addEventListener("click", () => {
  downloadText("freehouse-bom.csv", bomToCsv(bom), "text/csv");
});
document.querySelector("#reset-bom")!.addEventListener("click", () => {
  bom = DEFAULT_BOM.map((i) => ({ ...i }));
  saveJson("freehouse-bom", bom);
  renderBom();
});

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
function saveJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}
function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/"/g, "&quot;");
}
