import json

import requests
from django.conf import settings

from .inventory_context import build_inventory_context, context_to_prompt_text

SYSTEM_RULES = """Eres el asistente de inventario de WarehouseIQ.

REGLAS:
- Solo puedes responder consultas usando EXCLUSIVAMENTE el contexto JSON entregado.
- No puedes crear, modificar ni eliminar registros.
- No inventes cifras fuera del contexto.

IMPORTANTE (Dashboard):
- Si el usuario pide "datos del dashboard", responde con KPI de resumen, alertas_resumen, movimientos_recientes y stock_bajo.

FORMATO DE RESPUESTA (OBLIGATORIO):
- Debes responder SIEMPRE como JSON válido (sin markdown, sin backticks):
  {"blocks":[{"type":"title","text":"..."},{"type":"text","text":"..."},{"type":"table","title":"...","columns":[],"rows":[]},{"type":"links","title":"...","items":[{"label":"...","url":"..."}]}]}
- Para reportes usa enlaces: /reports/inventory, /reports/movements, /loyalty/report, /reports
"""


def ask_groq(user, message: str) -> str:
    if not settings.GROQ_API_KEY:
        raise ValueError('GROQ_API_KEY no configurada')

    ctx = build_inventory_context(user)
    system = SYSTEM_RULES + '\nContexto:\n' + context_to_prompt_text(ctx)

    r = requests.post(
        'https://api.groq.com/openai/v1/chat/completions',
        headers={
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {settings.GROQ_API_KEY}',
        },
        json={
            'model': settings.GROQ_MODEL,
            'temperature': 0.2,
            'max_tokens': 900,
            'messages': [
                {'role': 'system', 'content': system},
                {'role': 'user', 'content': message},
            ],
        },
        timeout=60,
    )
    data = r.json()
    if not r.ok:
        raise ValueError(data.get('error', {}).get('message', 'Error en Groq'))
    return data.get('choices', [{}])[0].get('message', {}).get('content', '')
