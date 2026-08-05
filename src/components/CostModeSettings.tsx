import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, Settings2 } from "lucide-react";
import { AdditionalCostRates, CostMode, VBL_NOTE, BG_NOTE, U1_NOTE } from "@/utils/calculations";
import { InfoTooltip } from "./InfoTooltip";
import { glossary, GlossaryKey } from "@/lib/glossary";

interface CostModeSettingsProps {
  mode: CostMode;
  onModeChange: (mode: CostMode) => void;
  rates: AdditionalCostRates;
  onRatesChange: (rates: AdditionalCostRates) => void;
}

const RateField = ({
  id,
  label,
  value,
  onChange,
  hint,
  basis,
  info,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  basis: string;
  info?: GlossaryKey;
}) => (
  <div className="space-y-1.5">
    <Label htmlFor={id} className="text-sm font-medium text-foreground">
      {label}
      {info && <InfoTooltip text={glossary[info]} label={label} className="ml-1" />}
    </Label>
    <div className="flex items-center gap-2">
      <Input
        id={id}
        type="number"
        step="0.01"
        min="0"
        max="50"
        value={Number((value * 100).toFixed(4))}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="border-2"
      />
      <span className="text-sm text-muted-foreground">%</span>
    </div>
    <p className="text-xs text-muted-foreground">{basis}</p>
    {hint && <p className="text-xs text-muted-foreground italic leading-relaxed">{hint}</p>}
  </div>
);

export const CostModeSettings = ({ mode, onModeChange, rates, onRatesChange }: CostModeSettingsProps) => {
  const set = (patch: Partial<AdditionalCostRates>) => onRatesChange({ ...rates, ...patch });

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground leading-relaxed">{glossary.modeSwitch}</p>
      <Tabs value={mode} onValueChange={(v) => onModeChange(v as CostMode)}>
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-2 h-auto">
          <TabsTrigger value="statutory" className="whitespace-normal text-xs sm:text-sm py-2">
            Gesetzliche Sozialversicherung
          </TabsTrigger>
          <TabsTrigger value="full" className="whitespace-normal text-xs sm:text-sm py-2">
            Vollständige Personalzusatzkosten
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {mode === "statutory"
          ? "Nur der gesetzliche Arbeitgeberanteil zur Sozialversicherung (RV, ALV, KV, PV) mit Deckelung auf die Beitragsbemessungsgrenzen."
          : "Zusätzlich zu RV/ALV/KV/PV werden VBL-Umlage, Berufsgenossenschaft, Umlage U2 und Insolvenzgeldumlage einbezogen – wie im Personalcontrolling üblich."}
      </p>

      {mode === "full" && (
        <Collapsible>
          <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 p-3 text-left">
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Settings2 className="h-4 w-4 text-primary" />
              Erweiterte Einstellungen (Sätze anpassen)
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3 grid gap-4 sm:grid-cols-2 rounded-lg border border-border p-4">
            <RateField
              id="rate-vbl"
              label="VBL-Umlage"
              info="vbl"
              value={rates.vbl}
              onChange={(v) => set({ vbl: v })}
              basis="Bemessungsbasis: volles Monatsbrutto (nicht gedeckelt)"
              hint={VBL_NOTE}
            />
            <RateField
              id="rate-bg"
              label="Berufsgenossenschaft"
              info="bg"
              value={rates.bg}
              onChange={(v) => set({ bg: v })}
              basis="Bemessungsbasis: volles Monatsbrutto (nicht gedeckelt)"
              hint={BG_NOTE}
            />
            <RateField
              id="rate-u2"
              label="Umlage U2 (Mutterschaft)"
              info="u2"
              value={rates.u2}
              onChange={(v) => set({ u2: v })}
              basis="Bemessungsbasis: gedeckelt wie KV/PV"
            />
            <RateField
              id="rate-insolvenz"
              label="Insolvenzgeldumlage"
              info="insolvenzgeld"
              value={rates.insolvenzgeld}
              onChange={(v) => set({ insolvenzgeld: v })}
              basis="Bemessungsbasis: gedeckelt wie KV/PV"
            />
            <div className="sm:col-span-2 space-y-2 rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="include-u1" className="text-sm font-medium text-foreground">
                  Umlage U1 (Krankheit) einbeziehen
                </Label>
                <Switch
                  id="include-u1"
                  checked={rates.includeU1}
                  onCheckedChange={(checked) => set({ includeU1: checked })}
                />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{U1_NOTE}</p>
              {rates.includeU1 && (
                <RateField
                  id="rate-u1"
                  label="Umlage U1"
                  value={rates.u1}
                  onChange={(v) => set({ u1: v })}
                  basis="Bemessungsbasis: gedeckelt wie KV/PV"
                />
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
};
