# backend-2-practice

Реализованы 2 endpoint для категорий услуг:

- `GET /categories` - список всех категорий с полем `servicesCount`;
- `GET /categories/{category_id}` - информация о категории по id;
- для отсутствующей категории возвращается `404` и текст `Category not found`.

## Быстрый старт

```powershell
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

## Примеры запросов

```powershell
Invoke-RestMethod http://127.0.0.1:8000/categories
Invoke-RestMethod http://127.0.0.1:8000/categories/1
```

Для несуществующей категории:

```powershell
Invoke-WebRequest http://127.0.0.1:8000/categories/999
```

## Тесты

```powershell
python -m pytest -q
```


