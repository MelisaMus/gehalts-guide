import { getTariffEntry, TariffType } from "@/data/tariffData";

export interface CalculationResult {
  monthlyGross: number;
  yearlyGross: number;
  employerShare: number;
  totalPersonnelCost: number;
  ftePercentage: number;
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

  // Calculate employer's share (social security contributions)
  const employerShare = yearlyGross * EMPLOYER_SHARE_RATE;

  // Total personnel cost
  const totalPersonnelCost = yearlyGross + employerShare;

  return {
    monthlyGross,
    yearlyGross,
    employerShare,
    totalPersonnelCost,
    ftePercentage,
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
