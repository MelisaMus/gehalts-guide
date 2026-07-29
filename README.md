# GehaltsGuide – Digitaler Personalkostenrechner

Ein modernes Web-Tool zur Berechnung der Personalkosten für deutsche Tarifverträge im öffentlichen Dienst. Die Anwendung berechnet vollständige Arbeitgeberkosten inklusive Jahressonderzahlung und Arbeitgeberanteil, vergleicht diese mit DFG-Personalmittelsätzen und bietet Szenario-Rechnungen für mehrere Mitarbeitende.

**Live-Version:** https://gehalts-guide.lovable.app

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
- **Jahressonderzahlung (JSZ)** – TV-L-Berechnungen berücksichtigen die für 2021/2026 eingefrorenen JSZ-Sätze mit Quellenangabe.
- **Arbeitgeberanteil** – TV-L: pauschaler Arbeitgeberanteil; TV-Ärzte: stufenspezifische Lohnnebenkosten.
- **DFG-Vergleich** – Abgleich der Kosten gegen die aktuellen DFG-Personalmittelsätze (Vordruck 60.12).
- **Kostenprognose** – 2–4 Jahre Prognose mit einer durchschnittlichen jährlichen Tarifsteigerung.
- **Szenario-Rechner** – Füge mehrere Positionen (Mitarbeitende/Ärzte) hinzu und summiere die Gesamtkosten.
- **Exporte** – Ergebnisse als PDF, CSV oder XLSX (Excel) mit Rechenschritten, Tabellenwerten und Quellen herunterladen.
- **PWA** – Installierbar als Progressive Web App auf Android und iOS.
- **Android-Build** – Unterstützung für Capacitor, um eine native Android-App für den Google Play Store zu erzeugen.

---

## Datenquellen

Die Tarifdaten werden aus offiziellen Quellen zusammengetragen und über `scripts/tariff-config.json` versioniert:

| Komponente | Quelle |
| --- | --- |
| TV-L Entgelttabelle | https://oeffentlicher-dienst.info/c/t/rechner/tv-l/ |
| TV-Ärzte Entgelttabelle (Unikliniken) | https://oeffentlicher-dienst.info/c/t/rechner/aerzte/unikliniken/ |
| Jahressonderzahlung TV-L | https://oeffentlicher-dienst.info/c/t/rechner/tv-l/jsz/ |
| Arbeitgeberanteil / Lohnnebenkosten | https://oeffentlicher-dienst.info/c/t/rechner/tv-l/lnkd/ |
| DFG Personalmittelsätze | https://www.dfg.de/foerderung/formulare/60_12/ |

Alle verwendeten Tabellenwerte und Quellen werden im Ergebnis und in den Exporten direkt mit ausgegeben.

---

## Technologie-Stack

- **Frontend:** React 18, TypeScript 5
- **Build-Tool:** Vite 5
- **Styling:** Tailwind CSS v3
- **UI-Komponenten:** shadcn/ui
- **Mobile:** Capacitor (Android)
- **Tests:** Vitest
- **Exporte:** jsPDF, ExcelJS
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
│   ├── components/             # React-Komponenten (Rechner, Ergebnis, Szenario)
│   ├── data/                   # Tarif- und DFG-Daten
│   ├── pages/                  # Seiten (Index, Impressum, 404)
│   ├── utils/                  # Berechnungslogik, Exporte, Tests
│   ├── hooks/                  # Custom Hooks
│   ├── lib/                    # Hilfsfunktionen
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
- TV-Ärzte stufenspezifische Lohnnebenkosten
- Quellenangaben in den Berechnungsergebnissen
- Versionierung der Tarifdaten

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
