import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CalculationResult, formatCurrency, calculatePersonnelCostForecast, ForecastYearData } from "@/utils/calculations";
import { TrendingUp, Calendar, Wallet } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface PersonnelCostForecastProps {
  result: CalculationResult;
  currentYear: number;
}

export const PersonnelCostForecast = ({ result, currentYear }: PersonnelCostForecastProps) => {
  const [selectedYears, setSelectedYears] = useState<2 | 3 | 4>(3);
  const forecastData = calculatePersonnelCostForecast(result, currentYear, selectedYears);
  
  // Calculate total cumulative costs for the selected period (including current year)
  const totalCumulativeCost = result.totalPersonnelCost + forecastData.reduce((sum, data) => sum + data.totalPersonnelCost, 0);
  
  // Prepare chart data including current year
  const chartData = [
    {
      year: currentYear.toString(),
      cost: result.totalPersonnelCost,
      label: `${currentYear} (Aktuell)`,
    },
    ...forecastData.map((data) => ({
      year: data.year.toString(),
      cost: data.totalPersonnelCost,
      label: data.year.toString(),
    })),
  ];

  return (
    <Card className="p-8 shadow-lg border bg-gradient-to-br from-primary/5 via-card to-card">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-6 border-b">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <TrendingUp className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-card-foreground">Personalkosten-Prognose</h3>
            <p className="text-sm text-muted-foreground">Mehrjahresplanung</p>
          </div>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-muted/50 border">
          <Button
            size="sm"
            variant={selectedYears === 2 ? "default" : "ghost"}
            onClick={() => setSelectedYears(2)}
            className="min-w-[70px]"
          >
            2 Jahre
          </Button>
          <Button
            size="sm"
            variant={selectedYears === 3 ? "default" : "ghost"}
            onClick={() => setSelectedYears(3)}
            className="min-w-[70px]"
          >
            3 Jahre
          </Button>
          <Button
            size="sm"
            variant={selectedYears === 4 ? "default" : "ghost"}
            onClick={() => setSelectedYears(4)}
            className="min-w-[70px]"
          >
            4 Jahre
          </Button>
        </div>
      </div>

      <div className="space-y-8">
        {/* Total cumulative cost card */}
        <div className="p-6 rounded-xl bg-gradient-to-br from-primary/20 via-primary/15 to-primary/10 border-2 border-primary/30 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <Wallet className="h-5 w-5 text-primary" />
              </div>
              <span className="text-sm font-semibold text-card-foreground">
                Gesamtkosten ({selectedYears + 1} Jahre inkl. {currentYear})
              </span>
            </div>
            <span className="text-3xl font-bold text-primary">{formatCurrency(totalCumulativeCost)}</span>
          </div>
        </div>
        {/* Year-by-year breakdown */}
        <div>
          <h4 className="text-sm font-semibold text-card-foreground mb-4 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Jahresübersicht
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center p-4 rounded-lg bg-primary/10 border-2 border-primary/30 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-1.5 rounded bg-primary/20">
                  <Calendar className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-card-foreground">{currentYear}</span>
                  <span className="text-xs text-muted-foreground ml-2">(Basisjahr)</span>
                </div>
              </div>
              <span className="text-lg font-bold text-primary">{formatCurrency(result.totalPersonnelCost)}</span>
            </div>

            {forecastData.map((data) => (
              <div 
                key={data.year} 
                className="flex justify-between items-center p-4 rounded-lg bg-muted/30 hover:bg-muted/50 border border-muted transition-all hover:shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded bg-muted">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1">
                    <span className="text-sm font-medium text-foreground">{data.year}</span>
                    <span className="text-xs text-muted-foreground">(+{data.tariffIncrease.toFixed(1)}% Tariferhöhung)</span>
                  </div>
                </div>
                <span className="text-lg font-bold text-foreground">{formatCurrency(data.totalPersonnelCost)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Chart visualization */}
        <div className="pt-6 border-t">
          <h4 className="text-sm font-semibold text-card-foreground mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Kostenentwicklung
          </h4>
          <div className="p-4 rounded-lg bg-muted/20 border">
            <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="label" 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(value) => `${(value / 1000).toFixed(0)}k €`}
              />
              <Tooltip 
                formatter={(value: number) => formatCurrency(value)}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="cost" 
                name="Personalkosten"
                stroke="hsl(var(--primary))" 
                strokeWidth={3}
                dot={{ fill: 'hsl(var(--primary))', r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
          </div>
        </div>

        <div className="text-xs text-muted-foreground bg-muted/30 p-4 rounded-lg border space-y-1">
          <p><strong className="text-foreground">Hinweis:</strong> Diese Prognose basiert auf einer durchschnittlichen jährlichen Tariferhöhung von 3%.</p>
          <p>
            Berechnungsmodus:{" "}
            <strong className="text-foreground">
              {result.costMode === "full" ? "Vollständige Personalzusatzkosten" : "Gesetzliche Sozialversicherung"}
            </strong>{" "}
            – identisch zur Einzelberechnung.
          </p>
          <p>Die tatsächlichen Tariferhöhungen können variieren. Stufensteigerungen sind nicht berücksichtigt.</p>
          <p>Die Gesamtkosten umfassen das Basisjahr ({currentYear}) plus {selectedYears} Prognosejahre.</p>
        </div>
      </div>
    </Card>
  );
};
