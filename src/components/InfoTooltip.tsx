import { useState } from "react";
import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface InfoTooltipProps {
  /** Erklärtext, idealerweise aus src/lib/glossary.ts */
  text: string;
  /** Barrierefreie Bezeichnung des erklärten Begriffs */
  label?: string;
  className?: string;
}

/**
 * Dezentes (i)-Icon mit Erklärtext.
 * Öffnet per Klick/Tap (Touch-tauglich) und zusätzlich per Hover auf dem Desktop.
 */
export const InfoTooltip = ({ text, label, className }: InfoTooltipProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label ? `Erklärung zu ${label}` : "Erklärung anzeigen"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          className={cn(
            "inline-flex align-middle text-muted-foreground/80 hover:text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full",
            className,
          )}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-72 text-xs leading-relaxed text-foreground"
      >
        {text}
      </PopoverContent>
    </Popover>
  );
};