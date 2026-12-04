
from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class BaseSchema(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)


class AnimalProfile(BaseSchema):
    animal_type: Literal["dairy_cow"] = "dairy_cow"
    body_weight_kg: float = Field(gt=0)
    milk_yield_liters: float = Field(ge=0)
    milk_fat_pct: float = Field(default=4, ge=3, le=5)
    lactation_number: Literal["first", "second", "later"] = "later"
    scope_confirmed: bool = False
    lactation_stage: Literal["early", "mid", "late"] = "mid"


class Ingredient(BaseSchema):
    ingredient_id: str
    name: str
    form: str
    dm_fraction: float = Field(gt=0, le=1)
    cp_fraction_dm: float = Field(ge=0, le=1)
    me_mj_per_kg_dm: float = Field(ge=0)
    ndf_fraction_dm: float = Field(ge=0, le=1)
    source: str


class InventoryItem(BaseSchema):
    ingredient_id: str
    price_inr_per_kg: float = Field(ge=0)
    available_kg: float = Field(ge=0)
    quality_status: Literal[
        "no_visible_concern",
        "flagged",
        "unreviewed"
    ] = "unreviewed"


class NutrientRequirements(BaseSchema):
    dry_matter_min_kg: float = Field(gt=0)
    dry_matter_max_kg: float = Field(gt=0)
    protein_min_kg: float = Field(ge=0)
    energy_min_mj: float = Field(ge=0)
    fibre_min_kg: float = Field(ge=0)
    fibre_max_kg: float = Field(ge=0)


class FormulationRequest(BaseSchema):
    animal: AnimalProfile
    inventory: list[InventoryItem] = Field(min_length=1)
    budget_inr: float | None = Field(default=None, ge=0)
    mode: Literal["nominal", "conservative"] = "nominal"
    language: Literal["en", "hi"] = "en"


class RationItem(BaseSchema):
    ingredient_id: str
    name: str
    kg_as_fed: float
    cost_inr: float


class NutrientResult(BaseSchema):
    name: str
    unit: str
    modeled_value: float
    target_min: float | None = None
    target_max: float | None = None


class FormulationResponse(BaseSchema):
    status: Literal["feasible", "infeasible", "invalid"]
    mode: Literal["nominal", "conservative"]
    items: list[RationItem] = Field(default_factory=list)
    nutrients: list[NutrientResult] = Field(default_factory=list)
    daily_cost_inr: float | None = None
    warnings: list[str] = Field(default_factory=list)
    sources: list[str] = Field(default_factory=list)


class AdvisoryRequest(BaseSchema):
    formulation: FormulationResponse
    language: Literal["en", "hi"] = "en"
