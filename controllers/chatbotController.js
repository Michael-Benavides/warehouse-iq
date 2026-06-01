const { validationResult } = require('express-validator');
const { buildInventoryContextForRole, contextToPromptText } = require('../utils/inventoryContext');

async function chatPage(req, res) {
  res.render('chatbot/index', { title: 'Asistente IA' });
}

async function chatApi(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ error: errors.array()[0].msg });
  }
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ error: 'GROQ_API_KEY no configurada' });
  }
  const ctx = await buildInventoryContextForRole(req.user);
  const system = `Eres el asistente de inventario de WarehouseIQ.

REGLAS:
- Solo puedes responder consultas usando EXCLUSIVAMENTE el contexto JSON entregado.
- No puedes crear, modificar ni eliminar registros.
- No inventes cifras fuera del contexto. Si falta información, dilo y sugiere qué módulo revisar.

IMPORTANTE (Dashboard):
- Si el usuario pide "datos del dashboard", responde con los KPI del contexto:
  - ctx.resumen (productos_activos, productos_stock_bajo, unidades_totales)
  - ctx.alertas_resumen (alertas_pendientes, alertas_totales)
  - ctx.movimientos_recientes (últimos movimientos)
  - ctx.stock_bajo (lista de productos con stock bajo)
- No respondas con "no tengo acceso al dashboard": el dashboard está representado por esos campos.

FORMATO DE RESPUESTA (OBLIGATORIO):
- Debes responder SIEMPRE como JSON válido (sin markdown, sin backticks, sin texto fuera del JSON).
- Esquema:
  {
    "blocks": [
      { "type": "title", "text": "..." },
      { "type": "text", "text": "..." },
      {
        "type": "table",
        "title": "Nombre de tabla (opcional)",
        "columns": ["col1","col2"],
        "rows": [ ["v1","v2"], ["v1","v2"] ]
      },
      {
        "type": "links",
        "title": "Acciones / Reportes (opcional)",
        "items": [ { "label": "Inventario (PDF/Excel)", "url": "/reports/inventory" } ]
      }
    ]
  }
- Para "reportes", NO generes archivos. En su lugar, entrega enlaces a las pantallas existentes:
  /reports/inventory, /reports/movements, /loyalty/report, /reports
- Mantén las tablas cortas (máx. 10 filas) y ordenadas.

Contexto actualizado (solo lectura):
${contextToPromptText(ctx)}`;

  const userMessage = req.body.message;
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      temperature: 0.2,
      max_tokens: 900,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userMessage },
      ],
    }),
  });
  const data = await r.json();
  if (!r.ok) {
    return res.status(502).json({ error: data.error?.message || 'Error en Groq' });
  }
  const text = data.choices?.[0]?.message?.content || '';
  res.json({ reply: text });
}

module.exports = { chatPage, chatApi };
