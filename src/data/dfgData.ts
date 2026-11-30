// DFG-Personalmittelsätze – Quelle der Werte: scripts/tariff-config.json → dfgRates
import tariffConfig from "../../scripts/tariff-config.json";

export interface DFGRange {
  tariffType: "TVL" | "AERZTE";
  from: [string, number];
  to: [string, number];
}

export interface DFGRate {
  category: string;
  yearlyRate: number;
  monthlyRate: number;
  tariffOrientation: string;
  description: string;
  range?: DFGRange;
}

export interface DFGYearlyData {
  year: number;
  source: string;
  rates: DFGRate[];
}

type RawRate = Omit<DFGRate, "monthlyRate">;
const RAW = tariffConfig.dfgRates as unknown as Record<string, { source: string; rates: RawRate[] } | string>;

export const DFG_DATA_BY_YEAR: DFGYearlyData[] = Object.entries(RAW)
  .filter(([k]) => /^\d{4}$/.test(k))
  .map(([k, v]) => {
    const y = v as { source: string; rates: RawRate[] };
    return {
      year: Number(k),
      source: y.source,
      rates: y.rates.map((r) => ({ ...r, monthlyRate: r.yearlyRate / 12 })),
    };
  })
  .sort((a, b) => a.year - b.year);

/** DFG-Satztabelle für ein Jahr; ohne veröffentlichten Satz: letzter bekannter (published = false). */
export const getDfgYear = (year: number): (DFGYearlyData & { requestedYear: number; published: boolean }) | null => {
  if (!DFG_DATA_BY_YEAR.length) return null;
  const exact = DFG_DATA_BY_YEAR.find((d) => d.year === year);
  if (exact) return { ...exact, requestedYear: year, published: true };
  const earlier = DFG_DATA_BY_YEAR.filter((d) => d.year < year);
  const d = earlier.length ? earlier[earlier.length - 1] : DFG_DATA_BY_YEAR[0];
  return { ...d, requestedYear: year, published: false };
};

const GRADE_ORDER = ["E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8", "E9a", "E9b", "E10", "E11", "E12", "E13", "E14", "E15", "AE1", "AE2", "AE3", "AE4"];
const ord = (grade: string, stufe: number) => GRADE_ORDER.indexOf(grade) * 10 + stufe;

export type DfgRangePosition = "unterhalb der Spanne" | "unteres Ende" | "innerhalb" | "oberes Ende" | "oberhalb der Spanne";

/** Wo liegt die Einstufung in der DFG-Spanne? */
export const dfgRangePosition = (rate: DFGRate, grade: string, stufe: number): DfgRangePosition | null => {
  if (!rate.range) return null;
  const v = ord(grade, stufe);
  const lo = ord(...rate.range.from);
  const hi = ord(...rate.range.to);
  if (v < lo) return "unterhalb der Spanne";
  if (v > hi) return "oberhalb der Spanne";
  if (v === lo) return "unteres Ende";
  if (v === hi) return "oberes Ende";
  return "innerhalb";
};

// Passende DFG-Kategorie nach Tarif und Einstufung
export const findMatchingDFGRate = (tariffType: string, grade: string, stufe: number, year: number): DFGRate | null => {
  const yearData = getDfgYear(year);
  if (!yearData) return null;
  const by = (c: string) => yearData.rates.find((r) => r.category === c) || null;

  if (tariffType === "TVL") {
    if (grade === "E13") {
      return stufe <= 2 ? by("Doktorand") : by("Postdoc");
    }
    if (grade === "E14") {
      if (stufe === 1) return by("Doktorand");
      return by("Postdoc");
    }
    if (grade === "E15") return stufe >= 4 ? by("Emmy Noether/Heisenberg") : by("Postdoc");
    if (["E9a", "E9b", "E10", "E11", "E12"].includes(grade)) return by("Sonstige wissenschaftliche MA");
    if (["E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8"].includes(grade)) return by("Nichtwissenschaftliche MA");
  }

  if (tariffType === "AERZTE") {
    // Immer die ärztliche Kategorie; die Lage in der Spanne wird separat gekennzeichnet
    return by("Ärztliche wissenschaftliche MA");
  }
  return null;
};

export const getDFGYearlyRate = (dfgRate: DFGRate, ftePercentage: number): number =>
  dfgRate.yearlyRate * (ftePercentage / 100);
