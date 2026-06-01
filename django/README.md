# WarehouseIQ — Versión Django (rama `django`)

Backend y frontend en **Python + Django**, usando la **misma base de datos PostgreSQL** que el proyecto Node (`warehouse_iq`).  
Los modelos son **no gestionados** (`managed=False`): Django **no altera** las tablas creadas por `database/init.sql`.

## Requisitos

- Python 3.11+ (probado con 3.14 vía `py`)
- PostgreSQL con datos ya cargados (`init.sql` + `seed.sql`)
- Variables en `django/.env` o en el `.env` de la raíz del repo

## Instalación

```bash
cd django
py -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edita .env (misma DB y GROQ_API_KEY que Node)
py manage.py migrate
py manage.py runserver 8000
```

Abre: **http://localhost:8000**

## Credenciales

Las mismas del proyecto Node:

- Email: `admin@warehouse.com`
- Password: `Admin123!`

## Qué incluye esta versión (MVP)

| Módulo | Ruta |
|--------|------|
| Login / Logout | `/auth/login/` |
| Dashboard (KPI) | `/` |
| Listado productos | `/products/` |
| Asistente IA (Groq) | `/chatbot/` |

## Convivencia con Node

| | Node (rama `main`) | Django (rama `django`) |
|--|-------------------|------------------------|
| Puerto | 3000 | 8000 |
| Carpeta | raíz `warehouse-iq/` | `warehouse-iq/django/` |
| BD | `warehouse_iq` | misma BD |

Puedes tener ambos corriendo a la vez (puertos distintos).

## Próximos pasos (desarrollo)

- Movimientos, proveedores, clientes, reportes PDF/Excel
- Más pantallas en plantillas Django
- Rama `fronet` para solo plantillas/CSS si se desea separar trabajo

## Comandos útiles

```bash
py manage.py check
py manage.py runserver 8000
```
