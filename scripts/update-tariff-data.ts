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

const ROOT = resolve(import.meta.dir, "..");
const CONFIG_PATH = resolve(ROOT, "scripts/tariff-config.json");
const TARIFF_PATH = resolve(ROOT, "src/data/tariffData.ts");
const CALC_PATH = resolve(ROOT, "src/utils/calculations.ts");

type SourceRef = { url: string; note: string };
type YearSources = {
  version: string;
  effectiveFrom: string;
  effectiveTo: string;
  retrievedAt: string;
  sources: {
    tvlTable: SourceRef;
    aerzteTable: SourceRef;
    jsz: SourceRef;
    employerShare: SourceRef;
  };
};

type Config = {
  configVersion: string;
  lastUpdated: string;
  tariffYears: Record<string, YearSources>;
  jahressonderzahlungTvl: Record<string, number>;
  employerShareTvl: number;
  employerShareAerzte: Record<string, number>;
};

function log(step: string, msg: string) {
  console.log(`\x1b[36m[${step}]\x1b[0m ${msg}`);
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
    aerzteTable: { url: ${j(s.aerzteTable.url)}, note: ${j(s.aerzteTable.note)} },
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
        `  "${grade}": ${rate}, // ${grade.replace("AE", "Ä")}: ${(rate * 100).toFixed(0)}%`,
    )
    .join("\n");
  return `// Wird von scripts/update-tariff-data.ts aus scripts/tariff-config.json geschrieben.
// Config-Version: ${config.configVersion} (Stand: ${config.lastUpdated}).
// Employer's share includes:
// - Pension insurance (Rentenversicherung)
// - Health insurance (Krankenversicherung)
// - Unemployment insurance (Arbeitslosenversicherung)
// - Care insurance (Pflegeversicherung)
// - Accident insurance (Unfallversicherung)
// Total: ${(config.employerShareTvl * 100).toFixed(0)}% for TV-L
const EMPLOYER_SHARE_RATE_TVL = ${config.employerShareTvl};

// Lohnnebenkosten (LNK) for TV-Ärzte - grade-specific rates
const EMPLOYER_SHARE_RATE_AERZTE: Record<string, number> = {
${aerzte}
};`;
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
  const config: Config = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
  log("config", `Quelle: ${CONFIG_PATH}`);
  log("version", `Config v${config.configVersion} (Stand: ${config.lastUpdated})`);

  let tariffSrc = readFileSync(TARIFF_PATH, "utf8");
  tariffSrc = replaceGeneratedBlock(tariffSrc, "tariff-sources", buildTariffSourcesBlock(config));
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

  let calcSrc = readFileSync(CALC_PATH, "utf8");
  calcSrc = replaceGeneratedBlock(calcSrc, "employer-share", buildEmployerShareBlock(config));
  writeFileSync(CALC_PATH, calcUpdated /* placeholder unused */ ? calcUpdated : calcSrc);
  log("arbeitgeberanteil", `EMPLOYER_SHARE-Block in ${CALC_PATH} aktualisiert.`);

  log("tests", "Starte Vitest ...");
  const res = spawnSync("bunx", ["vitest", "run"], {
    stdio: "inherit",
    cwd: ROOT,
  });
  process.exit(res.status ?? 1);
}

main();