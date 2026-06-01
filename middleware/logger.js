/**
 * Ya no registramos cada POST/PUT automáticamente.
 * Usa utils/audit.js → recordAudit() en operaciones críticas.
 */
function auditLogger(req, res, next) {
  next();
}

module.exports = { auditLogger };
