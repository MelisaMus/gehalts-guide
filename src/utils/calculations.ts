import { getTariffEntry, TariffType } from "@/data/tariffData";
import { findMatchingDFGRate, getDFGYearlyRate, type DFGRate } from "@/data/dfgData";

export interface CalculationResult {
  monthlyGross: number;
  yearlyGross: number;
  jahressonderzahlung: number;
  totalGrossWithBonus: number;
  employerShare: number;
  totalPersonnelCost: number;
  ftePercentage: number;
  dfgRate?: DFGRate;
  dfgYearlyRate?: number;
  dfgDifference?: number;
  dfgDifferencePercentage?: number;
}

// Employer's share includes:
// - Pension insurance (Rentenversicherung): ~9.3%
// - Health insurance (Krankenversicherung): ~7.3%
// - Unemployment insurance (Arbeitslosenversicherung): ~1.2%
// - Care insurance (Pflegeversicherung): ~1.7%
// - Accident insurance (Unfallversicherung): ~1.3%
// Total: approximately 20.8%
const EMPLOYER_SHARE_RATE = 0.208;

export const calculatePersonnelCosts = (
  tariffType: TariffType,
  year: number,
  grade: string,
  stufe: number,
  ftePercentage: number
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

  // Calculate employer's share (social security contributions) on total gross
  const employerShare = totalGrossWithBonus * EMPLOYER_SHARE_RATE;

  // Total personnel cost
  const totalPersonnelCost = totalGrossWithBonus + employerShare;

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
    monthlyGross,
    yearlyGross,
    jahressonderzahlung,
    totalGrossWithBonus,
    employerShare,
    totalPersonnelCost,
    ftePercentage,
    dfgRate,
    dfgYearlyRate,
    dfgDifference,
    dfgDifferencePercentage,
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
  
  // Start with the current year's cost
  let currentCost = baseResult.totalPersonnelCost;
  
  for (let i = 1; i <= yearsAhead; i++) {
    const year = startYear + i;
    const increaseFactor = 1 + annualTariffIncrease;
    currentCost = currentCost * increaseFactor;
    
    forecast.push({
      year,
      totalPersonnelCost: currentCost,
      tariffIncrease: annualTariffIncrease * 100, // Convert to percentage
    });
  }
  
  return forecast;
};
