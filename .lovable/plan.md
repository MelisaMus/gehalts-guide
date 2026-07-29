## Ziel

Für jede Berechnung soll nachvollziehbar sein, aus welcher Quelle und welcher Version die verwendeten Tabellenwerte, JSZ-Prozentsätze und Arbeitgeberanteile stammen — pro Tarifjahr, sichtbar in UI und Exporten.

## Änderungen

### 1. `scripts/tariff-config.json` — Versionsblock pro Jahr

Neue Struktur mit `configVersion` (semver, für die Config selbst) und einem `tariffYears`-Block mit Quellenmetadaten je Tarifjahr:

```json
{
  "configVersion": "1.0.0",
  "lastUpdated": "2026-07-29",
  "tariffYears": {
    "2025": {
      "version": "2025.1",
      "effectiveFrom": "2024-11-01",
      "effectiveTo": "2026-03-31",
      "retrievedAt": "2026-07-29",
      "sources": {
        "tvlTable":    { "url": "…tv-l-2025", "note": "TdL, Anlage B" },
        "aerzteTable": { "url": "…tv-aerzte-2025", "note": "Uniklinik" },
        "jsz":         { "url": "…jsz.html", "note": "§ 20 TV-L, Stand 2018 eingefroren, effektive Sätze 2021" },
        "employerShare": { "url": "…lohnnebenkosten/", "note": "SV-Pauschale 28 %" }
      }
    },
    "2026": { … analog … }
  },
  "jahressonderzahlungTvl": { … unverändert … },
  "employerShareTvl": 0.28,
  "employerShareAerzte": { … unverändert … }
}
```

### 2. `src/data/tariffData.ts` — Quellen-Metadaten pro Jahr

- Neue Interfaces `TariffSourceRef` und `TariffYearSources` (URL + Note + Version + Datumsangaben).
- Neue Konstante `TARIFF_SOURCES: Record<number, TariffYearSources>` — generiert aus der Config (mit `@generated`-Kommentarblock oben, damit klar ist, dass das Script sie überschreibt).
- Neue Konstante `TARIFF_CONFIG_VERSION` (aus `configVersion`) und `TARIFF_CONFIG_LAST_UPDATED`.
- Neue Helper: `getTariffSources(year)`, `getTariffSourceRef(year, kind)`.
- `YearlyTariffData` bekommt optionales `sources`-Feld (Referenz auf `TARIFF_SOURCES[year]`).

### 3. `src/utils/calculations.ts` — Quellen im Ergebnis

- `CalculationResult` bekommt neues Feld `sources`:
  ```ts
  sources: {
    configVersion: string;
    tariffVersion: string;             // z. B. "2026.1"
    effectiveFrom: string;
    tariffTable: TariffSourceRef;      // TV-L oder TV-Ärzte, je nach Auswahl
    jsz?: TariffSourceRef;             // nur TV-L
    employerShare: TariffSourceRef;
  }
  ```
- `EMPLOYER_SHARE_RATE_TVL` und `EMPLOYER_SHARE_RATE_AERZTE` bekommen einen `@generated`-Kommentar mit Config-Version.
- `calculatePersonnelCosts` befüllt `sources` aus `TARIFF_SOURCES[year]`.

### 4. `scripts/update-tariff-data.ts` — schreibt Versionsblock

- Liest den neuen `tariffYears`-Block aus der Config.
- Ersetzt in `src/data/tariffData.ts` einen markierten Bereich
  `// @generated:tariff-sources-start … // @generated:tariff-sources-end`
  mit einer serialisierten `TARIFF_SOURCES`-Konstante plus `TARIFF_CONFIG_VERSION` / `TARIFF_CONFIG_LAST_UPDATED`.
- Ersetzt in `src/utils/calculations.ts` einen markierten Header
  `// @generated:tariff-config-version …` mit Version + Datum.
- Warnt, falls JSZ-Werte in der Config von den Tabellenwerten pro Jahr abweichen.
- Führt anschließend wie gehabt `bunx vitest run` aus.

### 5. UI — Quelle im Ergebnis anzeigen

In `src/components/ResultsDisplay.tsx` unter „Rechenschritte“ ein neuer, dezenter Block „Datenquellen & Version“ mit:
- Config-Version + Stand
- Tarifversion + Gültigkeitszeitraum
- Aufklappbare Liste der drei Quellen (Tabelle, JSZ, Arbeitgeberanteil) mit Link + Note.

### 6. Exporte — Version mitschreiben

- **PDF** (`src/utils/pdfExport.ts`): Kopfzeile bekommt „Datenstand: Config vX.Y.Z · Tarif 2026.1 (gültig ab …)“. Der bestehende Quellenblock listet zusätzlich die Config-Version.
- **XLSX** (`src/utils/xlsxExport.ts`): Tab „Quellen“ bekommt oben eine Zeilenblock mit Config-Version, Tarif-Version, Effektiv-Datum, Abrufdatum; jede Quelle mit URL + Note.
- **Szenario-Export** (`src/utils/scenarioExport.ts`): Analoge Zeilen im Quellenabschnitt pro Person (Tarifjahr → Version).

### 7. Tests

`src/utils/calculations.test.ts` erweitern:
- `sources.configVersion` ist gesetzt.
- `sources.tariffVersion` entspricht dem angefragten Jahr.
- Für TV-L ist `sources.jsz` definiert, für TV-Ärzte nicht.
- `sources.tariffTable.url` enthält `oeffentlicher-dienst.info`.

## Technische Details

- Alle generierten Bereiche werden mit `// @generated:<key>-start` / `// @generated:<key>-end`-Markern gekapselt, damit `update-tariff-data.ts` sie deterministisch ersetzt (kein Regex-Match auf Konstanten).
- `TARIFF_SOURCES` wird als Plain-Object exportiert, nicht als Klasse — bleibt tree-shakeable und serialisierbar für die Exporte.
- Keine Änderungen an bestehender Kalkulationslogik oder an Tarifzahlen — nur zusätzliche Metadaten.
- Backwards-kompatibel: bestehende Aufrufer (Szenario-View, Forecast) funktionieren unverändert weiter, `sources` ist nur eine zusätzliche Property.
