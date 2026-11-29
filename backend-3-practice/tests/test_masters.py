from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_get_masters_returns_all_items() -> None:
    response = client.get("/masters")

    assert response.status_code == 200
    payload = response.json()
    assert isinstance(payload, list)
    assert len(payload) >= 2
    assert payload[0]["id"] == 1
    assert payload[0]["name"] == "Анна"
    assert payload[0]["specialization"] == "Парикмахер"


def test_get_masters_filters_by_specialization() -> None:
    response = client.get("/masters", params={"specialization": "Парикмахер"})

    assert response.status_code == 200
    payload = response.json()
    assert len(payload) >= 1
    assert all(item["specialization"] == "Парикмахер" for item in payload)


def test_get_master_by_id_returns_item() -> None:
    response = client.get("/masters/1")

    assert response.status_code == 200
    assert response.json() == {
        "id": 1,
        "name": "Анна",
        "specialization": "Парикмахер",
    }


def test_get_master_by_id_returns_404_for_unknown_id() -> None:
    response = client.get("/masters/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Master not found"}

