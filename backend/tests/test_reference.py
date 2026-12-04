from fastapi.testclient import TestClient
from app.main import app
c=TestClient(app)

def test_catalog():
    d=c.get('/v1/catalog').json(); assert len(d['ingredients'])==36 and len(d['regions'])==4
    assert all(x['price'] and x['availability'] for x in d['ingredients'])

def test_requirements_and_solver():
    a={'body_weight_kg':340,'milk_yield_liters':6,'milk_fat_pct':4,'scope_confirmed':True}
    assert c.post('/v1/requirements',json=a).status_code==200
    assert c.post('/v1/requirements',json={**a,'scope_confirmed':False}).status_code==422
    rows=[{'ingredient_id':x['id'],'price_inr_per_kg':x['price']['typ'],'available_kg':20,'quality_status':'no_visible_concern'} for x in c.get('/v1/catalog').json()['ingredients'] if x['optimise']]
    q={'animal':a,'inventory':rows}; r=c.post('/v1/formulate',json=q).json(); assert r['status']=='feasible',r
    assert r['daily_cost_inr']>0
    assert c.post('/v1/formulate',json={**q,'budget_inr':0}).json()['status']=='infeasible'
    assert c.post('/v1/formulate',json={**q,'inventory':[dict(x,quality_status='flagged') for x in rows]}).json()['status']=='infeasible'
