"""Versioned reference data; no live prices or laboratory measurements."""
import json
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.optimize import linprog
from fastapi import APIRouter, HTTPException
from app.schemas import AnimalProfile, FormulationRequest, FormulationResponse, RationItem, NutrientResult

@lru_cache(maxsize=4)
def read(name):
    return json.loads((Path(__file__).resolve().parents[1]/'data'/'reference'/f'{name}.json').read_text(encoding='utf-8'))

router = APIRouter(prefix='/v1', tags=['Reference dataset'])

@router.get('/catalog')
def catalog():
    feed, price, availability = (read(n) for n in ('feed_ingredients','feed_prices','local_availability'))
    p = {x['id']:x for x in price['items']}; a = {x['id']:x for x in availability['ingredients']}
    return {'version':feed['version'],'as_of':feed['as_of'],'region':price['region'],'warning':price['warning'],'regions':availability['regions'],'availability_confidence':availability['confidence'],'ingredients':[{**x,'ingredient_id':x['id'],'name':x['name_en'],'form':x['category'],'dm_fraction':x['dm_pct']/100,'cp_fraction_dm':x['nutrients_dm_basis']['cp_pct']['typ']/100,'ndf_fraction_dm':x['nutrients_dm_basis']['ndf_pct']['typ']/100,'price':p.get(x['id']),'availability':a.get(x['id'])} for x in feed['ingredients']]}

@router.get('/requirements')
def requirement_data():
    return read('animal_requirements')

@router.post('/requirements')
def requirements(animal: AnimalProfile):
    w,m,f=animal.body_weight_kg,animal.milk_yield_liters,animal.milk_fat_pct
    if not (250<=w<=500 and 0<m<=15 and 3<=f<=5 and animal.scope_confirmed):
        raise HTTPException(422,'Supported reference model: confirmed adult lactating cow, 250–500 kg, >0–15 L/day, 3–5% milk fat; not late pregnant or unwell.')
    factor={'first':1.2,'second':1.1,'later':1}[animal.lactation_number]; milk=m*1.03
    return {'dm_min':.022*w,'dm_max':.03*w,'tdn':.035*w**.75*factor+(.168+.0385*f)*milk,'cp':(3.56*w**.75*factor+(43.5+11.5*f)*milk)/1000,'ca_g':.04*w+(2.1+.25*f)*milk,'p_g':.0275*w+(1.3+.16*f)*milk,'source':read('animal_requirements')['source'],'method':'reference estimate'}

@router.post('/formulate',response_model=FormulationResponse)
def formulate(q:FormulationRequest):
    r=requirements(q.animal); w=q.animal.body_weight_kg
    warnings=['Reference model only; not a feeding prescription. Expert review required.','Mineral mixture, salt, vitamins and trace minerals are not included; cost is feed-only.','Prices are user-entered or indicative; visual screening does not establish safety.']
    def fail(status,msg): return FormulationResponse(status=status,mode=q.mode,warnings=warnings+[msg])
    data={x['id']:x for x in read('feed_ingredients')['ingredients']}; ids=[x.ingredient_id for x in q.inventory]
    if len(ids)!=len(set(ids)) or any(i not in data for i in ids): return fail('invalid','Unknown or duplicate ingredients.')
    rows=[x for x in q.inventory if x.quality_status=='no_visible_concern' and x.available_kg>0 and data[x.ingredient_id]['optimise']]
    if not rows:return fail('infeasible','No reviewed, eligible feed available.')
    ing=[data[x.ingredient_id] for x in rows]; dm=np.array([x['dm_pct']/100 for x in ing]); cost=np.array([x.price_inr_per_kg for x in rows]); key='min' if q.mode=='conservative' else 'typ'
    def nutrient(n,k): return dm*np.array([x['nutrients_dm_basis'][n][k]/100 for x in ing])
    cp=nutrient('cp_pct',key); tdn=nutrient('tdn_pct',key); ndf=nutrient('ndf_pct','typ'); cp_hi=nutrient('cp_pct','max' if key=='min' else 'typ'); tdn_hi=nutrient('tdn_pct','max' if key=='min' else 'typ'); ndf_lo=nutrient('ndf_pct','min' if key=='min' else 'typ'); ndf_hi=nutrient('ndf_pct','max' if key=='min' else 'typ')
    conc=np.array([float(x['category'].endswith('concentrate')) for x in ing]); tree=dm*np.array([x['category']=='tree_leaves' for x in ing]); rough=dm*(1-conc)
    A=[-dm,dm,-tdn,tdn_hi,-cp,cp_hi-.18*dm,.4*dm-rough,.28*dm-ndf_lo,ndf_hi,tree-.3*dm,-conc]; b=[-r['dm_min'],r['dm_max'],-r['tdn'],1.15*r['tdn'],-r['cp'],0,0,0,.016*w,0,-.4*q.animal.milk_yield_liters]
    # Typical mineral estimates, converted to grams/day.
    ca = dm * np.array([i['nutrients_dm_basis']['ca_pct'] * 10 for i in ing])
    phosphorus = dm * np.array([i['nutrients_dm_basis']['p_pct'] * 10 for i in ing])

    A.extend([-ca, -phosphorus])
    b.extend([-r['ca_g'], -r['p_g']])

    warnings.append(
        'Calcium and phosphorus use typical reference values in both modes; '
        'mineral ranges and upper limits are not validated. '
        'Complete mineral adequacy is not established.'
    )

    bounds=[]
    for j,(x,row) in enumerate(zip(ing,rows)):
        lim=x['limits']; cap=lim.get('max_kg_asfed'); bounds.append((0,min(row.available_kg,cap) if cap is not None else row.available_kg))
        if lim.get('max_pct_dm') is not None:
            v=-lim['max_pct_dm']/100*dm; v[j]+=dm[j]; A.append(v); b.append(0)
    if q.budget_inr is not None:A.append(cost);b.append(q.budget_inr)
    A=np.array(A);b=np.array(b); res=linprog(cost,A_ub=A,b_ub=b,bounds=bounds,method='highs')
    if res.status==2:return fail('infeasible','No candidate meets the modeled constraints. Review confirmed stock and budget; do not relax safety limits.')
    if not res.success or res.x is None:return fail('invalid','Solver failed.')
    x=res.x
    if not np.all(np.isfinite(x)) or np.any(A@x>b+1e-6) or any(v < -1e-6 or v > bound[1]+1e-6 for v,bound in zip(x,bounds)):return fail('invalid','Constraint verification failed.')
    return FormulationResponse(status='feasible',mode=q.mode,items=[RationItem(ingredient_id=i['id'],name=i['name_en'],kg_as_fed=float(v),cost_inr=float(v*c)) for i,v,c in zip(ing,x,cost) if v>1e-8],daily_cost_inr=float(cost@x),nutrients=[NutrientResult(name=n,unit='kg/day',modeled_value=float(v@x),target_min=lo,target_max=hi) for n,v,lo,hi in [('Dry matter',dm,r['dm_min'],r['dm_max']),('TDN',tdn,r['tdn'],1.15*r['tdn']),('Crude protein',cp,r['cp'],None),('NDF (typical)',ndf,None,.016*w)]] + [
        NutrientResult(
            name='Calcium (typical)',
            unit='g/day',
            modeled_value=float(ca@x),
            target_min=r['ca_g']
        ),
        NutrientResult(
            name='Phosphorus (typical)',
            unit='g/day',
            modeled_value=float(phosphorus@x),
            target_min=r['p_g']
        )
    ],warnings=warnings,sources=sorted({s for i in ing for s in i['source']['refs']}|set(read('animal_requirements')['source']['refs'])))
