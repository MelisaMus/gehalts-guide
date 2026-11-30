/**
 * Monatsgenaue Mehrjahresprognose (Projektlaufzeit).
 * - Tabellenentgelt je Monat aus den bekannten Tabellen (scripts/tariff-config.json → tariffPeriods)
 * - Nach der letzten bekannten Tabelle: jährliche Steigerung (Prognose)
 * - Stufenaufstieg nach Stufenlaufzeiten
 * - BBG je Kalenderjahr (anteilig bei Teiljahren), spätere Jahre fortgeschrieben (Prognose)
 * - JSZ (nur TV-L) im November
 */
import tariffConfig from "../../scripts/tariff-config.json";
import type { TariffType } from "@/data/tariffData";
import { dfgRangePosition, DfgRangePosition, findMatchingDFGRate, getDfgYear } from "@/data/dfgData";
import {
  AdditionalCostRates,
  CostMode,
  DEFAULT_ADDITIONAL_COST_RATES,
  EmployerContributionLine,
  getSocialContributionConfig,
  roundCent,
} from "./calculations";

interface TariffPeriod {
  effectiveFrom: string;
  effectiveTo: string | null;
  source: string;
  table: Record<string, number[]>;
}
const PERIODS = tariffConfig.tariffPeriods as unknown as Record<TariffType, TariffPeriod[]>;
const SOCIAL_YEARS = Object.keys(tariffConfig.socialContributions)
  .filter((k) => /^\d{4}$/.test(k))
  .map(Number)
  .sort((a, b) => a - b);
const JSZ_RATES = tariffConfig.jahressonderzahlungTvl as Record<string, number>;
/** Vermögenswirksame Leistungen (AG-Anteil) je Monat bei Vollzeit */
export const VWL_MONTHLY_FULL_TIME = tariffConfig.vermoegenswirksameLeistungen.employerMonthlyFullTime;
export const DEFAULT_FORECAST_INCREASE = tariffConfig.forecastDefaults.annualIncrease;

/** Monatsindex: Jahr * 12 + (Monat - 1) */
export const monthIndex = (year: number, month: number) => year * 12 + (month - 1);
const fromIso = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return monthIndex(y, m);
};
const yearOf = (mi: number) => Math.floor(mi / 12);
const monthOf = (mi: number) => (mi % 12) + 1;

/**
 * Kumulierte Monate bis zum Erreichen der Stufe n (Index n-1), gerechnet ab Beginn Stufe 1.
 * TV-L: Stufe 2 nach 1 Jahr, 3 nach 2 weiteren, 4 nach 3, 5 nach 4, 6 nach 5 Jahren.
 * TV-Ärzte: Ä1 jährlich; Ä2 ab 4./7./9./11./13. Jahr; Ä3 ab 4./7./10. Jahr; Ä4 ab 4./7. Jahr.
 */
export const STAGE_THRESHOLDS: Record<string, number[]> = {
  TVL: [0, 12, 36, 72, 120, 180],
  AE1: [0, 12, 24, 36, 48, 60],
  AE2: [0, 36, 72, 96, 120, 144],
  AE3: [0, 36, 72, 108],
  AE4: [0, 36, 72],
};
export const stageThresholds = (tariffType: TariffType, grade: string) =>
  tariffType === "TVL" ? STAGE_THRESHOLDS.TVL : STAGE_THRESHOLDS[grade] ?? [0];

export const stageAt = (
  tariffType: TariffType,
  grade: string,
  startStufe: number,
  stufeSince: number,
  mi: number,
  progression: boolean,
): number => {
  if (!progression) return startStufe;
  const th = stageThresholds(tariffType, grade);
  const virtualStart = stufeSince - th[Math.min(startStufe, th.length) - 1];
  let stage = startStufe;
  for (let k = startStufe + 1; k <= th.length; k++) {
    if (virtualStart + th[k - 1] <= mi) stage = k;
  }
  return stage;
};

/** Tabellenentgelt (Vollzeit) im Monat; isForecast = nach der letzten bekannten Tabelle fortgeschrieben. */
export const monthlyTableSalary = (
  tariffType: TariffType,
  grade: string,
  stufe: number,
  mi: number,
  annualIncrease: number,
): { amount: number; isForecast: boolean } | null => {
  const periods = PERIODS[tariffType];
  const pick = (p: TariffPeriod) => {
    const row = p.table[grade];
    if (!row) return null;
    // Nicht existierende Stufe (0): auf die höchste vorhandene darunter zurückfallen
    for (let s = stufe; s >= 1; s--) if (row[s - 1] > 0) return row[s - 1];
    return null;
  };
  const last = periods[periods.length - 1];
  for (const p of periods) {
    const from = fromIso(p.effectiveFrom);
    const to = p.effectiveTo ? fromIso(p.effectiveTo) : Infinity;
    if (mi >= from && mi <= to) {
      const base = pick(p);
      if (base === null) return null;
      if (p !== last) return { amount: base, isForecast: false };
      const yearsAfter = Math.floor((mi - from) / 12);
      return yearsAfter === 0
        ? { amount: base, isForecast: false }
        : { amount: base * Math.pow(1 + annualIncrease, yearsAfter), isForecast: true };
    }
  }
  // Vor der ersten bekannten Tabelle: erste Tabelle verwenden
  const base = pick(periods[0]);
  return base === null ? null : { amount: base, isForecast: false };
};

/** BBG je Kalenderjahr; nach dem letzten bekannten Jahr mit der Prognosesteigerung fortgeschrieben. */
export const bbgForYear = (year: number, annualIncrease: number) => {
  const lastKnown = SOCIAL_YEARS[SOCIAL_YEARS.length - 1];
  const sc = getSocialContributionConfig(Math.min(year, lastKnown));
  const n = Math.max(0, year - lastKnown);
  const f = Math.pow(1 + annualIncrease, n);
  return {
    rv: sc.bbgRvAlvYearly * f,
    kv: sc.bbgKvPvYearly * f,
    rates: sc.employerRates,
    isForecast: n > 0,
  };
};

export interface ForecastInput {
  tariffType: TariffType;
  grade: string;
  stufe: number;
  /** Monatsindex, seit dem die aktuelle Stufe gilt */
  stufeSince: number;
  ftePercentage: number;
  /** Monatsindex des Projektbeginns */
  projectStart: number;
  durationMonths: number;
  annualIncrease?: number;
  stageProgression?: boolean;
  costMode?: CostMode;
  additionalRates?: AdditionalCostRates;
}

export interface ForecastMonth {
  index: number;
  year: number;
  month: number;
  projectYear: number;
  stufe: number;
  tableSalary: number;
  gross: number; // inkl. JSZ (November)
  jsz: number;
  isForecastTable: boolean;
  employerCosts: number; // anteilig zugeordnet
  vwl: number;
  dfg: number | null;
  dfgPublished: boolean;
  dfgSource: string | null;
  dfgPosition: DfgRangePosition | null;
}

export interface ForecastRow {
  label: string;
  months: number;
  gross: number;
  employerCosts: number;
  vwl: number;
  total: number; // Brutto + Zusatzkosten + VL
  stufen: number[];
  /** Stufenwechsel innerhalb des Zeitraums, z. B. { stufe: 2, from: "01/2027" } */
  stufeChanges: { stufe: number; from: string }[];
  hasForecastTable: boolean;
  hasForecastBbg: boolean;
  dfg: number | null;
  /** false, wenn für mindestens ein Jahr noch kein DFG-Satz veröffentlicht ist */
  dfgPublished: boolean;
  dfgSources: string[];
  dfgPositions: DfgRangePosition[];
  dfgDifference: number | null; // DFG − Kosten: positiv = Überdeckung, negativ = Unterdeckung
  lines?: EmployerContributionLine[];
}

export interface ForecastResult {
  months: ForecastMonth[];
  calendarYears: ForecastRow[];
  projectYears: ForecastRow[];
  total: ForecastRow;
}

const dfgMonthly = (tariffType: TariffType, grade: string, stufe: number, year: number, fte: number) => {
  const y = getDfgYear(year);
  const r = y ? findMatchingDFGRate(tariffType, grade, stufe, year) : null;
  return {
    dfg: r ? (r.yearlyRate / 12) * (fte / 100) : null,
    dfgPublished: y?.published ?? false,
    dfgSource: y?.source ?? null,
    dfgPosition: r ? dfgRangePosition(r, grade, stufe) : null,
  };
};

export const calculateProjectForecast = (input: ForecastInput): ForecastResult => {
  const {
    tariffType,
    grade,
    stufe,
    stufeSince,
    ftePercentage,
    projectStart,
    durationMonths,
    annualIncrease = DEFAULT_FORECAST_INCREASE,
    stageProgression = true,
    costMode = "statutory",
    additionalRates = DEFAULT_ADDITIONAL_COST_RATES,
  } = input;
  const fte = ftePercentage / 100;
  const jszRate = tariffType === "TVL" ? JSZ_RATES[grade] : undefined;

  const months: ForecastMonth[] = [];
  for (let i = 0; i < durationMonths; i++) {
    const mi = projectStart + i;
    const st = stageAt(tariffType, grade, stufe, stufeSince, mi, stageProgression);
    const sal = monthlyTableSalary(tariffType, grade, st, mi, annualIncrease);
    const tableSalary = sal?.amount ?? 0;
    const monthly = tableSalary * fte;
    const jsz = jszRate !== undefined && monthOf(mi) === 11 ? (monthly * jszRate) / 100 : 0;
    months.push({
      index: mi,
      year: yearOf(mi),
      month: monthOf(mi),
      projectYear: Math.floor(i / 12) + 1,
      stufe: st,
      tableSalary,
      gross: monthly + jsz,
      jsz,
      isForecastTable: sal?.isForecast ?? false,
      employerCosts: 0,
      vwl: VWL_MONTHLY_FULL_TIME * fte,
      ...dfgMonthly(tariffType, grade, st, yearOf(mi), ftePercentage),
    });
  }

  // Zusatzkosten je Kalenderjahr: Deckelung auf das Jahresbrutto, anteilige BBG bei Teiljahren.
  const calendarYears: ForecastRow[] = [];
  const byYear = new Map<number, ForecastMonth[]>();
  for (const m of months) byYear.set(m.year, [...(byYear.get(m.year) ?? []), m]);
  for (const [year, ms] of byYear) {
    const gross = roundCent(ms.reduce((s, m) => s + m.gross, 0));
    const bbg = bbgForYear(year, annualIncrease);
    const share = ms.length / 12;
    const capRv = bbg.rv * share;
    const capKv = bbg.kv * share;
    const spec: [EmployerContributionLine["key"], string, number, number | null, string | null][] = [
      ["rv", "Rentenversicherung", bbg.rates.rv, capRv, "BBG RV"],
      ["alv", "Arbeitslosenversicherung", bbg.rates.alv, capRv, "BBG RV"],
      ["kv", "Krankenversicherung", bbg.rates.kv, capKv, "BBG KV"],
      ["pv", "Pflegeversicherung", bbg.rates.pv, capKv, "BBG KV"],
    ];
    if (costMode === "full") {
      spec.push(
        ["vbl", "VBL-Umlage (Zusatzversorgung)", additionalRates.vbl, null, null],
        ["bg", "Berufsgenossenschaft (Unfallversicherung)", additionalRates.bg, null, null],
        ["u2", "Umlage U2 (Mutterschaft)", additionalRates.u2, capRv, "BBG RV"],
        ["insolvenzgeld", "Insolvenzgeldumlage", additionalRates.insolvenzgeld, capRv, "BBG RV"],
      );
      if (additionalRates.includeU1) spec.push(["u1", "Umlage U1 (Krankheit)", additionalRates.u1, capRv, "BBG RV"]);
    }
    const lines: EmployerContributionLine[] = spec.map(([key, label, rate, cap, capLabel]) => {
      const base = cap === null ? gross : Math.min(gross, cap);
      const yearlyAmount = roundCent(base * rate);
      return {
        key,
        label,
        rate,
        ceilingYearly: cap,
        ceilingLabel: capLabel,
        baseYearly: base,
        capped: cap !== null && gross > cap,
        monthlyAmount: yearlyAmount / ms.length,
        yearlyAmount,
      };
    });
    const employerCosts = roundCent(lines.reduce((s, l) => s + l.yearlyAmount, 0));
    // Für die Projektjahres-Sicht anteilig nach Monatsbrutto auf die Monate verteilen
    const rawGross = ms.reduce((s, m) => s + m.gross, 0);
    for (const m of ms) m.employerCosts = rawGross > 0 ? (employerCosts * m.gross) / rawGross : 0;
    calendarYears.push(
      buildRow(String(year), ms, { gross, employerCosts, hasForecastBbg: bbg.isForecast, lines }),
    );
  }

  const projectYears: ForecastRow[] = [];
  const byPy = new Map<number, ForecastMonth[]>();
  for (const m of months) byPy.set(m.projectYear, [...(byPy.get(m.projectYear) ?? []), m]);
  for (const [py, ms] of byPy) {
    const first = ms[0];
    const last = ms[ms.length - 1];
    const label = `Projektjahr ${py} (${String(first.month).padStart(2, "0")}/${first.year}–${String(last.month).padStart(2, "0")}/${last.year})`;
    projectYears.push(
      buildRow(label, ms, {
        gross: roundCent(ms.reduce((s, m) => s + m.gross, 0)),
        employerCosts: roundCent(ms.reduce((s, m) => s + m.employerCosts, 0)),
        hasForecastBbg: ms.some((m) => bbgForYear(m.year, annualIncrease).isForecast),
      }),
    );
  }

  const gross = roundCent(calendarYears.reduce((s, r) => s + r.gross, 0));
  const employerCosts = roundCent(calendarYears.reduce((s, r) => s + r.employerCosts, 0));
  const total = buildRow("Gesamte Laufzeit", months, {
    gross,
    employerCosts,
    vwl: roundCent(calendarYears.reduce((s, r) => s + r.vwl, 0)),
    hasForecastBbg: calendarYears.some((r) => r.hasForecastBbg),
  });

  return { months, calendarYears, projectYears, total };
};

function buildRow(
  label: string,
  ms: ForecastMonth[],
  o: { gross: number; employerCosts: number; vwl?: number; hasForecastBbg: boolean; lines?: EmployerContributionLine[] },
): ForecastRow {
  const vwl = o.vwl ?? roundCent(ms.reduce((s, m) => s + m.vwl, 0));
  const total = roundCent(o.gross + o.employerCosts + vwl);
  const dfgKnown = ms.every((m) => m.dfg !== null);
  const dfg = dfgKnown && ms.length ? roundCent(ms.reduce((s, m) => s + (m.dfg ?? 0), 0)) : null;
  return {
    label,
    months: ms.length,
    gross: o.gross,
    employerCosts: o.employerCosts,
    vwl,
    total,
    stufen: [...new Set(ms.map((m) => m.stufe))],
    stufeChanges: ms
      .filter((m, i) => i > 0 && m.stufe !== ms[i - 1].stufe)
      .map((m) => ({ stufe: m.stufe, from: `${String(m.month).padStart(2, "0")}/${m.year}` })),
    hasForecastTable: ms.some((m) => m.isForecastTable),
    hasForecastBbg: o.hasForecastBbg,
    dfg,
    dfgPublished: ms.every((m) => m.dfgPublished),
    dfgSources: [...new Set(ms.map((m) => m.dfgSource).filter((x): x is string => !!x))],
    dfgPositions: [...new Set(ms.map((m) => m.dfgPosition).filter((x): x is DfgRangePosition => !!x))],
    dfgDifference: dfg === null ? null : roundCent(dfg - total),
    lines: o.lines,
  };
}
