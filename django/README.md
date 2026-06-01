# WarehouseIQ — Versión Django (Python)

Backend y frontend en **Python + Django**, misma base PostgreSQL que Node (`warehouse_iq`).  
Modelos `managed=False` — no altera el esquema de `database/init.sql`.

## Instalación

```bash
cd django
py -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
py manage.py migrate
py manage.py runserver 8000
```

**http://localhost:8000** — `admin@warehouse.com` / `Admin123!`

## Módulos migrados

| Módulo | Ruta |
|--------|------|
| Dashboard | `/` |
| Productos + detalle | `/products/`, `/products/<id>/` |
| Movimientos | `/movements/` |
| Lotes | `/batches/` |
| Proveedores | `/suppliers/` |
| Clientes | `/clients/` |
| Ubicaciones | `/locations/` |
| Alertas | `/alerts/` |
| Fidelización | `/loyalty/` |
| Reportes CSV | `/reports/` |
| Asistente IA (Groq) | `/chatbot/` |
| Admin Django | `/admin/` |

## Comandos de gestión (Python)

```bash
py manage.py warehouse_stats      # KPI en consola
py manage.py export_inventory     # CSV en exports/
py manage.py db_health            # Prueba de conexión
py manage.py test inventory       # Tests unitarios
```

## Estructura Python

```
django/
  config/           # settings, urls
  inventory/
    models.py       # ORM → tablas PostgreSQL
    views/          # vistas por módulo
    services/       # lógica (reportes, dashboard, chatbot)
    management/     # comandos CLI
    tests/
  templates/
```

## Convivencia con Node

| | Node | Django |
|--|------|--------|
| Puerto | 3000 | 8000 |
| Lenguaje | JavaScript | **Python** |
