const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { validationResult } = require('express-validator');
const userModel = require('../models/userModel');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { sendMail } = require('../config/mailer');

async function loginPage(req, res) {
  if (req.user) return res.redirect('/dashboard');
  res.render('auth/login', { layout: 'layouts/auth', title: 'Ingreso', error: null });
}

async function loginPost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('auth/login', {
      layout: 'layouts/auth',
      title: 'Ingreso',
      error: errors.array()[0].msg,
    });
  }
  const { email, password } = req.body;
  const u = await userModel.findByEmail(email);
  if (!u || !u.activo) {
    return res.status(401).render('auth/login', {
      layout: 'layouts/auth',
      title: 'Ingreso',
      error: 'Credenciales inválidas',
    });
  }
  const ok = await bcrypt.compare(password, u.password_hash);
  if (!ok) {
    return res.status(401).render('auth/login', {
      layout: 'layouts/auth',
      title: 'Ingreso',
      error: 'Credenciales inválidas',
    });
  }
  const token = signToken({
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    rol_id: u.rol_id,
    rol: u.rol_nombre,
    avatar: u.avatar,
  });
  setAuthCookie(res, token);
  return res.redirect('/dashboard');
}

function logout(req, res) {
  clearAuthCookie(res);
  req.session.destroy(() => {
    res.redirect('/auth/login');
  });
}

async function recoverPage(req, res) {
  res.render('auth/recover', { layout: 'layouts/auth', title: 'Recuperar contraseña', sent: false, error: null });
}

async function recoverPost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('auth/recover', {
      layout: 'layouts/auth',
      title: 'Recuperar contraseña',
      sent: false,
      error: errors.array()[0].msg,
    });
  }
  const { email } = req.body;
  const token = crypto.randomBytes(32).toString('hex');
  const expiry = new Date(Date.now() + 60 * 60 * 1000);
  const updated = await userModel.setResetToken(email, token, expiry);
  const baseUrl = process.env.SYSTEM_URL || `${req.protocol}://${req.get('host')}`;
  if (updated > 0) {
    const link = `${baseUrl}/auth/reset/${token}`;
    await sendMail({
      to: email,
      subject: 'Recuperación de contraseña — WarehouseIQ',
      text: `Restablece tu contraseña visitando: ${link} (válido 1 hora)`,
      html: `<p>Restablece tu contraseña haciendo clic <a href="${link}">aquí</a>.</p><p>El enlace expira en 1 hora.</p>`,
    });
  }
  return res.render('auth/recover', {
    layout: 'layouts/auth',
    title: 'Recuperar contraseña',
    sent: true,
    error: null,
  });
}

async function resetPage(req, res) {
  const u = await userModel.findByResetToken(req.params.token);
  if (!u) {
    return res.status(400).render('auth/recover', {
      layout: 'layouts/auth',
      title: 'Token inválido',
      sent: false,
      error: 'El enlace no es válido o ha expirado',
    });
  }
  res.render('auth/reset', {
    layout: 'layouts/auth',
    title: 'Nueva contraseña',
    token: req.params.token,
    error: null,
  });
}

async function resetPost(req, res) {
  const errors = validationResult(req);
  const token = req.params.token || req.body.token;
  if (!errors.isEmpty()) {
    return res.status(422).render('auth/reset', {
      layout: 'layouts/auth',
      title: 'Nueva contraseña',
      token,
      error: errors.array()[0].msg,
    });
  }
  const u = await userModel.findByResetToken(token);
  if (!u) {
    return res.status(400).render('auth/recover', {
      layout: 'layouts/auth',
      title: 'Token inválido',
      sent: false,
      error: 'El enlace no es válido o ha expirado',
    });
  }
  const hash = await bcrypt.hash(req.body.password, 12);
  await userModel.updatePassword(u.id, hash);
  await userModel.clearResetToken(u.id);
  return res.redirect('/auth/login');
}

module.exports = {
  loginPage,
  loginPost,
  logout,
  recoverPage,
  recoverPost,
  resetPage,
  resetPost,
};
