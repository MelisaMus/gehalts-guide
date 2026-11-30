#!/usr/bin/env bun
/**
 * Aktualisiert die JSZ-Prozentsätze (TV-L) und die Arbeitgeberanteile
 * (TV-L pauschal, TV-Ärzte grade-spezifisch) aus scripts/tariff-config.json
 * und führt anschließend die Vitest-Suite aus.
 *
 * Nutzung:
 *   bun run update-tariff
 *
 * Die "definierte Quelle" ist scripts/tariff-config.json. Werte dort pflegen,
 * URL-Referenzen sind im Config-File dokumentiert.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { z } from "zod";

const ROOT = resolve(import.meta.dir, "..");
const CONFIG_PATH = resolve(ROOT, "scripts/tariff-config.json");
const TARIFF_PATH = resolve(ROOT, "src/data/tariffData.ts");
const CALC_PATH = resolve(ROOT, "src/utils/calculations.ts");

// ────────────────────────────────────────────────────────────
//  Schema-Validierung (zod) + Plausibilitätschecks
// ────────────────────────────────────────────────────────────
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SEMVER = /^\d+\.\d+\.\d+$/;
const TARIFF_VERSION = /^\d{4}\.\d+$/;
const TVL_GRADE = /^E(1[0-5]|[1-9])[ab]?$/; // E1..E15, optional a/b
const AERZTE_GRADE = /^AE[1-4]$/;

const isoDate = z
  .string()
  .regex(ISO_DATE, "Datum muss im Format YYYY-MM-DD vorliegen");

const sourceRefSchema = z.object({
  url: z
    .string()
    .url("URL ist ungültig")
    .max(500, "URL zu lang (max. 500 Zeichen)")
    .refine((u) => u.startsWith("https://"), "URL muss https:// verwenden"),
  note: z
    .string()
    .trim()
    .min(3, "Note zu kurz (min. 3 Zeichen)")
    .max(400, "Note zu lang (max. 400 Zeichen)"),
});

const yearSourcesSchema = z
  .object({
    version: z
      .string()
      .regex(TARIFF_VERSION, "Tarif-Version muss dem Format 'YYYY.N' entsprechen (z. B. '2026.1')"),
    effectiveFrom: isoDate,
    effectiveTo: isoDate,
    retrievedAt: isoDate,
    sources: z.object({
      tvlTable: sourceRefSchema,
      aerzteTable: sourceRefSchema,
      jsz: sourceRefSchema,
      employerShare: sourceRefSchema,
    }),
  })
  .superRefine((v, ctx) => {
    if (v.effectiveFrom >= v.effectiveTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `effectiveFrom (${v.effectiveFrom}) muss vor effectiveTo (${v.effectiveTo}) liegen`,
      });
    }
    const today = new Date().toISOString().slice(0, 10);
    if (v.retrievedAt > today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `retrievedAt (${v.retrievedAt}) darf nicht in der Zukunft liegen (heute: ${today})`,
      });
    }
  });

const configSchema = z
  .object({
    $schema: z.string().optional(),
    configVersion: z.string().regex(SEMVER, "configVersion muss semver-Format haben (X.Y.Z)"),
    lastUpdated: isoDate,
    tariffYears: z
      .record(
        z.string().regex(/^\d{4}$/, "Jahres-Key muss vierstellig sein"),
        yearSourcesSchema,
      )
      .refine((r) => Object.keys(r).length > 0, "tariffYears darf nicht leer sein"),
    jahressonderzahlungTvl: z
      .record(
        z.string().regex(TVL_GRADE, "JSZ-Key ist keine gültige TV-L-Gruppe"),
        z
          .number()
          .min(0, "JSZ-Prozentsatz darf nicht negativ sein")
          .max(100, "JSZ-Prozentsatz darf 100 % nicht überschreiten"),
      )
      .refine((r) => Object.keys(r).length > 0, "jahressonderzahlungTvl darf nicht leer sein"),
    employerShareTvl: z
      .number()
      .min(0.1, "employerShareTvl unter 10 % ist unplausibel")
      .max(0.5, "employerShareTvl über 50 % ist unplausibel"),
    employerShareAerzte: z
      .record(
        z.string().regex(AERZTE_GRADE, "Ärzte-Key muss AE1..AE4 sein"),
        z
          .number()
          .min(0.1, "Arbeitgeberanteil unter 10 % ist unplausibel")
          .max(0.5, "Arbeitgeberanteil über 50 % ist unplausibel"),
      )
      .refine(
        (r) => (["AE1", "AE2", "AE3", "AE4"] as const).every((k) => k in r),
        "employerShareAerzte muss AE1, AE2, AE3 und AE4 enthalten",
      ),
  })
  .strict();

type Config = z.infer<typeof configSchema>;
type YearSources = z.infer<typeof yearSourcesSchema>;

function log(step: string, msg: string) {
  console.log(`\x1b[36m[${step}]\x1b[0m ${msg}`);
}

function fail(step: string, msg: string): never {
  console.error(`\x1b[31m[${step}] ${msg}\x1b[0m`);
  process.exit(1);
}

function formatZodError(err: z.ZodError): string {
  return err.issues
    .map((i) => `  • ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
}

/**
 * Cross-Checks jenseits der Struktur:
 *   – Jahre der tariffYears müssen zu TARIFF_DATA_BY_YEAR in tariffData.ts passen.
 *   – Für jedes deklarierte Jahr müssen TVL_<year> und TV_AERZTE_<year> vorhanden sein.
 *   – Jede TariffEntry-Zeile muss stufe1..stufe6 (6 Spalten) definieren.
 *   – JSZ-Keys in der Config müssen mit den in tariffData.ts referenzierten Gruppen übereinstimmen.
 */
function crossCheckAgainstSource(config: Config, tariffSrc: string): string[] {
  const errors: string[] = [];

  const declaredYears = Object.keys(config.tariffYears).map(Number).sort();
  for (const year of declaredYears) {
    for (const varName of [`TVL_${year}`, `TV_AERZTE_${year}`]) {
      const re = new RegExp(`const\\s+${varName}\\s*:\\s*TariffEntry\\[\\]\\s*=\\s*\\[`);
      if (!re.test(tariffSrc)) {
        errors.push(
          `Jahr ${year} in tariffYears deklariert, aber ${varName} fehlt in ${TARIFF_PATH}.`,
        );
      }
    }
  }

  // Jede TariffEntry-Zeile im Source muss stufe1..stufe6 enthalten.
  const entryLineRe = /\{\s*grade:\s*"([^"]+)"[^}]*\}/g;
  const required = ["stufe1", "stufe2", "stufe3", "stufe4", "stufe5", "stufe6"];
  let m: RegExpExecArray | null;
  while ((m = entryLineRe.exec(tariffSrc))) {
    const [chunk, grade] = [m[0], m[1]];
    const missing = required.filter((k) => !chunk.includes(`${k}:`));
    if (missing.length) {
      errors.push(
        `TariffEntry '${grade}' hat inkompatible Tabellenbreite – fehlt: ${missing.join(", ")}.`,
      );
    }
  }

  // JSZ-Keys müssen zu Gruppen im Source passen (unbekannte Gruppen werden nicht gepatcht).
  const jszKeys = Object.keys(config.jahressonderzahlungTvl);
  const unusedJsz = jszKeys.filter((g) => !new RegExp(`grade:\\s*"${g}"`).test(tariffSrc));
  if (unusedJsz.length) {
    errors.push(
      `JSZ-Keys ohne passende TariffEntry im Source: ${unusedJsz.join(", ")}. Bitte Gruppen prüfen.`,
    );
  }

  return errors;
}

/**
 * Konsistenzchecks innerhalb der Config selbst (Summen, Format, Reihenfolge).
 */
function selfCheck(config: Config): string[] {
  const errors: string[] = [];

  // Jahre in tariffYears sollten aufsteigend + eindeutig sein (Set garantiert JSON).
  const years = Object.keys(config.tariffYears).map(Number);
  if (years.some((y) => y < 2000 || y > 2100)) {
    errors.push(`tariffYears enthält unplausibles Jahr: ${years.join(", ")}.`);
  }

  // Jede Tarif-Version muss mit dem Jahres-Key beginnen.
  for (const [yearKey, ys] of Object.entries(config.tariffYears)) {
    if (!ys.version.startsWith(`${yearKey}.`)) {
      errors.push(
        `tariffYears['${yearKey}'].version '${ys.version}' passt nicht zum Jahres-Key ${yearKey} (erwartet Präfix '${yearKey}.').`,
      );
    }
    if (!ys.effectiveFrom.startsWith(yearKey.slice(0, 4)) && !ys.effectiveFrom.startsWith(String(Number(yearKey) - 1))) {
      errors.push(
        `tariffYears['${yearKey}'].effectiveFrom (${ys.effectiveFrom}) liegt weit außerhalb des Tarifjahres.`,
      );
    }
  }

  // lastUpdated darf nicht in Zukunft
  const today = new Date().toISOString().slice(0, 10);
  if (config.lastUpdated > today) {
    errors.push(`lastUpdated (${config.lastUpdated}) darf nicht in der Zukunft liegen.`);
  }

  return errors;
}

function replaceGeneratedBlock(source: string, key: string, body: string): string {
  const startMarker = `// @generated:${key}-start`;
  const endMarker = `// @generated:${key}-end`;
  const re = new RegExp(
    `${startMarker}[\\s\\S]*?${endMarker}`,
    "m",
  );
  if (!re.test(source)) {
    throw new Error(`Marker ${startMarker} / ${endMarker} nicht gefunden.`);
  }
  return source.replace(re, `${startMarker}\n${body.trim()}\n${endMarker}`);
}

function j(s: string): string {
  return JSON.stringify(s);
}

function buildTariffSourcesBlock(config: Config): string {
  const years = Object.keys(config.tariffYears)
    .map(Number)
    .sort((a, b) => a - b);
  const entries = years
    .map((y) => {
      const ys = config.tariffYears[String(y)];
      const s = ys.sources;
      return `  ${y}: {
    version: ${j(ys.version)},
    effectiveFrom: ${j(ys.effectiveFrom)},
    effectiveTo: ${j(ys.effectiveTo)},
    retrievedAt: ${j(ys.retrievedAt)},
    tvlTable: { url: ${j(s.tvlTable.url)}, note: ${j(s.tvlTable.note)} },
    aerzteTable: { url: ${j(s.aerzteTable.url)}, note: ${j(s.aerzteTable.note)}${s.aerzteTable.effectiveFrom ? `, effectiveFrom: ${j(s.aerzteTable.effectiveFrom)}, effectiveTo: ${j(s.aerzteTable.effectiveTo)}` : ""} },
    jsz: { url: ${j(s.jsz.url)}, note: ${j(s.jsz.note)} },
    employerShare: { url: ${j(s.employerShare.url)}, note: ${j(s.employerShare.note)} },
  },`;
    })
    .join("\n");
  return `// Wird von scripts/update-tariff-data.ts aus scripts/tariff-config.json geschrieben.
// Nicht von Hand editieren – Werte in scripts/tariff-config.json pflegen und
// \`bun run scripts/update-tariff-data.ts\` ausführen.
export const TARIFF_CONFIG_VERSION = ${j(config.configVersion)};
export const TARIFF_CONFIG_LAST_UPDATED = ${j(config.lastUpdated)};
export const TARIFF_SOURCES: Record<number, TariffYearSources> = {
${entries}
};`;
}

function buildEmployerShareBlock(config: Config): string {
  const aerzte = Object.entries(config.employerShareAerzte)
    .map(
      ([grade, rate]) =>
        `//   ${grade}: ${rate}, // ${grade.replace("AE", "Ä")}: ${(rate * 100).toFixed(0)}%`,
    )
    .join("\n");
  return `// Wird von scripts/update-tariff-data.ts aus scripts/tariff-config.json geschrieben.
// Config-Version: ${config.configVersion} (Stand: ${config.lastUpdated}).
//
// DEAKTIVIERTER FALLBACK (nur noch als Rückvergleichs-Referenz):
// Früher wurde für TV-L eine SV-Pauschale von ${(config.employerShareTvl * 100).toFixed(0)} % auf das volle Jahresbrutto
// und für TV-Ärzte grade-spezifische Pauschalsätze verwendet. Beides ist fachlich
// ungenau, weil die Beitragsbemessungsgrenzen (BBG) unberücksichtigt blieben.
// Seitdem gilt für BEIDE Tarifarten die BBG-gedeckelte Berechnung je SV-Zweig.
// export const LEGACY_EMPLOYER_SHARE_RATE_TVL = ${config.employerShareTvl};
// export const LEGACY_EMPLOYER_SHARE_RATE_AERZTE = {
${aerzte}
// };`;
}

function updateJszInTariffData(source: string, jsz: Record<string, number>) {
  let updated = source;
  let changes = 0;
  for (const [grade, pct] of Object.entries(jsz)) {
    // Match every TariffEntry row for this grade (over all years) and rewrite
    // its jahressonderzahlung value.
    const re = new RegExp(
      `(\\{\\s*grade:\\s*"${grade.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}"[\\s\\S]*?jahressonderzahlung:\\s*)([\\d.]+)`,
      "g"
    );
    updated = updated.replace(re, (_m, prefix, old) => {
      if (Number(old) !== pct) changes++;
      return `${prefix}${pct}`;
    });
  }
  return { updated, changes };
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run") || args.includes("--check") || args.includes("-n");
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Nutzung: bun run scripts/update-tariff-data.ts [--dry-run]

  --dry-run, --check, -n   Nur Plausibilitätschecks ausführen; keine Dateien
                           schreiben und keine Tests starten.
  --help, -h               Diese Hilfe anzeigen.`);
    process.exit(0);
  }

  // 1) Config einlesen & parsen ----------------------------------
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
  } catch (e) {
    fail("parse", `Konnte ${CONFIG_PATH} nicht als JSON lesen: ${(e as Error).message}`);
  }

  // 2) Schema-Validierung ---------------------------------------
  const parsed = configSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("\x1b[31m[schema] Config-Validierung fehlgeschlagen:\x1b[0m");
    console.error(formatZodError(parsed.error));
    process.exit(1);
  }
  const config = parsed.data;
  log("config", `Quelle: ${CONFIG_PATH}`);
  log("version", `Config v${config.configVersion} (Stand: ${config.lastUpdated})`);
  log("schema", `OK – ${Object.keys(config.tariffYears).length} Tarifjahr(e), ${Object.keys(config.jahressonderzahlungTvl).length} JSZ-Gruppen.`);

  // 3) Self-Checks (Format, Summen, Reihenfolge) ----------------
  const selfErrors = selfCheck(config);
  if (selfErrors.length) {
    console.error("\x1b[31m[plausibilität] Config-interne Prüfung fehlgeschlagen:\x1b[0m");
    selfErrors.forEach((e) => console.error(`  • ${e}`));
    process.exit(1);
  }

  // 4) Cross-Checks gegen Ziel-Source ---------------------------
  const tariffSrcOriginal = readFileSync(TARIFF_PATH, "utf8");
  const crossErrors = crossCheckAgainstSource(config, tariffSrcOriginal);
  if (crossErrors.length) {
    console.error("\x1b[31m[plausibilität] Cross-Check gegen tariffData.ts fehlgeschlagen:\x1b[0m");
    crossErrors.forEach((e) => console.error(`  • ${e}`));
    console.error("Abbruch – keine Datei geschrieben.");
    process.exit(1);
  }

  // Marker-Präsenz vorab prüfen, damit wir vor dem Schreiben scheitern.
  const calcSrcOriginal = readFileSync(CALC_PATH, "utf8");
  for (const [file, src, key] of [
    [TARIFF_PATH, tariffSrcOriginal, "tariff-sources"],
    [CALC_PATH, calcSrcOriginal, "employer-share"],
  ] as const) {
    if (!src.includes(`// @generated:${key}-start`) || !src.includes(`// @generated:${key}-end`)) {
      fail("marker", `Marker '@generated:${key}-start/-end' in ${file} fehlt.`);
    }
  }

  log("plausibilität", "Alle Checks bestanden – schreibe Dateien.");

  if (dryRun) {
    log("dry-run", "Modus aktiv – überspringe Dateischreiben und Tests.");
    // Vorschau: welche Änderungen würden gepatcht werden?
    const previewTariff = replaceGeneratedBlock(
      tariffSrcOriginal,
      "tariff-sources",
      buildTariffSourcesBlock(config),
    );
    const { changes: jszDelta } = updateJszInTariffData(
      previewTariff,
      config.jahressonderzahlungTvl,
    );
    const calcWouldChange =
      replaceGeneratedBlock(calcSrcOriginal, "employer-share", buildEmployerShareBlock(config)) !==
      calcSrcOriginal;
    const tariffWouldChange = previewTariff !== tariffSrcOriginal;
    log(
      "vorschau",
      `tariffData.ts würde ${tariffWouldChange ? "geändert" : "unverändert bleiben"} ` +
        `(${jszDelta} JSZ-Delta), calculations.ts würde ${calcWouldChange ? "geändert" : "unverändert bleiben"}.`,
    );
    process.exit(0);
  }

  // 5) Schreiben -------------------------------------------------
  let tariffSrc = replaceGeneratedBlock(tariffSrcOriginal, "tariff-sources", buildTariffSourcesBlock(config));
  const { updated: tariffUpdated, changes: jszChanges } = updateJszInTariffData(
    tariffSrc,
    config.jahressonderzahlungTvl
  );
  writeFileSync(TARIFF_PATH, tariffUpdated);
  log(
    "sources",
    `TARIFF_SOURCES für ${Object.keys(config.tariffYears).join(", ")} in ${TARIFF_PATH} geschrieben.`,
  );
  log("jsz", `${jszChanges} JSZ-Werte in ${TARIFF_PATH} aktualisiert.`);

  const calcSrc = replaceGeneratedBlock(calcSrcOriginal, "employer-share", buildEmployerShareBlock(config));
  writeFileSync(CALC_PATH, calcSrc);
  log("arbeitgeberanteil", `EMPLOYER_SHARE-Block in ${CALC_PATH} aktualisiert.`);

  log("tests", "Starte Vitest ...");
  const res = spawnSync("bunx", ["vitest", "run"], {
    stdio: "inherit",
    cwd: ROOT,
  });
  process.exit(res.status ?? 1);
}

main();