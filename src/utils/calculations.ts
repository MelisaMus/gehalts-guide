import {
  getTariffEntry,
  getTariffSources,
  TariffType,
  TARIFF_CONFIG_VERSION,
  TARIFF_CONFIG_LAST_UPDATED,
  TariffSourceRef,
} from "@/data/tariffData";
import tariffConfig from "../../scripts/tariff-config.json";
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
  ceilingYearly: number | null; // Beitragsbemessungsgrenze (JAHR), null = keine Deckelung
  ceilingLabel: string | null; // z. B. "BBG KV"
  baseYearly: number; // herangezogene Jahres-Bemessungsbasis inkl. JSZ (ggf. gedeckelt)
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
  /** Vermögenswirksame Leistungen (AG-Anteil), jährlich */
  vwl: number;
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
// Config-Version: 1.1.0 (Stand: 2026-11-30).
//
// DEAKTIVIERTER FALLBACK (nur noch als Rückvergleichs-Referenz):
// Früher wurde für TV-L eine SV-Pauschale von 28 % auf das volle Jahresbrutto
// und für TV-Ärzte grade-spezifische Pauschalsätze verwendet. Beides ist fachlich
// ungenau, weil die Beitragsbemessungsgrenzen (BBG) unberücksichtigt blieben.
// Seitdem gilt für BEIDE Tarifarten die BBG-gedeckelte Berechnung je SV-Zweig.
// export const LEGACY_EMPLOYER_SHARE_RATE_TVL = 0.28;
// export const LEGACY_EMPLOYER_SHARE_RATE_AERZTE = {
//   AE1: 0.26, AE2: 0.24, AE3: 0.22, AE4: 0.21,
// };
// @generated:employer-share-end

// ---------------------------------------------------------------------------
// Sozialversicherung – Beitragsbemessungsgrenzen (BBG, JAHRESwerte) & Arbeitgebersätze
// Zentral gepflegt in scripts/tariff-config.json unter "socialContributions" (pro Jahr).
// Bemessungsgrundlage ist das Jahresbrutto INKL. Jahressonderzahlung.
// ---------------------------------------------------------------------------
export interface SocialYearConfig {
  version: string;
  bbgRvAlvYearly: number;
  bbgKvPvYearly: number;
  employerRates: { rv: number; alv: number; kv: number; pv: number };
}
const SOCIAL_BY_YEAR: Record<string, SocialYearConfig> = Object.fromEntries(
  Object.entries(tariffConfig.socialContributions).filter(([k]) => /^\d{4}$/.test(k))
) as Record<string, SocialYearConfig>;

export const getSocialContributionConfig = (year?: number): SocialYearConfig => {
  const years = Object.keys(SOCIAL_BY_YEAR).map(Number).sort((x, y) => x - y);
  if (year === undefined) return SOCIAL_BY_YEAR[String(years[0])];
  if (SOCIAL_BY_YEAR[String(year)]) return SOCIAL_BY_YEAR[String(year)];
  // Jahr unbekannt: nächstes früheres Jahr, sonst das früheste vorhandene
  const prior = years.filter((y) => y <= year).pop() ?? years[0];
  return SOCIAL_BY_YEAR[String(prior)];
};

export const SOCIAL_CONTRIBUTIONS_YEAR = Number(Object.keys(SOCIAL_BY_YEAR).sort()[0]);
export const BBG_RV_ALV_YEARLY = getSocialContributionConfig().bbgRvAlvYearly;
export const BBG_KV_PV_YEARLY = getSocialContributionConfig().bbgKvPvYearly;

interface ContributionSpec {
  key: EmployerContributionLine["key"];
  label: string;
  rate: number;
  ceiling: number | null;
  ceilingLabel: string | null;
  note?: string;
}

const statutorySpecs = (sc: SocialYearConfig): ContributionSpec[] => [
  { key: "rv", label: "Rentenversicherung", rate: sc.employerRates.rv, ceiling: sc.bbgRvAlvYearly, ceilingLabel: "BBG RV" },
  { key: "alv", label: "Arbeitslosenversicherung", rate: sc.employerRates.alv, ceiling: sc.bbgRvAlvYearly, ceilingLabel: "BBG RV" },
  { key: "kv", label: "Krankenversicherung", rate: sc.employerRates.kv, ceiling: sc.bbgKvPvYearly, ceilingLabel: "BBG KV" },
  { key: "pv", label: "Pflegeversicherung", rate: sc.employerRates.pv, ceiling: sc.bbgKvPvYearly, ceilingLabel: "BBG KV" },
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
// VBL und Berufsgenossenschaft: volles Jahresbrutto (ungedeckelt).
// U2, Insolvenzgeldumlage und U1: gedeckelt auf die BBG RV.
const additionalContributionSpecs = (rates: AdditionalCostRates, sc: SocialYearConfig): ContributionSpec[] => [
  { key: "vbl", label: "VBL-Umlage (Zusatzversorgung)", rate: rates.vbl, ceiling: null, ceilingLabel: null, note: VBL_NOTE },
  { key: "bg", label: "Berufsgenossenschaft (Unfallversicherung)", rate: rates.bg, ceiling: null, ceilingLabel: null, note: BG_NOTE },
  { key: "u2", label: "Umlage U2 (Mutterschaft)", rate: rates.u2, ceiling: sc.bbgRvAlvYearly, ceilingLabel: "BBG RV" },
  { key: "insolvenzgeld", label: "Insolvenzgeldumlage", rate: rates.insolvenzgeld, ceiling: sc.bbgRvAlvYearly, ceilingLabel: "BBG RV" },
  ...(rates.includeU1
    ? [{ key: "u1" as const, label: "Umlage U1 (Krankheit)", rate: rates.u1, ceiling: sc.bbgRvAlvYearly, ceilingLabel: "BBG RV", note: U1_NOTE }]
    : []),
];

/** Kaufmännische Rundung auf Cent (robust gegen Gleitkomma-Artefakte wie 6103,124999…). */
export const roundCent = (n: number): number => Math.round(Number((n * 100).toPrecision(15))) / 100;

const toLine = (yearlyGross: number, c: ContributionSpec): EmployerContributionLine => {
  const baseYearly = c.ceiling === null ? yearlyGross : Math.min(yearlyGross, c.ceiling);
  const yearlyAmount = roundCent(baseYearly * c.rate);
  return {
    key: c.key,
    label: c.label,
    rate: c.rate,
    ceilingYearly: c.ceiling,
    ceilingLabel: c.ceilingLabel,
    baseYearly,
    capped: c.ceiling !== null && yearlyGross > c.ceiling,
    monthlyAmount: yearlyAmount / 12,
    yearlyAmount,
    note: c.note,
  };
};

/**
 * Arbeitgeberanteile je Zweig. Basis ist das JAHRESbrutto inkl. Jahressonderzahlung,
 * gedeckelt auf die jeweilige Jahres-BBG.
 */
export const calculateEmployerContributions = (
  yearlyGrossInclJsz: number,
  mode: CostMode = "statutory",
  rates: AdditionalCostRates = DEFAULT_ADDITIONAL_COST_RATES,
  year?: number
): { lines: EmployerContributionLine[]; monthlyTotal: number; yearlyTotal: number } => {
  const sc = getSocialContributionConfig(year);
  const specs = mode === "full" ? [...statutorySpecs(sc), ...additionalContributionSpecs(rates, sc)] : statutorySpecs(sc);
  const lines = specs.map((c) => toLine(yearlyGrossInclJsz, c));
  const yearlyTotal = roundCent(lines.reduce((s, l) => s + l.yearlyAmount, 0));
  return { lines, monthlyTotal: yearlyTotal / 12, yearlyTotal };
};

const fmtDe = (n: number) =>
  new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

/** z. B. "9,30 % auf 59.324,12 € – Jahr inkl. JSZ" bzw. "8,75 % auf 69.750,00 € – gedeckelt, BBG KV" */
export const formatContributionBasis = (line: EmployerContributionLine, withJsz = true): string =>
  `${fmtDe(line.rate * 100)} % auf ${fmtDe(line.baseYearly)} € – ${
    line.capped ? `gedeckelt, ${line.ceilingLabel}` : withJsz ? "Jahr inkl. JSZ" : "Jahresbrutto"
  }`;

/** Bezeichnung der Bruttosumme: TV-L inkl. JSZ, TV-Ärzte nur Jahresbrutto. */
export const grossSumLabel = (r: CalculationResult): string =>
  r.jahressonderzahlungRate !== undefined ? "Bruttosumme (Jahr inkl. JSZ)" : "Jahresbrutto";

/** VL-Arbeitgeberanteil je Monat bei Vollzeit (scripts/tariff-config.json) */
export const VWL_MONTHLY_FULL_TIME: number = tariffConfig.vermoegenswirksameLeistungen.employerMonthlyFullTime;
export const vwlStepLabel = (fte: number) =>
  `Vermögenswirksame Leistungen (AG-Anteil, ${fmtDe(VWL_MONTHLY_FULL_TIME)} €/Monat × ${fmtDe(fte / 100)} VZÄ × 12)`;

export const JSZ_AERZTE_LABEL = "Jahressonderzahlung: entfällt (§ 20 TV-Ärzte)";
export const VERSORGUNGSWERK_NOTE =
  "Bei Befreiung von der gesetzlichen Rentenversicherung zugunsten eines berufsständischen Versorgungswerks wird der Arbeitgeberanteil in gleicher Höhe an das Versorgungswerk gezahlt.";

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
  // Jahresbrutto kaufmännisch auf Cent gerundet
  const totalGrossWithBonus = roundCent(yearlyGross + jahressonderzahlung);

  // Einheitliche Berechnung für BEIDE Tarifarten (TV-L und TV-Ärzte):
  // je SV-Zweig getrennt und auf die jeweilige BBG gedeckelt. Im Modus "full"
  // kommen VBL, Berufsgenossenschaft, U2, Insolvenzgeldumlage (und optional U1) hinzu.
  const contributions = calculateEmployerContributions(totalGrossWithBonus, costMode, additionalRates, year);
  const employerShare = contributions.yearlyTotal;
  const effectiveEmployerShareRate = employerShare / totalGrossWithBonus;

  // Total personnel cost
  // Vermögenswirksame Leistungen (AG-Anteil) × VZÄ, jährlich
  const vwl = roundCent(VWL_MONTHLY_FULL_TIME * fteMultiplier * 12);
  const totalPersonnelCost = roundCent(totalGrossWithBonus + employerShare + vwl);

  // Source metadata for this calculation
  const yearSources = getTariffSources(year);
  const sources: CalculationSources = {
    configVersion: TARIFF_CONFIG_VERSION,
    configLastUpdated: TARIFF_CONFIG_LAST_UPDATED,
    tariffVersion: yearSources.version,
    effectiveFrom: (tariffType === "TVL" ? yearSources.tvlTable : yearSources.aerzteTable).effectiveFrom ?? yearSources.effectiveFrom,
    effectiveTo: (tariffType === "TVL" ? yearSources.tvlTable : yearSources.aerzteTable).effectiveTo ?? yearSources.effectiveTo,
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
    employerShareBreakdown: contributions.lines,
    costMode,
    additionalRates,
    employerShareLabel:
      costMode === "full" ? "Personalzusatzkosten gesamt" : "Arbeitgeberanteil Sozialversicherung",
    vwl,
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
  return `${new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} %`;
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
        calculateEmployerContributions(gross, baseResult.costMode, baseResult.additionalRates)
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
