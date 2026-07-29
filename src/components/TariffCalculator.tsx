import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getTariffData, TariffType, getAvailableYears, getCurrentYear } from "@/data/tariffData";
import { calculatePersonnelCosts, CalculationResult } from "@/utils/calculations";
import { ResultsDisplay } from "./ResultsDisplay";
import { Calculator, Users, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export const TariffCalculator = () => {
  const { toast } = useToast();
  const [selectedYear, setSelectedYear] = useState<number>(getCurrentYear());
  const [tariffType, setTariffType] = useState<TariffType>("TVL");
  const [selectedGrade, setSelectedGrade] = useState<string>("");
  const [selectedStufe, setSelectedStufe] = useState<number>(1);
  const [ftePercentage, setFtePercentage] = useState<number>(100);
  const [result, setResult] = useState<CalculationResult | null>(null);

  const availableYears = getAvailableYears();
  const tariffData = getTariffData(tariffType, selectedYear);
  
  // Get available stufen for selected grade (filter out 0 values)
  const getAvailableStufen = (): number[] => {
    if (!selectedGrade) return [1, 2, 3, 4, 5, 6];
    
    const gradeEntry = tariffData.find(entry => entry.grade === selectedGrade);
    if (!gradeEntry) return [1, 2, 3, 4, 5, 6];
    
    const stufen: number[] = [];
    if (gradeEntry.stufe1 > 0) stufen.push(1);
    if (gradeEntry.stufe2 > 0) stufen.push(2);
    if (gradeEntry.stufe3 > 0) stufen.push(3);
    if (gradeEntry.stufe4 > 0) stufen.push(4);
    if (gradeEntry.stufe5 > 0) stufen.push(5);
    if (gradeEntry.stufe6 > 0) stufen.push(6);
    
    return stufen.length > 0 ? stufen : [1, 2, 3, 4, 5, 6];
  };

  const handleCalculate = () => {
    if (!selectedGrade) {
      toast({
        title: "Fehler",
        description: "Bitte wählen Sie eine Entgeltgruppe aus.",
        variant: "destructive",
      });
      return;
    }

    if (ftePercentage <= 0 || ftePercentage > 100) {
      toast({
        title: "Fehler",
        description: "Bitte geben Sie einen gültigen VZÄ-Wert zwischen 0 und 100 ein.",
        variant: "destructive",
      });
      return;
    }

    const calculationResult = calculatePersonnelCosts(tariffType, selectedYear, selectedGrade, selectedStufe, ftePercentage);
    
    if (calculationResult) {
      setResult(calculationResult);
      toast({
        title: "Berechnung erfolgreich",
        description: "Die Personalkosten wurden berechnet.",
      });
    } else {
      toast({
        title: "Fehler",
        description: "Berechnung fehlgeschlagen. Bitte überprüfen Sie Ihre Eingaben.",
        variant: "destructive",
      });
    }
  };

  const handleTariffTypeChange = (value: TariffType) => {
    setTariffType(value);
    setSelectedGrade("");
    setSelectedStufe(1);
    setResult(null);
  };

  const handleGradeChange = (value: string) => {
    setSelectedGrade(value);
    // Reset stufe to 1 when changing grade
    setSelectedStufe(1);
    setResult(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Card className="p-6 shadow-[var(--shadow-elevated)] border-2">
        <div className="flex items-start gap-3 sm:items-center mb-6">
          <div className="p-3 rounded-lg bg-gradient-to-br from-primary to-primary/80 shrink-0">
            <Calculator className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground break-words">Personalkostenrechner</h2>
            <p className="text-sm text-muted-foreground break-words">Berechnung nach deutschen Tarifen 2026</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="year" className="text-sm font-semibold text-foreground">
              Tarifjahr
            </Label>
            <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(Number(value))}>
              <SelectTrigger id="year" className="border-2">
                <SelectValue placeholder="Jahr auswählen" />
              </SelectTrigger>
              <SelectContent>
                {availableYears.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      {year}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tariff-type" className="text-sm font-semibold text-foreground">
              Tarifart
            </Label>
            <Select value={tariffType} onValueChange={handleTariffTypeChange}>
              <SelectTrigger id="tariff-type" className="border-2">
                <SelectValue placeholder="Tarifart auswählen" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TVL">TV-L (Öffentlicher Dienst der Länder)</SelectItem>
                <SelectItem value="AERZTE">TV-Ärzte (Universitätskliniken)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="grade" className="text-sm font-semibold text-foreground">
              Entgeltgruppe
            </Label>
            <Select value={selectedGrade} onValueChange={handleGradeChange}>
              <SelectTrigger id="grade" className="border-2">
                <SelectValue placeholder="Entgeltgruppe auswählen" />
              </SelectTrigger>
              <SelectContent>
                {tariffData.map((entry) => (
                  <SelectItem key={entry.grade} value={entry.grade}>
                    {entry.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="stufe" className="text-sm font-semibold text-foreground">
              Erfahrungsstufe
            </Label>
            <Select value={selectedStufe.toString()} onValueChange={(value) => setSelectedStufe(Number(value))}>
              <SelectTrigger id="stufe" className="border-2">
                <SelectValue placeholder="Stufe auswählen" />
              </SelectTrigger>
              <SelectContent>
                {getAvailableStufen().map((stufe) => (
                  <SelectItem key={stufe} value={stufe.toString()}>
                    Stufe {stufe}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fte" className="text-sm font-semibold text-foreground">
              Vollzeitäquivalent (VZÄ) in %
            </Label>
            <div className="flex gap-2">
              <Input
                id="fte"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={ftePercentage}
                onChange={(e) => setFtePercentage(Number(e.target.value))}
                className="border-2"
                placeholder="100"
              />
              <div className="flex items-center px-3 rounded-md bg-muted border-2 border-border">
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              100% = Vollzeit, 50% = Halbe Stelle
            </p>
          </div>
        </div>

        <Button 
          onClick={handleCalculate} 
          className="w-full mt-6 h-12 text-base font-semibold shadow-md hover:shadow-lg transition-all"
          size="lg"
        >
          <Calculator className="mr-2 h-5 w-5" />
          Personalkosten berechnen
        </Button>
      </Card>

      {result && (
        <ResultsDisplay
          result={result}
          currentYear={selectedYear}
          tariffType={tariffType}
          grade={selectedGrade}
          gradeLabel={
            tariffData.find((e) => e.grade === selectedGrade)?.label ?? selectedGrade
          }
          stufe={selectedStufe}
        />
      )}
    </div>
  );
};
