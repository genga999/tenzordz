from dataclasses import dataclass
from typing import Annotated, Generator

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker


@dataclass(frozen=True)
class Category:
    category_id: int
    name: str


@dataclass(frozen=True)
class CatalogService:
    service_id: int
    name: str
    category_id: int


class ServiceCreate(BaseModel):
    categoryId: int
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    desc: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    duration: int = Field(ge=30, le=180)
    price: float = Field(gt=0)


class Base(DeclarativeBase):
    pass


class Master(Base):
    __tablename__ = "masters"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    specialization: Mapped[str] = mapped_column(String(100), nullable=False)


class ServiceDB(Base):
    __tablename__ = "services"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    category_id: Mapped[int] = mapped_column(nullable=False)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(String(100), nullable=False)
    duration: Mapped[int] = mapped_column(nullable=False)
    price: Mapped[float] = mapped_column(nullable=False)


app = FastAPI(title="Beauty Salon API")

engine = create_engine("sqlite:///./salon.db", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


categories = [
    Category(category_id=1, name="Стрижки и укладки"),
    Category(category_id=2, name="Маникюр и педикюр"),
    Category(category_id=3, name="Брови и ресницы"),
    Category(category_id=4, name="Спа-процедуры"),
]

catalog_services = [
    CatalogService(service_id=1, name="Женская стрижка", category_id=1),
    CatalogService(service_id=2, name="Мужская стрижка", category_id=1),
    CatalogService(service_id=3, name="Детская стрижка", category_id=1),
    CatalogService(service_id=4, name="Укладка на каждый день", category_id=1),
    CatalogService(service_id=5, name="Вечерняя укладка", category_id=1),
    CatalogService(service_id=6, name="Классический маникюр", category_id=2),
    CatalogService(service_id=7, name="Аппаратный маникюр", category_id=2),
    CatalogService(service_id=8, name="Покрытие гель-лаком", category_id=2),
    CatalogService(service_id=9, name="Классический педикюр", category_id=2),
    CatalogService(service_id=10, name="Аппаратный педикюр", category_id=2),
    CatalogService(service_id=11, name="Оформление бровей", category_id=3),
    CatalogService(service_id=12, name="Окрашивание бровей", category_id=3),
    CatalogService(service_id=13, name="Ламинирование ресниц", category_id=3),
    CatalogService(service_id=14, name="Окрашивание ресниц", category_id=3),
    CatalogService(service_id=15, name="СПА для рук", category_id=4),
    CatalogService(service_id=16, name="СПА для ног", category_id=4),
    CatalogService(service_id=17, name="Массаж головы", category_id=4),
    CatalogService(service_id=18, name="Аромауход", category_id=4),
]


def _services_count_by_category(category_id: int) -> int:
    return sum(1 for service in catalog_services if service.category_id == category_id)


def _serialize_master(master: Master) -> dict[str, int | str]:
    return {
        "id": master.id,
        "name": master.name,
        "specialization": master.specialization,
    }


def _serialize_service(service: ServiceDB) -> dict[str, int | float | str]:
    return {
        "id": service.id,
        "categoryId": service.category_id,
        "title": service.title,
        "desc": service.description,
        "duration": service.duration,
        "price": service.price,
    }


def _init_db() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        has_data = db.scalar(select(Master.id).limit(1))
        if has_data is None:
            db.add_all(
                [
                    Master(id=1, name="Анна", specialization="Парикмахер"),
                    Master(id=2, name="Мария", specialization="Визажист"),
                ]
            )
            db.commit()


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.on_event("startup")
def on_startup() -> None:
    _init_db()


# TestClient может запускаться без lifecycle-контекста, поэтому инициализируем БД сразу.
_init_db()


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


@app.get("/masters")
def get_masters(
    specialization: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[dict[str, int | str]]:
    statement = select(Master)
    if specialization:
        statement = statement.where(Master.specialization == specialization)

    masters = db.scalars(statement).all()
    return [_serialize_master(master) for master in masters]


@app.get("/masters/{master_id}")
def get_master_by_id(master_id: int, db: Session = Depends(get_db)) -> dict[str, int | str]:
    master = db.get(Master, master_id)
    if master is None:
        raise HTTPException(status_code=404, detail="Master not found")
    return _serialize_master(master)


@app.post("/services", status_code=201)
def create_service(payload: ServiceCreate, db: Session = Depends(get_db)) -> dict[str, int | float | str]:
    category_exists = any(category.category_id == payload.categoryId for category in categories)
    if not category_exists:
        raise HTTPException(status_code=404, detail="Category not found")

    service = ServiceDB(
        category_id=payload.categoryId,
        title=payload.title,
        description=payload.desc,
        duration=payload.duration,
        price=payload.price,
    )
    db.add(service)
    db.commit()
    db.refresh(service)
    return _serialize_service(service)


