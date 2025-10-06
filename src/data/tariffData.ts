// Tariff Data Structure
// Monthly gross salaries in EUR for different pay grades and experience levels

export interface TariffEntry {
  grade: string;
  label: string;
  stufe1: number;
  stufe2: number;
  stufe3: number;
  stufe4: number;
  stufe5: number;
  stufe6: number;
  jahressonderzahlung?: number; // Percentage of monthly gross (only for TV-L)
}

export interface YearlyTariffData {
  year: number;
  tvl: TariffEntry[];
  aerzte: TariffEntry[];
}

// TV-L 2025 Tariff Data (West) with Jahressonderzahlung
// Jahressonderzahlung frozen at 2018 levels per Tarifrunde 2019
const TVL_2025: TariffEntry[] = [
  { grade: "E1", label: "E 1", stufe1: 2273, stufe2: 2444, stufe3: 2574, stufe4: 2744, stufe5: 2878, stufe6: 3021, jahressonderzahlung: 95 },
  { grade: "E2", label: "E 2", stufe1: 2381, stufe2: 2561, stufe3: 2699, stufe4: 2877, stufe5: 3021, stufe6: 3172, jahressonderzahlung: 95 },
  { grade: "E3", label: "E 3", stufe1: 2536, stufe2: 2732, stufe3: 2878, stufe4: 3071, stufe5: 3225, stufe6: 3387, jahressonderzahlung: 95 },
  { grade: "E4", label: "E 4", stufe1: 2699, stufe2: 2909, stufe3: 3071, stufe4: 3279, stufe5: 3444, stufe6: 3618, jahressonderzahlung: 95 },
  { grade: "E5", label: "E 5", stufe1: 2878, stufe2: 3101, stufe3: 3279, stufe4: 3503, stufe5: 3681, stufe6: 3868, jahressonderzahlung: 95 },
  { grade: "E6", label: "E 6", stufe1: 3071, stufe2: 3311, stufe3: 3503, stufe4: 3744, stufe5: 3932, stufe6: 4132, jahressonderzahlung: 95 },
  { grade: "E7", label: "E 7", stufe1: 3279, stufe2: 3537, stufe3: 3744, stufe4: 4004, stufe5: 4205, stufe6: 4418, jahressonderzahlung: 95 },
  { grade: "E8", label: "E 8", stufe1: 3503, stufe2: 3782, stufe3: 4004, stufe4: 4285, stufe5: 4501, stufe6: 4731, jahressonderzahlung: 95 },
  { grade: "E9a", label: "E 9a", stufe1: 3744, stufe2: 4044, stufe3: 4285, stufe4: 4589, stufe5: 4821, stufe6: 5070, jahressonderzahlung: 80 },
  { grade: "E9b", label: "E 9b", stufe1: 3932, stufe2: 4245, stufe3: 4501, stufe4: 4821, stufe5: 5068, stufe6: 5331, jahressonderzahlung: 80 },
  { grade: "E10", label: "E 10", stufe1: 4132, stufe2: 4461, stufe3: 4731, stufe4: 5070, stufe5: 5331, stufe6: 5609, jahressonderzahlung: 80 },
  { grade: "E11", label: "E 11", stufe1: 4418, stufe2: 4771, stufe3: 5070, stufe4: 5431, stufe5: 5708, stufe6: 6007, jahressonderzahlung: 80 },
  { grade: "E12", label: "E 12", stufe1: 4731, stufe2: 5107, stufe3: 5431, stufe4: 5819, stufe5: 6117, stufe6: 6437, jahressonderzahlung: 50 },
  { grade: "E13", label: "E 13", stufe1: 5070, stufe2: 5477, stufe3: 5819, stufe4: 6235, stufe5: 6557, stufe6: 6900, jahressonderzahlung: 50 },
  { grade: "E14", label: "E 14", stufe1: 5431, stufe2: 5870, stufe3: 6235, stufe4: 6686, stufe5: 7030, stufe6: 7397, jahressonderzahlung: 35 },
  { grade: "E15", label: "E 15", stufe1: 5819, stufe2: 6292, stufe3: 6686, stufe4: 7173, stufe5: 7544, stufe6: 7939, jahressonderzahlung: 35 },
];

// TV-Ärzte 2025 Tariff Data (University Clinics) - Updated from oeffentlicher-dienst.info
// Source: https://oeffentlicher-dienst.info/c/t/rechner/aerzte/uniklinik?id=tv-aerzte-2025&matrix=12
// Annual values converted to monthly (divided by 12)
const TV_AERZTE_2025: TariffEntry[] = [
  { grade: "AE1", label: "Ä 1 (Arzt)", stufe1: 5626.91, stufe2: 5945.86, stufe3: 6173.67, stufe4: 6568.57, stufe5: 7039.34, stufe6: 7222.97 },
  { grade: "AE2", label: "Ä 2 (Facharzt)", stufe1: 7426.63, stufe2: 8049.32, stufe3: 8596.06, stufe4: 8903.30, stufe5: 9070.79, stufe6: 9302.27 },
  { grade: "AE3", label: "Ä 3 (Oberarzt)", stufe1: 9302.27, stufe2: 9849.02, stufe3: 10631.15, stufe4: 0, stufe5: 0, stufe6: 0 },
  { grade: "AE4", label: "Ä 4 (Stv. leitender Arzt)", stufe1: 10942.53, stufe2: 11724.64, stufe3: 12347.33, stufe4: 0, stufe5: 0, stufe6: 0 },
];

// TV-L 2026 Tariff Data (Projected with ~3% increase)
// Jahressonderzahlung frozen at 2018 levels per Tarifrunde 2019
const TVL_2026: TariffEntry[] = [
  { grade: "E1", label: "E 1", stufe1: 2341, stufe2: 2517, stufe3: 2651, stufe4: 2826, stufe5: 2964, stufe6: 3112, jahressonderzahlung: 95 },
  { grade: "E2", label: "E 2", stufe1: 2452, stufe2: 2638, stufe3: 2780, stufe4: 2963, stufe5: 3112, stufe6: 3267, jahressonderzahlung: 95 },
  { grade: "E3", label: "E 3", stufe1: 2612, stufe2: 2814, stufe3: 2964, stufe4: 3163, stufe5: 3322, stufe6: 3489, jahressonderzahlung: 95 },
  { grade: "E4", label: "E 4", stufe1: 2780, stufe2: 2996, stufe3: 3163, stufe4: 3377, stufe5: 3547, stufe6: 3727, jahressonderzahlung: 95 },
  { grade: "E5", label: "E 5", stufe1: 2964, stufe2: 3194, stufe3: 3377, stufe4: 3608, stufe5: 3791, stufe6: 3984, jahressonderzahlung: 95 },
  { grade: "E6", label: "E 6", stufe1: 3163, stufe2: 3410, stufe3: 3608, stufe4: 3856, stufe5: 4050, stufe6: 4256, jahressonderzahlung: 95 },
  { grade: "E7", label: "E 7", stufe1: 3377, stufe2: 3643, stufe3: 3856, stufe4: 4124, stufe5: 4331, stufe6: 4550, jahressonderzahlung: 95 },
  { grade: "E8", label: "E 8", stufe1: 3608, stufe2: 3895, stufe3: 4124, stufe4: 4414, stufe5: 4636, stufe6: 4873, jahressonderzahlung: 95 },
  { grade: "E9a", label: "E 9a", stufe1: 3856, stufe2: 4165, stufe3: 4414, stufe4: 4727, stufe5: 4966, stufe6: 5222, jahressonderzahlung: 80 },
  { grade: "E9b", label: "E 9b", stufe1: 4050, stufe2: 4372, stufe3: 4636, stufe4: 4966, stufe5: 5220, stufe6: 5491, jahressonderzahlung: 80 },
  { grade: "E10", label: "E 10", stufe1: 4256, stufe2: 4595, stufe3: 4873, stufe4: 5222, stufe5: 5491, stufe6: 5777, jahressonderzahlung: 80 },
  { grade: "E11", label: "E 11", stufe1: 4550, stufe2: 4914, stufe3: 5222, stufe4: 5594, stufe5: 5879, stufe6: 6187, jahressonderzahlung: 80 },
  { grade: "E12", label: "E 12", stufe1: 4873, stufe2: 5260, stufe3: 5594, stufe4: 5994, stufe5: 6301, stufe6: 6630, jahressonderzahlung: 50 },
  { grade: "E13", label: "E 13", stufe1: 5222, stufe2: 5641, stufe3: 5994, stufe4: 6422, stufe5: 6754, stufe6: 7107, jahressonderzahlung: 50 },
  { grade: "E14", label: "E 14", stufe1: 5594, stufe2: 6046, stufe3: 6422, stufe4: 6887, stufe5: 7241, stufe6: 7619, jahressonderzahlung: 35 },
  { grade: "E15", label: "E 15", stufe1: 5994, stufe2: 6481, stufe3: 6887, stufe4: 7388, stufe5: 7770, stufe6: 8177, jahressonderzahlung: 35 },
];

// TV-Ärzte 2026 Tariff Data (Projected with ~3% increase)
const TV_AERZTE_2026: TariffEntry[] = [
  { grade: "AE1", label: "Ä 1 (Arzt)", stufe1: 5795.72, stufe2: 6124.23, stufe3: 6358.88, stufe4: 6765.63, stufe5: 7250.52, stufe6: 7439.66 },
  { grade: "AE2", label: "Ä 2 (Facharzt)", stufe1: 7649.43, stufe2: 8290.80, stufe3: 8853.94, stufe4: 9170.40, stufe5: 9342.91, stufe6: 9581.34 },
  { grade: "AE3", label: "Ä 3 (Oberarzt)", stufe1: 9581.34, stufe2: 10144.49, stufe3: 10950.08, stufe4: 0, stufe5: 0, stufe6: 0 },
  { grade: "AE4", label: "Ä 4 (Stv. leitender Arzt)", stufe1: 11270.81, stufe2: 12076.38, stufe3: 12717.75, stufe4: 0, stufe5: 0, stufe6: 0 },
];

// All tariff data organized by year
export const TARIFF_DATA_BY_YEAR: YearlyTariffData[] = [
  { year: 2025, tvl: TVL_2025, aerzte: TV_AERZTE_2025 },
  { year: 2026, tvl: TVL_2026, aerzte: TV_AERZTE_2026 },
];

export type TariffType = "TVL" | "AERZTE";

// Get available years
export const getAvailableYears = (): number[] => {
  return TARIFF_DATA_BY_YEAR.map(data => data.year);
};

// Get current year or latest available
export const getCurrentYear = (): number => {
  const currentYear = new Date().getFullYear();
  const availableYears = getAvailableYears();
  return availableYears.includes(currentYear) ? currentYear : Math.max(...availableYears);
};

// Get tariff data for a specific year and type
export const getTariffData = (type: TariffType, year: number): TariffEntry[] => {
  const yearData = TARIFF_DATA_BY_YEAR.find(data => data.year === year);
  if (!yearData) {
    // Fallback to latest year
    const latestYear = TARIFF_DATA_BY_YEAR[TARIFF_DATA_BY_YEAR.length - 1];
    return type === "TVL" ? latestYear.tvl : latestYear.aerzte;
  }
  return type === "TVL" ? yearData.tvl : yearData.aerzte;
};

export const getTariffEntry = (type: TariffType, year: number, grade: string): TariffEntry | undefined => {
  const data = getTariffData(type, year);
  return data.find(entry => entry.grade === grade);
};
