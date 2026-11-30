import { TariffCalculator } from "@/components/TariffCalculator";
import { ScenarioView } from "@/components/ScenarioView";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, BookOpen } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-start gap-3 sm:items-center">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary to-primary/80 shrink-0">
              <FileText className="h-8 w-8 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground break-words">Digitaler Personalkostenrechner</h1>
              <p className="text-sm text-muted-foreground break-words">Tarife 2026 für TV-L und TV-Ärzte</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 p-6 rounded-lg bg-card border border-border shadow-sm">
          <div className="flex items-start gap-3">
            <BookOpen className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <h2 className="font-semibold text-foreground">Über diesen Rechner</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Dieser Rechner ermöglicht eine Berechnung zur Orientierung von Personalkosten nach deutschen Tarifverträgen. 
                Er berücksichtigt sowohl den <strong>TV-L</strong> (Tarifvertrag für den öffentlichen Dienst der Länder) 
                als auch den <strong>TV-Ärzte</strong> (Tarifvertrag für Ärztinnen und Ärzte an Universitätskliniken).
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Die Berechnung umfasst das Bruttogehalt, die Personalzusatzkosten inkl. Sozialversicherung, Zusatzversorgung (VBL), Berufsgenossenschaft und Umlagen 
                sowie die Gesamtpersonalkosten. Vollzeitäquivalente (VZÄ) werden automatisch berücksichtigt.
              </p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="single" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="single">Einzelberechnung</TabsTrigger>
            <TabsTrigger value="scenario">Szenario (mehrere Personen)</TabsTrigger>
          </TabsList>
          <TabsContent value="single">
            <TariffCalculator />
          </TabsContent>
          <TabsContent value="scenario">
            <ScenarioView />
          </TabsContent>
        </Tabs>

        <footer className="mt-12 pt-8 border-t border-border">
          <div className="text-center text-sm text-muted-foreground">
            <p className="mb-2">
              Tarifdaten basieren auf den offiziellen Tarifverträgen TV-L und TV-Ärzte für das Jahr 2026.
            </p>
            <p className="text-xs mb-3">
              Die Berechnungen dienen als Orientierung. Für verbindliche Auskünfte wenden Sie sich bitte an Ihre Personalabteilung.
            </p>
            <p className="text-xs">
              <a href="/legal" className="text-primary hover:underline">
                Impressum & Datenschutz
              </a>
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Index;
