
import numpy as np
from scipy.optimize import linprog

from app.schemas import (
    Ingredient,
    InventoryItem,
    NutrientRequirements,
    FormulationResponse,
    RationItem,
    NutrientResult,
)


def optimize_feed(
    ingredients: list[Ingredient],
    inventory: list[InventoryItem],
    requirements: NutrientRequirements,
    budget_inr: float | None = None,
    mode: str = "nominal",
) -> FormulationResponse:

    warnings = [
        "Reference-based nutritional estimates only.",
        "Expert validation is required before actual feeding.",
        "Mineral and vitamin adequacy is not evaluated.",
    ]

    def failure(status, message):
        return FormulationResponse(
            status=status,
            mode=mode,
            warnings=warnings + [message],
        )

    if mode == "conservative":
        return failure(
            "invalid",
            "Conservative mode requires documented nutrient ranges."
        )

    if (
        requirements.dry_matter_min_kg
        > requirements.dry_matter_max_kg
        or requirements.fibre_min_kg
        > requirements.fibre_max_kg
    ):
        return failure(
            "invalid",
            "Invalid nutritional requirement bounds."
        )

    ingredient_map = {
        item.ingredient_id: item
        for item in ingredients
    }

    inventory_ids = [
        item.ingredient_id for item in inventory
    ]

    if len(inventory_ids) != len(set(inventory_ids)):
        return failure(
            "invalid",
            "Duplicate inventory ingredients."
        )

    selected = []
    prices = []
    availability = []

    for item in inventory:

        if item.ingredient_id not in ingredient_map:
            return failure(
                "invalid",
                f"Unknown ingredient: {item.ingredient_id}"
            )

        if item.quality_status != "no_visible_concern":
            warnings.append(
                f"{item.ingredient_id} excluded: "
                f"{item.quality_status}."
            )
            continue

        if item.available_kg <= 0:
            continue

        selected.append(
            ingredient_map[item.ingredient_id]
        )

        prices.append(item.price_inr_per_kg)
        availability.append(item.available_kg)

    if not selected:
        return failure(
            "infeasible",
            "No eligible ingredients are available."
        )

    costs = np.array(prices, dtype=float)

    # Nutritional coefficients per kg of as-fed ingredient

    dm = np.array([
        item.dm_fraction
        for item in selected
    ])

    protein = np.array([
        item.dm_fraction * item.cp_fraction_dm
        for item in selected
    ])

    energy = np.array([
        item.dm_fraction * item.me_mj_per_kg_dm
        for item in selected
    ])

    fibre = np.array([
        item.dm_fraction * item.ndf_fraction_dm
        for item in selected
    ])

    # Convert nutritional constraints into A_ub @ x <= b_ub

    A_ub = [
        -dm,
        dm,
        -protein,
        -energy,
        -fibre,
        fibre,
    ]

    b_ub = [
        -requirements.dry_matter_min_kg,
        requirements.dry_matter_max_kg,
        -requirements.protein_min_kg,
        -requirements.energy_min_mj,
        -requirements.fibre_min_kg,
        requirements.fibre_max_kg,
    ]

    # Optional budget constraint

    if budget_inr is not None:
        A_ub.append(costs)
        b_ub.append(budget_inr)

    bounds = [
        (0, quantity)
        for quantity in availability
    ]

    A = np.array(A_ub, dtype=float)
    b = np.array(b_ub, dtype=float)

    result = linprog(
        c=costs,
        A_ub=A,
        b_ub=b,
        bounds=bounds,
        method="highs",
    )

    if result.status == 2:
        return failure(
            "infeasible",
            "No formulation satisfies all current constraints."
        )

    if not result.success or result.x is None:
        return failure(
            "invalid",
            "Optimization solver failed."
        )

    quantities = np.asarray(result.x)

    # Independently verify the solver output

    tolerance = 1e-6

    if (
        not np.all(np.isfinite(quantities))
        or np.any(A @ quantities > b + tolerance)
        or np.any(quantities < -tolerance)
        or np.any(
            quantities > np.array(availability) + tolerance
        )
    ):
        return failure(
            "invalid",
            "Solution failed constraint verification."
        )

    ration_items = []

    for index, quantity in enumerate(quantities):

        if quantity <= 0:
            continue

        ration_items.append(
            RationItem(
                ingredient_id=selected[index].ingredient_id,
                name=selected[index].name,
                kg_as_fed=float(quantity),
                cost_inr=float(quantity * costs[index]),
            )
        )

    nutrients = [
        NutrientResult(
            name="Dry Matter",
            unit="kg/day",
            modeled_value=float(dm @ quantities),
            target_min=requirements.dry_matter_min_kg,
            target_max=requirements.dry_matter_max_kg,
        ),
        NutrientResult(
            name="Crude Protein",
            unit="kg/day",
            modeled_value=float(protein @ quantities),
            target_min=requirements.protein_min_kg,
        ),
        NutrientResult(
            name="Metabolizable Energy",
            unit="MJ/day",
            modeled_value=float(energy @ quantities),
            target_min=requirements.energy_min_mj,
        ),
        NutrientResult(
            name="Neutral Detergent Fibre",
            unit="kg/day",
            modeled_value=float(fibre @ quantities),
            target_min=requirements.fibre_min_kg,
            target_max=requirements.fibre_max_kg,
        ),
    ]

    return FormulationResponse(
        status="feasible",
        mode=mode,
        items=ration_items,
        nutrients=nutrients,
        daily_cost_inr=float(costs @ quantities),
        warnings=warnings,
        sources=sorted({
            item.source for item in selected
        }),
    )
