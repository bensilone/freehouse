export interface EconInputs {
  hardwareCapex: number;
  gpuCount: number;
  ratePerGpuHour: number;
  utilization: number;
  fee: number;
  houseCost: number;
  coolingCost: number;
  rackKw: number;
  electricityRate: number;
  solarOffset: number;
  heatOffset: number;
}

export interface EconResult {
  hours: number;
  grossAnnual: number;
  feeAnnual: number;
  netComputeIncome: number;
  energyKwh: number;
  powerCostGross: number;
  powerCost: number;
  heatSavings: number;
  computeCashFlow: number;
  freehouseCashFlow: number;
  totalCapex: number;
  computePaybackYears: number | null;
  freehousePaybackYears: number | null;
  computeSeries: number[];
  freehouseSeries: number[];
}

export const DEFAULT_ECON: EconInputs = {
  hardwareCapex: 550_000,
  gpuCount: 8,
  ratePerGpuHour: 10.5,
  utilization: 0.85,
  fee: 0.15,
  houseCost: 400_000,
  coolingCost: 50_000,
  rackKw: 14.5,
  electricityRate: 0.14,
  solarOffset: 0.4,
  heatOffset: 5200,
};

const HOURS = 8760;

export function computeEconomics(input: EconInputs): EconResult {
  const util = clamp(input.utilization, 0, 1);
  const fee = clamp(input.fee, 0, 0.95);
  const solar = clamp(input.solarOffset, 0, 1);
  const gpus = Math.max(0, input.gpuCount);
  const grossAnnual = gpus * input.ratePerGpuHour * HOURS * util;
  const feeAnnual = grossAnnual * fee;
  const netComputeIncome = grossAnnual - feeAnnual;
  const energyKwh = Math.max(0, input.rackKw) * HOURS * util;
  const powerCostGross = energyKwh * Math.max(0, input.electricityRate);
  const powerCost = powerCostGross * (1 - solar);
  const heatSavings = Math.max(0, input.heatOffset);
  const computeCashFlow = netComputeIncome - powerCost;
  const freehouseCashFlow = computeCashFlow + heatSavings;
  const totalCapex = input.hardwareCapex + input.houseCost + input.coolingCost;

  const computeSeries = cumulative(input.hardwareCapex, computeCashFlow, 5);
  const freehouseSeries = cumulative(totalCapex, freehouseCashFlow, 5);

  return {
    hours: HOURS,
    grossAnnual,
    feeAnnual,
    netComputeIncome,
    energyKwh,
    powerCostGross,
    powerCost,
    heatSavings,
    computeCashFlow,
    freehouseCashFlow,
    totalCapex,
    computePaybackYears: payback(input.hardwareCapex, computeCashFlow),
    freehousePaybackYears: payback(totalCapex, freehouseCashFlow),
    computeSeries,
    freehouseSeries,
  };
}

function cumulative(capex: number, annual: number, years: number): number[] {
  const series = [-capex];
  for (let y = 1; y <= years; y++) series.push(-capex + annual * y);
  return series;
}

function payback(capex: number, annual: number): number | null {
  if (annual <= 0) return null;
  return capex / annual;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function formatMoney(n: number, digits = 0): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits })}`;
}

export function formatPayback(years: number | null): string {
  if (years == null) return "No payback at this cash flow";
  const months = years * 12;
  return `${months.toFixed(1)} months · ${years.toFixed(2)} years`;
}
