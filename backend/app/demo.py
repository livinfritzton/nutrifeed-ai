
from fastapi import APIRouter

from app.schemas import (
    Ingredient,
    NutrientRequirements,
    FormulationRequest,
    FormulationResponse,
)

from app.engines.optimizer import optimize_feed

router = APIRouter(
    prefix="/demo",
    tags=["Synthetic Demo"]
)

DEMO_INGREDIENTS = [
    Ingredient(
        ingredient_id="test_a",
        name="Test Ingredient A",
        form="dry",
        dm_fraction=1.0,
        cp_fraction_dm=0.10,
        me_mj_per_kg_dm=10,
        ndf_fraction_dm=0.30,
        source="Synthetic demonstration data",
    ),
    Ingredient(
        ingredient_id="test_b",
        name="Test Ingredient B",
        form="dry",
        dm_fraction=1.0,
        cp_fraction_dm=0.30,
        me_mj_per_kg_dm=12,
        ndf_fraction_dm=0.20,
        source="Synthetic demonstration data",
    ),
]

DEMO_REQUIREMENTS = NutrientRequirements(
    dry_matter_min_kg=10,
    dry_matter_max_kg=10,
    protein_min_kg=2,
    energy_min_mj=100,
    fibre_min_kg=2,
    fibre_max_kg=3,
)


@router.get("/ingredients")
def get_demo_ingredients():
    return DEMO_INGREDIENTS


@router.get("/requirements")
def get_demo_requirements():
    return DEMO_REQUIREMENTS


@router.post(
    "/formulate",
    response_model=FormulationResponse
)
def formulate_demo(request: FormulationRequest):

    result = optimize_feed(
        ingredients=DEMO_INGREDIENTS,
        inventory=request.inventory,
        requirements=DEMO_REQUIREMENTS,
        budget_inr=request.budget_inr,
        mode=request.mode,
    )

    result.warnings.insert(
        0,
        "SYNTHETIC DEMO ONLY. Animal profile is not "
        "used to calculate these test requirements. "
        "Not suitable for actual animal feeding."
    )

    return result
