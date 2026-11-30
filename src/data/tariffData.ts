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

// Reference to a single external source (URL + short note).
export interface TariffSourceRef {
  url: string;
  note: string;
  /** Optional abweichender Gültigkeitszeitraum dieser Tabelle (z. B. TV-Ärzte). */
  effectiveFrom?: string;
  effectiveTo?: string;
}

// Full set of source references for one tariff year.
export interface TariffYearSources {
  version: string;
  effectiveFrom: string;
  effectiveTo: string;
  retrievedAt: string;
  tvlTable: TariffSourceRef;
  aerzteTable: TariffSourceRef;
  jsz: TariffSourceRef;
  employerShare: TariffSourceRef;
}

// @generated:tariff-sources-start
// Wird von scripts/update-tariff-data.ts aus scripts/tariff-config.json geschrieben.
// Nicht von Hand editieren – Werte in scripts/tariff-config.json pflegen und
// `bun run scripts/update-tariff-data.ts` ausführen.
export const TARIFF_CONFIG_VERSION = "1.1.0";
export const TARIFF_CONFIG_LAST_UPDATED = "2026-11-30";
export const TARIFF_SOURCES: Record<number, TariffYearSources> = {
  2025: {
    version: "2025.1",
    effectiveFrom: "2024-11-01",
    effectiveTo: "2026-03-31",
    retrievedAt: "2026-07-29",
    tvlTable: { url: "https://oeffentlicher-dienst.info/c/t/rechner/tv-l/allg?id=tv-l-2025&matrix=1", note: "TV-L Tabellenentgelte 2025 (TdL, Anlage B)." },
    aerzteTable: { url: "https://oeffentlicher-dienst.info/c/t/rechner/aerzte/uniklinik?id=tv-aerzte-2025&matrix=12", note: "TV-Ärzte Uniklinik 2025." },
    jsz: { url: "https://oeffentlicher-dienst.info/tv-l/allg/jsz.html", note: "§ 20 TV-L, seit Tarifrunde 2019 auf Stand 2018 eingefroren. Effektive Prozentsätze bezogen auf Tabelle 2021." },
    employerShare: { url: "https://oeffentlicher-dienst.info/lohnnebenkosten/", note: "Arbeitgeberanteile je SV-Zweig (RV, ALV, KV, PV), gedeckelt auf die Jahres-BBG; Basis Jahresbrutto inkl. JSZ." },
  },
  2026: {
    version: "2026.1",
    effectiveFrom: "2026-04-01",
    effectiveTo: "2027-02-28",
    retrievedAt: "2026-07-29",
    tvlTable: { url: "https://oeffentlicher-dienst.info/c/t/rechner/tv-l/tr/2025?id=tv-l-2026&matrix=1", note: "TV-L Tabellenentgelte 2026 (gültig 01.04.2026 – 28.02.2027)." },
    aerzteTable: { url: "https://oeffentlicher-dienst.info/c/t/rechner/aerzte/uniklinik?id=tv-aerzte-2026&matrix=12", note: "Amtliche Entgelttabelle TV-Ärzte (Änderungstarifvertrag Nr. 10), gültig 01.04.2026 – 31.08.2027, Monatsbeträge bei 40 Wochenstunden.", effectiveFrom: "2026-04-01", effectiveTo: "2027-08-31" },
    jsz: { url: "https://oeffentlicher-dienst.info/tv-l/allg/jsz.html", note: "§ 20 TV-L, seit Tarifrunde 2019 auf Stand 2018 eingefroren. Effektive Prozentsätze bezogen auf Tabelle 2021." },
    employerShare: { url: "https://oeffentlicher-dienst.info/lohnnebenkosten/", note: "Arbeitgeberanteile je SV-Zweig (RV, ALV, KV, PV), gedeckelt auf die Jahres-BBG; Basis Jahresbrutto inkl. JSZ." },
  },
};
// @generated:tariff-sources-end

// TV-L 2025 Tariff Data (West) with Jahressonderzahlung
// Source: https://oeffentlicher-dienst.info/c/t/rechner/tv-l/allg?id=tv-l-2025&matrix=1
// Jahressonderzahlung frozen at 2018 levels per Tarifrunde 2019
const TVL_2025: TariffEntry[] = [
  { grade: "E1", label: "E 1", stufe1: 0, stufe2: 2434.49, stufe3: 2465.06, stufe4: 2501.78, stufe5: 2538.51, stufe6: 2630.30, jahressonderzahlung: 87.43 },
  { grade: "E2", label: "E 2", stufe1: 2642.84, stufe2: 2853.24, stufe3: 2917.80, stufe4: 2982.36, stufe5: 3130.84, stufe6: 3285.81, jahressonderzahlung: 87.43 },
  { grade: "E3", label: "E 3", stufe1: 2815.57, stufe2: 3040.47, stufe3: 3105.03, stufe4: 3208.32, stufe5: 3292.25, stufe6: 3363.27, jahressonderzahlung: 87.43 },
  { grade: "E4", label: "E 4", stufe1: 2849.24, stufe2: 3079.22, stufe3: 3240.61, stufe4: 3330.99, stufe5: 3421.39, stufe6: 3479.47, jahressonderzahlung: 87.43 },
  { grade: "E5", label: "E 5", stufe1: 2973.97, stufe2: 3201.87, stufe3: 3330.99, stufe4: 3453.66, stufe5: 3552.34, stufe6: 3618.92, jahressonderzahlung: 88.14 },
  { grade: "E6", label: "E 6", stufe1: 3086.57, stufe2: 3318.08, stufe3: 3447.20, stufe4: 3578.99, stufe5: 3665.52, stufe6: 3758.72, jahressonderzahlung: 88.14 },
  { grade: "E7", label: "E 7", stufe1: 3135.83, stufe2: 3369.72, stufe3: 3545.69, stufe4: 3678.84, stufe5: 3785.37, stufe6: 3878.56, jahressonderzahlung: 88.14 },
  { grade: "E8", label: "E 8", stufe1: 3319.52, stufe2: 3559.02, stufe3: 3692.14, stufe4: 3818.66, stufe5: 3958.47, stufe6: 4045.01, jahressonderzahlung: 88.14 },
  { grade: "E9a", label: "E 9a", stufe1: 3520.10, stufe2: 3765.38, stufe3: 3818.66, stufe4: 3925.17, stufe5: 4366.72, stufe6: 4490.04, jahressonderzahlung: 74.35 },
  { grade: "E9b", label: "E 9b", stufe1: 3520.10, stufe2: 3765.38, stufe3: 3925.17, stufe4: 4366.72, stufe5: 4742.32, stufe6: 4878.28, jahressonderzahlung: 74.35 },
  { grade: "E10", label: "E 10", stufe1: 3928.42, stufe2: 4182.83, stufe3: 4474.13, stufe4: 4771.29, stufe5: 5336.70, stufe6: 5490.47, jahressonderzahlung: 74.35 },
  { grade: "E11", label: "E 11", stufe1: 4064.54, stufe2: 4323.79, stufe3: 4619.10, stufe4: 5068.49, stufe5: 5720.84, stufe6: 5886.14, jahressonderzahlung: 74.35 },
  { grade: "E12", label: "E 12", stufe1: 4193.48, stufe2: 4474.13, stufe3: 5068.49, stufe4: 5590.37, stufe5: 6264.45, stufe6: 6446.05, jahressonderzahlung: 46.47 },
  { grade: "E13", label: "E 13", stufe1: 4629.74, stufe2: 4967.01, stufe3: 5220.71, stufe4: 5713.58, stufe5: 6394.91, stufe6: 6580.44, jahressonderzahlung: 46.47 },
  { grade: "E14", label: "E 14", stufe1: 5003.49, stufe2: 5365.66, stufe3: 5662.85, stufe4: 6112.24, stufe5: 6800.81, stufe6: 6998.52, jahressonderzahlung: 32.53 },
  { grade: "E15", label: "E 15", stufe1: 5504.26, stufe2: 5902.04, stufe3: 6112.24, stufe4: 6858.84, stufe5: 7424.19, stufe6: 7640.58, jahressonderzahlung: 32.53 },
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

// TV-L 2026 Tariff Data (West) - Official values valid 01.04.2026 - 28.02.2027
// Source: https://oeffentlicher-dienst.info/c/t/rechner/tv-l/tr/2025?id=tv-l-2026&matrix=1
// Jahressonderzahlung frozen at 2018 levels per Tarifrunde 2019
const TVL_2026: TariffEntry[] = [
  { grade: "E1", label: "E 1", stufe1: 0, stufe2: 2534.49, stufe3: 2565.06, stufe4: 2601.78, stufe5: 2638.51, stufe6: 2730.30, jahressonderzahlung: 87.43 },
  { grade: "E2", label: "E 2", stufe1: 2742.84, stufe2: 2953.24, stufe3: 3017.80, stufe4: 3082.36, stufe5: 3230.84, stufe6: 3385.81, jahressonderzahlung: 87.43 },
  { grade: "E3", label: "E 3", stufe1: 2915.57, stufe2: 3140.47, stufe3: 3205.03, stufe4: 3308.32, stufe5: 3392.25, stufe6: 3463.27, jahressonderzahlung: 87.43 },
  { grade: "E4", label: "E 4", stufe1: 2949.24, stufe2: 3179.22, stufe3: 3340.61, stufe4: 3430.99, stufe5: 3521.39, stufe6: 3579.47, jahressonderzahlung: 87.43 },
  { grade: "E5", label: "E 5", stufe1: 3073.97, stufe2: 3301.87, stufe3: 3430.99, stufe4: 3553.66, stufe5: 3652.34, stufe6: 3720.25, jahressonderzahlung: 88.14 },
  { grade: "E6", label: "E 6", stufe1: 3186.57, stufe2: 3418.08, stufe3: 3547.20, stufe4: 3679.20, stufe5: 3768.15, stufe6: 3863.96, jahressonderzahlung: 88.14 },
  { grade: "E7", label: "E 7", stufe1: 3235.83, stufe2: 3469.72, stufe3: 3645.69, stufe4: 3781.85, stufe5: 3891.36, stufe6: 3987.16, jahressonderzahlung: 88.14 },
  { grade: "E8", label: "E 8", stufe1: 3419.52, stufe2: 3659.02, stufe3: 3795.52, stufe4: 3925.58, stufe5: 4069.31, stufe6: 4158.27, jahressonderzahlung: 88.14 },
  { grade: "E9a", label: "E 9a", stufe1: 3620.10, stufe2: 3870.81, stufe3: 3925.58, stufe4: 4035.07, stufe5: 4488.99, stufe6: 4615.76, jahressonderzahlung: 74.35 },
  { grade: "E9b", label: "E 9b", stufe1: 3620.10, stufe2: 3870.81, stufe3: 4035.07, stufe4: 4488.99, stufe5: 4875.10, stufe6: 5014.87, jahressonderzahlung: 74.35 },
  { grade: "E10", label: "E 10", stufe1: 4038.42, stufe2: 4299.95, stufe3: 4599.41, stufe4: 4904.89, stufe5: 5486.13, stufe6: 5644.20, jahressonderzahlung: 74.35 },
  { grade: "E11", label: "E 11", stufe1: 4178.35, stufe2: 4444.86, stufe3: 4748.43, stufe4: 5210.41, stufe5: 5881.02, stufe6: 6050.95, jahressonderzahlung: 74.35 },
  { grade: "E12", label: "E 12", stufe1: 4310.90, stufe2: 4599.41, stufe3: 5210.41, stufe4: 5746.90, stufe5: 6439.85, stufe6: 6626.54, jahressonderzahlung: 46.47 },
  { grade: "E13", label: "E 13", stufe1: 4759.37, stufe2: 5106.09, stufe3: 5366.89, stufe4: 5873.56, stufe5: 6573.97, stufe6: 6764.69, jahressonderzahlung: 46.47 },
  { grade: "E14", label: "E 14", stufe1: 5143.59, stufe2: 5515.90, stufe3: 5821.41, stufe4: 6283.38, stufe5: 6991.23, stufe6: 7194.48, jahressonderzahlung: 32.53 },
  { grade: "E15", label: "E 15", stufe1: 5658.38, stufe2: 6067.30, stufe3: 6283.38, stufe4: 7050.89, stufe5: 7632.07, stufe6: 7854.52, jahressonderzahlung: 32.53 },
];

// TV-Ärzte 2026 Tariff Data (University Clinics) – offizielle Werte
// Gültig 01.04.2026 – 31.08.2027
// Quelle: https://oeffentlicher-dienst.info/c/t/rechner/aerzte/uniklinik?id=tv-aerzte-2026&matrix=12
// Jahreswerte durch 12 geteilt (kaufmännisch gerundet auf 2 Nachkommastellen)
const TV_AERZTE_2026: TariffEntry[] = [
  { grade: "AE1", label: "Ä 1 (Arzt)", stufe1: 5792.90, stufe2: 6121.26, stufe3: 6355.79, stufe4: 6762.34, stufe5: 7247.00, stufe6: 7436.05 },
  { grade: "AE2", label: "Ä 2 (Facharzt)", stufe1: 7645.72, stufe2: 8286.77, stufe3: 8849.64, stufe4: 9165.95, stufe5: 9338.38, stufe6: 9576.69 },
  { grade: "AE3", label: "Ä 3 (Oberarzt)", stufe1: 9576.69, stufe2: 10139.57, stufe3: 10944.77, stufe4: 0, stufe5: 0, stufe6: 0 },
  { grade: "AE4", label: "Ä 4 (Stv. leitender Arzt)", stufe1: 11265.33, stufe2: 12070.52, stufe3: 12711.58, stufe4: 0, stufe5: 0, stufe6: 0 },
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

// Quellen-Metadaten für ein Tarifjahr (oder Fallback auf jüngstes vorhandenes Jahr).
export const getTariffSources = (year: number): TariffYearSources => {
  const direct = TARIFF_SOURCES[year];
  if (direct) return direct;
  const years = Object.keys(TARIFF_SOURCES).map(Number).sort((a, b) => b - a);
  return TARIFF_SOURCES[years[0]];
};
