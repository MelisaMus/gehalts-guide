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
    <Card className="p-6 shadow-[var(--shadow-card)] border-2 bg-gradient-to-br from-primary/5 to-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-card-foreground">Personalkosten-Prognose</h3>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={selectedYears === 2 ? "default" : "outline"}
            onClick={() => setSelectedYears(2)}
          >
            2 Jahre
          </Button>
          <Button
            size="sm"
            variant={selectedYears === 3 ? "default" : "outline"}
            onClick={() => setSelectedYears(3)}
          >
            3 Jahre
          </Button>
          <Button
            size="sm"
            variant={selectedYears === 4 ? "default" : "outline"}
            onClick={() => setSelectedYears(4)}
          >
            4 Jahre
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        {/* Total cumulative cost card */}
        <div className="p-4 rounded-lg bg-gradient-to-r from-primary/20 to-primary/10 border-2 border-primary/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              <span className="text-sm font-semibold text-card-foreground">
                Gesamtkosten ({selectedYears + 1} Jahre inkl. {currentYear})
              </span>
            </div>
            <span className="text-2xl font-bold text-primary">{formatCurrency(totalCumulativeCost)}</span>
          </div>
        </div>
        {/* Year-by-year table */}
        <div className="space-y-3">
          <div className="flex justify-between items-center p-3 rounded-lg bg-primary/10 border border-primary/20">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-primary-foreground">{currentYear} (Basisjahr)</span>
            </div>
            <span className="text-lg font-bold text-primary">{formatCurrency(result.totalPersonnelCost)}</span>
          </div>

          {forecastData.map((data) => (
            <div 
              key={data.year} 
              className="flex justify-between items-center p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
            >
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">{data.year}</span>
                <span className="text-xs text-muted-foreground">(+{data.tariffIncrease.toFixed(1)}% Tariferhöhung)</span>
              </div>
              <span className="text-lg font-bold text-foreground">{formatCurrency(data.totalPersonnelCost)}</span>
            </div>
          ))}
        </div>

        {/* Chart visualization */}
        <div className="pt-4 border-t">
          <h4 className="text-sm font-semibold text-card-foreground mb-3">Kostenentwicklung</h4>
          <ResponsiveContainer width="100%" height={250}>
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

        <div className="text-xs text-muted-foreground bg-info/10 p-3 rounded border border-info/20">
          <strong>Hinweis:</strong> Diese Prognose basiert auf einer durchschnittlichen jährlichen Tariferhöhung von 3%. 
          Die tatsächlichen Tariferhöhungen können variieren. Stufensteigerungen sind nicht berücksichtigt.
          Die Gesamtkosten umfassen das Basisjahr ({currentYear}) plus {selectedYears} Prognosejahre.
        </div>
      </div>
    </Card>
  );
};
