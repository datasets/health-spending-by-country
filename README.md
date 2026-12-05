In 2023 the United States spent 16.7% of its GDP on health, about $13,500 a person: more per person than any other country with data, and a bigger share of GDP than any except two Pacific islands. The average country spent 6.8% of GDP and about $1,440 a person. This dataset has WHO's health-spending accounts for about 195 countries, 2000 to 2023: how much is spent, and who pays.

## What stands out

- **The United States stands apart.** It spent 16.7% of GDP on health in 2023, up from 12.5% in 2000, and 18.5% at the 2020 peak. Germany, Switzerland, France, Sweden, Canada, Japan, the United Kingdom and Australia all spend between 10.4% and 11.7%. Of 194 countries, 29 spend 10% or more and 69 spend under 5%.
- **A gap of more than 750 times per person.** Spending per person in 2023 ranged from $17 in Madagascar to $13,473 in the United States, among the 193 countries with data. The average high-income country spent about $3,700 a person, the average low-income country about $45.
- **The average country spends more.** Spending per person in the average country went from about $445 in 2000 to about $1,440 in 2023, and from 5.4% to 6.8% of GDP.
- **In many countries households pay most of the bill.** Out-of-pocket spending was over half of all health spending in 32 of 194 countries in 2023, and 65% or more in ten, led by Armenia (80%), Bangladesh (79%), Turkmenistan (77%) and Afghanistan (77%). In the United States it was 11%, in France 9%. In the average country the out-of-pocket share fell from 37% in 2000 to 30%.
- **Foreign money has doubled its share.** External funds (aid) were about 5% of health spending in the average country in 2000 and about 10% in 2023, and are 30% or more in 22 countries.

## Data

- `data/health-spending-by-country.csv`: one row per country and year, 2000-2023 (4,590 rows, 195 countries and territories). Columns: `iso3`, `country`, `who_region`, `year`, then `health_spending_pct_gdp`, `health_spending_per_person_usd`, `government_health_spending_pct_gdp`, `government_share_pct`, `out_of_pocket_share_pct`, `private_share_pct`, `external_share_pct`, `out_of_pocket_per_person_usd` and `government_health_pct_of_gov_spending`. Blank means WHO publishes no value.
- `data/health-spending-aggregates.csv`: the same columns for "World", the six WHO regions and four World Bank income groups (264 rows). **These are simple averages of the countries in each group**, as WHO publishes them (the world row is close to the plain mean of the country rows): not weighted by population, GDP or spending, so they describe the average country, not the world total.

Definitions (WHO): "health spending" is current health expenditure: all money spent on health services and goods in the year, by government, households, insurers and foreign donors, excluding capital investment such as buildings. Dollars are current US dollars at market exchange rates. The three financing shares (government, private, external) add to 100%; out-of-pocket is the part of private spending paid directly by households. Values are WHO's, unrounded and unchanged.

## Caveats

- **Not adjusted for prices.** Per-person dollars use market exchange rates, so they overstate the gap between rich and poor countries in what care actually buys. WHO's purchasing-power (PPP) series exist in its database but the API returns no rows for them, so they are not here; compare countries with the share of GDP.
- **Compiled and estimated by WHO.** The figures come from national health accounts compiled by WHO with countries; WHO re-issues the whole series each year, so earlier values can change between releases.
- **Small economies swing widely.** Tuvalu (27% of GDP in 2023) and Naoero (18%) are above the United States, with Niue (16%) just behind; Niue's share was 38% in 2001 and 80% in 2006. Treat figures for very small countries with care.
- **2020 and 2021 stand out.** Shares of GDP jumped in many countries (the US reached 18.5% in 2020), so trend comparisons that start or end in those years can mislead.
- **The series stops at 2023.** WHO's latest data lag by about two years.
- **Names are WHO's** (United States of America; Naoero is Nauru).

## Source and licence

World Health Organization, Global Health Expenditure Database (GHED), served through the Global Health Observatory (GHO) OData API, retrieved 2026-12-05: nine indicators with codes `GHED_*_SHA2011` (see `archive/PROVENANCE.md`).

Terms: WHO's [Data Policy, Terms and conditions](https://www.who.int/about/policies/publishing/data-policy/terms-and-conditions) for datasets. They allow use of the data "for public health purposes", require attribution, allow only minimal alteration of tables and figures, and do not allow sale, transfer to third parties outside that use, use "in conjunction with the promotion of a commercial enterprise", or implying WHO endorsement. The full text is in `archive/who-data-terms.txt`. No value is changed, rounded or computed: the files select, label and reshape WHO's table into CSV, and WHO has not given separate authorisation beyond its published terms, which allow only minimal alteration. This is not an open licence: check the terms before reuse, and ask WHO for permission for uses they do not cover. This is DataHub's reshaping of WHO data, not a WHO product, and WHO does not endorse it.

Please cite: WHO, Global Health Expenditure Database (GHED), via the Global Health Observatory API, accessed 5 December 2026, with thanks to the countries that provided the underlying data.

## Upkeep

This dataset is updated annually; WHO updates GHED about once a year (the check is monthly). A GitHub Actions job fetches the GHO data on the 12th of each month. If it changed, the rebuilt data goes to a review branch with an issue, not straight to the main branch, so the dated figures above can be updated and checked first. The job fails, and publishes nothing, if the download is broken, truncated or changes shape. The view titles and descriptions in `datapackage.json` are hand-written, so update them on each refresh.
