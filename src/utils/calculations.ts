import {
  getTariffEntry,
  getTariffSources,
  TariffType,
  TARIFF_CONFIG_VERSION,
  TARIFF_CONFIG_LAST_UPDATED,
  TariffSourceRef,
} from "@/data/tariffData";
import { findMatchingDFGRate, getDFGYearlyRate, type DFGRate } from "@/data/dfgData";

export interface CalculationSources {
  configVersion: string;
  configLastUpdated: string;
  tariffVersion: string;
  effectiveFrom: string;
  effectiveTo: string;
  retrievedAt: string;
  tariffTable: TariffSourceRef;
  jsz?: TariffSourceRef;
  employerShare: TariffSourceRef;
}

export interface EmployerContributionLine {
  key: "rv" | "alv" | "kv" | "pv" | "vbl" | "bg" | "u2" | "insolvenzgeld" | "u1";
  label: string;
  rate: number; // Arbeitgeber-Beitragssatz
  ceilingMonthly: number | null; // Beitragsbemessungsgrenze (monatlich), null = keine Deckelung
  baseMonthly: number; // tatsächlich herangezogene Bemessungsbasis (ggf. gedeckelt)
  capped: boolean;
  monthlyAmount: number;
  yearlyAmount: number;
  note?: string;
}

// Berechnungsmodus: nur gesetzliche Sozialversicherung (RV/ALV/KV/PV) oder
// vollständige Personalzusatzkosten inkl. VBL, Berufsgenossenschaft und Umlagen.
export type CostMode = "statutory" | "full";

export interface AdditionalCostRates {
  /** VBL-Umlage (Zusatzversorgung öffentlicher Dienst) – ungedeckelt */
  vbl: number;
  /** Berufsgenossenschaft (gesetzliche Unfallversicherung) – ungedeckelt */
  bg: number;
  /** Umlage U2 (Mutterschaft) – gedeckelt wie KV/PV */
  u2: number;
  /** Insolvenzgeldumlage – gedeckelt wie KV/PV */
  insolvenzgeld: number;
  /** Umlage U1 (Krankheit) – gedeckelt wie KV/PV, nur für kleine Arbeitgeber */
  u1: number;
  /** U1 wird standardmäßig NICHT einbezogen (nur Arbeitgeber bis i.d.R. 30 Beschäftigte) */
  includeU1: boolean;
}

// Defaults gespiegelt aus scripts/tariff-config.json ("additionalEmployerCosts").
// Diese Sätze sind bundesweit NICHT einheitlich und in der UI editierbar.
export const DEFAULT_ADDITIONAL_COST_RATES: AdditionalCostRates = {
  vbl: 0.048,
  bg: 0.012,
  u2: 0.003,
  insolvenzgeld: 0.0006,
  u1: 0.019,
  includeU1: false,
};

export interface CalculationResult {
  baseMonthlyGross: number;
  monthlyGross: number;
  yearlyGross: number;
  jahressonderzahlung: number;
  totalGrossWithBonus: number;
  employerShare: number;
  employerShareRate: number;
  employerShareBreakdown?: EmployerContributionLine[];
  costMode: CostMode;
  additionalRates: AdditionalCostRates;
  employerShareLabel: string;
  totalPersonnelCost: number;
  ftePercentage: number;
  jahressonderzahlungRate?: number;
  dfgRate?: DFGRate;
  dfgYearlyRate?: number;
  dfgDifference?: number;
  dfgDifferencePercentage?: number;
  sources: CalculationSources;
}

// @generated:employer-share-start
// Wird von scripts/update-tariff-data.ts aus scripts/tariff-config.json geschrieben.
// Config-Version: 1.0.0 (Stand: 2026-07-29).
// Employer's share includes:
// - Pension insurance (Rentenversicherung)
// - Health insurance (Krankenversicherung)
// - Unemployment insurance (Arbeitslosenversicherung)
// - Care insurance (Pflegeversicherung)
// - Accident insurance (Unfallversicherung)
// Total: 28% for TV-L
const EMPLOYER_SHARE_RATE_TVL = 0.28;

// Lohnnebenkosten (LNK) for TV-Ärzte - grade-specific rates
const EMPLOYER_SHARE_RATE_AERZTE: Record<string, number> = {
  "AE1": 0.26, // Ä1: 26%
  "AE2": 0.24, // Ä2: 24%
  "AE3": 0.22, // Ä3: 22%
  "AE4": 0.21, // Ä4: 21%
};
// @generated:employer-share-end

// ---------------------------------------------------------------------------
// Sozialversicherung 2026 – Beitragsbemessungsgrenzen (BBG) & Arbeitgebersätze
//
// WICHTIG: Diese Werte sind NICHT dauerhaft gültig. Die BBG werden jährlich per
// Sozialversicherungs-Rechengrößenverordnung (SVRechGrV, BMAS) neu festgesetzt;
// die Beitragssätze (insb. KV-Zusatzbeitrag) ändern sich ebenfalls jährlich.
// Quelle: https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/sozialversicherungsrechengroessenverordnung-2026.html
// Bei einem Jahreswechsel müssen die Werte hier (bzw. in scripts/tariff-config.json
// unter "socialContributions") aktualisiert werden.
// ---------------------------------------------------------------------------
export const SOCIAL_CONTRIBUTIONS_YEAR = 2026;
export const BBG_RV_ALV_MONTHLY = 8450; // Renten-/Arbeitslosenversicherung
export const BBG_KV_PV_MONTHLY = 5812.5; // Kranken-/Pflegeversicherung

interface ContributionSpec {
  key: EmployerContributionLine["key"];
  label: string;
  rate: number;
  ceiling: number | null;
  note?: string;
}

const EMPLOYER_CONTRIBUTION_RATES: ContributionSpec[] = [
  { key: "rv", label: "Rentenversicherung", rate: 0.093, ceiling: BBG_RV_ALV_MONTHLY },
  { key: "alv", label: "Arbeitslosenversicherung", rate: 0.013, ceiling: BBG_RV_ALV_MONTHLY },
  { key: "kv", label: "Krankenversicherung", rate: 0.0855, ceiling: BBG_KV_PV_MONTHLY },
  { key: "pv", label: "Pflegeversicherung", rate: 0.018, ceiling: BBG_KV_PV_MONTHLY },
];

export const VBL_NOTE =
  "Der tatsächliche Satz variiert je nach Bundesland und zuständiger Zusatzversorgungskasse – bitte bei Bedarf anpassen.";
export const BG_NOTE =
  "Der Beitragssatz hängt von der Gefahrklasse der zuständigen Berufsgenossenschaft ab und ist stark branchenabhängig – bitte den tatsächlichen Satz des Arbeitgebers eintragen.";
export const U1_NOTE =
  "Umlage U1 (Krankheit) ist nur für Arbeitgeber mit i. d. R. bis zu 30 Beschäftigten verpflichtend – für ein Universitätsklinikum nicht relevant.";

// Zusätzliche Personalzusatzkosten. WICHTIG: VBL und Berufsgenossenschaft werden auf
// das VOLLE Monatsbrutto berechnet (keine Deckelung), U2 und Insolvenzgeldumlage
// dagegen auf die BBG KV/PV gedeckelt.
const additionalContributionSpecs = (rates: AdditionalCostRates): ContributionSpec[] => [
  { key: "vbl", label: "VBL-Umlage (Zusatzversorgung)", rate: rates.vbl, ceiling: null, note: VBL_NOTE },
  { key: "bg", label: "Berufsgenossenschaft (Unfallversicherung)", rate: rates.bg, ceiling: null, note: BG_NOTE },
  { key: "u2", label: "Umlage U2 (Mutterschaft)", rate: rates.u2, ceiling: BBG_KV_PV_MONTHLY },
  { key: "insolvenzgeld", label: "Insolvenzgeldumlage", rate: rates.insolvenzgeld, ceiling: BBG_KV_PV_MONTHLY },
  ...(rates.includeU1
    ? [{ key: "u1" as const, label: "Umlage U1 (Krankheit)", rate: rates.u1, ceiling: BBG_KV_PV_MONTHLY, note: U1_NOTE }]
    : []),
];

const toLine = (monthlyGross: number, c: ContributionSpec): EmployerContributionLine => {
  const baseMonthly = c.ceiling === null ? monthlyGross : Math.min(monthlyGross, c.ceiling);
  const monthlyAmount = baseMonthly * c.rate;
  return {
    key: c.key,
    label: c.label,
    rate: c.rate,
    ceilingMonthly: c.ceiling,
    baseMonthly,
    capped: c.ceiling !== null && monthlyGross > c.ceiling,
    monthlyAmount,
    yearlyAmount: monthlyAmount * 12,
    note: c.note,
  };
};

// Arbeitgeberanteil je SV-Zweig, jeweils auf die passende BBG gedeckelt.
export const calculateEmployerContributions = (
  monthlyGross: number,
  mode: CostMode = "statutory",
  rates: AdditionalCostRates = DEFAULT_ADDITIONAL_COST_RATES
): { lines: EmployerContributionLine[]; monthlyTotal: number; yearlyTotal: number } => {
  const specs =
    mode === "full"
      ? [...EMPLOYER_CONTRIBUTION_RATES, ...additionalContributionSpecs(rates)]
      : EMPLOYER_CONTRIBUTION_RATES;
  const lines = specs.map((c) => toLine(monthlyGross, c));
  const monthlyTotal = lines.reduce((s, l) => s + l.monthlyAmount, 0);
  return { lines, monthlyTotal, yearlyTotal: monthlyTotal * 12 };
};

// Helper function to get employer share rate
const getEmployerShareRate = (tariffType: TariffType, grade: string): number => {
  if (tariffType === "AERZTE") {
    return EMPLOYER_SHARE_RATE_AERZTE[grade] || EMPLOYER_SHARE_RATE_TVL;
  }
  return EMPLOYER_SHARE_RATE_TVL;
};

export const calculatePersonnelCosts = (
  tariffType: TariffType,
  year: number,
  grade: string,
  stufe: number,
  ftePercentage: number,
  costMode: CostMode = "statutory",
  additionalRates: AdditionalCostRates = DEFAULT_ADDITIONAL_COST_RATES
): CalculationResult | null => {
  const tariffEntry = getTariffEntry(tariffType, year, grade);
  
  if (!tariffEntry) {
    return null;
  }

  // Get the base monthly salary for the selected stufe
  const stufeKey = `stufe${stufe}` as keyof typeof tariffEntry;
  const baseMonthlyGross = tariffEntry[stufeKey] as number;

  // Calculate FTE-adjusted salary
  const fteMultiplier = ftePercentage / 100;
  const monthlyGross = baseMonthlyGross * fteMultiplier;
  const yearlyGross = monthlyGross * 12;

  // Calculate Jahressonderzahlung (annual special payment) - only for TV-L
  const jahressonderzahlung = tariffEntry.jahressonderzahlung 
    ? (monthlyGross * tariffEntry.jahressonderzahlung / 100)
    : 0;

  // Total gross including Jahressonderzahlung
  const totalGrossWithBonus = yearlyGross + jahressonderzahlung;

  // Get employer share rate based on tariff type and grade
  const employerShareRate = getEmployerShareRate(tariffType, grade);

  // TV-Ärzte: exakte, nach SV-Zweigen getrennte und auf die BBG gedeckelte Berechnung.
  // TV-L: weiterhin die tarifliche SV-Pauschale auf das Gesamtbrutto.
  // Im Modus "full" wird auch für TV-L itemisiert gerechnet, damit die
  // Zusatzposten nicht doppelt zur 28 %-Pauschale addiert werden.
  const useCappedCalculation = tariffType === "AERZTE" || costMode === "full";
  const contributions = useCappedCalculation
    ? calculateEmployerContributions(monthlyGross, costMode, additionalRates)
    : null;
  const employerShare = contributions
    ? contributions.yearlyTotal
    : totalGrossWithBonus * employerShareRate;
  const effectiveEmployerShareRate = contributions
    ? employerShare / totalGrossWithBonus
    : employerShareRate;

  // Total personnel cost
  const totalPersonnelCost = totalGrossWithBonus + employerShare;

  // Source metadata for this calculation
  const yearSources = getTariffSources(year);
  const sources: CalculationSources = {
    configVersion: TARIFF_CONFIG_VERSION,
    configLastUpdated: TARIFF_CONFIG_LAST_UPDATED,
    tariffVersion: yearSources.version,
    effectiveFrom: yearSources.effectiveFrom,
    effectiveTo: yearSources.effectiveTo,
    retrievedAt: yearSources.retrievedAt,
    tariffTable: tariffType === "TVL" ? yearSources.tvlTable : yearSources.aerzteTable,
    jsz: tariffType === "TVL" ? yearSources.jsz : undefined,
    employerShare: yearSources.employerShare,
  };

  // Find matching DFG rate if available
  const dfgRate = findMatchingDFGRate(tariffType, grade, stufe, year);
  let dfgYearlyRate: number | undefined;
  let dfgDifference: number | undefined;
  let dfgDifferencePercentage: number | undefined;

  if (dfgRate) {
    dfgYearlyRate = getDFGYearlyRate(dfgRate, ftePercentage);
    dfgDifference = totalPersonnelCost - dfgYearlyRate;
    dfgDifferencePercentage = (dfgDifference / dfgYearlyRate) * 100;
  }

  return {
    baseMonthlyGross,
    monthlyGross,
    yearlyGross,
    jahressonderzahlung,
    jahressonderzahlungRate: tariffEntry.jahressonderzahlung,
    totalGrossWithBonus,
    employerShare,
    employerShareRate: effectiveEmployerShareRate,
    employerShareBreakdown: contributions?.lines,
    costMode,
    additionalRates,
    employerShareLabel:
      costMode === "full" ? "Personalzusatzkosten gesamt" : "Arbeitgeberanteil Sozialversicherung",
    totalPersonnelCost,
    ftePercentage,
    dfgRate,
    dfgYearlyRate,
    dfgDifference,
    dfgDifferencePercentage,
    sources,
  };
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

export interface ForecastYearData {
  year: number;
  totalPersonnelCost: number;
  tariffIncrease: number;
}

export const calculatePersonnelCostForecast = (
  baseResult: CalculationResult,
  startYear: number,
  yearsAhead: number = 3,
  annualTariffIncrease: number = 0.03 // 3% historical average
): ForecastYearData[] => {
  const forecast: ForecastYearData[] = [];
  const isCapped = !!baseResult.employerShareBreakdown;

  // Start with the current year's cost
  let currentCost = baseResult.totalPersonnelCost;
  let currentMonthlyGross = baseResult.monthlyGross;
  let currentJsz = baseResult.jahressonderzahlung;

  for (let i = 1; i <= yearsAhead; i++) {
    const year = startYear + i;
    const increaseFactor = 1 + annualTariffIncrease;

    if (isCapped) {
      // Brutto steigt mit der Tariferhöhung, die BBG-Deckelung greift erneut
      // (BBG werden hier konstant gehalten – siehe Hinweis zur SVRechGrV).
      currentMonthlyGross = currentMonthlyGross * increaseFactor;
      currentJsz = currentJsz * increaseFactor;
      const gross = currentMonthlyGross * 12 + currentJsz;
      currentCost =
        gross +
        calculateEmployerContributions(currentMonthlyGross, baseResult.costMode, baseResult.additionalRates)
          .yearlyTotal;
    } else {
      currentCost = currentCost * increaseFactor;
    }

    forecast.push({
      year,
      totalPersonnelCost: currentCost,
      tariffIncrease: annualTariffIncrease * 100, // Convert to percentage
    });
  }
  
  return forecast;
};
