from dataclasses import dataclass

from fastapi import FastAPI
from fastapi.responses import PlainTextResponse


@dataclass(frozen=True)
class Category:
    category_id: int
    name: str


@dataclass(frozen=True)
class Service:
    service_id: int
    name: str
    category_id: int


app = FastAPI(title="Beauty Salon API")


categories = [
    Category(category_id=1, name="Стрижки и укладки"),
    Category(category_id=2, name="Маникюр и педикюр"),
    Category(category_id=3, name="Брови и ресницы"),
    Category(category_id=4, name="Спа-процедуры"),
]

services = [
    Service(service_id=1, name="Женская стрижка", category_id=1),
    Service(service_id=2, name="Мужская стрижка", category_id=1),
    Service(service_id=3, name="Детская стрижка", category_id=1),
    Service(service_id=4, name="Укладка на каждый день", category_id=1),
    Service(service_id=5, name="Вечерняя укладка", category_id=1),
    Service(service_id=6, name="Классический маникюр", category_id=2),
    Service(service_id=7, name="Аппаратный маникюр", category_id=2),
    Service(service_id=8, name="Покрытие гель-лаком", category_id=2),
    Service(service_id=9, name="Классический педикюр", category_id=2),
    Service(service_id=10, name="Аппаратный педикюр", category_id=2),
    Service(service_id=11, name="Оформление бровей", category_id=3),
    Service(service_id=12, name="Окрашивание бровей", category_id=3),
    Service(service_id=13, name="Ламинирование ресниц", category_id=3),
    Service(service_id=14, name="Окрашивание ресниц", category_id=3),
    Service(service_id=15, name="СПА для рук", category_id=4),
    Service(service_id=16, name="СПА для ног", category_id=4),
    Service(service_id=17, name="Массаж головы", category_id=4),
    Service(service_id=18, name="Аромауход", category_id=4),
]


def _services_count_by_category(category_id: int) -> int:
    return sum(1 for service in services if service.category_id == category_id)


def _serialize_category(category: Category) -> dict[str, int | str]:
    return {
        "id": category.category_id,
        "name": category.name,
        "servicesCount": _services_count_by_category(category.category_id),
    }


@app.get("/categories")
def get_categories() -> list[dict[str, int | str]]:
    return [_serialize_category(category) for category in categories]


@app.get("/categories/{category_id}")
def get_category_by_id(category_id: int):
    category = next((item for item in categories if item.category_id == category_id), None)
    if category is None:
        return PlainTextResponse(content="Category not found", status_code=404)
    return _serialize_category(category)


