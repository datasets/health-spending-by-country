# Fact check: health-spending-by-country

Claims: README lede, "What stands out", Data counts, Caveats; the three `views` and the description in datapackage.json. All from WHO GHO API responses retrieved 2026-12-05 (archived gzipped in `archive/`; `data/*.csv` are built from them by `scripts/build.mjs`).

- United States 2023: 16.69% of GDP ("16.7%"), $13,473 per person ("about $13,500"); 2000: 12.49% ("12.5%"); 2020: 18.51% ("18.5%"). Highest per person of all 193 countries with data; share of GDP exceeded only by Tuvalu (27.1%) and Naoero (18.2%).
- Average country (WHO's "global" row, which matches the plain mean of the country rows to within about 0.05) 2023: 6.83% of GDP ("6.8%"), $1,436.5 per person ("about $1,440"); 2000: 5.44% ("5.4%"), $445.2 ("about $445").
- Germany 11.74, Switzerland 11.69, France 11.51, Sweden 11.15, Canada 11.18, Japan 10.73, UK 10.99, Australia 10.39 ("between 10.4% and 11.7%", view: "10% and 12%").
- 2023 of 194 countries with a GDP share: 29 at 10% or more, 69 under 5%.
- Per person 2023: Madagascar $17.44, US $13,473, ratio 772 ("more than 750 times"); average high-income country $3,673 ("about $3,700"), average low-income country $45.1 ("about $45").
- Out-of-pocket share 2023 (194 countries): above 50% in 32, 65% or more in 10; Armenia 80.5, Bangladesh 79.3, Turkmenistan 77.4, Afghanistan 77.1; US 10.9 ("11%"), France 9.26 ("9%"); world 36.97 (2000, "37%") to 30.26 (2023, "30%").
- External share, world: 4.96 (2000, "5%") to 9.85 (2023, "10%"); 30% or more in 22 countries in 2023. Government share, world: 51.27 (2000), 52.69 (2023) ("53%" label, "near 52%").
- Niue 79.7% of GDP in 2006 ("80%"); Tuvalu 27.1, Naoero 18.2, Niue 16.1 in 2023.
- Counts: 4,590 country rows; 195 countries; 264 aggregate rows (11 groups x 24 years); years 2000-2023.
- Licence: quotes in README and `archive/PROVENANCE.md` against `archive/who-data-terms.txt` and the live terms page.

Recompute from the CSVs (independent of the build; run in the dataset root):

```sh
python3 -I - <<'PY'
import csv
R=list(csv.DictReader(open("data/health-spending-by-country.csv")));A=list(csv.DictReader(open("data/health-spending-aggregates.csv")))
f=lambda r,c: float(r[c]) if r[c] else None
y=[r for r in R if r["year"]=="2023"]
g=lambda i,Y,c:[f(r,c) for r in R if r["iso3"]==i and r["year"]==Y][0]
print("US",g("USA","2023","health_spending_pct_gdp"),g("USA","2023","health_spending_per_person_usd"),g("USA","2000","health_spending_pct_gdp"),g("USA","2020","health_spending_pct_gdp"))
w=lambda Y,c:[f(a,c) for a in A if a["group_code"]=="GLOBAL" and a["year"]==Y][0]
print("world",[w(Y,c) for Y in("2000","2023") for c in("health_spending_pct_gdp","health_spending_per_person_usd","out_of_pocket_share_pct","external_share_pct","government_share_pct")])
gd=[f(r,"health_spending_pct_gdp") for r in y if f(r,"health_spending_pct_gdp") is not None]
print("n",len(gd),"ge10",sum(x>=10 for x in gd),"lt5",sum(x<5 for x in gd))
pc=sorted((f(r,"health_spending_per_person_usd"),r["country"]) for r in y if f(r,"health_spending_per_person_usd") is not None);print(len(pc),pc[0],pc[-1],pc[-1][0]/pc[0][0])
o=[(f(r,"out_of_pocket_share_pct"),r["country"]) for r in y if f(r,"out_of_pocket_share_pct") is not None];print(len(o),sum(x>50 for x,_ in o),sum(x>=65 for x,_ in o),sorted(o)[-4:])
print("ext>=30",sum(1 for r in y if f(r,"external_share_pct") is not None and f(r,"external_share_pct")>=30))
print([(a["group_code"],a["health_spending_per_person_usd"]) for a in A if a["year"]=="2023" and a["group_type"]=="income-group"])
print(len(R),len({r["iso3"] for r in R}),len(A))
PY
```
- Aggregates: WHO's world row matches the plain mean of the country rows to within about 0.05 (2013 external share: 10.03 against 10.09; 2023 per person $1,436.54 against $1,436.51): they are country averages, labelled as such in README, views, column descriptions and the world row name.
