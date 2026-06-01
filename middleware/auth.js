const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'tokenAuth';

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

function attachUser(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) {
    req.user = null;
    return next();
  }
  const decoded = verifyToken(token);
  if (!decoded) {
    req.user = null;
    return next();
  }
  req.user = {
    id: decoded.id,
    nombre: decoded.nombre,
    email: decoded.email,
    rol_id: decoded.rol_id,
    rol: decoded.rol,
    avatar: decoded.avatar || null,
  };
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    return res.redirect('/auth/login');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.rol !== 'administrador') {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({ error: 'Requiere rol administrador' });
    }
    return res.status(403).render('errors/forbidden', { title: 'Acceso denegado' });
  }
  next();
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000,
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME);
}

module.exports = {
  COOKIE_NAME,
  signToken,
  verifyToken,
  attachUser,
  requireAuth,
  requireAdmin,
  setAuthCookie,
  clearAuthCookie,
};
