from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

clean_sample = {
    "visible_mold": False,
    "unusual_discoloration": False,
    "insect_infestation": False,
    "foreign_material": False,
    "excessive_dampness": False,
    "unusual_odor": False
}

formulation = {
    "status": "feasible",
    "mode": "nominal",
    "items": [
        {
            "ingredient_id": "test_a",
            "name": "Synthetic ingredient A",
            "kg_as_fed": 5,
            "cost_inr": 50
        }
    ],
    "nutrients": [],
    "daily_cost_inr": 50,
    "warnings": ["Synthetic demonstration only."],
    "sources": []
}


def test_health():
    response = client.get("/health")
    assert response.status_code == 200


def test_clean_feed():
    response = client.post(
        "/quality/assess", json=clean_sample
    )
    assert response.status_code == 200
    assert response.json()["status"] == "no_visible_concern"
    assert response.json()["eligible_for_optimization"] is True


def test_moldy_feed():
    response = client.post(
        "/quality/assess",
        json={**clean_sample, "visible_mold": True}
    )
    assert response.status_code == 200
    assert response.json()["status"] == "flagged"
    assert response.json()["eligible_for_optimization"] is False


def test_insect_infestation():
    response = client.post(
        "/quality/assess",
        json={**clean_sample, "insect_infestation": True}
    )
    assert response.json()["status"] == "flagged"


def test_incomplete_quality_check():
    response = client.post("/quality/assess", json={})
    assert response.status_code == 200
    assert response.json()["status"] == "unreviewed"
    assert response.json()["eligible_for_optimization"] is False


def test_english_advisory():
    response = client.post(
        "/explain",
        json={"formulation": formulation, "language": "en"}
    )
    assert response.status_code == 200
    assert response.json()["language"] == "en"
    assert "50.00" in response.json()["summary"]


def test_hindi_advisory():
    response = client.post(
        "/explain",
        json={"formulation": formulation, "language": "hi"}
    )
    assert response.status_code == 200
    assert response.json()["language"] == "hi"
    assert "50.00" in response.json()["summary"]


def test_infeasible_advisory():
    response = client.post(
        "/explain",
        json={
            "formulation": {
                "status": "infeasible",
                "mode": "nominal"
            },
            "language": "en"
        }
    )
    assert response.status_code == 200
    assert "No feasible" in response.json()["summary"]


def test_invalid_language():
    response = client.post(
        "/explain",
        json={"formulation": formulation, "language": "xyz"}
    )
    assert response.status_code == 422


def test_api_documentation():
    response = client.get("/openapi.json")
    assert response.status_code == 200
    paths = response.json()["paths"]
    assert "/quality/assess" in paths
    assert "/explain" in paths

