const auditModel = require('../models/auditModel');

function sanitizeBody(body) {
  if (!body || typeof body !== 'object') return null;
  const clone = { ...body };
  if ('password' in clone) clone.password = '[redacted]';
  if ('password_hash' in clone) clone.password_hash = '[redacted]';
  if ('confirmPassword' in clone) clone.confirmPassword = '[redacted]';
  return clone;
}

function auditLogger(req, res, next) {
  if (!['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    return next();
  }
  const skip =
    req.path.startsWith('/public') ||
    req.path === '/auth/login' ||
    req.path === '/auth/logout';
  if (skip) return next();

  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    if (!req.user) return;
    const accion = `${req.method} ${req.originalUrl.split('?')[0]}`;
    auditModel
      .create({
        usuario_id: req.user.id,
        accion,
        entidad: 'http',
        entidad_id: null,
        datos_anteriores: null,
        datos_nuevos: sanitizeBody(req.body),
        ip: req.ip,
      })
      .catch((err) => console.error('[audit]', err.message));
  });

  next();
}

module.exports = { auditLogger, sanitizeBody };
