import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { CalculationResult, formatCurrency, formatPercentage, formatContributionBasis } from "./calculations";
import { getTariffEntry, TariffType } from "@/data/tariffData";
import { registerPdfFont, PDF_FONT, pct, eur, deDate } from "./pdfFonts";
import { getSocialContributionConfig, grossSumLabel, vwlStepLabel, JSZ_AERZTE_LABEL, VERSORGUNGSWERK_NOTE } from "./calculations";

interface ExportContext {
  result: CalculationResult;
  tariffType: TariffType;
  year: number;
  grade: string;
  gradeLabel: string;
  stufe: number;
}

const lastY = (doc: jsPDF): number =>
  (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

export const exportResultsToPdf = async ({
  result,
  tariffType,
  year,
  grade,
  gradeLabel,
  stufe,
}: ExportContext) => {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  await registerPdfFont(doc);
  const tableFont = { font: PDF_FONT };
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;
  const tariffName = tariffType === "TVL" ? "TV-L" : "TV-Ärzte";
  const entry = getTariffEntry(tariffType, year, grade);
  const src = result.sources;

  doc.setFontSize(18);
  doc.setFont(PDF_FONT, "bold");
  doc.text("Personalkosten-Berechnung", marginX, 50);
  doc.setFontSize(11);
  doc.setFont(PDF_FONT, "normal");
  doc.setTextColor(90);
  doc.text(
    `${tariffName} ${year} · ${gradeLabel} · Stufe ${stufe} · ${result.ftePercentage} % VZÄ`,
    marginX,
    68,
  );
  doc.text(
    `Erstellt am ${new Date().toLocaleDateString("de-DE")} · Datenstand Tarife: ${deDate(src.configLastUpdated)} · Tarif gültig ${deDate(src.effectiveFrom)} bis ${deDate(src.effectiveTo)}`,
    marginX,
    84,
  );
  doc.setTextColor(0);

  const modeLabel =
    result.costMode === "full" ? "Vollständige Personalzusatzkosten" : "Gesetzliche Sozialversicherung";
  const shareLabel = result.costMode === "full" ? "Personalzusatzkosten gesamt" : "Arbeitgeberanteil";

  autoTable(doc, {
    startY: 114,
    head: [["Eingabewert", "Wert"]],
    body: [
      ["Tarif", `${tariffName} ${year}`],
      ["Entgeltgruppe", gradeLabel],
      ["Stufe", String(stufe)],
      ["Vollzeitäquivalent (VZÄ)", `${result.ftePercentage} %`],
      ["Berechnungsmodus", modeLabel],
      ["Tabellenentgelt (Monat, Vollzeit)", formatCurrency(result.baseMonthlyGross)],
      ...(result.jahressonderzahlungRate !== undefined
        ? [["JSZ-Prozentsatz (§ 20 TV-L)", formatPercentage(result.jahressonderzahlungRate)]]
        : []),
      [`${shareLabel} (effektiver Satz)`, formatPercentage(result.employerShareRate * 100)],
    ],
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 10, ...tableFont },
  });

  let step = 1;
  const steps: string[][] = [
    [`${step++}.`, "Tabellenentgelt (Monat, Vollzeit)", formatCurrency(result.baseMonthlyGross)],
    [
      `${step++}.`,
      `VZÄ-Faktor × ${(result.ftePercentage / 100).toFixed(2).replace(".", ",")} = Monatsentgelt`,
      formatCurrency(result.monthlyGross),
    ],
    [`${step++}.`, "Jahresbrutto (× 12 Monate)", formatCurrency(result.yearlyGross)],
  ];
  if (result.jahressonderzahlung > 0 && result.jahressonderzahlungRate !== undefined) {
    steps.push([
      `${step++}.`,
      `Jahressonderzahlung (${formatPercentage(result.jahressonderzahlungRate)} × Monatsentgelt)`,
      `+ ${formatCurrency(result.jahressonderzahlung)}`,
    ]);
  } else if (tariffType === "AERZTE") {
    steps.push([`${step++}.`, JSZ_AERZTE_LABEL, formatCurrency(0)]);
  }
  steps.push([
    `${step++}.`,
    grossSumLabel(result),
    formatCurrency(result.totalGrossWithBonus),
  ]);
  if (result.employerShareBreakdown) {
    result.employerShareBreakdown.forEach((line) => {
      steps.push([
        `${step++}.`,
        `${line.label} (${formatContributionBasis(line, tariffType === "TVL")})`,
        `+ ${formatCurrency(line.yearlyAmount)}`,
      ]);
    });
    steps.push([
      `${step++}.`,
      `${shareLabel} (effektiv ${formatPercentage(result.employerShareRate * 100)})`,
      `+ ${formatCurrency(result.employerShare)}`,
    ]);
  } else {
    steps.push([
      `${step++}.`,
      `Arbeitgeberanteil (${formatPercentage(result.employerShareRate * 100)} × Bruttosumme)`,
      `+ ${formatCurrency(result.employerShare)}`,
    ]);
  }
  steps.push([`${step++}.`, vwlStepLabel(result.ftePercentage), `+ ${formatCurrency(result.vwl)}`]);
  steps.push(["=", "Gesamte Personalkosten (jährlich)", formatCurrency(result.totalPersonnelCost)]);

  autoTable(doc, {
    startY: lastY(doc) + 20,
    head: [["#", "Rechenschritt", "Betrag"]],
    body: steps,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235] },
    columnStyles: { 0: { cellWidth: 30 }, 2: { halign: "right" } },
    styles: { fontSize: 10, ...tableFont },
    didParseCell: (data) => {
      if (data.row.index === steps.length - 1 && data.section === "body") {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [219, 234, 254];
      }
    },
  });

  if (entry) {
    autoTable(doc, {
      startY: lastY(doc) + 20,
      head: [[`Tabellenwerte ${gradeLabel} – ${tariffName} ${year} (Monatsentgelt in EUR)`, ""]],
      body: [
        ["Stufe 1", entry.stufe1 ? formatCurrency(entry.stufe1) : "-"],
        ["Stufe 2", entry.stufe2 ? formatCurrency(entry.stufe2) : "-"],
        ["Stufe 3", entry.stufe3 ? formatCurrency(entry.stufe3) : "-"],
        ["Stufe 4", entry.stufe4 ? formatCurrency(entry.stufe4) : "-"],
        ["Stufe 5", entry.stufe5 ? formatCurrency(entry.stufe5) : "-"],
        ["Stufe 6", entry.stufe6 ? formatCurrency(entry.stufe6) : "-"],
      ],
      theme: "striped",
      headStyles: { fillColor: [37, 99, 235] },
      columnStyles: { 1: { halign: "right" } },
      styles: { fontSize: 10, ...tableFont },
      didParseCell: (data) => {
        if (data.section === "body" && data.row.index === stufe - 1) {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor = [219, 234, 254];
        }
      },
    });
  }

  if (tariffType === "TVL") {
    autoTable(doc, {
      startY: lastY(doc) + 20,
      head: [["Entgeltgruppe", "JSZ-Prozentsatz (Tabelle 2021, § 20 TV-L eingefroren)"]],
      body: [
        ["E 1 – E 4", "87,43 %"],
        ["E 5 – E 8", "88,14 %"],
        ["E 9a – E 11", "74,35 %"],
        ["E 12 – E 13", "46,47 %"],
        ["E 14 – E 15", "32,53 %"],
      ],
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 10, ...tableFont },
    });
  }

  const sourcesY = lastY(doc) + 24;
  doc.setFontSize(11);
  doc.setFont(PDF_FONT, "bold");
  doc.text("Quellen", marginX, sourcesY);
  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(9);
  const sc = getSocialContributionConfig(year);
  const sources = [
    `Config-Version: v${src.configVersion} (Stand ${src.configLastUpdated}). Tarif-Version: ${src.tariffVersion} (${src.effectiveFrom} bis ${src.effectiveTo}).`,
    `Berechnungsmodus: ${modeLabel}.`,
    ...(result.costMode === "full"
      ? [
          `Zusatzkosten-Sätze: VBL ${pct(result.additionalRates.vbl)} (ungedeckelt), Berufsgenossenschaft ${pct(result.additionalRates.bg)} (ungedeckelt), Umlage U2 ${pct(result.additionalRates.u2)} (BBG RV), Insolvenzgeldumlage ${pct(result.additionalRates.insolvenzgeld)} (BBG RV)${result.additionalRates.includeU1 ? `, Umlage U1 ${pct(result.additionalRates.u1)} (BBG RV)` : ""}.`,
          "VBL- und BG-Sätze sind arbeitgeber- bzw. gefahrklassenabhängig und frei anpassbar.",
        ]
      : []),
    `Tarifentgelte: ${src.tariffTable.url} – ${src.tariffTable.note}`,
    ...(src.jsz ? [`Jahressonderzahlung: ${src.jsz.url} – ${src.jsz.note}`] : []),
    `Verwendete Arbeitgeber-Beitragssätze ${year}: RV ${pct(sc.employerRates.rv)}, ALV ${pct(sc.employerRates.alv)}, KV ${pct(sc.employerRates.kv)}, PV ${pct(sc.employerRates.pv)}.`,
    `Beitragsbemessungsgrenzen ${year} (Jahr): RV/ALV ${eur(sc.bbgRvAlvYearly)}, KV/PV ${eur(sc.bbgKvPvYearly)}. Bemessungsgrundlage: ${tariffType === "TVL" ? "Jahresbrutto inkl. JSZ" : "Jahresbrutto"}.`,
    ...(tariffType === "AERZTE" ? [VERSORGUNGSWERK_NOTE] : []),
    `Lohnnebenkosten (Hintergrund): ${src.employerShare.url}`,
    "Hinweis: Berechnung zur Orientierung, ohne Gewähr. Individuelle Beiträge (z. B. VBL, KV-Zusatzbeitrag) können abweichen.",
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

  const filename = `Personalkosten_${tariffName}_${year}_${grade}_S${stufe}_${result.ftePercentage}pct.pdf`;
  doc.save(filename);
};