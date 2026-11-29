from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_get_categories_returns_list_with_required_fields() -> None:
    response = client.get("/categories")

    assert response.status_code == 200
    payload = response.json()
    assert isinstance(payload, list)
    assert len(payload) == 4
    assert payload[0]["id"] == 1
    assert payload[0]["name"] == "Стрижки и укладки"
    assert "servicesCount" in payload[0]


def test_get_category_by_id_returns_single_category() -> None:
    response = client.get("/categories/1")

    assert response.status_code == 200
    assert response.json()["id"] == 1
    assert response.json()["name"] == "Стрижки и укладки"
    assert "servicesCount" in response.json()


def test_get_category_by_id_returns_404_for_unknown_id() -> None:
    response = client.get("/categories/999")

    assert response.status_code == 404
    assert response.text == "Category not found"

