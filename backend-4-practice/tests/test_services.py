from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_create_service_returns_201_for_valid_payload() -> None:
    payload = {
        "categoryId": 3,
        "title": "Наращивание ресниц",
        "desc": "Огромные ресницы уже через 30 минут",
        "duration": 30,
        "price": 1500.00,
    }

    response = client.post("/services", json=payload)

    assert response.status_code == 201
    body = response.json()
    assert body["categoryId"] == 3
    assert body["title"] == "Наращивание ресниц"
    assert body["desc"] == "Огромные ресницы уже через 30 минут"
    assert body["duration"] == 30
    assert body["price"] == 1500.00


def test_create_service_returns_422_for_invalid_type() -> None:
    payload = {
        "categoryId": 3,
        "title": "Наращивание ресниц",
        "desc": "Огромные ресницы уже через 30 минут",
        "duration": 30,
        "price": "бесплатно",
    }

    response = client.post("/services", json=payload)

    assert response.status_code == 422


def test_create_service_returns_422_for_invalid_values() -> None:
    payload = {
        "categoryId": 3,
        "title": "Наращивание ресниц",
        "desc": "",
        "duration": 0,
        "price": -1500.00,
    }

    response = client.post("/services", json=payload)

    assert response.status_code == 422

