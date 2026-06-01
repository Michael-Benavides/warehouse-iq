const auditModel = require('../models/auditModel');

const CATEGORIAS = {
  productos: 'Inventario',
  movimientos: 'Movimientos',
  usuarios: 'Usuarios',
  configuracion: 'Sistema',
  clientes: 'Clientes',
  canjes: 'Beneficios',
};

function sanitizePayload(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const clone = { ...obj };
  ['password', 'password_hash', 'confirmPassword', 'mail_pass'].forEach((k) => {
    if (k in clone) clone[k] = '[oculto]';
  });
  return clone;
}

/**
 * Registra solo operaciones de negocio relevantes (no cada clic ni POST genérico).
 */
async function recordAudit(req, { accion, entidad, entidad_id = null, resumen, datos_anteriores = null, datos_nuevos = null }) {
  if (!req?.user?.id) return;
  const payload = datos_nuevos && typeof datos_nuevos === 'object' ? { ...datos_nuevos } : {};
  if (resumen) payload.resumen = resumen;

  try {
    await auditModel.create({
      usuario_id: req.user.id,
      accion,
      entidad,
      entidad_id,
      datos_anteriores: sanitizePayload(datos_anteriores),
      datos_nuevos: Object.keys(payload).length ? payload : null,
      ip: req.ip,
    });
  } catch (err) {
    console.error('[audit]', err.message);
  }
}

function categoriaLabel(entidad) {
  return CATEGORIAS[entidad] || entidad || '—';
}

function formatRow(row) {
  const nuevos = row.datos_nuevos || {};
  const resumen =
    nuevos.resumen ||
    (nuevos.codigo && nuevos.nombre ? `${nuevos.codigo} — ${nuevos.nombre}` : null) ||
    (nuevos.cantidad != null && nuevos.producto ? `${nuevos.producto}: ${nuevos.cantidad} uds` : null) ||
    row.accion;
  return {
    ...row,
    categoria_label: categoriaLabel(row.entidad),
    resumen_texto: resumen,
  };
}

module.exports = { recordAudit, formatRow, categoriaLabel, CATEGORIAS };
