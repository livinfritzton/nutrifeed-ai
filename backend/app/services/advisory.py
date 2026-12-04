from app.schemas import AdvisoryRequest
from pydantic import BaseModel


class AdvisoryResponse(BaseModel):
    language: str
    summary: str
    instructions: list[str]
    warnings: list[str]
    generated_by: str = "rule_based_engine"


def generate_advisory(
    request: AdvisoryRequest
) -> AdvisoryResponse:

    result = request.formulation
    hindi = request.language == "hi"

    if result.status != "feasible":
        return AdvisoryResponse(
            language=request.language,
            summary=(
                "संतुलित आहार योजना उपलब्ध नहीं है।"
                if hindi else
                "No feasible feed formulation was found."
            ),
            instructions=[
                "बजट और उपलब्ध सामग्री की जांच करें।"
                if hindi else
                "Review the budget and available ingredients."
            ],
            warnings=result.warnings
        )

    cost = result.daily_cost_inr or 0

    if hindi:
        summary = (
            f"अनुमानित दैनिक आहार लागत: "
            f"{cost:.2f} रुपये।"
        )

        instructions = [
            f"{item.name}: {item.kg_as_fed:.2f} किलोग्राम"
            for item in result.items
        ]

        warnings = [
            "पशु को खिलाने से पहले विशेषज्ञ से पुष्टि करें।",
            "पोषक तत्वों के मान अनुमानित हैं।",
            "यह योजना आहार की सुरक्षा प्रमाणित नहीं करती।",
            "विटामिन और खनिजों का मूल्यांकन नहीं किया गया है।"
        ]

    else:
        summary = (
            f"Estimated daily feed cost: INR {cost:.2f}."
        )

        instructions = [
            f"Proposed quantity of {item.name}: "
            f"{item.kg_as_fed:.2f} kg."
            for item in result.items
        ]

        warnings = [
            "Obtain expert validation before feeding.",
            "Nutrient values are reference-based estimates.",
            "This formulation does not certify feed safety.",
            "Vitamins and minerals have not been evaluated."
        ]

    return AdvisoryResponse(
        language=request.language,
        summary=summary,
        instructions=instructions,
        warnings=list(dict.fromkeys(
            warnings + result.warnings
        ))
    )
