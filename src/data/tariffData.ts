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
// Source: https://oeffentlicher-dienst.info/c/t/rechner/tv-l/allg?id=tv-l-2025&matrix=1
// Jahressonderzahlung frozen at 2018 levels per Tarifrunde 2019
const TVL_2025: TariffEntry[] = [
  { grade: "E1", label: "E 1", stufe1: 0, stufe2: 2434.49, stufe3: 2465.06, stufe4: 2501.78, stufe5: 2538.51, stufe6: 2630.30, jahressonderzahlung: 95 },
  { grade: "E2", label: "E 2", stufe1: 2642.84, stufe2: 2853.24, stufe3: 2917.80, stufe4: 2982.36, stufe5: 3130.84, stufe6: 3285.81, jahressonderzahlung: 95 },
  { grade: "E3", label: "E 3", stufe1: 2815.57, stufe2: 3040.47, stufe3: 3105.03, stufe4: 3208.32, stufe5: 3292.25, stufe6: 3363.27, jahressonderzahlung: 95 },
  { grade: "E4", label: "E 4", stufe1: 2849.24, stufe2: 3079.22, stufe3: 3240.61, stufe4: 3330.99, stufe5: 3421.39, stufe6: 3479.47, jahressonderzahlung: 95 },
  { grade: "E5", label: "E 5", stufe1: 2973.97, stufe2: 3201.87, stufe3: 3330.99, stufe4: 3453.66, stufe5: 3552.34, stufe6: 3618.92, jahressonderzahlung: 95 },
  { grade: "E6", label: "E 6", stufe1: 3086.57, stufe2: 3318.08, stufe3: 3447.20, stufe4: 3578.99, stufe5: 3665.52, stufe6: 3758.72, jahressonderzahlung: 95 },
  { grade: "E7", label: "E 7", stufe1: 3135.83, stufe2: 3369.72, stufe3: 3545.69, stufe4: 3678.84, stufe5: 3785.37, stufe6: 3878.56, jahressonderzahlung: 95 },
  { grade: "E8", label: "E 8", stufe1: 3319.52, stufe2: 3559.02, stufe3: 3692.14, stufe4: 3818.66, stufe5: 3958.47, stufe6: 4045.01, jahressonderzahlung: 95 },
  { grade: "E9a", label: "E 9a", stufe1: 3520.10, stufe2: 3765.38, stufe3: 3818.66, stufe4: 3925.17, stufe5: 4366.72, stufe6: 4490.04, jahressonderzahlung: 80 },
  { grade: "E9b", label: "E 9b", stufe1: 3520.10, stufe2: 3765.38, stufe3: 3925.17, stufe4: 4366.72, stufe5: 4742.32, stufe6: 4878.28, jahressonderzahlung: 80 },
  { grade: "E10", label: "E 10", stufe1: 3928.42, stufe2: 4182.83, stufe3: 4474.13, stufe4: 4771.29, stufe5: 5336.70, stufe6: 5490.47, jahressonderzahlung: 80 },
  { grade: "E11", label: "E 11", stufe1: 4064.54, stufe2: 4323.79, stufe3: 4619.10, stufe4: 5068.49, stufe5: 5720.84, stufe6: 5886.14, jahressonderzahlung: 80 },
  { grade: "E12", label: "E 12", stufe1: 4193.48, stufe2: 4474.13, stufe3: 5068.49, stufe4: 5590.37, stufe5: 6264.45, stufe6: 6446.05, jahressonderzahlung: 50 },
  { grade: "E13", label: "E 13", stufe1: 4629.74, stufe2: 4967.01, stufe3: 5220.71, stufe4: 5713.58, stufe5: 6394.91, stufe6: 6580.44, jahressonderzahlung: 50 },
  { grade: "E14", label: "E 14", stufe1: 5003.49, stufe2: 5365.66, stufe3: 5662.85, stufe4: 6112.24, stufe5: 6800.81, stufe6: 6998.52, jahressonderzahlung: 35 },
  { grade: "E15", label: "E 15", stufe1: 5504.26, stufe2: 5902.04, stufe3: 6112.24, stufe4: 6858.84, stufe5: 7424.19, stufe6: 7640.58, jahressonderzahlung: 35 },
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

// TV-L 2026 Tariff Data (Projected with ~3% increase from 2025 official data)
// Jahressonderzahlung frozen at 2018 levels per Tarifrunde 2019
const TVL_2026: TariffEntry[] = [
  { grade: "E1", label: "E 1", stufe1: 0, stufe2: 2507.52, stufe3: 2539.01, stufe4: 2576.83, stufe5: 2614.67, stufe6: 2709.21, jahressonderzahlung: 95 },
  { grade: "E2", label: "E 2", stufe1: 2722.13, stufe2: 2938.84, stufe3: 3005.33, stufe4: 3071.83, stufe5: 3224.76, stufe6: 3384.38, jahressonderzahlung: 95 },
  { grade: "E3", label: "E 3", stufe1: 2900.04, stufe2: 3131.68, stufe3: 3198.18, stufe4: 3304.57, stufe5: 3391.02, stufe6: 3464.17, jahressonderzahlung: 95 },
  { grade: "E4", label: "E 4", stufe1: 2934.71, stufe2: 3171.60, stufe3: 3337.83, stufe4: 3430.92, stufe5: 3524.03, stufe6: 3583.85, jahressonderzahlung: 95 },
  { grade: "E5", label: "E 5", stufe1: 3063.19, stufe2: 3297.93, stufe3: 3430.92, stufe4: 3557.27, stufe5: 3658.91, stufe6: 3727.49, jahressonderzahlung: 95 },
  { grade: "E6", label: "E 6", stufe1: 3179.17, stufe2: 3417.62, stufe3: 3550.62, stufe4: 3686.36, stufe5: 3775.48, stufe6: 3871.48, jahressonderzahlung: 95 },
  { grade: "E7", label: "E 7", stufe1: 3229.90, stufe2: 3470.81, stufe3: 3652.06, stufe4: 3789.20, stufe5: 3898.93, stufe6: 3994.92, jahressonderzahlung: 95 },
  { grade: "E8", label: "E 8", stufe1: 3419.11, stufe2: 3665.79, stufe3: 3802.90, stufe4: 3933.22, stufe5: 4077.22, stufe6: 4166.36, jahressonderzahlung: 95 },
  { grade: "E9a", label: "E 9a", stufe1: 3625.70, stufe2: 3878.34, stufe3: 3933.22, stufe4: 4042.93, stufe5: 4497.72, stufe6: 4624.74, jahressonderzahlung: 80 },
  { grade: "E9b", label: "E 9b", stufe1: 3625.70, stufe2: 3878.34, stufe3: 4042.93, stufe4: 4497.72, stufe5: 4884.59, stufe6: 5024.63, jahressonderzahlung: 80 },
  { grade: "E10", label: "E 10", stufe1: 4046.27, stufe2: 4308.31, stufe3: 4608.35, stufe4: 4914.43, stufe5: 5496.80, stufe6: 5655.18, jahressonderzahlung: 80 },
  { grade: "E11", label: "E 11", stufe1: 4186.48, stufe2: 4453.50, stufe3: 4757.67, stufe4: 5220.54, stufe5: 5892.47, stufe6: 6062.72, jahressonderzahlung: 80 },
  { grade: "E12", label: "E 12", stufe1: 4319.28, stufe2: 4608.35, stufe3: 5220.54, stufe4: 5758.08, stufe5: 6452.38, stufe6: 6639.43, jahressonderzahlung: 50 },
  { grade: "E13", label: "E 13", stufe1: 4768.63, stufe2: 5116.02, stufe3: 5377.33, stufe4: 5884.99, stufe5: 6586.76, stufe6: 6777.85, jahressonderzahlung: 50 },
  { grade: "E14", label: "E 14", stufe1: 5153.60, stufe2: 5526.63, stufe3: 5832.74, stufe4: 6295.61, stufe5: 7004.83, stufe6: 7208.48, jahressonderzahlung: 35 },
  { grade: "E15", label: "E 15", stufe1: 5669.39, stufe2: 6079.10, stufe3: 6295.61, stufe4: 7064.61, stufe5: 7646.92, stufe6: 7869.80, jahressonderzahlung: 35 },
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
