import { describe, it, expect } from "vitest";
import {
  calculatePersonnelCosts,
  calculatePersonnelCostForecast,
  DEFAULT_ADDITIONAL_COST_RATES,
  formatContributionBasis,
} from "./calculations";
import { getTariffEntry } from "@/data/tariffData";

// Expected JSZ percentages (Tabelle 2021, § 20 TV-L, seit 2019 eingefroren)
const EXPECTED_JSZ_TVL: Record<string, number> = {
  E1: 87.43, E2: 87.43, E3: 87.43, E4: 87.43,
  E5: 88.14, E6: 88.14, E7: 88.14, E8: 88.14,
  E9a: 74.35, E9b: 74.35, E10: 74.35, E11: 74.35,
  E12: 46.47, E13: 46.47,
  E14: 32.53, E15: 32.53,
};

describe("TV-L Jahressonderzahlung (Tabellenwerte 2021)", () => {
  for (const year of [2025, 2026]) {
    describe(`Tarifjahr ${year}`, () => {
      for (const [grade, expectedPct] of Object.entries(EXPECTED_JSZ_TVL)) {
        it(`${grade}: Prozentsatz = ${expectedPct}%`, () => {
          const entry = getTariffEntry("TVL", year, grade);
          expect(entry?.jahressonderzahlung).toBe(expectedPct);
        });

        it(`${grade}: JSZ-Betrag = Monatsbrutto * ${expectedPct}% (Stufe 3, 100% FTE)`, () => {
          const entry = getTariffEntry("TVL", year, grade)!;
          const result = calculatePersonnelCosts("TVL", year, grade, 3, 100)!;
          const expected = entry.stufe3 * expectedPct / 100;
          expect(result.jahressonderzahlung).toBeCloseTo(expected, 2);
          expect(result.jahressonderzahlungRate).toBe(expectedPct);
        });
      }
    });
  }

  it("skaliert JSZ anteilig mit FTE", () => {
    const full = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100)!;
    const half = calculatePersonnelCosts("TVL", 2026, "E13", 3, 50)!;
    expect(half.jahressonderzahlung).toBeCloseTo(full.jahressonderzahlung / 2, 2);
  });
});

const BBG_RV = 101400; // Jahr
const BBG_KV = 69750; // Jahr
const SV = { rv: 0.093, alv: 0.013, kv: 0.0875, pv: 0.018 };
const D = DEFAULT_ADDITIONAL_COST_RATES;
const statutoryYearly = (gross: number) =>
  Math.min(gross, BBG_RV) * (SV.rv + SV.alv) + Math.min(gross, BBG_KV) * (SV.kv + SV.pv);
const near = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.01);
const lineOf = (r: ReturnType<typeof calculatePersonnelCosts>, k: string) =>
  r!.employerShareBreakdown!.find((l) => l.key === k)!;

describe("Referenzwerte (Vorgabe, Toleranz ±0,01 €)", () => {
  it("Test A – TV-L 2026, E13 Stufe 1, 100 %", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 1, 100, "full")!;
    near(r.jahressonderzahlung, 2211.68);
    near(r.totalGrossWithBonus, 59324.12);
    near(lineOf(r, "rv").yearlyAmount, 5517.14);
    near(lineOf(r, "alv").yearlyAmount, 771.21);
    near(lineOf(r, "kv").yearlyAmount, 5190.86);
    near(lineOf(r, "pv").yearlyAmount, 1067.83);
    near(lineOf(r, "vbl").yearlyAmount, 2847.56);
    near(lineOf(r, "bg").yearlyAmount, 711.89);
    near(lineOf(r, "u2").yearlyAmount, 177.97);
    near(lineOf(r, "insolvenzgeld").yearlyAmount, 35.59);
    near(r.employerShare, 16320.05);
    expect(r.employerShareRate * 100).toBeCloseTo(27.51, 1);
    near(r.vwl, 79.8);
    near(r.totalPersonnelCost, 75644.17 + 79.8); // inkl. VL
  });

  it("Test B – TV-L 2026, E13 Stufe 1, 50 %", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 1, 50, "full")!;
    near(r.jahressonderzahlung, 1105.84);
    near(r.totalGrossWithBonus, 29662.06);
    near(lineOf(r, "rv").yearlyAmount, 2758.57);
    near(lineOf(r, "alv").yearlyAmount, 385.61);
    near(lineOf(r, "kv").yearlyAmount, 2595.43);
    near(lineOf(r, "pv").yearlyAmount, 533.92);
    near(lineOf(r, "vbl").yearlyAmount, 1423.78);
    near(lineOf(r, "bg").yearlyAmount, 355.94);
    near(lineOf(r, "u2").yearlyAmount, 88.99);
    near(lineOf(r, "insolvenzgeld").yearlyAmount, 17.8);
    near(r.employerShare, 8160.04);
    near(r.vwl, 39.9);
    near(r.totalPersonnelCost, 37822.1 + 39.9); // inkl. VL
  });

  it("Test C – TV-L 2026, E15 Stufe 6, 100 % (KV/PV gedeckelt, RV nicht)", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E15", 6, 100, "full")!;
    near(r.jahressonderzahlung, 2555.08);
    near(r.totalGrossWithBonus, 96809.32);
    near(lineOf(r, "rv").yearlyAmount, 9003.27);
    near(lineOf(r, "alv").yearlyAmount, 1258.52);
    near(lineOf(r, "kv").yearlyAmount, 6103.13);
    near(lineOf(r, "pv").yearlyAmount, 1255.5);
    near(lineOf(r, "vbl").yearlyAmount, 4646.85);
    near(lineOf(r, "bg").yearlyAmount, 1161.71);
    near(lineOf(r, "u2").yearlyAmount, 290.43);
    near(lineOf(r, "insolvenzgeld").yearlyAmount, 58.09);
    near(r.employerShare, 23777.5);
    expect(r.employerShareRate * 100).toBeCloseTo(24.56, 1);
    near(r.totalPersonnelCost, 120586.82 + 79.8); // inkl. VL
    expect(lineOf(r, "kv").capped).toBe(true);
    expect(lineOf(r, "rv").capped).toBe(false);
  });
});

describe("Bemessungsgrundlage: Jahresbrutto inkl. JSZ, BBG als Jahreswerte", () => {
  it("Basis aller Posten ist das Jahresbrutto inkl. JSZ (ohne Deckelung)", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E9a", 1, 100, "full")!;
    for (const l of r.employerShareBreakdown!) {
      expect(l.capped).toBe(false);
      expect(l.baseYearly).toBeCloseTo(r.totalGrossWithBonus, 6);
    }
    expect(r.employerShareRate).toBeCloseTo(r.employerShare / r.totalGrossWithBonus, 10);
  });

  it("KV/PV auf BBG KV, RV/ALV/U2/Insolvenz auf BBG RV, VBL/BG ungedeckelt", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E15", 6, 100, "full")!;
    expect(lineOf(r, "kv").ceilingYearly).toBe(BBG_KV);
    expect(lineOf(r, "pv").ceilingYearly).toBe(BBG_KV);
    for (const k of ["rv", "alv", "u2", "insolvenzgeld"]) expect(lineOf(r, k).ceilingYearly).toBe(BBG_RV);
    for (const k of ["vbl", "bg"]) expect(lineOf(r, k).ceilingYearly).toBeNull();
  });

  it("KV-Satz 2026 = 8,75 %", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 1, 100)!;
    expect(lineOf(r, "kv").rate).toBe(0.0875);
  });

  it("Beschriftung zeigt Jahresbasis", () => {
    const a = calculatePersonnelCosts("TVL", 2026, "E13", 1, 100)!;
    expect(formatContributionBasis(lineOf(a, "rv"))).toBe("9,30 % auf 59.324,12 € – Jahr inkl. JSZ");
    const c = calculatePersonnelCosts("TVL", 2026, "E15", 6, 100)!;
    expect(formatContributionBasis(lineOf(c, "kv"))).toBe("8,75 % auf 69.750,00 € – gedeckelt, BBG KV");
  });

  it("Standardmodus: 4 gesetzliche Posten", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100)!;
    expect(r.costMode).toBe("statutory");
    expect(r.employerShareBreakdown).toHaveLength(4);
    near(r.employerShare, statutoryYearly(r.totalGrossWithBonus));
  });

  it("U1 optional, gedeckelt auf BBG RV", () => {
    const on = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100, "full", { ...D, includeU1: true })!;
    expect(on.employerShareBreakdown).toHaveLength(9);
    expect(lineOf(on, "u1").ceilingYearly).toBe(BBG_RV);
  });
});

describe("TV-Ärzte: gleiche Logik", () => {
  it("Referenz – TV-Ärzte 2026, Ä 2 Stufe 1, 100 %", () => {
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE2", 1, 100, "full")!;
    near(r.totalGrossWithBonus, 91748.64);
    near(r.employerShare, 22919.19);
    near(r.totalPersonnelCost, 114667.83 + 79.8); // inkl. VL
    expect(r.jahressonderzahlung).toBe(0);
  });

  it("Gültigkeit TV-Ärzte 2026: 01.04.2026 – 31.08.2027", () => {
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE2", 1, 100)!;
    expect(r.sources.effectiveFrom).toBe("2026-04-01");
    expect(r.sources.effectiveTo).toBe("2027-08-31");
    expect(r.sources.tariffTable.note).not.toContain("Projektion");
    expect(calculatePersonnelCosts("TVL", 2026, "E13", 1, 100)!.sources.effectiveTo).toBe("2027-02-28");
  });

  for (const grade of ["AE1", "AE2", "AE3", "AE4"]) {
    it(`${grade}: keine JSZ, Basis = 12 × Monatsentgelt`, () => {
      const entry = getTariffEntry("AERZTE", 2026, grade)!;
      const r = calculatePersonnelCosts("AERZTE", 2026, grade, 1, 100)!;
      expect(r.jahressonderzahlung).toBe(0);
      near(r.employerShare, statutoryYearly(entry.stufe1 * 12));
    });
  }

  it("AE4: KV gedeckelt auf Jahres-BBG", () => {
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE4", 3, 100, "full")!;
    expect(lineOf(r, "kv").baseYearly).toBe(Math.min(r.totalGrossWithBonus, BBG_KV));
    near(lineOf(r, "vbl").yearlyAmount, r.totalGrossWithBonus * D.vbl);
  });

  it("Vollmodus: gleiche Posten wie TV-L", () => {
    const tvl = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100, "full")!;
    const ae = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100, "full")!;
    expect(tvl.employerShareBreakdown!.map((l) => l.key)).toEqual(ae.employerShareBreakdown!.map((l) => l.key));
  });
});

describe("Prognose", () => {
  it("nutzt Modus und Deckelung", () => {
    const full = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100, "full")!;
    const stat = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100)!;
    const fF = calculatePersonnelCostForecast(full, 2026, 2);
    const fS = calculatePersonnelCostForecast(stat, 2026, 2);
    expect(fF[0].totalPersonnelCost).toBeGreaterThan(fS[0].totalPersonnelCost);
    const r = calculatePersonnelCosts("TVL", 2026, "E15", 6, 100)!;
    const f = calculatePersonnelCostForecast(r, 2026, 1);
    expect(f[0].totalPersonnelCost).toBeLessThan(r.totalPersonnelCost * 1.03);
  });
});

describe("Versionierung / Datenquellen im CalculationResult", () => {
  it("TV-L 2026: enthält Config- und Tarif-Version + alle Quellen inkl. JSZ", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100)!;
    expect(r.sources.configVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(r.sources.tariffVersion).toBe("2026.1");
    expect(r.sources.effectiveFrom).toBe("2026-04-01");
    expect(r.sources.tariffTable.url).toContain("oeffentlicher-dienst.info");
    expect(r.sources.jsz?.url).toContain("jsz.html");
    expect(r.sources.employerShare.url).toContain("lohnnebenkosten");
  });

  it("TV-L 2025: Tarif-Version 2025.1", () => {
    const r = calculatePersonnelCosts("TVL", 2025, "E13", 3, 100)!;
    expect(r.sources.tariffVersion).toBe("2025.1");
  });

  it("TV-Ärzte: keine JSZ-Quelle, aber Tabellenquelle + Arbeitgeberanteil vorhanden", () => {
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100)!;
    expect(r.sources.jsz).toBeUndefined();
    expect(r.sources.tariffTable.url).toContain("aerzte");
    expect(r.sources.employerShare.url).toContain("lohnnebenkosten");
  });
});

import { dfgRangePosition, findMatchingDFGRate, getDfgYear } from "@/data/dfgData";
describe("DFG-Sätze und Spanne", () => {
  it("2027-Sätze laut DFG-Vordruck 60.12", () => {
    expect(findMatchingDFGRate("AERZTE", "AE2", 1, 2027)!.yearlyRate).toBe(112200);
    expect(findMatchingDFGRate("TVL", "E13", 2, 2027)!.yearlyRate).toBe(83700);
    expect(findMatchingDFGRate("TVL", "E10", 3, 2027)!.yearlyRate).toBe(69000);
    expect(findMatchingDFGRate("TVL", "E5", 1, 2027)!.yearlyRate).toBe(61500);
    expect(findMatchingDFGRate("TVL", "E15", 4, 2027)!.yearlyRate).toBe(105000);
    expect(getDfgYear(2026)!.source).toBe("DFG-Vordruck 60.12 (01/26)");
    expect(getDfgYear(2028)!.published).toBe(false);
  });
  it("Position in der Spanne", () => {
    const pd = findMatchingDFGRate("TVL", "E14", 3, 2027)!;
    expect(dfgRangePosition(pd, "E14", 3)).toBe("oberes Ende");
    expect(dfgRangePosition(pd, "E13", 5)).toBe("innerhalb");
    expect(dfgRangePosition(pd, "E14", 5)).toBe("oberhalb der Spanne");
  });
});
