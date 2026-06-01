# WarehouseIQ — Gestión Inteligente de Inventarios

WarehouseIQ es una aplicación web monolítica para gestionar inventario de bodega con control de stock, movimientos (entrada/salida/traslados), alertas, reportes (PDF/Excel), auditoría, usuarios con roles y un asistente de IA para consultas en lenguaje natural.

## Tecnologías (doble stack)

| Capa | Lenguaje / framework | Ubicación | Puerto |
|------|----------------------|-----------|--------|
| **Backend principal** | **JavaScript** — Node.js + Express | Raíz del repo (`app.js`, `controllers/`, `models/`) | 3000 |
| **Backend alternativo** | **Python** — Django | Carpeta `django/` | 8000 |
| Base de datos | PostgreSQL | `database/init.sql` | 5432 |
| Frontend | Plantillas EJS + CSS (Node) / Django Templates (Python) | `views/`, `django/templates/` | — |

Ambas versiones comparten la **misma base de datos** `warehouse_iq`. Ver `django/README.md` para ejecutar la versión Python.

## Características principales

- Autenticación segura (JWT en cookie HttpOnly) y contraseñas cifradas con bcrypt.
- Sesiones con `express-session` persistidas en PostgreSQL (`connect-pg-simple`).
- Dashboard con métricas y gráficas (Chart.js CDN).
- Productos: CRUD, paginación y filtros; desactivación lógica si existen movimientos.
- Stock: semáforo visual y alertas automáticas por stock bajo.
- Movimientos: entradas con registro de lote, salidas con FIFO automático por lotes, traslados de ubicación.
- Lotes: vencimientos y estados (vigente / próximo / vencido).
- Proveedores y clientes: gestión básica + historial de entradas/salidas.
- Fidelización: puntos por ventas y canje con validación.
- Reportes: inventario, movimientos y clientes + exportación PDF/Excel, **envío por correo** y **compartir** (WhatsApp, enlace, Web Share).
- Auditoría automática de acciones HTTP (middleware).
- Chatbot IA (Groq) solo para consultas (sin crear/editar/eliminar datos).

## Requisitos previos

- Node.js v18+ (recomendado v20 LTS)
- Python 3.11+ (para la versión Django en `django/`)
- PostgreSQL 14+
- npm y pip

## Instalación (paso a paso)

1. Descomprime/Clona el proyecto.
2. Entra a la carpeta:

```bash
cd warehouse-iq
```

3. Instala dependencias:

```bash
npm install
```

4. Crea la base de datos:

```sql
CREATE DATABASE warehouse_iq;
```

5. Ejecuta scripts SQL:

```bash
psql -U postgres -d warehouse_iq -f database/init.sql
psql -U postgres -d warehouse_iq -f database/seed.sql
```

6. Configura variables de entorno:

```bash
copy .env.example .env
```

Edita `.env` con tus credenciales de PostgreSQL, `SESSION_SECRET`, `JWT_SECRET` y (opcional) correo y Anthropic.

7. Ejecuta:

```bash
npm start
```

Luego abre:

- http://localhost:3000

## Acceso inicial

- Email: `admin@warehouse.com`
- Password: `Admin123!`

## Roles y permisos (resumen)

- Operador: inventario, movimientos, clientes, proveedores, ubicaciones, reportes y chatbot.
- Administrador: todo lo anterior + usuarios, configuración y auditoría.

## Chatbot de IA (Anthropic)

1. Configura `ANTHROPIC_API_KEY` en `.env`.
2. El asistente está disponible en:
   - Botón flotante (todas las pantallas)
   - Módulo `/chatbot`

Restricción: el chatbot solo puede **consultar** y responde usando contexto generado en tiempo real desde PostgreSQL por cada petición.

## Exportación de reportes

- Inventario: `/reports/inventory` (+ `PDF` / `Excel`)
- Movimientos: `/reports/movements` (+ `PDF` / `Excel`)
- Clientes (reporte fidelización): `/loyalty/report` (+ `PDF` / `Excel`)

## Estructura del proyecto

```
warehouse-iq/
├── app.js
├── package.json
├── .env.example
├── database/
│   ├── init.sql
│   └── seed.sql
├── config/
│   ├── database.js
│   └── mailer.js
├── middleware/
│   ├── auth.js
│   └── logger.js
├── models/
│   ├── userModel.js
│   ├── productModel.js
│   ├── movementModel.js
│   ├── supplierModel.js
│   ├── clientModel.js
│   ├── locationModel.js
│   ├── batchModel.js
│   ├── loyaltyModel.js
│   ├── auditModel.js
│   ├── alertModel.js
│   └── configModel.js
├── controllers/
├── routes/
├── views/
└── public/
    ├── css/
    ├── js/
    └── img/
```

## Comandos disponibles

- `npm start` — ejecutar servidor
- `npm run dev` — modo desarrollo (nodemon)
- `npm run db:init` — muestra instrucción para ejecutar init.sql
- `npm run db:seed` — muestra instrucción para ejecutar seed.sql

## Tecnologías utilizadas

- Node.js + Express
- EJS (plantillas)
- PostgreSQL + `pg` (SQL directo por módulos)
- JWT (`jsonwebtoken`)
- bcrypt
- `express-session` + `connect-pg-simple`
- `express-validator`
- `helmet`, `express-rate-limit`, `morgan`
- `pdfkit`, `exceljs`
- `nodemailer`
- Chart.js (CDN), Font Awesome (CDN), Google Fonts Inter

## Problemas comunes

- **Error de conexión a PostgreSQL**: revisa `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y que PostgreSQL esté iniciado.
- **No llegan correos**: Gmail requiere `MAIL_PASS` como App Password y habilitar 2FA. Configure `MAIL_USER`, `MAIL_PASS` y opcionalmente `SYSTEM_URL` en `.env` para enviar reportes adjuntos desde la sección *Enviar o compartir* en cada reporte.
- **Chatbot responde error**: verifica `ANTHROPIC_API_KEY` y salida a internet.

## Licencia

MIT.

