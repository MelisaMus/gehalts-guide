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

type Config = {
  jahressonderzahlungTvl: Record<string, number>;
  employerShareTvl: number;
  employerShareAerzte: Record<string, number>;
};

function log(step: string, msg: string) {
  console.log(`\x1b[36m[${step}]\x1b[0m ${msg}`);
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

function updateEmployerShares(
  source: string,
  tvl: number,
  aerzte: Record<string, number>
) {
  let updated = source;
  let changes = 0;

  const tvlRe = /(const EMPLOYER_SHARE_RATE_TVL\s*=\s*)([\d.]+)/;
  updated = updated.replace(tvlRe, (_m, prefix, old) => {
    if (Number(old) !== tvl) changes++;
    return `${prefix}${tvl}`;
  });

  const blockRe =
    /(const EMPLOYER_SHARE_RATE_AERZTE:\s*Record<string,\s*number>\s*=\s*)\{[\s\S]*?\};/;
  const body = Object.entries(aerzte)
    .map(
      ([grade, rate]) =>
        `  "${grade}": ${rate}, // ${grade.replace("AE", "Ä")}: ${(rate * 100).toFixed(0)}%`
    )
    .join("\n");
  updated = updated.replace(blockRe, (m, prefix) => {
    const next = `${prefix}{\n${body}\n};`;
    if (next !== m) changes++;
    return next;
  });

  return { updated, changes };
}

function main() {
  const config: Config = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
  log("config", `Quelle: ${CONFIG_PATH}`);

  const tariffSrc = readFileSync(TARIFF_PATH, "utf8");
  const { updated: tariffUpdated, changes: jszChanges } = updateJszInTariffData(
    tariffSrc,
    config.jahressonderzahlungTvl
  );
  writeFileSync(TARIFF_PATH, tariffUpdated);
  log("jsz", `${jszChanges} JSZ-Werte in ${TARIFF_PATH} aktualisiert.`);

  const calcSrc = readFileSync(CALC_PATH, "utf8");
  const { updated: calcUpdated, changes: empChanges } = updateEmployerShares(
    calcSrc,
    config.employerShareTvl,
    config.employerShareAerzte
  );
  writeFileSync(CALC_PATH, calcUpdated);
  log("arbeitgeberanteil", `${empChanges} Blöcke in ${CALC_PATH} aktualisiert.`);

  log("tests", "Starte Vitest ...");
  const res = spawnSync("bunx", ["vitest", "run"], {
    stdio: "inherit",
    cwd: ROOT,
  });
  process.exit(res.status ?? 1);
}

main();