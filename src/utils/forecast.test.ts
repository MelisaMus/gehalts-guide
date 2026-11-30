import { describe, it, expect } from "vitest";
import { calculateProjectForecast, monthIndex, stageAt, monthlyTableSalary, bbgForYear } from "./forecast";

const near = (a: number, e: number) => expect(Math.abs(a - e)).toBeLessThanOrEqual(0.01);

describe("Projektprognose (monatsgenau)", () => {
  it("Testfall: TV-Ärzte Ä 2, Stufe 1 seit 01.01.2026, 100 %, Kalenderjahr 2027", () => {
    const f = calculateProjectForecast({
      tariffType: "AERZTE", grade: "AE2", stufe: 1, stufeSince: monthIndex(2026, 1),
      ftePercentage: 100, projectStart: monthIndex(2026, 1), durationMonths: 36, costMode: "full",
    });
    const y2027 = f.calendarYears.find((r) => r.label === "2027")!;
    const m = f.months.filter((x) => x.year === 2027);
    expect(m.slice(0, 8).every((x) => x.tableSalary === 7645.72)).toBe(true);
    expect(m.slice(8).every((x) => x.tableSalary === 7833.04)).toBe(true);
    near(y2027.gross, 92497.92);
    near(y2027.employerCosts, 23758.4);
    near(y2027.vwl, 79.8);
    near(y2027.total, 116256.32 + 79.8);
  });

  it("Bekannte Tabellen sind keine Prognose, erst nach der letzten bekannten Tabelle", () => {
    expect(monthlyTableSalary("AERZTE", "AE2", 1, monthIndex(2026, 2), 0.03)).toEqual({ amount: 7426.63, isForecast: false });
    expect(monthlyTableSalary("AERZTE", "AE2", 1, monthIndex(2028, 8), 0.03)!.isForecast).toBe(false);
    const p = monthlyTableSalary("AERZTE", "AE2", 1, monthIndex(2028, 9), 0.03)!;
    expect(p.isForecast).toBe(true);
    near(p.amount, 7833.04 * 1.03);
    expect(monthlyTableSalary("TVL", "E13", 1, monthIndex(2027, 3), 0.03)!.amount).toBe(4854.56);
    expect(monthlyTableSalary("TVL", "E13", 1, monthIndex(2028, 12), 0.03)).toEqual({ amount: 4903.11, isForecast: false });
    expect(monthlyTableSalary("TVL", "E13", 1, monthIndex(2029, 1), 0.03)!.isForecast).toBe(true);
  });

  it("Stufenaufstieg: TV-L Stufe 2 nach 1 Jahr, Stufe 3 nach 2 weiteren", () => {
    const s = monthIndex(2026, 1);
    expect(stageAt("TVL", "E13", 1, s, monthIndex(2026, 12), true)).toBe(1);
    expect(stageAt("TVL", "E13", 1, s, monthIndex(2027, 1), true)).toBe(2);
    expect(stageAt("TVL", "E13", 1, s, monthIndex(2029, 1), true)).toBe(3);
    expect(stageAt("TVL", "E13", 1, s, monthIndex(2029, 1), false)).toBe(1);
  });

  it("Stufenaufstieg TV-Ärzte: Ä2 Stufe 2 ab 4. Jahr, Ä1 jährlich", () => {
    const s = monthIndex(2026, 1);
    expect(stageAt("AERZTE", "AE2", 1, s, monthIndex(2028, 12), true)).toBe(1);
    expect(stageAt("AERZTE", "AE2", 1, s, monthIndex(2029, 1), true)).toBe(2);
    expect(stageAt("AERZTE", "AE1", 1, s, monthIndex(2027, 1), true)).toBe(2);
    expect(stageAt("AERZTE", "AE4", 3, s, monthIndex(2040, 1), true)).toBe(3);
  });

  it("BBG 2026/2027 bekannt, 2028 fortgeschrieben", () => {
    expect(bbgForYear(2027, 0.03)).toMatchObject({ rv: 106200, kv: 76500, isForecast: false });
    const b = bbgForYear(2028, 0.03);
    expect(b.isForecast).toBe(true);
    near(b.kv, 76500 * 1.03);
  });

  it("Teiljahr: anteilige BBG", () => {
    const f = calculateProjectForecast({
      tariffType: "AERZTE", grade: "AE4", stufe: 1, stufeSince: monthIndex(2026, 7),
      ftePercentage: 100, projectStart: monthIndex(2026, 7), durationMonths: 6,
    });
    const kv = f.calendarYears[0].lines!.find((l) => l.key === "kv")!;
    expect(kv.ceilingYearly).toBe(69750 / 2);
    expect(kv.capped).toBe(true);
  });

  it("JSZ nur TV-L und nur im November", () => {
    const f = calculateProjectForecast({
      tariffType: "TVL", grade: "E13", stufe: 1, stufeSince: monthIndex(2026, 4),
      ftePercentage: 100, projectStart: monthIndex(2026, 4), durationMonths: 12,
    });
    const nov = f.months.find((m) => m.month === 11)!;
    near(nov.jsz, 4759.37 * 0.4647);
    expect(f.months.filter((m) => m.jsz > 0)).toHaveLength(1);
    const a = calculateProjectForecast({
      tariffType: "AERZTE", grade: "AE2", stufe: 1, stufeSince: monthIndex(2026, 4),
      ftePercentage: 100, projectStart: monthIndex(2026, 4), durationMonths: 12,
    });
    expect(a.months.every((m) => m.jsz === 0)).toBe(true);
  });

  it("Gesamtsumme = Summe der Kalenderjahre; Projektjahre ergeben dieselbe Summe (±1 Cent je Jahr)", () => {
    const f = calculateProjectForecast({
      tariffType: "TVL", grade: "E13", stufe: 2, stufeSince: monthIndex(2025, 6),
      ftePercentage: 65, projectStart: monthIndex(2026, 3), durationMonths: 36, costMode: "full",
    });
    near(f.total.total, f.calendarYears.reduce((s, r) => s + r.total, 0));
    const py = f.projectYears.reduce((s, r) => s + r.total, 0);
    expect(Math.abs(py - f.total.total)).toBeLessThanOrEqual(0.01 * f.projectYears.length);
    expect(f.projectYears).toHaveLength(3);
  });

  it("DFG-Vergleich: Differenz = DFG − Kosten", () => {
    const f = calculateProjectForecast({
      tariffType: "AERZTE", grade: "AE2", stufe: 1, stufeSince: monthIndex(2026, 1),
      ftePercentage: 100, projectStart: monthIndex(2026, 1), durationMonths: 24,
    });
    const r = f.calendarYears[0];
    expect(r.dfg).not.toBeNull();
    near(r.dfgDifference!, r.dfg! - r.total);
  });

  it("DFG-Vergleich je Jahr mit dem Satz dieses Jahres; ohne Satz: letzter bekannter, markiert", () => {
    const f = calculateProjectForecast({
      tariffType: "TVL", grade: "E13", stufe: 3, stufeSince: monthIndex(2026, 1),
      ftePercentage: 100, projectStart: monthIndex(2026, 1), durationMonths: 36, stageProgression: false,
    });
    const [y26, y27, y28] = f.calendarYears;
    near(y26.dfg!, 88200);
    near(y27.dfg!, 90600);
    near(y28.dfg!, 90600);
    expect(y26.dfgPublished && y27.dfgPublished).toBe(true);
    expect(y28.dfgPublished).toBe(false);
    expect(f.total.dfgPublished).toBe(false);
    expect(y26.dfgPositions).toEqual(["unteres Ende"]);
  });

  it("DFG nicht ausblenden außerhalb der Spanne: Ä 1 S1 2026 unterhalb, 2027 unteres Ende", () => {
    const f = calculateProjectForecast({
      tariffType: "AERZTE", grade: "AE1", stufe: 1, stufeSince: monthIndex(2026, 1),
      ftePercentage: 100, projectStart: monthIndex(2026, 1), durationMonths: 36,
    });
    const [y26, y27] = f.calendarYears;
    near(y26.dfg!, 111000);
    near(y27.dfg!, 112200);
    expect(y26.dfgPositions).toEqual(["unterhalb der Spanne"]);
    expect(y27.dfgPositions).toEqual(["unteres Ende"]);
    expect(y26.dfgDifference!).toBeGreaterThan(0);
    expect(y27.dfgDifference!).toBeGreaterThan(0);
  });

  it("VL: 6,65 €/Monat bei Vollzeit, anteilig nach VZÄ", () => {
    const f = calculateProjectForecast({
      tariffType: "TVL", grade: "E13", stufe: 1, stufeSince: monthIndex(2026, 1),
      ftePercentage: 50, projectStart: monthIndex(2026, 1), durationMonths: 12,
    });
    near(f.calendarYears[0].vwl, 6.65 * 0.5 * 12);
    near(f.total.total, f.total.gross + f.total.employerCosts + f.total.vwl);
  });
});
