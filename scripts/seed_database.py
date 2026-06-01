#!/usr/bin/env python3
"""
Ejecuta database/seed.sql contra PostgreSQL (equivalente en Python al seed de Node).
Uso: py scripts/seed_database.py
Requiere: pip install psycopg2-binary python-dotenv
"""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'django'))

try:
    from dotenv import load_dotenv
    import psycopg2
except ImportError:
    print('Instala: pip install psycopg2-binary python-dotenv')
    sys.exit(1)

load_dotenv(ROOT / '.env')
load_dotenv(ROOT / 'django' / '.env')

sql_path = ROOT / 'database' / 'seed.sql'
if not sql_path.exists():
    print(f'No se encontró {sql_path}')
    sys.exit(1)

sql = sql_path.read_text(encoding='utf-8')

conn = psycopg2.connect(
    host=os.getenv('DB_HOST', 'localhost'),
    port=os.getenv('DB_PORT', '5432'),
    dbname=os.getenv('DB_NAME', 'warehouse_iq'),
    user=os.getenv('DB_USER', 'postgres'),
    password=os.getenv('DB_PASSWORD', ''),
)
conn.autocommit = True
try:
    with conn.cursor() as cur:
        cur.execute(sql)
    print('Seed ejecutado correctamente.')
finally:
    conn.close()
