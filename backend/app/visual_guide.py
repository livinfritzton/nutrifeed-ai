import json
from pathlib import Path
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/v1/visual", tags=["Visual Feed Guide"])

DATA = Path(__file__).resolve().parent / "data" / "feed_visual_id.json"

def load_guide():
    return json.loads(DATA.read_text(encoding="utf-8-sig"))

@router.get("/catalog")
def visual_catalog():
    return load_guide()

@router.get("/feed/{ingredient_id}")
def visual_feed(ingredient_id: str):
    guide = load_guide()

    for feed in guide["feeds"]:
        if feed["id"] == ingredient_id:
            return {
                "feed": feed,
                "visible_quality_checks": guide["issue_catalogue"].get(feed["form"], []),
                "limits": guide["limits"],
                "needs_farmer_confirmation": True
            }

    raise HTTPException(status_code=404, detail="Feed not found")
