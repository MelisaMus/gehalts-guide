import { Card } from "@/components/ui/card";
import { CalculationResult, formatCurrency } from "@/utils/calculations";
import { TrendingUp, Calendar, User, Briefcase } from "lucide-react";

interface ResultsDisplayProps {
  result: CalculationResult;
}

export const ResultsDisplay = ({ result }: ResultsDisplayProps) => {
  return (
    <div className="space-y-4 animate-in fade-in-50 duration-500">
      <Card className="p-6 shadow-[var(--shadow-card)] border-2 bg-gradient-to-br from-card to-card/95">
        <div className="flex items-center gap-2 mb-4">
          <Briefcase className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-card-foreground">Kostenübersicht</h3>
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
            <div className="flex justify-between items-center p-3 rounded-lg bg-accent/10 border border-accent/20">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium text-accent-foreground">Jahressonderzahlung</span>
              </div>
              <span className="text-lg font-bold text-accent">{formatCurrency(result.jahressonderzahlung)}</span>
            </div>
          )}

          <div className="flex justify-between items-center p-3 rounded-lg bg-secondary/10 border border-secondary/20">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-secondary" />
              <span className="text-sm font-medium text-secondary-foreground">Arbeitgeberanteil (ca. 20,8%)</span>
            </div>
            <span className="text-lg font-bold text-secondary">{formatCurrency(result.employerShare)}</span>
          </div>

          <div className="pt-4 border-t-2 border-border">
            <div className="flex justify-between items-center p-4 rounded-lg bg-gradient-to-r from-success/10 to-success/5 border-2 border-success/20">
              <span className="text-base font-semibold text-success-foreground">Gesamte Personalkosten (jährlich)</span>
              <span className="text-2xl font-bold text-success">{formatCurrency(result.totalPersonnelCost)}</span>
            </div>
          </div>

          <div className="flex justify-between items-center text-sm text-muted-foreground pt-2">
            <span>Vollzeitäquivalent (VZÄ)</span>
            <span className="font-medium">{result.ftePercentage}%</span>
          </div>
        </div>
      </Card>

      <div className="text-xs text-muted-foreground bg-muted/30 p-4 rounded-lg border border-border">
        <p className="mb-2">
          <strong>Hinweis:</strong> Der Arbeitgeberanteil umfasst geschätzte Sozialversicherungsbeiträge:
        </p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>Rentenversicherung: ca. 9,3%</li>
          <li>Krankenversicherung: ca. 7,3%</li>
          <li>Arbeitslosenversicherung: ca. 1,2%</li>
          <li>Pflegeversicherung: ca. 1,7%</li>
          <li>Unfallversicherung: ca. 1,3%</li>
        </ul>
        <p className="mt-2 text-xs">
          Gesamt: ca. 20,8%. Die tatsächlichen Beiträge können je nach individueller Situation variieren.
        </p>
      </div>
    </div>
  );
};
