import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalculationResult, formatCurrency } from "@/utils/calculations";
import { calculateProjectForecast, DEFAULT_FORECAST_INCREASE, ForecastRow, monthIndex, VWL_MONTHLY_FULL_TIME } from "@/utils/forecast";
import type { TariffType } from "@/data/tariffData";
import { TrendingUp, Wallet } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface PersonnelCostForecastProps {
  result: CalculationResult;
  currentYear: number;
  tariffType: TariffType;
  grade: string;
  stufe: number;
}

const toMonthValue = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
const parseMonth = (v: string) => {
  const [y, m] = v.split("-").map(Number);
  return y && m ? monthIndex(y, m) : null;
};
const DURATIONS = [12, 24, 36, 48, 60];

export const PersonnelCostForecast = ({ result, currentYear, tariffType, grade, stufe }: PersonnelCostForecastProps) => {
  const [start, setStart] = useState(toMonthValue(currentYear, 1));
  const [duration, setDuration] = useState(36);
  const [stufeSince, setStufeSince] = useState(toMonthValue(currentYear, 1));
  const [progression, setProgression] = useState(true);
  const [increasePct, setIncreasePct] = useState(DEFAULT_FORECAST_INCREASE * 100);

  const forecast = useMemo(() => {
    const ps = parseMonth(start);
    const ss = parseMonth(stufeSince);
    if (ps === null || ss === null || duration < 1) return null;
    return calculateProjectForecast({
      tariffType,
      grade,
      stufe,
      stufeSince: ss,
      ftePercentage: result.ftePercentage,
      projectStart: ps,
      durationMonths: Math.min(duration, 120),
      annualIncrease: (Number(increasePct) || 0) / 100,
      stageProgression: progression,
      costMode: result.costMode,
      additionalRates: result.additionalRates,
    });
  }, [start, stufeSince, duration, progression, increasePct, tariffType, grade, stufe, result]);

  const hasDfg = forecast?.total.dfg !== null && forecast?.total.dfg !== undefined;

  const renderTable = (rows: ForecastRow[]) => (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Zeitraum</TableHead>
            <TableHead className="text-right">Brutto</TableHead>
            <TableHead className="text-right">Zusatzkosten</TableHead>
            <TableHead className="text-right">VL (AG)</TableHead>
            <TableHead className="text-right">Gesamt</TableHead>
            <TableHead>Stufe</TableHead>
            <TableHead>Tabelle</TableHead>
            {hasDfg && <TableHead className="text-right">DFG-Pauschale</TableHead>}
            {hasDfg && <TableHead className="text-right">Gegenüber DFG-Pauschale</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.label}>
              <TableCell className="whitespace-nowrap">
                {r.label}
                {r.months < 12 && <span className="text-xs text-muted-foreground ml-1">({r.months} Mon.)</span>}
              </TableCell>
              <TableCell className="text-right font-mono whitespace-nowrap">{formatCurrency(r.gross)}</TableCell>
              <TableCell className="text-right font-mono whitespace-nowrap">{formatCurrency(r.employerCosts)}</TableCell>
              <TableCell className="text-right font-mono whitespace-nowrap">{formatCurrency(r.vwl)}</TableCell>
              <TableCell className="text-right font-mono font-semibold whitespace-nowrap">{formatCurrency(r.total)}</TableCell>
              <TableCell className="whitespace-nowrap">{r.stufen.join(" → ")}</TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  <Badge variant={r.hasForecastTable ? "destructive" : "secondary"}>
                    {r.hasForecastTable ? "Prognose" : "bekannt"}
                  </Badge>
                  {r.hasForecastBbg && <Badge variant="outline">BBG Prognose</Badge>}
                </div>
              </TableCell>
              {hasDfg && <DfgRateCell row={r} />}
              {hasDfg && <DfgCell value={r.dfgDifference} />}
            </TableRow>
          ))}
        </TableBody>
        {forecast && (
          <TableFooter>
            <TableRow>
              <TableCell className="font-semibold">Gesamte Laufzeit ({forecast.total.months} Mon.)</TableCell>
              <TableCell className="text-right font-mono">{formatCurrency(forecast.total.gross)}</TableCell>
              <TableCell className="text-right font-mono">{formatCurrency(forecast.total.employerCosts)}</TableCell>
              <TableCell className="text-right font-mono">{formatCurrency(forecast.total.vwl)}</TableCell>
              <TableCell className="text-right font-mono font-bold">{formatCurrency(forecast.total.total)}</TableCell>
              <TableCell>{forecast.total.stufen.join(" → ")}</TableCell>
              <TableCell />
              {hasDfg && <DfgRateCell row={forecast.total} />}
              {hasDfg && <DfgCell value={forecast.total.dfgDifference} />}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </div>
  );

  return (
    <Card className="p-6 sm:p-8 shadow-lg border bg-gradient-to-br from-primary/5 via-card to-card">
      <div className="flex items-center gap-3 mb-6 pb-6 border-b">
        <div className="p-2 rounded-lg bg-primary/10">
          <TrendingUp className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-card-foreground">Personalkosten-Prognose</h3>
          <p className="text-sm text-muted-foreground">Mehrjahresplanung über die Projektlaufzeit</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
        <div className="space-y-1.5">
          <Label htmlFor="fc-start">Projektbeginn (Monat/Jahr)</Label>
          <Input id="fc-start" type="month" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fc-duration">Laufzeit in Monaten</Label>
          <Input
            id="fc-duration"
            type="number"
            min={1}
            max={120}
            list="fc-durations"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          />
          <datalist id="fc-durations">
            {DURATIONS.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fc-since">Stufe {stufe} seit (Monat/Jahr)</Label>
          <Input id="fc-since" type="month" value={stufeSince} onChange={(e) => setStufeSince(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fc-increase">Jährliche Steigerung nach letzter bekannter Tabelle (%)</Label>
          <Input
            id="fc-increase"
            type="number"
            step={0.1}
            min={0}
            value={increasePct}
            onChange={(e) => setIncreasePct(Number(e.target.value))}
          />
        </div>
        <div className="flex items-center gap-3 pt-6">
          <Switch id="fc-progression" checked={progression} onCheckedChange={setProgression} />
          <Label htmlFor="fc-progression">Stufenaufstieg berücksichtigen</Label>
        </div>
      </div>

      {!forecast ? (
        <p className="text-sm text-muted-foreground">Bitte Projektbeginn, Laufzeit und „Stufe seit“ angeben.</p>
      ) : (
        <div className="space-y-6">
          <div className="p-5 rounded-xl bg-gradient-to-br from-primary/20 via-primary/15 to-primary/10 border-2 border-primary/30">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <Wallet className="h-5 w-5 text-primary" />
                <span className="text-sm font-semibold text-card-foreground">
                  Gesamtkosten über {forecast.total.months} Monate
                </span>
              </div>
              <span className="text-3xl font-bold text-primary">{formatCurrency(forecast.total.total)}</span>
            </div>
            {hasDfg && forecast.total.dfgDifference !== null && (
              <p className="text-sm mt-2 text-card-foreground">
                {forecast.total.dfgDifference < 0 ? "Unterdeckung" : "Überdeckung"} gegenüber DFG-Pauschale über die
                Laufzeit: <strong>{formatCurrency(Math.abs(forecast.total.dfgDifference))}</strong>
              </p>
            )}
            {hasDfg && forecast.total.dfgPositions.length > 0 && (
              <p className="text-xs mt-1 text-muted-foreground">
                Einstufung in der DFG-Spanne: {forecast.total.dfgPositions.join(" → ")}
                {!forecast.total.dfgPublished && " · DFG-Satz für spätere Jahre noch nicht veröffentlicht (letzter bekannter Satz verwendet)"}
              </p>
            )}
          </div>

          <Tabs defaultValue="calendar">
            <TabsList>
              <TabsTrigger value="calendar">Nach Kalenderjahren</TabsTrigger>
              <TabsTrigger value="project">Nach Projektjahren</TabsTrigger>
            </TabsList>
            <TabsContent value="calendar">{renderTable(forecast.calendarYears)}</TabsContent>
            <TabsContent value="project">{renderTable(forecast.projectYears)}</TabsContent>
          </Tabs>

          <div className="p-4 rounded-lg bg-muted/20 border">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={forecast.calendarYears.map((r) => ({ label: r.label, Brutto: r.gross, Zusatzkosten: r.employerCosts }))}
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="label" tick={{ fill: "hsl(var(--muted-foreground))" }} className="text-xs" />
                <YAxis
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                  className="text-xs"
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k €`}
                />
                <Tooltip
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                />
                <Legend />
                <Bar dataKey="Brutto" stackId="a" fill="hsl(var(--primary))" />
                <Bar dataKey="Zusatzkosten" stackId="a" fill="hsl(var(--accent))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="text-xs text-muted-foreground bg-muted/30 p-4 rounded-lg border space-y-1 mt-6">
        <p>
          <strong className="text-foreground">Berechnung:</strong> monatsgenau mit den amtlichen Entgelttabellen und ihren
          Gültigkeitszeiträumen. Erst nach der letzten bekannten Tabelle wird jährlich um {increasePct} % gesteigert
          („Prognose“).
        </p>
        <p>
          Beitragsbemessungsgrenzen je Kalenderjahr (2026/2027 amtlich, spätere Jahre fortgeschrieben), gedeckelt auf das
          Jahresbrutto des Kalenderjahres, bei Teiljahren anteilig. Modus:{" "}
          <strong className="text-foreground">
            {result.costMode === "full" ? "Vollständige Personalzusatzkosten" : "Gesetzliche Sozialversicherung"}
          </strong>
          .
        </p>
        {tariffType === "TVL" && (
          <p>Jahressonderzahlung (§ 20 TV-L) wird im November gezahlt, sofern das Projekt dann läuft.</p>
        )}
        {hasDfg && (
          <>
            <p>
              DFG-Vergleich je Kalenderjahr mit dem DFG-Satz dieses Jahres (Quelle: {forecast?.total.dfgSources.join("; ")}).
              Vermögenswirksame Leistungen (AG-Anteil): {formatCurrency(VWL_MONTHLY_FULL_TIME)} je Monat bei Vollzeit,
              anteilig nach VZÄ.
            </p>
            <p className="p-3 rounded border bg-info/10 border-info/20 text-foreground">
              Die DFG-Pauschalen beruhen auf Bruttoarbeitgeberkosten bei Vollzeit (inkl. Sozialversicherung,
              Zusatzversorgung, vermögenswirksame Leistungen und – bei TV-L – Jahressonderzahlung). Sie sind laut DFG nicht
              zur Bestimmung der persönlichen Vergütung geeignet und ersetzen nicht die tarifliche Prüfung durch den
              Arbeitgeber.
            </p>
          </>
        )}
      </div>
    </Card>
  );
};

const DfgRateCell = ({ row }: { row: ForecastRow }) => (
  <TableCell className="text-right whitespace-nowrap">
    <div className="font-mono">{row.dfg === null ? "–" : formatCurrency(row.dfg)}</div>
    {row.dfgPositions.length > 0 && (
      <div className="text-xs text-muted-foreground">{row.dfgPositions.join(" → ")}</div>
    )}
    {!row.dfgPublished && (
      <Badge variant="outline" className="mt-1">
        noch nicht veröffentlicht
      </Badge>
    )}
  </TableCell>
);

const DfgCell = ({ value }: { value: number | null }) => (
  <TableCell className="text-right whitespace-nowrap">
    {value === null ? (
      "–"
    ) : (
      <>
        <div className="font-mono font-semibold">{formatCurrency(Math.abs(value))}</div>
        <div className="text-xs text-muted-foreground">{value < 0 ? "Unterdeckung" : "Überdeckung"}</div>
      </>
    )}
  </TableCell>
);
