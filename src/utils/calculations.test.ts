import { describe, it, expect } from "vitest";
import {
  calculatePersonnelCosts,
  calculatePersonnelCostForecast,
  DEFAULT_ADDITIONAL_COST_RATES,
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

  it("Gesamtberechnung E13 Stufe 3 (100% FTE) enthält JSZ und gedeckelten Arbeitgeberanteil", () => {
    const entry = getTariffEntry("TVL", 2026, "E13")!;
    const r = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100)!;
    const yearly = entry.stufe3 * 12;
    const jsz = entry.stufe3 * 46.47 / 100;
    const employer =
      (Math.min(entry.stufe3, 8450) * (0.093 + 0.013) + Math.min(entry.stufe3, 5812.5) * (0.0855 + 0.018)) * 12;
    expect(r.yearlyGross).toBeCloseTo(yearly, 2);
    expect(r.jahressonderzahlung).toBeCloseTo(jsz, 2);
    expect(r.employerShare).toBeCloseTo(employer, 2);
    expect(r.employerShareBreakdown).toHaveLength(4);
    expect(r.totalPersonnelCost).toBeCloseTo(yearly + jsz + employer, 2);
  });
});

describe("TV-L: einheitliche BBG-gedeckelte Arbeitgeberberechnung", () => {
  const BBG_RV = 8450;
  const BBG_KV = 5812.5;
  const expectedEmployerYearly = (monthly: number) =>
    (Math.min(monthly, BBG_RV) * (0.093 + 0.013) + Math.min(monthly, BBG_KV) * (0.0855 + 0.018)) * 12;

  it("E9a Stufe 1 liegt unter beiden BBG – keine Deckelung greift", () => {
    const entry = getTariffEntry("TVL", 2026, "E9a")!;
    expect(entry.stufe1).toBeLessThan(BBG_KV);
    const r = calculatePersonnelCosts("TVL", 2026, "E9a", 1, 100)!;
    expect(r.employerShareBreakdown!.every((l) => l.capped === false)).toBe(true);
    expect(r.employerShareBreakdown!.every((l) => l.baseMonthly === entry.stufe1)).toBe(true);
    expect(r.employerShare).toBeCloseTo(expectedEmployerYearly(entry.stufe1), 2);
  });

  it("E15 oberste Stufe liegt über der BBG KV/PV – Deckelung greift und weicht von der alten 28 %-Pauschale ab", () => {
    const entry = getTariffEntry("TVL", 2026, "E15")!;
    const monthly = entry.stufe6 || entry.stufe5;
    expect(monthly).toBeGreaterThan(BBG_KV);
    const r = calculatePersonnelCosts("TVL", 2026, "E15", entry.stufe6 ? 6 : 5, 100)!;
    const kv = r.employerShareBreakdown!.find((l) => l.key === "kv")!;
    const pv = r.employerShareBreakdown!.find((l) => l.key === "pv")!;
    expect(kv.capped).toBe(true);
    expect(kv.baseMonthly).toBe(BBG_KV);
    expect(pv.baseMonthly).toBe(BBG_KV);
    expect(r.employerShare).toBeCloseTo(expectedEmployerYearly(monthly), 2);
    // deutlich niedriger als die frühere Pauschale von 28 % auf die Bruttosumme
    expect(r.employerShare).toBeLessThan(r.totalGrossWithBonus * 0.28);
    expect(r.employerShareRate).toBeLessThan(0.28);
  });

  it("Vollmodus nutzt für TV-L dieselbe Logik wie für TV-Ärzte (8 Posten)", () => {
    const tvl = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100, "full")!;
    const aerzte = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100, "full")!;
    expect(tvl.employerShareBreakdown!.map((l) => l.key)).toEqual(
      aerzte.employerShareBreakdown!.map((l) => l.key),
    );
  });

  it("Prognose nutzt auch für TV-L die gedeckelte Berechnung", () => {
    const r = calculatePersonnelCosts("TVL", 2026, "E15", 6, 100)!;
    const f = calculatePersonnelCostForecast(r, 2026, 2);
    const grossGrowth = r.totalGrossWithBonus * 1.03;
    // Arbeitgeberanteil wächst wegen Deckelung langsamer als das Brutto
    expect(f[0].totalPersonnelCost).toBeLessThan(r.totalPersonnelCost * 1.03);
    expect(f[0].totalPersonnelCost).toBeGreaterThan(grossGrowth);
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

describe("Berechnungsmodus: vollständige Personalzusatzkosten", () => {
  const BBG_RV = 8450;
  const BBG_KV = 5812.5;
  const D = DEFAULT_ADDITIONAL_COST_RATES;

  it("Standardmodus bleibt unverändert (nur 4 gesetzliche Posten)", () => {
    const base = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100)!;
    const explicit = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100, "statutory")!;
    expect(base.costMode).toBe("statutory");
    expect(base.employerShareBreakdown).toHaveLength(4);
    expect(explicit.employerShare).toBeCloseTo(base.employerShare, 6);
    expect(base.employerShareLabel).toBe("Arbeitgeberanteil Sozialversicherung");
  });

  it("Vollmodus ergänzt vier Posten und erhöht die Gesamtkosten", () => {
    const statutory = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100)!;
    const full = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100, "full")!;
    expect(full.costMode).toBe("full");
    expect(full.employerShareLabel).toBe("Personalzusatzkosten gesamt");
    expect(full.employerShareBreakdown).toHaveLength(8);
    expect(full.employerShare).toBeGreaterThan(statutory.employerShare);
    expect(full.totalPersonnelCost).toBeGreaterThan(statutory.totalPersonnelCost);
  });

  it("VBL und BG sind UNGEDECKELT, U2 und Insolvenzgeldumlage GEDECKELT", () => {
    const entry = getTariffEntry("AERZTE", 2026, "AE4")!;
    const monthly = entry.stufe3; // liegt über der BBG KV/PV
    expect(monthly).toBeGreaterThan(BBG_KV);
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE4", 3, 100, "full")!;
    const line = (k: string) => r.employerShareBreakdown!.find((l) => l.key === k)!;

    for (const k of ["vbl", "bg"]) {
      expect(line(k).ceilingMonthly).toBeNull();
      expect(line(k).capped).toBe(false);
      expect(line(k).baseMonthly).toBeCloseTo(monthly, 6);
    }
    for (const k of ["u2", "insolvenzgeld"]) {
      expect(line(k).ceilingMonthly).toBe(BBG_KV);
      expect(line(k).capped).toBe(true);
      expect(line(k).baseMonthly).toBe(BBG_KV);
    }

    expect(line("vbl").yearlyAmount).toBeCloseTo(monthly * D.vbl * 12, 6);
    expect(line("bg").yearlyAmount).toBeCloseTo(monthly * D.bg * 12, 6);
    expect(line("u2").yearlyAmount).toBeCloseTo(BBG_KV * D.u2 * 12, 6);
    expect(line("insolvenzgeld").yearlyAmount).toBeCloseTo(BBG_KV * D.insolvenzgeld * 12, 6);
    expect(line("rv").baseMonthly).toBe(Math.min(monthly, BBG_RV));
  });

  it("U1 ist standardmäßig aus und kann optional gedeckelt hinzugenommen werden", () => {
    const off = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100, "full")!;
    expect(off.employerShareBreakdown!.some((l) => l.key === "u1")).toBe(false);

    const on = calculatePersonnelCosts("AERZTE", 2026, "AE2", 2, 100, "full", { ...D, includeU1: true })!;
    const u1 = on.employerShareBreakdown!.find((l) => l.key === "u1")!;
    expect(on.employerShareBreakdown).toHaveLength(9);
    expect(u1.ceilingMonthly).toBe(BBG_KV);
    expect(u1.baseMonthly).toBe(Math.min(on.monthlyGross, BBG_KV));
  });

  it("editierbare Sätze wirken sich direkt aus", () => {
    const r = calculatePersonnelCosts("AERZTE", 2026, "AE1", 1, 100, "full", { ...D, vbl: 0.06, bg: 0 })!;
    const vbl = r.employerShareBreakdown!.find((l) => l.key === "vbl")!;
    const bg = r.employerShareBreakdown!.find((l) => l.key === "bg")!;
    expect(vbl.yearlyAmount).toBeCloseTo(r.monthlyGross * 0.06 * 12, 6);
    expect(bg.yearlyAmount).toBe(0);
  });

  it("TV-L im Vollmodus rechnet itemisiert statt mit der 28 %-Pauschale", () => {
    const statutory = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100)!;
    expect(statutory.employerShareRate).toBe(0.28);
    expect(statutory.employerShareBreakdown).toBeUndefined();

    const full = calculatePersonnelCosts("TVL", 2026, "E13", 3, 100, "full")!;
    expect(full.employerShareBreakdown).toHaveLength(8);
    expect(full.jahressonderzahlung).toBeCloseTo(statutory.jahressonderzahlung, 2);
  });

  it("Teilzeit skaliert alle Zusatzposten mit", () => {
    const fullTime = calculatePersonnelCosts("AERZTE", 2026, "AE1", 1, 100, "full")!;
    const halfTime = calculatePersonnelCosts("AERZTE", 2026, "AE1", 1, 50, "full")!;
    const v1 = fullTime.employerShareBreakdown!.find((l) => l.key === "vbl")!;
    const v2 = halfTime.employerShareBreakdown!.find((l) => l.key === "vbl")!;
    expect(v2.yearlyAmount).toBeCloseTo(v1.yearlyAmount / 2, 6);
  });

  it("Prognose verwendet denselben Modus", () => {
    const full = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100, "full")!;
    const statutory = calculatePersonnelCosts("AERZTE", 2026, "AE2", 3, 100)!;
    const fFull = calculatePersonnelCostForecast(full, 2026, 2);
    const fStat = calculatePersonnelCostForecast(statutory, 2026, 2);
    expect(fFull[0].totalPersonnelCost).toBeGreaterThan(fStat[0].totalPersonnelCost);
    expect(fFull[1].totalPersonnelCost).toBeGreaterThan(fFull[0].totalPersonnelCost);
  });
});