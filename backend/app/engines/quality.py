from pydantic import BaseModel
from typing import Literal


class QualityObservation(BaseModel):
    visible_mold: bool | None = None
    unusual_discoloration: bool | None = None
    insect_infestation: bool | None = None
    foreign_material: bool | None = None
    excessive_dampness: bool | None = None
    unusual_odor: bool | None = None


class QualityResult(BaseModel):
    status: Literal[
        "no_visible_concern",
        "flagged",
        "unreviewed"
    ]
    concerns: list[str]
    eligible_for_optimization: bool
    recommendation: str
    disclaimer: str


def assess_quality(
    observation: QualityObservation
) -> QualityResult:

    checks = {
        "Visible mold": observation.visible_mold,
        "Unusual discoloration": observation.unusual_discoloration,
        "Insect infestation": observation.insect_infestation,
        "Foreign material": observation.foreign_material,
        "Excessive dampness": observation.excessive_dampness,
        "Unusual odor": observation.unusual_odor
    }

    concerns = [
        name for name, value in checks.items()
        if value is True
    ]

    if concerns:
        status = "flagged"
        eligible = False
        recommendation = (
            "Exclude this ingredient and seek expert assessment."
        )

    elif any(value is None for value in checks.values()):
        status = "unreviewed"
        eligible = False
        recommendation = (
            "Complete all quality observations before formulation."
        )

    else:
        status = "no_visible_concern"
        eligible = True
        recommendation = (
            "No reported quality concerns. "
            "Eligible for preliminary formulation only."
        )

    return QualityResult(
        status=status,
        concerns=concerns,
        eligible_for_optimization=eligible,
        recommendation=recommendation,
        disclaimer=(
            "Preliminary screening only. This assessment cannot "
            "detect hidden toxins, pathogens or actual nutrient "
            "levels and does not certify feed safety."
        )
    )
