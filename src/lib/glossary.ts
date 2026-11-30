// Zentrale, laienverständliche Erklärtexte für Fachbegriffe.
// Hier pflegen – nicht im JSX verteilen.
export const glossary = {
  ceiling:
    "Sozialversicherungsbeiträge werden nur bis zu diesem Höchstbetrag berechnet. Verdienst darüber ist für diesen Beitrag beitragsfrei.",
  jsz:
    "Eine tarifliche Sonderzahlung (ähnlich einem 13. Gehalt), die einmal jährlich zusätzlich zum laufenden Gehalt gezahlt wird. Die Höhe ist je nach Entgeltgruppe unterschiedlich.",
  bbg:
    "Die gesetzlich festgelegte Obergrenze des Einkommens, bis zu der Sozialversicherungsbeiträge berechnet werden. Wird jährlich von der Bundesregierung angepasst.",
  vbl:
    "Zusatzversorgung für Beschäftigte im öffentlichen Dienst – eine Art betriebliche Altersvorsorge, die der Arbeitgeber zusätzlich zur gesetzlichen Rente einzahlt.",
  bg:
    "Pflichtversicherung gegen Arbeitsunfälle und Berufskrankheiten, die ausschließlich der Arbeitgeber zahlt. Der Satz hängt von der Branche ab.",
  u2:
    "Pflichtbeitrag, der die Lohnfortzahlung bei Mutterschutz finanziert – gilt für alle Arbeitgeber unabhängig von der Betriebsgröße.",
  insolvenzgeld:
    "Pflichtbeitrag, der Beschäftigte absichert, falls der Arbeitgeber insolvent wird und Gehälter nicht mehr zahlen kann.",
  vwl:
    "Freiwillige Leistung des Arbeitgebers, die monatlich in einen Vermögenswirksamen Vertrag fließt. Bei Vollzeit sind das 6,65 € im Monat, bei Teilzeit anteilig.",
  modeSwitch:
    "Wählen Sie „Gesetzliche Sozialversicherung“, um nur die gesetzlich vorgeschriebenen Beiträge zu sehen. Wählen Sie „Vollständige Personalzusatzkosten“, um die realistischen Gesamtkosten inkl. Zusatzversorgung und weiterer Pflichtabgaben zu sehen – diese Ansicht eignet sich besser für Budgetplanung.",
} as const;

export type GlossaryKey = keyof typeof glossary;

// Zuordnung der Beitragsarten (EmployerContributionLine.key) zu Erklärtexten.
export const contributionGlossary: Record<string, GlossaryKey | undefined> = {
  vbl: "vbl",
  bg: "bg",
  u2: "u2",
  insolvenzgeld: "insolvenzgeld",
};