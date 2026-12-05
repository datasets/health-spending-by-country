// Build data/*.csv from the archived WHO GHO responses (GHED series).
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// Values are WHO's, unchanged: the build selects, labels and reshapes (one row per
// country and year, one column per indicator) and does not round, smooth, fill or
// compute anything. It stops if any check fails (see archive/PROVENANCE.md), so a
// broken or truncated download can never replace the published series.

import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { toCSV } from "./csv.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FIRST_YEAR = 2000;
const MIN_LAST_YEAR = 2023; // already published: a refresh that ends earlier is a truncated download

const fail = (msg) => { console.error(`build: ${msg}`); process.exit(1); };
const load = (f) => JSON.parse(gunzipSync(readFileSync(join(ROOT, "archive", f))).toString("utf8")).value;

// indicator code -> [column, [min, max] sanity range]
const INDICATORS = {
  "GHED_CHEGDP_SHA2011": ["health_spending_pct_gdp", [0, 100]],
  "GHED_CHE_pc_US_SHA2011": ["health_spending_per_person_usd", [0, 30000]],
  "GHED_GGHE-DGDP_SHA2011": ["government_health_spending_pct_gdp", [0, 100]],
  "GHED_GGHE-DCHE_SHA2011": ["government_share_pct", [0, 100]],
  "GHED_OOPSCHE_SHA2011": ["out_of_pocket_share_pct", [0, 100]],
  "GHED_PVT-DCHE_SHA2011": ["private_share_pct", [0, 100]],
  "GHED_EXTCHE_SHA2011": ["external_share_pct", [0, 100]],
  "GHED_OOP_pc_US_SHA2011": ["out_of_pocket_per_person_usd", [0, 30000]],
  "GHED_GGHE-DGGE_SHA2011": ["government_health_pct_of_gov_spending", [0, 100]],
};
const COLS = Object.values(INDICATORS).map(([c]) => c);
const AGG_TYPES = { GLOBAL: "global", REGION: "who-region", WORLDBANKINCOMEGROUP: "income-group" };

const countryDim = new Map(load("dimension-COUNTRY.json.gz").map((c) => [c.Code, c]));
const regionDim = new Map(load("dimension-REGION.json.gz").map((c) => [c.Code, c.Title]));
const incomeDim = new Map(load("dimension-WORLDBANKINCOMEGROUP.json.gz").map((c) => [c.Code, c.Title]));
const WHO_REGIONS = ["AFR", "AMR", "EMR", "EUR", "SEAR", "WPR"];
for (const r of WHO_REGIONS) if (!regionDim.has(r)) fail(`WHO region ${r} missing from the REGION dimension`);

const country = new Map();
const agg = new Map();
let lastYear = 0;
const stats = {};

for (const [code, [col, [lo, hi]]] of Object.entries(INDICATORS)) {
  const rows = load(`${code}.json.gz`);
  let n = 0;
  for (const r of rows) {
    if (r.IndicatorCode !== code) fail(`${code}: unexpected indicator ${r.IndicatorCode}`);
    if (r.Dim1 !== null) fail(`${code}: unexpected dimension ${r.Dim1}`);
    if (r.TimeDim < FIRST_YEAR) fail(`${code}: year ${r.TimeDim} before ${FIRST_YEAR}`);
    if (typeof r.NumericValue !== "number") fail(`${code}: non-numeric value for ${r.SpatialDim} ${r.TimeDim}`);
    if (r.NumericValue < lo || r.NumericValue > hi) fail(`${code}: ${r.SpatialDim} ${r.TimeDim} value ${r.NumericValue} outside ${lo}-${hi}`);
    let target, k, base;
    if (r.SpatialDimType === "COUNTRY") {
      const c = countryDim.get(r.SpatialDim);
      if (!c) fail(`${code}: country ${r.SpatialDim} not in the COUNTRY dimension`);
      k = `${r.SpatialDim}|${r.TimeDim}`;
      base = { iso3: r.SpatialDim, country: c.Title, who_region: c.ParentTitle, year: r.TimeDim };
      target = country;
      lastYear = Math.max(lastYear, r.TimeDim);
    } else if (r.SpatialDimType in AGG_TYPES) {
      const c2 = r.SpatialDim;
      if (r.SpatialDimType === "REGION" && !WHO_REGIONS.includes(c2)) continue;
      const name = r.SpatialDimType === "GLOBAL" ? "World (average of countries)" : r.SpatialDimType === "REGION" ? regionDim.get(c2) : incomeDim.get(c2);
      if (!name) fail(`${code}: no name for ${r.SpatialDimType} ${c2}`);
      k = `${r.SpatialDimType}|${c2}|${r.TimeDim}`;
      base = { group_type: AGG_TYPES[r.SpatialDimType], group_code: c2, group_name: name, year: r.TimeDim };
      target = agg;
    } else continue;
    if (!target.has(k)) target.set(k, base);
    const row = target.get(k);
    if (row[col] !== undefined) fail(`${code}: duplicate ${k}`);
    row[col] = r.NumericValue;
    n++;
  }
  stats[col] = n;
}
if (lastYear < MIN_LAST_YEAR) fail(`latest year ${lastYear} is before ${MIN_LAST_YEAR}`);

const countryRows = [...country.values()].sort((a, b) => a.country.localeCompare(b.country) || a.year - b.year);
const aggRows = [...agg.values()].sort((a, b) => a.group_type.localeCompare(b.group_type) || a.group_name.localeCompare(b.group_name) || a.year - b.year);
const iso = new Set(countryRows.map((r) => r.iso3));
if (iso.size < 190) fail(`only ${iso.size} countries`);
const have = (c, y) => new Set(countryRows.filter((r) => r.year === y && r[c] !== undefined).map((r) => r.iso3)).size;
for (const c of ["health_spending_pct_gdp", "health_spending_per_person_usd", "out_of_pocket_share_pct"])
  if (have(c, MIN_LAST_YEAR) < 185) fail(`${c}: only ${have(c, MIN_LAST_YEAR)} countries in ${MIN_LAST_YEAR} (need 185)`);
// The three financing shares (government, domestic private, external) must add to 100,
// and out-of-pocket is part of domestic private, so cannot exceed it.
for (const r of [...countryRows, ...aggRows]) {
  const id = `${r.iso3 ?? r.group_code} ${r.year}`;
  if (r.government_share_pct !== undefined && r.private_share_pct !== undefined && r.external_share_pct !== undefined) {
    const s = r.government_share_pct + r.private_share_pct + r.external_share_pct;
    if (Math.abs(s - 100) > 1) fail(`financing shares add to ${s.toFixed(2)} for ${id}`);
  }
  if (r.out_of_pocket_share_pct !== undefined && r.private_share_pct !== undefined && r.out_of_pocket_share_pct > r.private_share_pct + 0.5)
    fail(`out-of-pocket share above private share for ${id}`);
  if (r.government_health_spending_pct_gdp !== undefined && r.health_spending_pct_gdp !== undefined && r.government_health_spending_pct_gdp > r.health_spending_pct_gdp + 0.01)
    fail(`government spending above total spending (% GDP) for ${id}`);
}
const world = aggRows.filter((r) => r.group_type === "global" && r.year === MIN_LAST_YEAR);
if (world.length !== 1 || world[0].health_spending_pct_gdp === undefined) fail(`no world row for ${MIN_LAST_YEAR}`);
if (aggRows.filter((r) => r.group_type === "who-region").length < 6 * 20) fail("too few WHO region rows");

writeFileSync(join(ROOT, "data/health-spending-by-country.csv"), toCSV(["iso3", "country", "who_region", "year", ...COLS], countryRows));
writeFileSync(join(ROOT, "data/health-spending-aggregates.csv"), toCSV(["group_type", "group_code", "group_name", "year", ...COLS], aggRows));
console.log(`countries ${iso.size}; country rows ${countryRows.length}; aggregate rows ${aggRows.length}; last year ${lastYear}`, stats);
