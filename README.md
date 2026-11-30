# Gehalts-Guide – Personalkostenrechner TV-L / TV-Ärzte

🔗 **[Live-Demo ansehen](https://gehalts-guide.vercel.app)**
![Screenshot des Personalkostenrechners](https://github.com/MelisaMus/gehalts-guide/blob/main/Bildschirmfoto_30-11-2026_111715_gehalts-guide.vercel.app.jpeg)

## Worum es geht

- **Problem:** Personalkosten für Drittmittelanträge wurden in fehleranfälligen
  Excel-Tabellen kalkuliert – mit veralteten Tabellenwerten und manuellen Aufschlägen.
- **Lösung:** Ein Webrechner mit aktuellen Entgelttabellen, Arbeitgeberanteilen
  und Szenarien für mehrere Personen.
- **Für wen:** Verwaltung, Projektleitungen, Personalcontrolling.

Entstanden aus meiner Arbeit in der Projektverwaltung und im Controlling an
Forschungseinrichtungen.

## Funktionen

- TV-L und TV-Ärzte, Tarifjahr 2026
- Entgeltgruppe, Erfahrungsstufe und Stellenanteil (VZÄ)
- Einzelberechnung und Szenario mit mehreren Personen
- Ausweis von Brutto, Arbeitgeberanteil und Gesamtkosten

> Hinweis: Orientierungswerte, keine verbindliche Auskunft.


## Technik

TypeScript · React · Vite · Deployment über Vercel · entwickelt mit KI-Unterstützung

---

## Inhalte

- [Funktionen](#funktionen)
- [Datenquellen](#datenquellen)
- [Technologie-Stack](#technologie-stack)
- [Projektstruktur](#projektstruktur)
- [Lokale Entwicklung](#lokale-entwicklung)
- [Nützliche Skripte](#nützliche-skripte)
- [Tests](#tests)
- [PWA & Android](#pwa--android)
- [Impressum & Datenschutz](#impressum--datenschutz)

---

## Funktionen

- **Einzelberechnung** – Wähle Tarif (TV-L oder TV-Ärzte), Entgeltgruppe, Stufe und Beschäftigungsumfang (FTE). Das Ergebnis zeigt Monats-, Jahres- und volle Arbeitgeberkosten.
- **Jahressonderzahlung (JSZ)** – TV-L-Berechnungen berücksichtigen die § 20 TV-L Sonderzahlung (auf Stand 2018 eingefroren, effektive Sätze bezogen auf Tabelle 2021) mit Quellenangabe.
- **Zwei Berechnungsmodi** – Wahl zwischen:
  - **Gesetzliche Sozialversicherung** (RV, ALV, KV, PV, gedeckelt nach BBG)
  - **Vollständige Personalzusatzkosten** zusätzlich inkl. VBL, Berufsgenossenschaft, U2, Insolvenzgeldumlage und optional U1 (alle Sätze editierbar)
- **Arbeitgeberanteil** – Für **beide** Tarifarten (TV-L und TV-Ärzte) identisch: getrennte Berechnung der Sozialversicherungszweige (RV, ALV, KV, PV) mit den geltenden Beitragsbemessungsgrenzen (BBG) 2026 (RV/ALV 8.450 €/Monat, KV/PV 5.812,50 €/Monat). Die frühere 28 %-Pauschale für TV-L entfällt.
- **DFG-Vergleich** – Abgleich der Kosten gegen die aktuellen DFG-Personalmittelsätze (Vordruck 60.12).
- **Kostenprognose** – 2–4 Jahre Prognose mit einer durchschnittlichen jährlichen Tarifsteigerung, jeweils im gewählten Berechnungsmodus.
- **Szenario-Rechner** – Füge mehrere Positionen (Mitarbeitende/Ärzte) hinzu und summiere die Gesamtkosten. Export der Szenarien als CSV oder PDF.
- **Exporte** – Einzelergebnisse als PDF, CSV oder XLSX (Excel) mit vollständigen Rechenschritten, Tabellenwerten und Quellen.
- **Erklärhilfen** – Info-Tooltips zu Fachbegriffen wie JSZ, BBG, VBL, Berufsgenossenschaft, U2 und Insolvenzgeldumlage für fachfremde Nutzer:innen.
- **PWA** – Installierbar als Progressive Web App auf Android und iOS.
- **Android-Build** – Unterstützung für Capacitor, um eine native Android-App für den Google Play Store zu erzeugen.
- **Impressum & Datenschutz** – Eingebettete `/legal`-Seite mit Impressum und Datenschutzerklärung.

---

## Datenquellen

Die Tarifdaten werden aus offiziellen Quellen zusammengetragen und über `scripts/tariff-config.json` versioniert:

| Komponente | Quelle |
| --- | --- |
| TV-L Entgelttabelle 2026 | https://oeffentlicher-dienst.info/c/t/rechner/tv-l/tr/2025?id=tv-l-2026 |
| TV-Ärzte Entgelttabelle (Unikliniken) 2026 | https://oeffentlicher-dienst.info/c/t/rechner/aerzte/uniklinik?id=tv-aerzte-2026 |
| Jahressonderzahlung TV-L | https://oeffentlicher-dienst.info/tv-l/allg/jsz.html |
| Arbeitgeberanteil / Lohnnebenkosten TV-L | https://oeffentlicher-dienst.info/lohnnebenkosten/ |
| Sozialversicherungs-Rechengrößen 2026 (BBG) | https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/sozialversicherungsrechengroessenverordnung-2026.html |
| DFG Personalmittelsätze | https://www.dfg.de/foerderung/formulare/60_12/ |

Alle verwendeten Tabellenwerte, Gültigkeitszeiträume und Quellen werden im Ergebnis, in den Exporten und in der UI direkt mit ausgegeben.

---

## Technologie-Stack

- **Frontend:** React 18, TypeScript 5
- **Build-Tool:** Vite 5
- **Styling:** Tailwind CSS v3
- **UI-Komponenten:** shadcn/ui
- **Mobile:** Capacitor (Android)
- **Tests:** Vitest, @testing-library/react
- **Exporte:** jsPDF, jspdf-autotable, ExcelJS
- **State & UI:** React Hooks, Tailwind-Varianten

---

## Projektstruktur

```
.
├── android/                    # Capacitor Android-Projekt
├── public/                     # Statische Assets, Manifest, Icons
├── scripts/
│   ├── tariff-config.json      # Zentrale Quelle der Wahrheit für Tarifdaten
│   └── update-tariff-data.ts   # Patcht Tarifdaten und Arbeitgeberanteile
├── src/
│   ├── components/             # React-Komponenten (Rechner, Ergebnis, Szenario, Einstellungen, Tooltips)
│   ├── data/                   # Tarif- und DFG-Daten
│   ├── pages/                  # Seiten (Index, Impressum, 404)
│   ├── utils/                  # Berechnungslogik, Exporte, Tests
│   ├── hooks/                  # Custom Hooks
│   ├── lib/                    # Hilfsfunktionen und Glossar
│   ├── App.tsx                 # Routing
│   ├── main.tsx                # App-Einstieg
│   └── index.css               # Globale Styles / Design-Tokens
├── index.html
├── package.json
├── capacitor.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── vitest.config.ts
```

---

## Lokale Entwicklung

### Voraussetzungen

- [Node.js](https://nodejs.org/) (empfohlen: LTS) oder [Bun](https://bun.sh/)
- Ein Package-Manager: `npm`, `pnpm` oder `bun`

### Schritte

1. Repository klonen:

```sh
git clone <REPO_URL>
cd <REPO_NAME>
```

2. Abhängigkeiten installieren:

```sh
npm install
# oder
bun install
```

3. Entwicklungsserver starten:

```sh
npm run dev
# oder
bun run dev
```

4. Im Browser öffnen:

```
http://localhost:8080
```

Der Server startet üblicherweise auf Port `8080`. Sollte dieser belegt sein, schlägt Vite automatisch einen alternativen Port vor.

---

## Nützliche Skripte

| Skript | Befehl | Beschreibung |
| --- | --- | --- |
| Dev-Server | `npm run dev` | Startet den lokalen Entwicklungsserver mit Hot-Reload. |
| Build | `npm run build` | Erstellt einen Produktions-Build im Ordner `dist/`. |
| Vorschau | `npm run preview` | Startet einen lokalen Server für den Produktions-Build. |
| Tests | `npm run test` | Führt die Vitest-Tests aus. |
| Tarifdaten aktualisieren | `bun run scripts/update-tariff-data.ts` | Patcht `tariffData.ts` und `calculations.ts` aus `scripts/tariff-config.json` und startet danach die Tests. |
| Tarifdaten Dry-Run | `bun run scripts/update-tariff-data.ts --dry-run` | Führt nur Plausibilitätschecks aus, ohne Dateien zu schreiben. |
| Lint | `npm run lint` | Führt ESLint über die TypeScript-Dateien aus. |

---

## Tests

Die Testsuite deckt die zentrale Berechnungslogik ab:

```sh
npm run test
```

Überprüft werden unter anderem:

- TV-L Jahressonderzahlung (JSZ) für alle relevanten Gruppen und Jahre
- FTE-Skalierung und Arbeitgeberanteile
- TV-Ärzte gedeckelte Sozialversicherungsbeiträge (BBG 2026)
- Vollständige Personalzusatzkosten (VBL, BG, U2, Insolvenzgeld, U1) und deren Deckelung
- Quellenangaben und Versionierung in den Berechnungsergebnissen
- Kostenprognose über mehrere Jahre

---

## PWA & Android

### Progressive Web App (PWA)

Die App ist als PWA konfiguriert. Nutzer:innen können sie im Browser über „Zum Startbildschirm hinzufügen“ installieren. Das Manifest und die Icons befinden sich in `public/`.

### Android-Build (Capacitor)

Um eine native Android-App für den Google Play Store zu erstellen:

1. Produktions-Build erzeugen:

```sh
npm run build
```

2. Android-Projekt synchronisieren:

```sh
npx cap sync android
```

3. Android Studio öffnen:

```sh
npx cap open android
```

4. In Android Studio eine signierte App-Bundle (AAB) erstellen und über die Google Play Console hochladen.

Weitere Details: [Capacitor Android Documentation](https://capacitorjs.com/docs/android)

---

## Impressum & Datenschutz

Die App enthält eine dedizierte Seite mit Impressum und Datenschutzerklärung:

- **Route:** `/legal`
- **Datei:** `src/pages/Legal.tsx`

Dort sind die verantwortliche Person und die Datenverarbeitungshinweise hinterlegt.

---

## Lizenz

Dieses Projekt ist für private Nutzung erstellt. Bei kommerzieller Nutzung oder Weiterverbreitung der Inhalte ist eine separate Vereinbarung erforderlich.
