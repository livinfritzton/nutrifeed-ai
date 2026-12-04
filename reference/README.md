# NutriFeed AI: starter datasets (v0.1.0, 4 Dec 2026)

Starter data for the hackathon demo. It is **not lab-verified** and must be reviewed by an animal nutritionist before any field use.

## Files

| File | What it holds |
|---|---|
| `feed_ingredients.json` / `.csv` | 36 feeds (crop residues, green fodder, desert tree leaves, grains, oil cakes, guar meal, supplements): DM %, CP, TDN, NDF (typ/min/max), Ca, P, inclusion limits, cautions, visual-quality flags, source, confidence |
| `animal_requirements.json` | Requirement formulas, default ration constraints, local breed defaults, plus a precomputed table (196 rows) |
| `animal_requirements_table.csv` | The precomputed table only: species × body weight × milk × fat → DMI range, TDN, CP, Ca, P |
| `local_availability.json` / `.csv` | 4 Rajasthan zones with districts; month-by-month availability and regional level (high/medium/low) for every feed; lean-season notes |
| `feed_prices.json` / `.csv` | INR/kg min–typ–max, source and date, cost per kg DM, **protein per ₹10**, seasonal price multipliers, MSP 2026-27 reference |
| `demo_scenarios.json` | 3 sample farmers (Kamla, Ramesh, Sita) for the demo, including the infeasible case and the "sell or feed" price change |
| `reference_optimizer_check.py` | The SciPy/HiGHS LP used to test the data. Copy the constraint logic into your backend |
| `NutriFeed_data.xlsx` | The same tables in one workbook for teammates to review |

## Key conventions

- **Nutrients are on a dry-matter basis.** `kg DM = kg as fed × dm_pct / 100`.
- **Conservative mode:** use `min` instead of `typ` for CP and TDN.
- **Stock → daily limit:** `max kg/day = stock_kg / 30` (planning days, editable).
- **Supplements are fixed amounts, not optimised:** salt 30 g/day; mineral mixture 50 g + 10 g per litre above 5 L (cap 120 g).
- `source.type` is one of: `cited` (from the references below), `literature_typical` (typical textbook range; verify), `estimate` (team estimate; verify locally).

## Default ration constraints (in `animal_requirements.json`)

- DM intake 2.2–3.0 % of body weight
- TDN ≥ requirement and ≤ 1.15 × requirement; CP ≥ requirement and ≤ 18 % of DM
- Roughage ≥ 40 % of DM; NDF ≥ 28 % of DM; NDF intake ≤ 1.6 % of body weight
- **Concentrate ≥ 0.4 kg per litre of milk (cattle), 0.5 (buffalo)**. Without this rule the optimiser feeds an all-straw diet to a milking cow
- Tree leaves together ≤ 30 % of DM; guar meal ≤ 10 % of DM; per-feed kg caps (e.g. mustard cake 2 kg, cottonseed cake 2.5 kg, moth grain 1 kg)
- v1 scope: adult lactating cow. Pregnant (>7 months), dry, growing or buffalo → show "not supported yet"

## Test results (reference optimiser, typical values)

| Scenario | Result |
|---|---|
| Kamla, Tharparkar 340 kg, 6 L | Feasible, ~₹107/day: bajra stover, bajra grain, khejri loong, ~1 kg guar churi |
| Ramesh, Gir 370 kg, 8 L, bajra OK | Feasible, ~₹151/day |
| Ramesh, bajra flagged by photo check | **Infeasible** (not enough concentrate) → demo the "why" message |
| Ramesh, flagged + buys barley | Feasible again, ~₹152/day |
| Sita, Rathi 320 kg, 7 L, bajra ₹19/kg | Feeds 3.5 kg bajra (**feed it**) |
| Sita, bajra ₹28/kg | Bajra drops to 0.9 kg, barley replaces it (**sell some**) |

## Sources

Cited values:
- Guar meal: Feedipedia, "Guar (Cyamopsis tetragonoloba)", https://feedipedia.review.fao.org/node/311 (CP ~40–45 % DM; churi/korma; antinutritional factors)
- Guar churi/korma prices and ruminant dosage (5–12 %): supplier listings on IndiaMart and TradeIndia (Dec 2026)
- Khejri (loong): ICAR *Indian Farming* 70(07), 2020 (~12 % CP, 8–10 % tannin; Ardu 21.8 % CP); ICAR *Indian Farming* article on western Rajasthan fodder trees (11–13 % CP, Ca 1.92 %, P 0.18 %, TDN 40 %); Feedipedia node 261 (~14 % CP, winter lopping)
- Ber leaves (pala): NDDB dairyknowledge.in, https://dairyknowledge.in/dkp/node/758 (CP 18.6 %, digestibility 36 %)
- Tree leaves ≤ 30 % of DM intake: ICAR *Indian Farming*, fodder trees article (Dec 2021)
- Bajra MSP 2026-27 ₹2,900/q, maize ₹2,410/q, jowar hybrid ₹4,023/q: Govt of India announcement (newsonair.gov.in, May 2026)
- Bajra mandi prices May–Jun 2026 (₹1,800–2,278/q): Rajasthan APMC data via NaPanta
- Moth bean (₹4,800–5,865/q, 2025) and barley (₹2,000–2,100/q, Jun 2026): Bikaner mandi via khetiwadi.com

Derived values:
- Requirements: NRC (1989) *Nutrient Requirements of Dairy Cattle*, 6th rev. ed. (maintenance of a 400 kg lactating cow TDN 3.13 kg, CP 318 g, scaled by BW^0.75; per-kg-milk values for 3–5 % fat, linearly extended to buffalo fat). **Cross-check against ICAR (2013) Nutrient Requirements of Cattle and Buffalo.**
- All other nutrient values: typical Indian ranges; check against ICAR feed composition tables / Feedipedia.
- Availability levels and most roughage/cake prices: team estimates; confirm with farmers, traders or the cooperative.

## Known gaps

No vitamins or trace minerals (handled by the fixed mineral mixture). No anti-nutrient amounts (handled as inclusion limits). Buffalo requirements are extrapolated. Breed defaults are approximate. Prices change weekly, so let the farmer edit every price.
