
import pytest

from app.schemas import (
    Ingredient,
    InventoryItem,
    NutrientRequirements,
)

from app.engines.optimizer import optimize_feed


# Synthetic test data.
# Not scientifically validated livestock feed data.

ingredients = [
    Ingredient(
        ingredient_id="test_a",
        name="Test Ingredient A",
        form="dry",
        dm_fraction=1.0,
        cp_fraction_dm=0.10,
        me_mj_per_kg_dm=10,
        ndf_fraction_dm=0.30,
        source="Synthetic test fixture",
    ),
    Ingredient(
        ingredient_id="test_b",
        name="Test Ingredient B",
        form="dry",
        dm_fraction=1.0,
        cp_fraction_dm=0.30,
        me_mj_per_kg_dm=12,
        ndf_fraction_dm=0.20,
        source="Synthetic test fixture",
    ),
]

inventory = [
    InventoryItem(
        ingredient_id="test_a",
        price_inr_per_kg=10,
        available_kg=20,
        quality_status="no_visible_concern",
    ),
    InventoryItem(
        ingredient_id="test_b",
        price_inr_per_kg=20,
        available_kg=20,
        quality_status="no_visible_concern",
    ),
]

requirements = NutrientRequirements(
    dry_matter_min_kg=10,
    dry_matter_max_kg=10,
    protein_min_kg=2,
    energy_min_mj=100,
    fibre_min_kg=2,
    fibre_max_kg=3,
)


def test_feasible_formulation():
    result = optimize_feed(
        ingredients, inventory, requirements
    )

    assert result.status == "feasible"
    assert len(result.items) > 0


def test_minimum_cost():
    result = optimize_feed(
        ingredients, inventory, requirements
    )

    assert result.status == "feasible"
    assert result.daily_cost_inr == pytest.approx(150)


def test_nutrient_constraints():
    result = optimize_feed(
        ingredients, inventory, requirements
    )

    assert result.status == "feasible"

    for nutrient in result.nutrients:
        if nutrient.target_min is not None:
            assert (
                nutrient.modeled_value
                >= nutrient.target_min - 1e-6
            )

        if nutrient.target_max is not None:
            assert (
                nutrient.modeled_value
                <= nutrient.target_max + 1e-6
            )


def test_insufficient_budget():
    result = optimize_feed(
        ingredients,
        inventory,
        requirements,
        budget_inr=100,
    )

    assert result.status == "infeasible"
    assert result.items == []
    assert result.daily_cost_inr is None


def test_empty_inventory():
    result = optimize_feed(
        ingredients, [], requirements
    )

    assert result.status == "infeasible"


def test_flagged_ingredient():
    flagged_inventory = [
        inventory[0],
        inventory[1].model_copy(
            update={"quality_status": "flagged"}
        ),
    ]

    result = optimize_feed(
        ingredients,
        flagged_inventory,
        requirements,
    )

    assert result.status == "infeasible"


def test_unknown_ingredient():
    unknown_inventory = [
        InventoryItem(
            ingredient_id="unknown",
            price_inr_per_kg=10,
            available_kg=20,
            quality_status="no_visible_concern",
        )
    ]

    result = optimize_feed(
        ingredients,
        unknown_inventory,
        requirements,
    )

    assert result.status == "invalid"


def test_duplicate_ingredient():
    result = optimize_feed(
        ingredients,
        [inventory[0], inventory[0]],
        requirements,
    )

    assert result.status == "invalid"


def test_conservative_without_ranges():
    result = optimize_feed(
        ingredients,
        inventory,
        requirements,
        mode="conservative",
    )

    assert result.status == "invalid"


def test_price_change():
    updated_inventory = [
        inventory[0],
        inventory[1].model_copy(
            update={"price_inr_per_kg": 30}
        ),
    ]

    result = optimize_feed(
        ingredients,
        updated_inventory,
        requirements,
    )

    assert result.status == "feasible"
    assert result.daily_cost_inr == pytest.approx(200)
