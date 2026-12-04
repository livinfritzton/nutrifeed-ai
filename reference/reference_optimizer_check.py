"""Sanity check: run the demo scenarios through a simple least-cost LP using the datasets."""
import json, sys
import numpy as np
from scipy.optimize import linprog

import os
D = os.path.dirname(os.path.abspath(__file__)) + "/"
ing = {i["id"]: i for i in json.load(open(D+"feed_ingredients.json"))["ingredients"]}
req = json.load(open(D+"animal_requirements.json"))
price = {p["id"]: p["typ"] for p in json.load(open(D+"feed_prices.json"))["items"]}
C = req["constraints_default"]

def requirement(bw, milk_l, fat, lact):
    m = bw**0.75; f = {"first":1.2,"second":1.1}.get(lact,1.0); mk = milk_l*1.03
    return dict(tdn=0.035*m*f + (0.168+0.0385*fat)*mk, cp=(3.56*m*f + (43.5+11.5*fat)*mk)/1000)

def solve(animal, stock, prices=None, exclude=(), conservative=False):
    prices = {**price, **(prices or {})}
    ids = [k for k in stock if k not in exclude and stock[k] > 0 and ing[k]["optimise"]]
    key = "min" if conservative else "typ"
    dm = np.array([ing[k]["dm_pct"]/100 for k in ids])
    cp = np.array([ing[k]["nutrients_dm_basis"]["cp_pct"][key]/100 for k in ids])*dm
    tdn = np.array([ing[k]["nutrients_dm_basis"]["tdn_pct"][key]/100 for k in ids])*dm
    ndf = np.array([ing[k]["nutrients_dm_basis"]["ndf_pct"]["typ"]/100 for k in ids])*dm
    rough = np.array([1.0 if ing[k]["category"].startswith("roughage") or ing[k]["category"]=="tree_leaves" else 0 for k in ids])*dm
    tree = np.array([1.0 if ing[k]["category"]=="tree_leaves" else 0 for k in ids])*dm
    cost = np.array([prices[k] for k in ids])
    bw = animal["bw_kg"]; R = requirement(bw, animal["milk_l"], animal["fat_pct"], animal.get("lactation"))
    A, b = [], []
    A += [-dm, dm]; b += [-C["dmi_pct_bw"]["min"]/100*bw, C["dmi_pct_bw"]["max"]/100*bw]
    conc = np.array([1.0 if ing[k]["category"].endswith("concentrate") else 0 for k in ids])
    rate = C["concentrate_min_kg_per_litre_milk"][animal["species"]]
    A += [-conc]; b += [-rate*animal["milk_l"]]
    A += [-tdn, tdn]; b += [-R["tdn"], R["tdn"]*C["tdn_supply_max_ratio"]]
    A += [-cp]; b += [-R["cp"]]
    A += [cp - C["cp_max_pct_dm"]/100*dm]; b += [0]
    A += [C["roughage_min_pct_dm"]/100*dm - rough]; b += [0]
    A += [C["ndf_min_pct_dm"]/100*dm - ndf]; b += [0]
    A += [ndf]; b += [C["ndf_intake_max_pct_bw"]["value"]/100*bw]
    A += [tree - C["tree_leaves_max_pct_dm"]/100*dm]; b += [0]
    bounds = []
    for j,k in enumerate(ids):
        lim = ing[k]["limits"]; ub = stock[k]/30 if stock[k] < 9000 else None
        if lim.get("max_kg_asfed"): ub = min(ub or 1e9, lim["max_kg_asfed"])
        if lim.get("max_pct_dm"):
            row = -lim["max_pct_dm"]/100*dm; row = row.copy(); row[j] += dm[j]
            A.append(row); b.append(0)
        bounds.append((0, ub))
    res = linprog(cost, A_ub=np.array(A), b_ub=np.array(b), bounds=bounds, method="highs")
    return ids, res, R, dm, cp, tdn, ndf

def report(title, animal, stock, **kw):
    ids, res, R, dm, cp, tdn, ndf = solve(animal, stock, **kw)
    print(f"\n== {title}  (need TDN {R['tdn']:.2f} kg, CP {R['cp']*1000:.0f} g)")
    if res.status != 0:
        print("   INFEASIBLE:", res.message); return None
    x = res.x
    for k, v in zip(ids, x):
        if v > 0.01: print(f"   {ing[k]['name_en']:<34} {v:5.2f} kg")
    print(f"   DM {dm@x:.1f} kg ({dm@x/animal['bw_kg']*100:.2f}% BW) | TDN {tdn@x:.2f} | CP {cp@x*1000:.0f} g ({cp@x/(dm@x)*100:.1f}% DM) | NDF {ndf@x/(dm@x)*100:.0f}% | cost Rs {res.fun:.0f}/day")
    return res.fun

S = {s["id"]: s for s in json.load(open(D+"demo_scenarios.json"))["scenarios"]}
BIG = 9999
k = S["kamla_barmer"]; st = {kk: (v if v else BIG) for kk, v in k["stock"].items()}
st["guar_churi"] = BIG; st["mustard_cake"] = BIG
report("Kamla (own feeds + can buy guar churi / mustard cake)", k["animal"], st)
report("Kamla, conservative mode", k["animal"], st, conservative=True)
r_ = S["ramesh_jodhpur"]
report("Ramesh, bajra OK", r_["animal"], dict(r_["stock"]))
report("Ramesh, bajra flagged (expect infeasible)", r_["animal"], dict(r_["stock"]), exclude=("bajra_grain",))
report("Ramesh, flagged + can buy wheat bran & barley", r_["animal"], {**r_["stock"], "wheat_bran": BIG, "barley_grain": BIG}, exclude=("bajra_grain",))
s = S["sita_nagaur"]; st = dict(s["stock"]); st["barley_grain"] = BIG
for p in s["price_overrides"]:
    report(f"Sita, bajra at Rs {p['bajra_grain']}/kg", s["animal"], st, prices=p)
