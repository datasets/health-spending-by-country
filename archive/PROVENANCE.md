# Provenance

Retrieved 2026-12-05 by `scripts/fetch.mjs`. No key or login is needed. Every request sends `User-Agent: datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; no personal details. Terms were read before any download (see Licence).

## What was fetched

All from WHO's own Global Health Observatory (GHO) OData API, https://ghoapi.azureedge.net/api, which serves the indicators of WHO's Global Health Expenditure Database (GHED, https://apps.who.int/nha/database) under codes `GHED_*_SHA2011`. This is the producer, not a republisher (Our World in Data was only the map of demand). The GHED site's Excel download was not used: the GHO API serves the same series as JSON, scriptable from GitHub runners. `ghed.who.int` did not answer from this machine.

Each request asks for every year and the columns `IndicatorCode, SpatialDimType, SpatialDim, ParentLocationCode, TimeDim, Dim1, NumericValue, Low, High, Comments, Date`, and is stored gzipped as `{"value": [...]}` (sorted, so a re-fetch of unchanged data is byte-identical).

| File | Source | Used as |
|---|---|---|
| `GHED_CHEGDP_SHA2011.json.gz` | Current health expenditure (CHE) as % of GDP | `health_spending_pct_gdp` |
| `GHED_CHE_pc_US_SHA2011.json.gz` | CHE per capita in US$ | `health_spending_per_person_usd` |
| `GHED_GGHE-DGDP_SHA2011.json.gz` | Domestic general government health expenditure (GGHE-D) as % of GDP | `government_health_spending_pct_gdp` |
| `GHED_GGHE-DCHE_SHA2011.json.gz` | GGHE-D as % of CHE | `government_share_pct` |
| `GHED_OOPSCHE_SHA2011.json.gz` | Out-of-pocket expenditure as % of CHE | `out_of_pocket_share_pct` |
| `GHED_PVT-DCHE_SHA2011.json.gz` | Domestic private health expenditure as % of CHE | `private_share_pct` |
| `GHED_EXTCHE_SHA2011.json.gz` | External health expenditure as % of CHE | `external_share_pct` |
| `GHED_OOP_pc_US_SHA2011.json.gz` | Out-of-pocket expenditure per capita in US$ | `out_of_pocket_per_person_usd` |
| `GHED_GGHE-DGGE_SHA2011.json.gz` | GGHE-D as % of general government expenditure | `government_health_pct_of_gov_spending` |
| `dimension-*.json.gz`, `indicators.json.gz` | /api/DIMENSION/<name>/DimensionValues, /api/Indicator | Names, WHO region of each code, indicator names |
| `who-data-terms-and-conditions.html`, `who-copyright-licensing.html`, `who-data-terms.txt` | who.int pages | The terms, for provenance (re-fetched 2026-12-05; no embedded keys or tokens found). `who-data-terms.txt` is the text extracted on 2026-12-04 |

`sources.json` records each URL, size, sha256 and retrieval date. All JSON files are required: `fetch.mjs` stops, writing nothing, on an HTTP error or too few rows; the two who.int pages may fail (the archived copy is kept).

## Choices

- **Not fetched.** The PPP-dollar per-capita series (`GHED_CHE_pc_PPP_SHA2011`, `GHED_OOP_pc_PPP_SHA2011`, `GHED_GGHE-D_pc_PPP_SHA2011` and others) are listed in the API's indicator table but return 0 rows (checked 2026-12-05). Primary health care (`GHED_PHC_*`) series were left out as a different topic.
- **Years.** 2000 to 2023 (all WHO has). WHO's own load date on the values is 2025-12-05.
- **Values.** WHO's `NumericValue`, unchanged. No value is rounded, filled, smoothed or computed. Uncertainty bounds are not published for these series (`Low`, `High` empty); `Comments` are empty.
- **Aggregates.** World, the six WHO regions and four World Bank income groups, as WHO publishes them. They are unweighted means of the countries in each group (checked 2026-12-05: the world values match the plain mean of the country values to within about 0.05 point or dollar; 2000 and 2023 match to the fourth digit except per-person dollars (off by about $0.03); a few years differ by up to 0.05 point), so the build names the world row "World (average of countries)" and the README says so. They are not population- or GDP-weighted totals. WHO sub-regions and UN regions are skipped.
- **Name.** `health-spending-by-country`, the phrase a reader would search for.

## Build checks

`scripts/build.mjs` stops if: indicator code or dimension is not as expected; a value is non-numeric or outside its range (shares 0-100, per-person dollars 0-30,000); a country code is not in the COUNTRY dimension; a country-year-measure repeats; fewer than 190 countries; fewer than 185 countries with spending, per-person spending and out-of-pocket share in 2023; the government, private and external shares do not add to 100 (within 1 point); out-of-pocket exceeds private by more than 0.5 point; government spending exceeds total (% of GDP); the latest year is before 2023. On 2026-12-05 all checks passed. (Out-of-pocket exceeded private by up to 0.33 point in 13 country-years, for Azerbaijan and Kyrgyzstan, WHO rounding; the tolerance is 0.5.)

## Licence

Quoted from https://www.who.int/about/policies/publishing/data-policy/terms-and-conditions (full text in `who-data-terms.txt`):

> WHO grants to you the royalty-free, worldwide, non-exclusive right to use, reproduce, extract, download, copy, distribute, display or include the Datasets and data contained therein in other products for public health purposes.

> By using the Datasets, you agree to appropriately acknowledge and provide attribution to WHO and the country or countries having provided the underlying data (as indicated in the Datasets) in the following format: WHO, title of dataset, year, date of access, acknowledgement of the country or countries having provided the underlying data.

> As part of the Licensed Use, you may minimally alter or adapt figures and tables in the Datasets to match the style of your publication. Any other alteration or modification of the Datasets (including abbreviations, additions, or deletions) may be made only with the prior written authorization of WHO.

> You will not sell or otherwise transfer the Datasets and/or data contained therein to any third party, except within the Licensed Use. [...] Datasets shall not be used for or in conjunction with the promotion of a commercial enterprise and/or its product(s) or service(s), and/or in any way that suggests that WHO endorses any specific company, products or services.

These are not open-licence terms (the DataPressr checker's allowlist flags them: datapressr-w6u.4). Rufus decided on 4 Dec 2026 that semi-closed sources are fine to publish on what their terms allow. The build selects, labels and reshapes and does not change any value. WHO's terms allow only minimal alteration of tables and figures and no separate WHO authorisation was sought; this is recorded as a risk.

## Upkeep

Living, annual. `.github/workflows/update.yml` re-fetches on the 12th of each month and rebuilds; changed data goes to a branch `refresh/<date>` with an issue, because the README and views quote dated figures.
