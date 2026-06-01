const alertModel = require('../models/alertModel');
const pool = require('../config/database');

function nivelFromPoints(puntos) {
  if (puntos >= 600) return 'Platino';
  if (puntos >= 300) return 'Oro';
  if (puntos >= 100) return 'Plata';
  return 'Bronce';
}

async function syncClienteNivel(clienteId) {
  const r = await pool.query(`SELECT puntos_fidelizacion FROM clientes WHERE id = $1`, [clienteId]);
  if (!r.rows[0]) return;
  const pts = Number(r.rows[0].puntos_fidelizacion);
  const nivel = nivelFromPoints(pts);
  await pool.query(`UPDATE clientes SET nivel_fidelidad = $2, updated_at = NOW() WHERE id = $1`, [
    clienteId,
    nivel,
  ]);
}

async function refreshStockAlerts(productoId) {
  const pr = await pool.query(
    `SELECT id, nombre, codigo, stock_actual, stock_minimo FROM productos WHERE id = $1`,
    [productoId]
  );
  const p = pr.rows[0];
  if (!p) return;
  if (p.stock_actual <= p.stock_minimo) {
    await alertModel.insert({
      producto_id: p.id,
      tipo: 'stock_bajo',
      mensaje: `Stock bajo: ${p.nombre} (${p.codigo}) — actual ${p.stock_actual}, mínimo ${p.stock_minimo}`,
    });
  }
  const lr = await pool.query(
    `SELECT id, numero_lote, fecha_vencimiento FROM lotes
     WHERE producto_id = $1 AND activo = TRUE AND fecha_vencimiento IS NOT NULL
       AND fecha_vencimiento > CURRENT_DATE
       AND fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'`,
    [productoId]
  );
  for (const l of lr.rows) {
    await alertModel.insert({
      producto_id: p.id,
      tipo: 'lote_proximo_vencer',
      mensaje: `Lote ${l.numero_lote} del producto ${p.nombre} vence el ${String(l.fecha_vencimiento).slice(0, 10)}`,
    });
  }
  const exp = await pool.query(
    `SELECT id, numero_lote, fecha_vencimiento FROM lotes
     WHERE producto_id = $1 AND activo = TRUE AND fecha_vencimiento IS NOT NULL
       AND fecha_vencimiento < CURRENT_DATE AND cantidad > 0`,
    [productoId]
  );
  for (const l of exp.rows) {
    await alertModel.insert({
      producto_id: p.id,
      tipo: 'lote_vencido',
      mensaje: `Lote vencido con saldo: ${l.numero_lote} (${p.nombre})`,
    });
  }
}

module.exports = { nivelFromPoints, syncClienteNivel, refreshStockAlerts };
