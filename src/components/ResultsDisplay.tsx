import { useMemo, useState } from "react";
import { dfgRangePosition, getDfgYear } from "@/data/dfgData";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CalculationResult,
  formatCurrency,
  formatPercentage,
  calculatePersonnelCosts,
  DEFAULT_ADDITIONAL_COST_RATES,
  AdditionalCostRates,
  CostMode,
  formatContributionBasis,
  JSZ_AERZTE_LABEL,
  vwlStepLabel,
  VWL_MONTHLY_FULL_TIME,
} from "@/utils/calculations";
import { CostModeSettings } from "./CostModeSettings";
import { InfoTooltip } from "./InfoTooltip";
import { glossary, contributionGlossary } from "@/lib/glossary";
import { TrendingUp, Calendar, User, Briefcase, TrendingDown, Minus, Calculator, Download, FileSpreadsheet, Info, Gift } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { PersonnelCostForecast } from "./PersonnelCostForecast";
import { exportResultsToPdf } from "@/utils/pdfExport";
import { exportResultsToXlsx } from "@/utils/xlsxExport";
import { TariffType } from "@/data/tariffData";

interface ResultsDisplayProps {
  result: CalculationResult;
  currentYear: number;
  tariffType: TariffType;
  grade: string;
  gradeLabel: string;
  stufe: number;
}

export const ResultsDisplay = ({
  result: baseResult,
  currentYear,
  tariffType,
  grade,
  gradeLabel,
  stufe,
}: ResultsDisplayProps) => {
  const [costMode, setCostMode] = useState<CostMode>("statutory");
  const [additionalRates, setAdditionalRates] = useState<AdditionalCostRates>(DEFAULT_ADDITIONAL_COST_RATES);

  const result = useMemo(
    () =>
      calculatePersonnelCosts(
        tariffType,
        currentYear,
        grade,
        stufe,
        baseResult.ftePercentage,
        costMode,
        additionalRates,
      ) ?? baseResult,
    [tariffType, currentYear, grade, stufe, baseResult, costMode, additionalRates],
  );
  const isFull = result.costMode === "full";
  const isAerzte = tariffType === "AERZTE";
  // Erster Arbeitgeber-Schritt: TV-L mit JSZ und TV-Ärzte (JSZ entfällt) haben je 5 vorangehende Schritte
  const stepOffset = result.jahressonderzahlung > 0 || isAerzte ? 6 : 5;

  const handleExport = () => {
    exportResultsToPdf({ result, tariffType, year: currentYear, grade, gradeLabel, stufe });
  };
  const handleExcelExport = () => {
    void exportResultsToXlsx({ result, tariffType, year: currentYear, grade, gradeLabel, stufe });
  };
  return (
    <div className="space-y-4 animate-in fade-in-50 duration-500">
      <Card className="p-6 shadow-[var(--shadow-card)] border-2">
        <h3 className="text-base font-semibold text-card-foreground mb-3">Berechnungsmodus</h3>
        <CostModeSettings
          mode={costMode}
          onModeChange={setCostMode}
          rates={additionalRates}
          onRatesChange={setAdditionalRates}
        />
      </Card>

      <Card className="p-6 shadow-[var(--shadow-card)] border-2 bg-gradient-to-br from-card to-card/95">
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold text-card-foreground">Kostenübersicht</h3>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={handleExport} variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" />
              PDF-Export
            </Button>
            <Button onClick={handleExcelExport} variant="outline" size="sm" className="gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              XLSX-Export
            </Button>
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Monatliches Bruttogehalt</span>
            </div>
            <span className="text-lg font-bold text-foreground">{formatCurrency(result.monthlyGross)}</span>
          </div>

          <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Jährliches Bruttogehalt (12 Monate)</span>
            </div>
            <span className="text-lg font-bold text-foreground">{formatCurrency(result.yearlyGross)}</span>
          </div>

          {result.jahressonderzahlung > 0 && (
            <div className="p-3 rounded-lg bg-accent/10 border border-accent/20 space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-accent" />
                  <span className="text-sm font-medium text-foreground">
                    Jahressonderzahlung (JSZ)
                    <InfoTooltip text={glossary.jsz} label="Jahressonderzahlung" className="ml-1" />
                    {result.jahressonderzahlungRate !== undefined && (
                      <span className="text-xs text-muted-foreground ml-1">
                        ({formatPercentage(result.jahressonderzahlungRate)} eines Monatsentgelts)
                      </span>
                    )}
                  </span>
                </div>
                <span className="text-lg font-bold text-accent">{formatCurrency(result.jahressonderzahlung)}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Gemäß § 20 TV-L seit Tarifrunde 2019 auf dem Stand 2018 eingefroren. Verwendete Prozentsätze (Tabelle 2021):
                E1–E4: 87,43 % · E5–E8: 88,14 % · E9a–E11: 74,35 % · E12–E13: 46,47 % · E14–E15: 32,53 %.{" "}
                <a
                  href="https://oeffentlicher-dienst.info/tv-l/allg/jsz.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-accent"
                >
                  Quelle: oeffentlicher-dienst.info
                </a>
              </p>
            </div>
          )}

          <div className="flex justify-between items-center p-4 rounded-lg bg-gradient-to-r from-accent/20 via-accent/15 to-accent/10 border-2 border-accent/30 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/15">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-card-foreground">{result.employerShareLabel}</span>
                <span className="text-xs text-muted-foreground">
                  effektiv {formatPercentage(result.employerShareRate * 100)} der Bruttosumme
                  {isFull ? " (inkl. VBL, BG, Umlagen)" : result.employerShareBreakdown ? " (gedeckelt)" : ""}
                </span>
              </div>
            </div>
            <span className="text-xl font-bold text-foreground">{formatCurrency(result.employerShare)}</span>
          </div>

          <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2">
              <Gift className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">
                Vermögenswirksame Leistungen (AG-Anteil)
                <InfoTooltip text={glossary.vwl} label="Vermögenswirksame Leistungen" className="ml-1" />
              </span>
            </div>
            <span className="text-lg font-bold text-foreground">{formatCurrency(result.vwl)}</span>
          </div>

          <div className="pt-4 border-t-2 border-border">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 p-5 rounded-xl bg-gradient-to-br from-primary/25 via-primary/20 to-primary/15 border-2 border-primary/40 shadow-md">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-primary/30">
                  <Briefcase className="h-6 w-6 text-primary-foreground" />
                </div>
                <div className="flex flex-col">
                  <span className="text-base font-bold text-card-foreground">Gesamte Personalkosten</span>
                  <span className="text-xs text-muted-foreground">Jährliche Gesamtkosten</span>
                </div>
              </div>
              <span className="text-3xl font-bold text-primary">{formatCurrency(result.totalPersonnelCost)}</span>
            </div>
          </div>

          <div className="flex justify-between items-center text-sm text-muted-foreground pt-2">
            <span>Vollzeitäquivalent (VZÄ)</span>
            <span className="font-medium">{result.ftePercentage}%</span>
          </div>
        </div>
      </Card>

      <Card className="p-6 shadow-[var(--shadow-card)] border-2 bg-gradient-to-br from-card to-card/95">
        <div className="flex items-center gap-2 mb-4">
          <Calculator className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-card-foreground">Rechenschritte</h3>
        </div>
        <ol className="space-y-3 text-sm">
          <li className="flex flex-col gap-1 p-3 rounded-lg bg-muted/40 border border-border">
            <div className="flex justify-between gap-2">
              <span className="font-medium text-foreground">1. Tabellenentgelt (Monat, Vollzeit)</span>
              <span className="font-mono font-semibold text-foreground">{formatCurrency(result.baseMonthlyGross)}</span>
            </div>
            <span className="text-xs text-muted-foreground">Tarifentgelt aus der gewählten Entgeltgruppe und Stufe.</span>
          </li>
          <li className="flex flex-col gap-1 p-3 rounded-lg bg-muted/40 border border-border">
            <div className="flex justify-between gap-2">
              <span className="font-medium text-foreground">2. FTE-Faktor ({result.ftePercentage}%)</span>
              <span className="font-mono font-semibold text-foreground">× {(result.ftePercentage / 100).toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-2 text-xs text-muted-foreground">
              <span>= FTE-adjustiertes Monatsentgelt</span>
              <span className="font-mono">{formatCurrency(result.monthlyGross)}</span>
            </div>
          </li>
          <li className="flex flex-col gap-1 p-3 rounded-lg bg-muted/40 border border-border">
            <div className="flex justify-between gap-2">
              <span className="font-medium text-foreground">3. Jahresbrutto (× 12 Monate)</span>
              <span className="font-mono font-semibold text-foreground">{formatCurrency(result.yearlyGross)}</span>
            </div>
            <span className="text-xs text-muted-foreground font-mono">
              {formatCurrency(result.monthlyGross)} × 12
            </span>
          </li>
          {result.jahressonderzahlung > 0 && result.jahressonderzahlungRate !== undefined && (
            <li className="flex flex-col gap-1 p-3 rounded-lg bg-accent/10 border border-accent/20">
              <div className="flex justify-between gap-2">
                <span className="font-medium text-foreground">
                  4. Jahressonderzahlung (JSZ) ({formatPercentage(result.jahressonderzahlungRate)} × Monatsentgelt)
                  <InfoTooltip text={glossary.jsz} label="Jahressonderzahlung" className="ml-1" />
                </span>
                <span className="font-mono font-semibold text-foreground">+ {formatCurrency(result.jahressonderzahlung)}</span>
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                {formatCurrency(result.monthlyGross)} × {(result.jahressonderzahlungRate / 100).toFixed(4)}
              </span>
            </li>
          )}
          {isAerzte && (
            <li className="flex flex-col gap-1 p-3 rounded-lg bg-accent/10 border border-accent/20">
              <div className="flex justify-between gap-2">
                <span className="font-medium text-foreground">4. {JSZ_AERZTE_LABEL}</span>
                <span className="font-mono font-semibold text-foreground">{formatCurrency(0)}</span>
              </div>
            </li>
          )}
          <li className="flex flex-col gap-1 p-3 rounded-lg bg-muted/40 border border-border">
            <div className="flex justify-between gap-2">
              <span className="font-medium text-foreground">
                {stepOffset - 1}. {isAerzte ? "Jahresbrutto" : "Bruttosumme (Jahr inkl. Jahressonderzahlung (JSZ))"}
                {!isAerzte && <InfoTooltip text={glossary.jsz} label="Jahressonderzahlung" className="ml-1" />}
              </span>
              <span className="font-mono font-semibold text-foreground">{formatCurrency(result.totalGrossWithBonus)}</span>
            </div>
          </li>
          {result.employerShareBreakdown ? (
            <>
              {result.employerShareBreakdown.map((line, idx) => (
                <li key={line.key} className="flex flex-col gap-1 p-3 rounded-lg bg-accent/10 border border-accent/20">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {stepOffset + idx}. {line.label} ({formatContributionBasis(line, !isAerzte)})
                      {contributionGlossary[line.key] && (
                        <InfoTooltip
                          text={glossary[contributionGlossary[line.key]!]}
                          label={line.label}
                          className="ml-1"
                        />
                      )}
                      {line.ceilingYearly !== null && (
                        <InfoTooltip text={glossary.ceiling} label="Deckelung" className="ml-1" />
                      )}
                    </span>
                    <span className="font-mono font-semibold text-foreground">+ {formatCurrency(line.yearlyAmount)}</span>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">
                    Bemessungsbasis: {formatCurrency(line.baseYearly)}/Jahr
                    {line.ceilingYearly !== null
                      ? line.capped
                        ? ` (gedeckelt, ${line.ceilingLabel} ${formatCurrency(line.ceilingYearly)})`
                        : ` (${isAerzte ? "Jahresbrutto" : "Jahr inkl. JSZ"}, ${line.ceilingLabel} ${formatCurrency(line.ceilingYearly)})`
                      : isAerzte ? " (Jahresbrutto, ohne Deckelung)" : " (Jahr inkl. JSZ, ohne Deckelung)"}{" "}
                    × {line.rate}
                  </span>
                  {line.note && <span className="text-xs text-muted-foreground italic">{line.note}</span>}
                </li>
              ))}
              <li className="flex flex-col gap-1 p-3 rounded-lg bg-accent/10 border border-accent/20">
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-foreground">
                    {stepOffset + result.employerShareBreakdown.length}. {result.employerShareLabel}
                    <span className="text-xs text-muted-foreground ml-1">
                      (effektiv {formatPercentage(result.employerShareRate * 100)})
                    </span>
                  </span>
                  <span className="font-mono font-semibold text-foreground">+ {formatCurrency(result.employerShare)}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Beitragsbemessungsgrenzen (BBG) 2026
                  <InfoTooltip text={glossary.bbg} label="Beitragsbemessungsgrenze" className="ml-1" />
                  : RV/ALV {formatCurrency(8450)} · KV/PV {formatCurrency(5812.5)} (monatlich).
                </span>
              </li>
            </>
          ) : (
          <li className="flex flex-col gap-1 p-3 rounded-lg bg-accent/10 border border-accent/20">
            <div className="flex justify-between gap-2">
              <span className="font-medium text-foreground">
                {result.jahressonderzahlung > 0 ? "6" : "5"}. Arbeitgeberanteil ({formatPercentage(result.employerShareRate * 100)})
              </span>
              <span className="font-mono font-semibold text-foreground">+ {formatCurrency(result.employerShare)}</span>
            </div>
            <span className="text-xs text-muted-foreground font-mono">
              {formatCurrency(result.totalGrossWithBonus)} × {result.employerShareRate.toFixed(3)}
            </span>
          </li>
          )}
          <li className="flex flex-col gap-1 p-3 rounded-lg bg-accent/10 border border-accent/20">
            <div className="flex justify-between gap-2">
              <span className="font-medium text-foreground">{vwlStepLabel(result.ftePercentage)}</span>
              <span className="font-mono font-semibold text-foreground">+ {formatCurrency(result.vwl)}</span>
            </div>
          </li>
          <li className="flex flex-col gap-1 p-3 rounded-lg bg-primary/15 border-2 border-primary/30">
            <div className="flex justify-between gap-2">
              <span className="font-bold text-foreground">
                = Gesamte Personalkosten (jährlich)
              </span>
              <span className="font-mono font-bold text-primary">{formatCurrency(result.totalPersonnelCost)}</span>
            </div>
          </li>
        </ol>
      </Card>

      <Card className="p-6 shadow-[var(--shadow-card)] border-2 bg-gradient-to-br from-card to-card/95">
        <Collapsible defaultOpen={false}>
          <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 text-left">
            <div className="flex items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold text-card-foreground">Datenquellen &amp; Version</h3>
            </div>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="p-2 rounded bg-muted/40 border border-border">
              <div className="text-muted-foreground">Config-Version</div>
              <div className="font-mono font-medium text-foreground">
                v{result.sources.configVersion}
                <span className="text-muted-foreground"> · {result.sources.configLastUpdated}</span>
              </div>
            </div>
            <div className="p-2 rounded bg-muted/40 border border-border">
              <div className="text-muted-foreground">Tarif-Version</div>
              <div className="font-mono font-medium text-foreground">
                {result.sources.tariffVersion}
              </div>
            </div>
            <div className="p-2 rounded bg-muted/40 border border-border">
              <div className="text-muted-foreground">Gültig</div>
              <div className="font-mono font-medium text-foreground">
                {result.sources.effectiveFrom} – {result.sources.effectiveTo}
              </div>
            </div>
          </div>
          <CollapsibleContent className="mt-3 space-y-2 text-sm">
            <div className="p-3 rounded-lg bg-muted/40 border border-border">
              <div className="font-medium text-foreground">Tarifentgelte</div>
              <a href={result.sources.tariffTable.url} target="_blank" rel="noopener noreferrer" className="text-primary underline break-all text-xs">
                {result.sources.tariffTable.url}
              </a>
              <p className="text-xs text-muted-foreground mt-1">{result.sources.tariffTable.note}</p>
            </div>
            {result.sources.jsz && (
              <div className="p-3 rounded-lg bg-muted/40 border border-border">
                <div className="font-medium text-foreground">Jahressonderzahlung</div>
                <a href={result.sources.jsz.url} target="_blank" rel="noopener noreferrer" className="text-primary underline break-all text-xs">
                  {result.sources.jsz.url}
                </a>
                <p className="text-xs text-muted-foreground mt-1">{result.sources.jsz.note}</p>
              </div>
            )}
            <div className="p-3 rounded-lg bg-muted/40 border border-border">
              <div className="font-medium text-foreground">Arbeitgeberanteil</div>
              <a href={result.sources.employerShare.url} target="_blank" rel="noopener noreferrer" className="text-primary underline break-all text-xs">
                {result.sources.employerShare.url}
              </a>
              <p className="text-xs text-muted-foreground mt-1">{result.sources.employerShare.note}</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Datenstand: abgerufen am {result.sources.retrievedAt}.
            </p>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {result.dfgRate && result.dfgYearlyRate && (
        <Card className="p-6 shadow-[var(--shadow-card)] border-2 bg-gradient-to-br from-accent/5 to-card">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-accent" />
            <h3 className="text-lg font-semibold text-card-foreground">DFG Personalmittelsatz Vergleich</h3>
          </div>
          
          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between items-start gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">{result.dfgRate.category}</p>
                  <p className="text-xs text-muted-foreground">{result.dfgRate.tariffOrientation}</p>
                  <p className="text-xs text-muted-foreground italic">{result.dfgRate.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">DFG-Satz (jährlich)</p>
                  <span className="text-lg font-bold text-foreground">{formatCurrency(result.dfgYearlyRate)}</span>
                </div>
              </div>
            </div>
            
            <div className="border-t pt-4 space-y-3">
              {result.dfgDifference !== undefined && (
                <div className="flex justify-between items-center p-3 rounded-lg bg-muted/30 gap-3">
                  <span className="text-sm font-medium">
                    {result.dfgDifference > 0 ? "Unterdeckung" : "Überdeckung"} gegenüber DFG-Pauschale (pro Jahr)
                  </span>
                  <span className="font-bold font-mono">{formatCurrency(Math.abs(result.dfgDifference))}</span>
                </div>
              )}
              {dfgRangePosition(result.dfgRate, grade, stufe) && (
                <p className="text-xs text-muted-foreground">
                  Einstufung in der DFG-Spanne ({result.dfgRate.tariffOrientation}):{" "}
                  <strong className="text-foreground">{dfgRangePosition(result.dfgRate, grade, stufe)}</strong>
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Quelle: {getDfgYear(currentYear)?.source}
                {getDfgYear(currentYear)?.published === false && " – Satz für dieses Jahr noch nicht veröffentlicht"}
              </p>
            </div>

            <div className="text-xs text-muted-foreground bg-info/10 p-3 rounded border border-info/20">
              Die DFG-Pauschalen beruhen auf Bruttoarbeitgeberkosten bei Vollzeit (inkl. Sozialversicherung,
              Zusatzversorgung, vermögenswirksame Leistungen und – bei TV-L – Jahressonderzahlung). Sie sind laut DFG nicht
              zur Bestimmung der persönlichen Vergütung geeignet und ersetzen nicht die tarifliche Prüfung durch den
              Arbeitgeber.
            </div>
          </div>
        </Card>
      )}

      <PersonnelCostForecast result={result} currentYear={currentYear} tariffType={tariffType} grade={grade} stufe={stufe} />

      <div className="text-xs text-muted-foreground bg-muted/30 p-4 rounded-lg border border-border">
        <p className="mb-2">
          <strong>Hinweis:</strong> {result.employerShareLabel} für {gradeLabel} Stufe {stufe} ({result.ftePercentage}% VZÄ):{" "}
          <strong className="text-foreground">{formatPercentage(result.employerShareRate * 100)}</strong> der Bruttosumme
          {" "}({formatCurrency(result.employerShare)} pro Jahr) – Modus{" "}
          {isFull ? "„Vollständige Personalzusatzkosten“" : "„Gesetzliche Sozialversicherung“"}.
        </p>
        {result.employerShareBreakdown && (
          <ul className="list-disc list-inside space-y-1 ml-2">
            {result.employerShareBreakdown.map((line) => (
              <li key={line.key}>
                {line.label}: {(line.rate * 100).toFixed(2).replace(".", ",")} %
                {line.ceilingYearly === null
                  ? " (ungedeckelt)"
                  : line.capped
                    ? ` (gedeckelt auf ${line.ceilingLabel} ${formatCurrency(line.ceilingYearly)}/Jahr)`
                    : ""}{" "}
                = {formatCurrency(line.yearlyAmount)}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2">
          <strong className="text-foreground">Vermögenswirksame Leistungen (AG-Anteil):</strong>{" "}
          {formatCurrency(VWL_MONTHLY_FULL_TIME)} pro Monat × {(result.ftePercentage / 100).toFixed(2).replace(".", ",")} VZÄ × 12 ={" "}
          <strong className="text-foreground">{formatCurrency(result.vwl)}</strong> pro Jahr.
        </p>
        <p className="mt-2">
          {isFull
            ? "VBL-Umlage und Berufsgenossenschaft sind arbeitgeberspezifisch und in den erweiterten Einstellungen anpassbar."
            : "Dieser Modus enthält ausschließlich die gesetzliche Sozialversicherung – ohne VBL, Berufsgenossenschaft und Umlagen."}
        </p>
      </div>
    </div>
  );
};
