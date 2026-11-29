# backend-3-practice

Реализовано API салона с FastAPI и хранением мастеров в SQLite через SQLAlchemy.

## Что есть

- `GET /categories` - список категорий с `servicesCount`;
- `GET /categories/{category_id}` - категория по id;
- `GET /masters` - список мастеров из таблицы `masters`;
- `GET /masters?specialization=Парикмахер` - фильтрация мастеров по специализации;
- `GET /masters/{master_id}` - мастер по id, `404` если не найден.

При первом запуске создается файл `salon.db`, таблица `masters` и стартовые записи:

- `Анна` (`Парикмахер`)
- `Мария` (`Визажист`)

## Быстрый старт

```powershell
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

## Проверка endpoint

```powershell
Invoke-RestMethod http://127.0.0.1:8000/masters
Invoke-RestMethod http://127.0.0.1:8000/masters?specialization=Парикмахер
Invoke-RestMethod http://127.0.0.1:8000/masters/1
Invoke-WebRequest http://127.0.0.1:8000/masters/999
```

## Тесты

```powershell
python -m pytest -q
```


