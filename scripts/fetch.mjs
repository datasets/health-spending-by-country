// Download WHO Global Health Expenditure Database (GHED) series from the Global Health
// Observatory (GHO) OData API into archive/ and record each file in archive/sources.json.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Source: https://ghoapi.azureedge.net/api/<IndicatorCode>, WHO's own public API, no key.
// GHED is WHO's health-accounts database; the GHO API serves its indicators (codes GHED_*).
// Each series is stored gzipped. Required files are checked for shape here; a failed, empty
// or reshaped response stops the run and nothing is written over the archived copies. The
// WHO terms pages are archived for provenance only: if they fail (e.g. on a GitHub runner)
// the archived copy is kept and the run carries on.

import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
const API = "https://ghoapi.azureedge.net/api";
export const CODES = [
  "GHED_CHEGDP_SHA2011",
  "GHED_CHE_pc_US_SHA2011",
  "GHED_OOP_pc_US_SHA2011",
  "GHED_GGHE-DGDP_SHA2011",
  "GHED_GGHE-DCHE_SHA2011",
  "GHED_OOPSCHE_SHA2011",
  "GHED_PVT-DCHE_SHA2011",
  "GHED_EXTCHE_SHA2011",
  "GHED_GGHE-DGGE_SHA2011",
];
const SELECT = "IndicatorCode,SpatialDimType,SpatialDim,ParentLocationCode,TimeDim,Dim1,NumericValue,Low,High,Comments,Date";
const q = (code) => `${API}/${code}?$select=${SELECT}`;
const inList = CODES.map((c) => `IndicatorCode eq '${c}'`).join(" or ");

// [url, local name, required, minimum rows (JSON files)]
const FILES = [
  ...CODES.map((c) => [q(c), `${c}.json.gz`, true, 4000]),
  [`${API}/DIMENSION/COUNTRY/DimensionValues`, "dimension-COUNTRY.json.gz", true, 200],
  [`${API}/DIMENSION/REGION/DimensionValues`, "dimension-REGION.json.gz", true, 5],
  [`${API}/DIMENSION/WORLDBANKINCOMEGROUP/DimensionValues`, "dimension-WORLDBANKINCOMEGROUP.json.gz", true, 4],
  [`${API}/Indicator?$filter=${inList}`, "indicators.json.gz", true, CODES.length],
  ["https://www.who.int/about/policies/publishing/data-policy/terms-and-conditions", "who-data-terms-and-conditions.html", false, 0],
  ["https://www.who.int/about/policies/publishing/copyright", "who-copyright-licensing.html", false, 0],
];

const sha = (b) => createHash("sha256").update(b).digest("hex");
const retrieved = new Date().toISOString().slice(0, 10);
const srcPath = join(ARCHIVE, "sources.json");
const previous = existsSync(srcPath) ? JSON.parse(readFileSync(srcPath, "utf8")) : [];
const out = [];
const pending = []; // write only after every required file has passed

async function get(url) {
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(url.replace(/ /g, "%20"), { headers: { "User-Agent": UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) { last = e; await new Promise((r) => setTimeout(r, 3000 * (i + 1))); }
  }
  throw last;
}

for (const [url, name, required, minRows] of FILES) {
  try {
    let body = await get(url);
    if (name.endsWith(".json.gz")) {
      const j = JSON.parse(body.toString("utf8"));
      if (!Array.isArray(j.value) || j.value.length < minRows) throw new Error(`only ${j.value?.length} rows (need ${minRows})`);
      // Stable, compact archive: drop the volatile OData context URL; sort for a stable diff.
      const rows = j.value.sort((a, b) => JSON.stringify([a.SpatialDimType, a.SpatialDim, a.TimeDim]).localeCompare(JSON.stringify([b.SpatialDimType, b.SpatialDim, b.TimeDim])));
      body = gzipSync(Buffer.from(JSON.stringify({ value: rows })), { level: 9, mtime: 0 });
    } else if (body.length < 500) throw new Error(`only ${body.length} bytes`);
    const old = previous.find((p) => p.file === name);
    const same = old && old.sha256 === sha(body);
    pending.push([join(ARCHIVE, name), body]);
    out.push({ url, file: name, retrieved: same ? old.retrieved : retrieved, bytes: body.length, sha256: sha(body) });
    console.log(`${name}: ${body.length} bytes${same ? " (unchanged)" : ""}`);
  } catch (e) {
    if (required) {
      console.error(`fetch: FAILED ${url}: ${e.message}. Nothing written.`);
      process.exit(1);
    }
    const old = previous.find((p) => p.file === name);
    if (!old) { console.error(`fetch: ${url}: ${e.message} and no archived copy`); process.exit(1); }
    out.push(old);
    console.warn(`${name}: ${e.message}; keeping the archived copy from ${old.retrieved}`);
  }
}

for (const [path, body] of pending) writeFileSync(path, body);
writeFileSync(srcPath, JSON.stringify(out, null, 2) + "\n");
