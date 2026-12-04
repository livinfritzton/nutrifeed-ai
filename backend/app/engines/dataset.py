
import json
from pathlib import Path
from pydantic import ValidationError

from app.schemas import Ingredient


DATA_DIR = Path(__file__).resolve().parents[1] / "data"

INGREDIENTS_FILE = DATA_DIR / "ingredients.json"


class DatasetError(Exception):
    pass


def load_ingredients() -> list[Ingredient]:

    if not INGREDIENTS_FILE.exists():
        raise DatasetError(
            "Ingredient dataset file not found."
        )

    try:
        raw = INGREDIENTS_FILE.read_text(
            encoding="utf-8-sig"
        )

        data = json.loads(raw)

    except (OSError, ValueError) as exc:
        raise DatasetError(
            "Ingredient dataset is unreadable or invalid JSON."
        ) from exc

    if isinstance(data, dict):
        data = data.get("ingredients")

    if not isinstance(data, list):
        raise DatasetError(
            "Dataset must contain an ingredient list."
        )

    if not data:
        raise DatasetError(
            "Scientific ingredient dataset is empty."
        )

    try:
        ingredients = [
            Ingredient.model_validate(item)
            for item in data
        ]

    except ValidationError as exc:
        raise DatasetError(
            f"Ingredient validation failed: {exc}"
        ) from exc

    ids = [
        item.ingredient_id
        for item in ingredients
    ]

    if len(ids) != len(set(ids)):
        raise DatasetError(
            "Duplicate ingredient IDs detected."
        )

    for item in ingredients:
        if not item.source.strip():
            raise DatasetError(
                f"Missing source: {item.ingredient_id}"
            )

    return ingredients


def get_ingredient(
    ingredient_id: str
) -> Ingredient | None:

    for item in load_ingredients():

        if item.ingredient_id == ingredient_id:
            return item

    return None
