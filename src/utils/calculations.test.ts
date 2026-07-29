import { describe, it, expect } from "vitest";
import { calculatePersonnelCosts } from "./calculations";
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

  it("Gesamtberechnung E13 Stufe 3 (100% FTE) enthält JSZ und 28% Arbeitgeberanteil", () => {
    const entry = getTariffEntry("TVL", 2026, "E13")!;
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100)!;
    const yearly = entry.stufe3 * 12;
    const jsz = entry.stufe3 * 46.47 / 100;
    const employer = (yearly + jsz) * 0.28;
    expect(r.yearlyGross).toBeCloseTo(yearly, 2);
    expect(r.jahressonderzahlung).toBeCloseTo(jsz, 2);
    expect(r.employerShareRate).toBe(0.28);
    expect(r.employerShare).toBeCloseTo(employer, 2);
    expect(r.totalPersonnelCost).toBeCloseTo(yearly + jsz + employer, 2);
  });
});

describe("TV-Ärzte Berechnung", () => {
  const RATES: Record<string, number> = { AE1: 0.26, AE2: 0.24, AE3: 0.22, AE4: 0.21 };

  for (const [grade, rate] of Object.entries(RATES)) {
    it(`${grade}: Arbeitgeberanteil = ${(rate * 100).toFixed(0)}%, keine JSZ`, () => {
      const r = calculatePersonnelCosts("AERZTE", 2026, grade, 1, 100)!;
      expect(r.employerShareRate).toBe(rate);
      expect(r.jahressonderzahlung).toBe(0);
      expect(r.jahressonderzahlungRate).toBeUndefined();
    });
  }

  it("AE2 Stufe 2 (100% FTE): yearlyGross + 24% Arbeitgeberanteil", () => {
    const entry = getTariffEntry("AERZTE", 2026, "AE2")!;
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100)!;
    const yearly = entry.stufe2 * 12;
    expect(r.yearlyGross).toBeCloseTo(yearly, 2);
    expect(r.employerShare).toBeCloseTo(yearly * 0.24, 2);
    expect(r.totalPersonnelCost).toBeCloseTo(yearly * 1.24, 2);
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