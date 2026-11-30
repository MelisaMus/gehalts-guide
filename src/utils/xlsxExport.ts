import ExcelJS from "exceljs";
import { CalculationResult, formatPercentage, grossSumLabel, JSZ_AERZTE_LABEL, VWL_MONTHLY_FULL_TIME, vwlStepLabel } from "./calculations";
import { getTariffEntry, TariffType } from "@/data/tariffData";

interface ExportContext {
  result: CalculationResult;
  tariffType: TariffType;
  year: number;
  grade: string;
  gradeLabel: string;
  stufe: number;
}

const HEADER_FILL = "FF2563EB";
const HIGHLIGHT_FILL = "FFDBEAFE";

const styleHeader = (row: ExcelJS.Row) => {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      top: { style: "thin", color: { argb: "FFBFDBFE" } },
      bottom: { style: "thin", color: { argb: "FFBFDBFE" } },
      left: { style: "thin", color: { argb: "FFBFDBFE" } },
      right: { style: "thin", color: { argb: "FFBFDBFE" } },
    };
  });
};

const highlightRow = (row: ExcelJS.Row) => {
  row.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HIGHLIGHT_FILL } };
  });
};

const EUR = '#,##0.00 "€";(#,##0.00) "€";"-"';

export const exportResultsToXlsx = async ({
  result,
  tariffType,
  year,
  grade,
  gradeLabel,
  stufe,
}: ExportContext) => {
  const tariffName = tariffType === "TVL" ? "TV-L" : "TV-Ärzte";
  const modeLabel =
    result.costMode === "full" ? "Vollständige Personalzusatzkosten" : "Gesetzliche Sozialversicherung";
  const shareLabel = result.employerShareLabel;
  const entry = getTariffEntry(tariffType, year, grade);
  const src = result.sources;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Digitaler Personalkostenrechner";
  wb.created = new Date();

  // ── Übersicht ──────────────────────────────────────────
  const overview = wb.addWorksheet("Übersicht");
  overview.columns = [
    { header: "Eingabewert", key: "k", width: 42 },
    { header: "Wert", key: "v", width: 28 },
  ];
  styleHeader(overview.getRow(1));
  const overviewRows: [string, string | number][] = [
    ["Tarif", `${tariffName} ${year}`],
    ["Entgeltgruppe", gradeLabel],
    ["Stufe", stufe],
    ["Vollzeitäquivalent (VZÄ) in %", result.ftePercentage],
    ["Berechnungsmodus", modeLabel],
    ["Config-Version", `v${src.configVersion} (${src.configLastUpdated})`],
    ["Tarif-Version", `${src.tariffVersion} (gültig ${src.effectiveFrom} – ${src.effectiveTo})`],
    ["Tabellenentgelt (Monat, Vollzeit)", result.baseMonthlyGross],
    ["FTE-adjustiertes Monatsentgelt", result.monthlyGross],
    ["Jahresbrutto (× 12)", result.yearlyGross],
    ["Jahressonderzahlung", result.jahressonderzahlung],
    ...(result.jahressonderzahlungRate !== undefined
      ? ([["JSZ-Prozentsatz (§ 20 TV-L)", `${formatPercentage(result.jahressonderzahlungRate)}`]] as [string, string][])
      : []),
    [grossSumLabel(result), result.totalGrossWithBonus],
    [`${shareLabel} – effektiver Satz`, `${formatPercentage(result.employerShareRate * 100)}`],
    [`${shareLabel} (Betrag)`, result.employerShare],
    ["Vermögenswirksame Leistungen (AG-Anteil, jährlich)", result.vwl],
    ["Gesamte Personalkosten (jährlich)", result.totalPersonnelCost],
  ];
  overviewRows.forEach(([k, v]) => {
    const row = overview.addRow({ k, v });
    if (typeof v === "number" && k !== "Stufe" && !k.includes("VZÄ")) {
      row.getCell("v").numFmt = EUR;
    }
  });
  highlightRow(overview.getRow(overview.rowCount));

  // ── Rechenschritte ─────────────────────────────────────
  const steps = wb.addWorksheet("Rechenschritte");
  steps.columns = [
    { header: "#", key: "n", width: 5 },
    { header: "Rechenschritt", key: "desc", width: 60 },
    { header: "Formel / Herleitung", key: "formula", width: 38 },
    { header: "Betrag", key: "amount", width: 18 },
  ];
  styleHeader(steps.getRow(1));
  const stepRows: Array<{ n: number | string; desc: string; formula: string; amount: number | string }> = [];
  let n = 1;
  stepRows.push({ n: n++, desc: "Tabellenentgelt (Monat, Vollzeit)", formula: `${tariffName} ${year} – ${gradeLabel} Stufe ${stufe}`, amount: result.baseMonthlyGross });
  stepRows.push({
    n: n++,
    desc: `FTE-Faktor × ${(result.ftePercentage / 100).toFixed(2)} = FTE-adjustiertes Monatsentgelt`,
    formula: `${result.baseMonthlyGross.toFixed(2)} × ${(result.ftePercentage / 100).toFixed(2)}`,
    amount: result.monthlyGross,
  });
  stepRows.push({ n: n++, desc: "Jahresbrutto (× 12 Monate)", formula: `${result.monthlyGross.toFixed(2)} × 12`, amount: result.yearlyGross });
  if (result.jahressonderzahlung > 0 && result.jahressonderzahlungRate !== undefined) {
    stepRows.push({
      n: n++,
      desc: `Jahressonderzahlung (${formatPercentage(result.jahressonderzahlungRate)} × Monatsentgelt)`,
      formula: `${result.monthlyGross.toFixed(2)} × ${(result.jahressonderzahlungRate / 100).toFixed(4)}`,
      amount: result.jahressonderzahlung,
    });
  }
  if (tariffType === "AERZTE") stepRows.push({ n: n++, desc: JSZ_AERZTE_LABEL, formula: "—", amount: 0 });
  stepRows.push({ n: n++, desc: grossSumLabel(result), formula: tariffType === "TVL" ? "Jahresbrutto + JSZ" : "12 × Monatsentgelt", amount: result.totalGrossWithBonus });
  if (result.employerShareBreakdown) {
    result.employerShareBreakdown.forEach((line) => {
      stepRows.push({
        n: n++,
        desc: `${line.label} (${(line.rate * 100).toFixed(2)} %${
          line.ceilingYearly === null ? ", ohne Deckelung" : line.capped ? ", gedeckelt" : ""
        })`,
        formula: `${line.baseYearly.toFixed(2)} × ${line.rate}`,
        amount: line.yearlyAmount,
      });
    });
    stepRows.push({
      n: n++,
      desc: `${shareLabel} (effektiv ${formatPercentage(result.employerShareRate * 100)})`,
      formula: "Summe der Einzelposten",
      amount: result.employerShare,
    });
  } else {
    stepRows.push({
      n: n++,
      desc: `Arbeitgeberanteil (${formatPercentage(result.employerShareRate * 100)} × Bruttosumme)`,
      formula: `${result.totalGrossWithBonus.toFixed(2)} × ${result.employerShareRate.toFixed(3)}`,
      amount: result.employerShare,
    });
  }
  stepRows.push({ n: n++, desc: vwlStepLabel(result.ftePercentage), formula: `${VWL_MONTHLY_FULL_TIME} × ${result.ftePercentage / 100} × 12`, amount: result.vwl });
  stepRows.push({ n: "=", desc: "Gesamte Personalkosten (jährlich)", formula: `Bruttosumme + ${shareLabel} + VL`, amount: result.totalPersonnelCost });
  stepRows.forEach((r) => {
    const row = steps.addRow(r);
    row.getCell("amount").numFmt = EUR;
  });
  highlightRow(steps.getRow(steps.rowCount));

  // ── Tabellenwerte ──────────────────────────────────────
  const table = wb.addWorksheet("Tabellenwerte");
  table.columns = [
    { header: "Stufe", key: "s", width: 12 },
    { header: `Monatsentgelt ${gradeLabel} – ${tariffName} ${year}`, key: "v", width: 40 },
  ];
  styleHeader(table.getRow(1));
  if (entry) {
    const stufen = [entry.stufe1, entry.stufe2, entry.stufe3, entry.stufe4, entry.stufe5, entry.stufe6];
    stufen.forEach((val, i) => {
      const row = table.addRow({ s: `Stufe ${i + 1}`, v: val ?? 0 });
      row.getCell("v").numFmt = EUR;
      if (i + 1 === stufe) highlightRow(row);
    });
  }

  if (tariffType === "TVL") {
    table.addRow([]);
    const jszHeaderRow = table.addRow(["Entgeltgruppe", "JSZ-Prozentsatz (Tabelle 2021, § 20 TV-L eingefroren)"]);
    styleHeader(jszHeaderRow);
    [
      ["E 1 – E 4", "87,43 %"],
      ["E 5 – E 8", "88,14 %"],
      ["E 9a – E 11", "74,35 %"],
      ["E 12 – E 13", "46,47 %"],
      ["E 14 – E 15", "32,53 %"],
    ].forEach((r) => table.addRow(r));
  }

  // ── Quellen ────────────────────────────────────────────
  const sources = wb.addWorksheet("Quellen");
  sources.columns = [
    { header: "Thema", key: "t", width: 45 },
    { header: "Quelle / Hinweis", key: "s", width: 90 },
  ];
  styleHeader(sources.getRow(1));
  const srcRows: [string, string][] = [
    ["Config-Version", `v${src.configVersion} (Stand: ${src.configLastUpdated})`],
    ["Tarif-Version", `${src.tariffVersion}`],
    ["Gültigkeitszeitraum", `${src.effectiveFrom} – ${src.effectiveTo}`],
    ["Abgerufen am", src.retrievedAt],
    ["Tarifentgelte – URL", src.tariffTable.url],
    ["Tarifentgelte – Hinweis", src.tariffTable.note],
    ...(src.jsz
      ? ([
          ["Jahressonderzahlung – URL", src.jsz.url],
          ["Jahressonderzahlung – Hinweis", src.jsz.note],
        ] as [string, string][])
      : []),
    ["Arbeitgeberanteil – URL", src.employerShare.url],
    ["Arbeitgeberanteil – Hinweis", src.employerShare.note],
    [
      `${tariffName} Tabellenentgelte ${year}`,
      tariffType === "TVL"
        ? `https://oeffentlicher-dienst.info/c/t/rechner/tv-l/tr/${year}`
        : `https://oeffentlicher-dienst.info/c/t/rechner/tv-aerzte-tdl`,
    ],
    [
      "Jahressonderzahlung",
      tariffType === "TVL"
        ? "§ 20 TV-L, seit Tarifrunde 2019 auf Stand 2018 eingefroren. Verwendete Prozentsätze (Tabelle 2021). Quelle: https://oeffentlicher-dienst.info/tv-l/allg/jsz.html"
        : "TV-Ärzte: keine Jahressonderzahlung nach § 20 TV-L.",
    ],
    ["Berechnungsmodus", modeLabel],
    [
      "Arbeitgeberanteil / Zusatzkosten",
      result.employerShareBreakdown
        ? result.employerShareBreakdown
            .map(
              (l) =>
                `${l.label}: ${(l.rate * 100).toFixed(2)} % ${l.ceilingYearly === null ? "(ungedeckelt)" : `(gedeckelt auf ${l.ceilingLabel})`}`,
            )
            .join(" · ")
        : "Einheitliche, BBG-gedeckelte Berechnung je Sozialversicherungszweig (Renten-, Arbeitslosen-, Kranken-, Pflegeversicherung) – identisch für TV-L und TV-Ärzte.",
    ],
    ...(result.costMode === "full"
      ? ([
          [
            "Hinweis Zusatzkosten",
            "VBL-Umlage und Berufsgenossenschaft werden auf das volle Monatsbrutto berechnet (keine Deckelung); Umlage U2, Insolvenzgeldumlage (und ggf. U1) sind auf die BBG KV/PV gedeckelt. Die Sätze sind arbeitgeberspezifisch anpassbar.",
          ],
        ] as [string, string][])
      : []),
    ["Haftungshinweis", "Berechnung ohne Gewähr. Individuelle Beiträge (z. B. VBL, KV-Zusatzbeitrag) können abweichen."],
    ["Erstellt am", new Date().toLocaleString("de-DE")],
  ];
  srcRows.forEach((r) => {
    const row = sources.addRow(r);
    row.getCell("s").alignment = { wrapText: true, vertical: "top" };
  });

  const filename = `Personalkosten_${tariffName.replace("-", "")}_${year}_${grade}_S${stufe}_${result.ftePercentage}pct.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};