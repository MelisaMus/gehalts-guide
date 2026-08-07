import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getAvailableYears,
  getCurrentYear,
  getTariffData,
  TariffType,
} from "@/data/tariffData";
import {
  calculatePersonnelCosts,
  DEFAULT_ADDITIONAL_COST_RATES,
  type AdditionalCostRates,
  type CostMode,
} from "@/utils/calculations";
import { CostModeSettings } from "./CostModeSettings";
import {
  exportScenarioToCsv,
  exportScenarioToPdf,
  type ScenarioPersonExport,
} from "@/utils/scenarioExport";
import { Plus, Trash2, Users, FileDown, FileSpreadsheet } from "lucide-react";

interface ScenarioPerson {
  id: string;
  label: string;
  tariffType: TariffType;
  year: number;
  grade: string;
  stufe: number;
  fte: number;
  count: number;
}

const formatEUR = (n: number) =>
  new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);

const availableStufen = (
  tariffType: TariffType,
  year: number,
  grade: string
): number[] => {
  const entry = getTariffData(tariffType, year).find((e) => e.grade === grade);
  if (!entry) return [1, 2, 3, 4, 5, 6];
  const s: number[] = [];
  ([1, 2, 3, 4, 5, 6] as const).forEach((i) => {
    const v = entry[`stufe${i}` as const] as number;
    if (v > 0) s.push(i);
  });
  return s.length ? s : [1];
};

const makePerson = (): ScenarioPerson => {
  const year = getCurrentYear();
  const grade = getTariffData("TVL", year)[0]?.grade ?? "E13";
  return {
    id: crypto.randomUUID(),
    label: "Neue Person",
    tariffType: "TVL",
    year,
    grade,
    stufe: 1,
    fte: 100,
    count: 1,
  };
};

export const ScenarioView = () => {
  const [people, setPeople] = useState<ScenarioPerson[]>([makePerson()]);
  const [costMode, setCostMode] = useState<CostMode>("statutory");
  const [additionalRates, setAdditionalRates] = useState<AdditionalCostRates>(
    DEFAULT_ADDITIONAL_COST_RATES
  );
  const years = getAvailableYears();

  const update = (id: string, patch: Partial<ScenarioPerson>) => {
    setPeople((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = { ...p, ...patch };
        // Reset grade/stufe when tariff or year changes
        if (patch.tariffType || patch.year) {
          const list = getTariffData(next.tariffType, next.year);
          if (!list.find((e) => e.grade === next.grade)) {
            next.grade = list[0]?.grade ?? next.grade;
          }
        }
        // Ensure stufe is valid for grade
        const stufen = availableStufen(next.tariffType, next.year, next.grade);
        if (!stufen.includes(next.stufe)) next.stufe = stufen[0];
        return next;
      })
    );
  };

  const remove = (id: string) =>
    setPeople((prev) => prev.filter((p) => p.id !== id));

  const rows = useMemo(
    () =>
      people.map((p) => {
        const r = calculatePersonnelCosts(
          p.tariffType,
          p.year,
          p.grade,
          p.stufe,
          p.fte,
          costMode,
          additionalRates
        );
        return {
          person: p,
          result: r,
          totalForCount: r ? r.totalPersonnelCost * p.count : 0,
          grossForCount: r ? r.totalGrossWithBonus * p.count : 0,
          employerForCount: r ? r.employerShare * p.count : 0,
        };
      }),
    [people, costMode, additionalRates]
  );

  const totals = rows.reduce(
    (acc, r) => ({
      persons: acc.persons + r.person.count,
      gross: acc.gross + r.grossForCount,
      employer: acc.employer + r.employerForCount,
      total: acc.total + r.totalForCount,
    }),
    { persons: 0, gross: 0, employer: 0, total: 0 }
  );

  const buildExport = (): ScenarioPersonExport[] =>
    rows.map(({ person, result }) => {
      const entry = getTariffData(person.tariffType, person.year).find(
        (e) => e.grade === person.grade,
      );
      return {
        label: person.label,
        tariffType: person.tariffType,
        year: person.year,
        grade: person.grade,
        gradeLabel: entry?.label ?? person.grade,
        stufe: person.stufe,
        fte: person.fte,
        count: person.count,
        result,
      };
    });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Card className="p-6 shadow-[var(--shadow-elevated)] border-2">
        <div className="flex items-start gap-3 sm:items-center mb-6">
          <div className="p-3 rounded-lg bg-gradient-to-br from-primary to-primary/80 shrink-0">
            <Users className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground break-words">
              Szenario: mehrere Mitarbeitende
            </h2>
            <p className="text-sm text-muted-foreground break-words">
              Personen hinzufügen, konfigurieren und Gesamtkosten aggregieren.
            </p>
          </div>
          <Button
            onClick={() => setPeople((p) => [...p, makePerson()])}
            size="sm"
            className="shrink-0"
          >
            <Plus className="h-4 w-4 mr-1" /> Person
          </Button>
        </div>

        <div className="space-y-4">
          {people.map((p) => {
            const tariffData = getTariffData(p.tariffType, p.year);
            const stufen = availableStufen(p.tariffType, p.year, p.grade);
            return (
              <div
                key={p.id}
                className="rounded-lg border-2 border-border p-4 space-y-3 bg-card"
              >
                <div className="flex items-center gap-2">
                  <Input
                    value={p.label}
                    onChange={(e) => update(p.id, { label: e.target.value })}
                    className="font-semibold border-2"
                    placeholder="Bezeichnung (z. B. Doktorandin Projekt A)"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(p.id)}
                    disabled={people.length === 1}
                    aria-label="Person entfernen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
                  <div className="space-y-1">
                    <Label className="text-xs">Tarif</Label>
                    <Select
                      value={p.tariffType}
                      onValueChange={(v) =>
                        update(p.id, { tariffType: v as TariffType })
                      }
                    >
                      <SelectTrigger className="border-2 h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TVL">TV-L</SelectItem>
                        <SelectItem value="AERZTE">TV-Ärzte</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Jahr</Label>
                    <Select
                      value={p.year.toString()}
                      onValueChange={(v) => update(p.id, { year: Number(v) })}
                    >
                      <SelectTrigger className="border-2 h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {years.map((y) => (
                          <SelectItem key={y} value={y.toString()}>
                            {y}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Entgeltgruppe</Label>
                    <Select
                      value={p.grade}
                      onValueChange={(v) => update(p.id, { grade: v })}
                    >
                      <SelectTrigger className="border-2 h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {tariffData.map((e) => (
                          <SelectItem key={e.grade} value={e.grade}>
                            {e.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Stufe</Label>
                    <Select
                      value={p.stufe.toString()}
                      onValueChange={(v) => update(p.id, { stufe: Number(v) })}
                    >
                      <SelectTrigger className="border-2 h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {stufen.map((s) => (
                          <SelectItem key={s} value={s.toString()}>
                            Stufe {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">VZÄ %</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step={0.1}
                      value={p.fte}
                      onChange={(e) =>
                        update(p.id, { fte: Number(e.target.value) })
                      }
                      className="border-2 h-9"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Anzahl</Label>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      value={p.count}
                      onChange={(e) =>
                        update(p.id, {
                          count: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="border-2 h-9"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-6 shadow-[var(--shadow-elevated)] border-2">
        <h3 className="text-lg font-bold text-foreground mb-4">Berechnungsmodus</h3>
        <CostModeSettings
          mode={costMode}
          onModeChange={setCostMode}
          rates={additionalRates}
          onRatesChange={setAdditionalRates}
        />
      </Card>

      <Card className="p-6 shadow-[var(--shadow-elevated)] border-2">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-bold text-foreground">Übersicht & Summe</h3>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportScenarioToCsv(buildExport())}
            >
              <FileSpreadsheet className="h-4 w-4 mr-1" /> CSV-Export
            </Button>
            <Button
              size="sm"
              onClick={() => exportScenarioToPdf(buildExport())}
            >
              <FileDown className="h-4 w-4 mr-1" /> PDF-Export
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bezeichnung</TableHead>
                <TableHead>Tarif / Gruppe</TableHead>
                <TableHead className="text-right">VZÄ</TableHead>
                <TableHead className="text-right">Anzahl</TableHead>
                <TableHead className="text-right">Brutto (Jahr)</TableHead>
                <TableHead className="text-right">
                  {costMode === "full" ? "Personalzusatzkosten" : "AG-Anteil"}
                </TableHead>
                <TableHead className="text-right">Gesamt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ person, result, grossForCount, employerForCount, totalForCount }) => (
                <TableRow key={person.id}>
                  <TableCell className="font-medium">{person.label}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {person.tariffType === "TVL" ? "TV-L" : "TV-Ärzte"} · {person.grade} · Stufe {person.stufe} · {person.year}
                  </TableCell>
                  <TableCell className="text-right">{person.fte}%</TableCell>
                  <TableCell className="text-right">{person.count}</TableCell>
                  <TableCell className="text-right">
                    {result ? formatEUR(grossForCount) : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {result ? formatEUR(employerForCount) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {result ? formatEUR(totalForCount) : "—"}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/50 font-bold">
                <TableCell colSpan={3}>Summe ({totals.persons} Personen)</TableCell>
                <TableCell className="text-right">{totals.persons}</TableCell>
                <TableCell className="text-right">{formatEUR(totals.gross)}</TableCell>
                <TableCell className="text-right">{formatEUR(totals.employer)}</TableCell>
                <TableCell className="text-right text-primary">
                  {formatEUR(totals.total)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <div className="grid gap-4 md:grid-cols-3 mt-6">
          <div className="p-4 rounded-lg border-2 border-border bg-card">
            <p className="text-xs text-muted-foreground">Bruttosumme p.a.</p>
            <p className="text-xl font-bold text-foreground">{formatEUR(totals.gross)}</p>
          </div>
          <div className="p-4 rounded-lg border-2 border-border bg-card">
            <p className="text-xs text-muted-foreground">
              {costMode === "full" ? "Personalzusatzkosten p.a." : "Arbeitgeberanteil p.a."}
            </p>
            <p className="text-xl font-bold text-foreground">{formatEUR(totals.employer)}</p>
          </div>
          <div className="p-4 rounded-lg border-2 border-primary bg-primary/5">
            <p className="text-xs text-muted-foreground">Gesamtkosten p.a.</p>
            <p className="text-2xl font-bold text-primary">{formatEUR(totals.total)}</p>
          </div>
        </div>
      </Card>
    </div>
  );
};