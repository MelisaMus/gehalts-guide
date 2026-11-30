import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { registerPdfFont, PDF_FONT } from "./pdfFonts";
import { CalculationResult, formatCurrency, formatPercentage, formatContributionBasis, grossSumLabel, JSZ_AERZTE_LABEL, VERSORGUNGSWERK_NOTE } from "./calculations";
import { TariffType } from "@/data/tariffData";

export interface ScenarioPersonExport {
  label: string;
  tariffType: TariffType;
  year: number;
  grade: string;
  gradeLabel: string;
  stufe: number;
  fte: number;
  count: number;
  result: CalculationResult | null;
}

const tariffName = (t: TariffType) => (t === "TVL" ? "TV-L" : "TV-Ärzte");

const lastY = (doc: jsPDF): number =>
  (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

const csvEscape = (v: string | number): string => {
  const s = String(v);
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const timestamp = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
};

const download = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const exportScenarioToCsv = (people: ScenarioPersonExport[]) => {
  const headers = [
    "Bezeichnung",
    "Tarif",
    "Jahr",
    "Entgeltgruppe",
    "Stufe",
    "VZÄ %",
    "Anzahl",
    "Tabellenentgelt (Monat)",
    "Monatsentgelt (nach FTE)",
    "Jahresbrutto",
    "JSZ-Satz %",
    "Jahressonderzahlung",
    "Bruttosumme Jahr",
    "AG-Anteil %",
    "Arbeitgeberanteil",
    "Gesamtkosten pro Person",
    "Gesamtkosten (x Anzahl)",
  ];
  const rows = people.map((p) => {
    const r = p.result;
    if (!r) return [p.label, tariffName(p.tariffType), p.year, p.gradeLabel, p.stufe, p.fte, p.count, "", "", "", "", "", "", "", "", "", ""];
    return [
      p.label,
      tariffName(p.tariffType),
      p.year,
      p.gradeLabel,
      p.stufe,
      p.fte,
      p.count,
      r.baseMonthlyGross.toFixed(2),
      r.monthlyGross.toFixed(2),
      r.yearlyGross.toFixed(2),
      r.jahressonderzahlungRate?.toFixed(2) ?? "",
      r.jahressonderzahlung.toFixed(2),
      r.totalGrossWithBonus.toFixed(2),
      (r.employerShareRate * 100).toFixed(2),
      r.employerShare.toFixed(2),
      r.totalPersonnelCost.toFixed(2),
      (r.totalPersonnelCost * p.count).toFixed(2),
    ];
  });

  const totals = people.reduce(
    (acc, p) => {
      if (!p.result) return acc;
      acc.persons += p.count;
      acc.gross += p.result.totalGrossWithBonus * p.count;
      acc.employer += p.result.employerShare * p.count;
      acc.total += p.result.totalPersonnelCost * p.count;
      return acc;
    },
    { persons: 0, gross: 0, employer: 0, total: 0 }
  );
  const totalsRow = [
    `SUMME (${totals.persons} Personen)`,
    "", "", "", "", "", totals.persons,
    "", "", "", "", "",
    totals.gross.toFixed(2),
    "",
    totals.employer.toFixed(2),
    "",
    totals.total.toFixed(2),
  ];

  const csv = [headers, ...rows, totalsRow]
    .map((row) => row.map(csvEscape).join(";"))
    .join("\n");
  // Versionsblock als Kommentarzeilen voranstellen
  const first = people.find((p) => p.result)?.result;
  const versionLines: string[] = [];
  if (first) {
    versionLines.push(`# Config-Version: v${first.sources.configVersion} (${first.sources.configLastUpdated})`);
  }
  const seen = new Set<string>();
  for (const p of people) {
    if (!p.result) continue;
    const key = `${p.tariffType}-${p.year}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const s = p.result.sources;
    versionLines.push(
      `# ${tariffName(p.tariffType)} ${p.year}: Tarif-Version ${s.tariffVersion}, gültig ${s.effectiveFrom} bis ${s.effectiveTo}, abgerufen ${s.retrievedAt}`,
    );
  }
  const csvWithVersion = [...versionLines, csv].join("\n");
  // BOM for Excel-friendly UTF-8
  const blob = new Blob(["\uFEFF" + csvWithVersion], { type: "text/csv;charset=utf-8;" });
  download(blob, `Personalkosten_Szenario_${timestamp()}.csv`);
};

export const exportScenarioToPdf = async (people: ScenarioPersonExport[]) => {
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  await registerPdfFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;

  doc.setFontSize(18);
  doc.setFont(PDF_FONT, "bold");
  doc.text("Personalkosten-Szenario", marginX, 50);
  doc.setFontSize(10);
  doc.setFont(PDF_FONT, "normal");
  doc.setTextColor(90);
  doc.text(
    `Erstellt am ${new Date().toLocaleDateString("de-DE")} - ${people.length} Position(en)`,
    marginX,
    68,
  );
  doc.setTextColor(0);

  // Overview table
  const overviewRows = people.map((p) => {
    const r = p.result;
    return [
      p.label,
      `${tariffName(p.tariffType)} ${p.year}`,
      `${p.gradeLabel} / St. ${p.stufe}`,
      `${p.fte}%`,
      String(p.count),
      r ? formatCurrency(r.totalGrossWithBonus * p.count) : "-",
      r ? formatCurrency(r.employerShare * p.count) : "-",
      r ? formatCurrency(r.totalPersonnelCost * p.count) : "-",
    ];
  });

  const totals = people.reduce(
    (acc, p) => {
      if (!p.result) return acc;
      acc.persons += p.count;
      acc.gross += p.result.totalGrossWithBonus * p.count;
      acc.employer += p.result.employerShare * p.count;
      acc.total += p.result.totalPersonnelCost * p.count;
      return acc;
    },
    { persons: 0, gross: 0, employer: 0, total: 0 }
  );

  autoTable(doc, {
    startY: 90,
    head: [[
      "Bezeichnung", "Tarif/Jahr", "Gruppe/Stufe", "VZÄ", "Anzahl",
      "Brutto (Jahr)", "AG-Anteil", "Gesamt",
    ]],
    body: [
      ...overviewRows,
      [
        `SUMME (${totals.persons} Pers.)`,
        "", "", "", String(totals.persons),
        formatCurrency(totals.gross),
        formatCurrency(totals.employer),
        formatCurrency(totals.total),
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235] },
    styles: { font: PDF_FONT, fontSize: 9 },
    columnStyles: {
      3: { halign: "right" }, 4: { halign: "right" },
      5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.row.index === overviewRows.length) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [219, 234, 254];
      }
    },
  });

  // Per-person calculation steps
  people.forEach((p, idx) => {
    const r = p.result;
    if (!r) return;

    const needed = 200;
    if (lastY(doc) + needed > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
    }

    doc.setFont(PDF_FONT, "bold");
    doc.setFontSize(12);
    doc.text(
      `${idx + 1}. ${p.label}  -  ${tariffName(p.tariffType)} ${p.year} - ${p.gradeLabel} - Stufe ${p.stufe} - ${p.fte}% VZÄ - Anzahl ${p.count}`,
      marginX,
      lastY(doc) + 24,
    );

    let step = 1;
    const rows: string[][] = [
      [`${step++}.`, "Tabellenentgelt (Monat, Vollzeit)", formatCurrency(r.baseMonthlyGross)],
      [`${step++}.`, `FTE-Faktor x ${(r.ftePercentage / 100).toFixed(2)} = Monatsentgelt`, formatCurrency(r.monthlyGross)],
      [`${step++}.`, "Jahresbrutto (x 12 Monate)", formatCurrency(r.yearlyGross)],
    ];
    if (r.jahressonderzahlung > 0 && r.jahressonderzahlungRate !== undefined) {
      rows.push([
        `${step++}.`,
        `Jahressonderzahlung (${formatPercentage(r.jahressonderzahlungRate)} x Monatsentgelt)`,
        `+ ${formatCurrency(r.jahressonderzahlung)}`,
      ]);
    }
    if (p.tariffType === "AERZTE") rows.push([`${step++}.`, JSZ_AERZTE_LABEL, formatCurrency(0)]);
    rows.push([`${step++}.`, grossSumLabel(r), formatCurrency(r.totalGrossWithBonus)]);
    if (r.employerShareBreakdown?.length) {
      r.employerShareBreakdown.forEach((l) => {
        rows.push([
          `${step++}.`,
          `${l.label} (${formatContributionBasis(l, p.tariffType === "TVL")})`,
          `+ ${formatCurrency(l.yearlyAmount)}`,
        ]);
      });
    }
    rows.push([
      `${step++}.`,
      `${r.employerShareLabel} gesamt (${formatPercentage(r.employerShareRate * 100)} der Bruttosumme)`,
      `+ ${formatCurrency(r.employerShare)}`,
    ]);
    rows.push(["=", "Gesamtkosten pro Person (jährlich)", formatCurrency(r.totalPersonnelCost)]);
    if (p.count > 1) {
      rows.push([
        "x",
        `Anzahl ${p.count}`,
        formatCurrency(r.totalPersonnelCost * p.count),
      ]);
    }

    autoTable(doc, {
      startY: lastY(doc) + 30,
      head: [["#", "Rechenschritt", "Betrag"]],
      body: rows,
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
      columnStyles: { 0: { cellWidth: 30 }, 2: { halign: "right" } },
      styles: { font: PDF_FONT, fontSize: 9 },
      didParseCell: (data) => {
        if (data.section === "body" && data.row.index >= rows.length - (p.count > 1 ? 2 : 1)) {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor = [219, 234, 254];
        }
      },
    });
  });

  // Sources
  if (lastY(doc) + 80 > doc.internal.pageSize.getHeight() - 40) doc.addPage();
  const sourcesY = lastY(doc) + 24;
  doc.setFontSize(11);
  doc.setFont(PDF_FONT, "bold");
  doc.text("Quellen, Versionen & Hinweise", marginX, sourcesY);
  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(9);
  const configLines: string[] = [];
  const first = people.find((p) => p.result)?.result;
  if (first) {
    configLines.push(
      `Config-Version: v${first.sources.configVersion} (Stand ${first.sources.configLastUpdated}).`,
    );
  }
  const yearBuckets = new Map<string, ScenarioPersonExport>();
  for (const p of people) {
    if (!p.result) continue;
    const key = `${p.tariffType}-${p.year}`;
    if (!yearBuckets.has(key)) yearBuckets.set(key, p);
  }
  const perYearLines: string[] = [];
  for (const p of yearBuckets.values()) {
    const s = p.result!.sources;
    perYearLines.push(
      `${tariffName(p.tariffType)} ${p.year} - Tarif-Version ${s.tariffVersion} (gültig ${s.effectiveFrom} bis ${s.effectiveTo}, abgerufen ${s.retrievedAt})`,
    );
    perYearLines.push(`  Tarifentgelte: ${s.tariffTable.url}`);
    if (s.jsz) perYearLines.push(`  JSZ: ${s.jsz.url}`);
    perYearLines.push(`  Arbeitgeberanteil: ${s.employerShare.url}`);
  }
  const sources = [
    ...configLines,
    ...perYearLines,
    ...(people.some((p) => p.result && p.tariffType === "AERZTE") ? [`TV-Ärzte: ${VERSORGUNGSWERK_NOTE}`] : []),
    "Hinweis: Berechnung zur Orientierung, ohne Gewähr. Individuelle Beiträge können abweichen.",
  ];
  let y = sourcesY + 14;
  sources.forEach((line) => {
    const wrapped = doc.splitTextToSize(`- ${line}`, pageWidth - 2 * marginX);
    if (y + wrapped.length * 11 > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = 50;
    }
    doc.text(wrapped, marginX, y);
    y += wrapped.length * 11 + 4;
  });

  doc.save(`Personalkosten_Szenario_${timestamp()}.pdf`);
};