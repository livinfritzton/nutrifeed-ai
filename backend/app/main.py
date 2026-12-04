
from fastapi import FastAPI

app = FastAPI(
    title="NutriFeed AI",
    description="Intelligent livestock feed screening and formulation",
    version="1.0.0"
)


@app.get("/")
def root():
    return {
        "project": "NutriFeed AI",
        "team": "MindBot",
        "problem_statement": 3,
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "NutriFeed AI Backend"
    }


@app.get("/features")
def features():
    return {
        "features": [
            "AI-assisted feed identification",
            "Visual quality screening",
            "Nutritional estimation",
            "Minimum-cost feed formulation",
            "Uncertainty-aware optimization",
            "Cost comparison",
            "Bilingual advisory"
        ],
        "implementation_status": "in development",
        "languages": ["English", "Hindi"],
        "disclaimer": (
            "Decision-support prototype. "
            "Nutritional estimates require expert validation."
        )
    }

from app.demo import router as demo_router
app.include_router(demo_router)

from fastapi import HTTPException

from app.schemas import Ingredient
from app.engines.dataset import (
    load_ingredients,
    get_ingredient,
    DatasetError,
)


@app.get(
    "/ingredients",
    response_model=list[Ingredient]
)
def ingredients():

    try:
        return load_ingredients()

    except DatasetError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc)
        )


@app.get(
    "/ingredients/{ingredient_id}",
    response_model=Ingredient
)
def ingredient_details(ingredient_id: str):

    try:
        item = get_ingredient(ingredient_id)

    except DatasetError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc)
        )

    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Ingredient not found."
        )

    return item


from app.engines.quality import (
    QualityObservation,
    QualityResult,
    assess_quality
)

@app.post("/quality/assess", response_model=QualityResult, tags=["Quality"])
def quality_assessment(observation: QualityObservation):
    return assess_quality(observation)


from app.schemas import AdvisoryRequest
from app.services.advisory import (
    AdvisoryResponse,
    generate_advisory
)

@app.post(
    "/explain",
    response_model=AdvisoryResponse,
    tags=["Advisory"]
)
def explain_formulation(request: AdvisoryRequest):
    return generate_advisory(request)


from fastapi.middleware.cors import CORSMiddleware

import os
from app.engines.reference import router as reference_router
app.include_router(reference_router)
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:8081,http://127.0.0.1:8081").split(","), allow_methods=["GET","POST","OPTIONS"], allow_headers=["Content-Type"])

from app.visual_guide import router as visual_router
app.include_router(visual_router)

from app.services.vision import router as vision_router
app.include_router(vision_router)
