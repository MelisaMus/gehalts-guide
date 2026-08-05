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
  const BBG_RV = 8450;
  const BBG_KV = 5812.5;
  const expectedEmployerYearly = (monthly: number) =>
    (Math.min(monthly, BBG_RV) * (0.093 + 0.013) + Math.min(monthly, BBG_KV) * (0.0855 + 0.018)) * 12;

  for (const grade of ["AE1", "AE2", "AE3", "AE4"]) {
    it(`${grade}: gedeckelter Arbeitgeberanteil, keine JSZ`, () => {
      const entry = getTariffEntry("AERZTE", 2026, grade)!;
      const r = calculatePersonnelCosts("AERZTE", 2026, grade, 1, 100)!;
      expect(r.jahressonderzahlung).toBe(0);
      expect(r.jahressonderzahlungRate).toBeUndefined();
      expect(r.employerShare).toBeCloseTo(expectedEmployerYearly(entry.stufe1), 2);
      expect(r.employerShareBreakdown).toHaveLength(4);
    });
  }

  it("AE2 Stufe 2 (100% FTE): Summe = Jahresbrutto + gedeckelter Arbeitgeberanteil", () => {
    const entry = getTariffEntry("AERZTE", 2026, "AE2")!;
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100)!;
    const yearly = entry.stufe2 * 12;
    const employer = expectedEmployerYearly(entry.stufe2);
    expect(r.yearlyGross).toBeCloseTo(yearly, 2);
    expect(r.employerShare).toBeCloseTo(employer, 2);
    expect(r.totalPersonnelCost).toBeCloseTo(yearly + employer, 2);
    expect(r.employerShareRate).toBeCloseTo(employer / yearly, 6);
    expect(r.employerShareRate).toBeLessThan(0.24);
  });

  it("Deckelung greift oberhalb der BBG (KV/PV immer, RV/ALV nur bei sehr hohem Entgelt)", () => {
    const entry = getTariffEntry("AERZTE", 2026, "AE4")!;
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE4", 3, 100)!;
    const kv = r.employerShareBreakdown!.find((l) => l.key === "kv")!;
    expect(kv.baseMonthly).toBe(Math.min(entry.stufe3, BBG_KV));
    expect(kv.capped).toBe(entry.stufe3 > BBG_KV);
    const rv = r.employerShareBreakdown!.find((l) => l.key === "rv")!;
    expect(rv.baseMonthly).toBe(Math.min(entry.stufe3, BBG_RV));
  });

  it("Teilzeit (50%) senkt die Bemessungsbasis entsprechend", () => {
    const entry = getTariffEntry("AERZTE", 2026, "AE2")!;
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 50)!;
    expect(r.employerShare).toBeCloseTo(expectedEmployerYearly(entry.stufe2 * 0.5), 2);
  });

  it("TV-L behält die tarifliche Pauschale (28%) ohne Deckelung", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100)!;
    expect(r.employerShareRate).toBe(0.28);
    expect(r.employerShareBreakdown).toBeUndefined();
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