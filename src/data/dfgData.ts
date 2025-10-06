// DFG Personnel Rates (Personalmittelsätze)
// These rates include employer's share, social security contributions, and Jahressonderzahlung

export interface DFGRate {
  category: string;
  yearlyRate: number;
  monthlyRate: number;
  tariffOrientation: string;
  description: string;
}

export interface DFGYearlyData {
  year: number;
  rates: DFGRate[];
}

// DFG 2025 and 2026 rates are identical
const DFG_RATES: DFGRate[] = [
  {
    category: "Professur",
    yearlyRate: 123600,
    monthlyRate: 10300,
    tariffOrientation: "W-Besoldung",
    description: "Professur"
  },
  {
    category: "Emmy Noether/Heisenberg",
    yearlyRate: 102300,
    monthlyRate: 8525,
    tariffOrientation: "E 14 Stufe 5 bis E 15 Stufe 4",
    description: "Emmy Noether-Gruppenleitung/Heisenberg-Förderung"
  },
  {
    category: "Postdoc",
    yearlyRate: 88200,
    monthlyRate: 7350,
    tariffOrientation: "E 13 Stufe 3 bis E 14 Stufe 2",
    description: "Postdoktorand/in und Vergleichbare (promoviert, mind. 3 Jahre Berufserfahrung)"
  },
  {
    category: "Ärztliche wissenschaftliche MA",
    yearlyRate: 111000,
    monthlyRate: 9250,
    tariffOrientation: "Ä 1 Stufe 2 bis Ä 2 Stufe 1",
    description: "Ärztliche wissenschaftliche Mitarbeiter/in (TV-Ärzte)"
  },
  {
    category: "Doktorand",
    yearlyRate: 81600,
    monthlyRate: 6800,
    tariffOrientation: "E 13 Stufe 2 bis E 14 Stufe 1",
    description: "Doktorand/in und Vergleichbare (Promovierende, weniger als 3 Jahre Berufserfahrung)"
  },
  {
    category: "Sonstige wissenschaftliche MA",
    yearlyRate: 67200,
    monthlyRate: 5600,
    tariffOrientation: "E 9 bis E 12",
    description: "Sonstige wissenschaftliche Mitarbeiter/in (Bachelorabschluss)"
  },
  {
    category: "Nichtwissenschaftliche MA",
    yearlyRate: 60000,
    monthlyRate: 5000,
    tariffOrientation: "E 2 Stufe 1 bis E 9 Stufe 2",
    description: "Nichtwissenschaftliche Mitarbeiter/in (technisch/administrativ)"
  }
];

export const DFG_DATA_BY_YEAR: DFGYearlyData[] = [
  { year: 2025, rates: DFG_RATES },
  { year: 2026, rates: DFG_RATES }
];

// Find matching DFG category based on tariff type and grade
export const findMatchingDFGRate = (
  tariffType: string,
  grade: string,
  stufe: number,
  year: number
): DFGRate | null => {
  const yearData = DFG_DATA_BY_YEAR.find(data => data.year === year);
  if (!yearData) return null;

  // TV-L matching logic
  if (tariffType === "TVL") {
    if (grade === "E13") {
      if (stufe === 2) return yearData.rates.find(r => r.category === "Doktorand") || null;
      if (stufe >= 3) return yearData.rates.find(r => r.category === "Postdoc") || null;
    }
    if (grade === "E14") {
      if (stufe === 1) return yearData.rates.find(r => r.category === "Doktorand") || null;
      if (stufe >= 2) return yearData.rates.find(r => r.category === "Postdoc") || null;
    }
    if (grade === "E15") {
      if (stufe >= 4) return yearData.rates.find(r => r.category === "Emmy Noether/Heisenberg") || null;
      return yearData.rates.find(r => r.category === "Postdoc") || null;
    }
    if (["E9", "E9a", "E9b", "E10", "E11", "E12"].includes(grade)) {
      return yearData.rates.find(r => r.category === "Sonstige wissenschaftliche MA") || null;
    }
    if (["E2", "E3", "E4", "E5", "E6", "E7", "E8"].includes(grade)) {
      return yearData.rates.find(r => r.category === "Nichtwissenschaftliche MA") || null;
    }
  }

  // TV-Ärzte matching logic
  if (tariffType === "AERZTE") {
    if (grade === "AE1" && stufe >= 2) {
      return yearData.rates.find(r => r.category === "Ärztliche wissenschaftliche MA") || null;
    }
    if (grade === "AE2" && stufe === 1) {
      return yearData.rates.find(r => r.category === "Ärztliche wissenschaftliche MA") || null;
    }
  }

  return null;
};

export const getDFGYearlyRate = (dfgRate: DFGRate, ftePercentage: number): number => {
  return dfgRate.yearlyRate * (ftePercentage / 100);
};
