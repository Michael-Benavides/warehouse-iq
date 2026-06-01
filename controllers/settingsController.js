const { validationResult } = require('express-validator');
const configModel = require('../models/configModel');
const { recordAudit } = require('../utils/audit');

async function index(req, res) {
  const mailer = require('../config/mailer');
  try {
    const rows = await configModel.getAll();
    const map = {};
    rows.forEach((r) => {
      map[r.clave] = r.valor;
    });
    let mailStatus = { configured: false, userSaved: false, passSaved: false, displayUser: '' };
    try {
      mailStatus = await mailer.getMailSetupStatus();
    } catch (e) {
      console.error('[settings] mail check', e);
    }
    res.render('settings/index', {
      title: 'Configuración',
      map,
      errors: null,
      mailConfigured: mailStatus.configured,
      mailHasCredentials: mailStatus.hasCredentials,
      mailSmtpOk: mailStatus.smtpOk,
      mailUserSaved: mailStatus.userSaved,
      mailPassSaved: mailStatus.passSaved,
      mailSaved: req.query.mail_saved === '1',
      mailWarn: req.query.mail_warn === '1',
      mailAuthFail: req.query.mail_auth === '1',
    });
  } catch (e) {
    console.error('[settings]', e);
    res.render('settings/index', {
      title: 'Configuración',
      map: {},
      errors: null,
      mailConfigured: false,
      mailHasCredentials: false,
      mailSmtpOk: false,
      mailUserSaved: false,
      mailPassSaved: false,
      mailSaved: false,
      mailWarn: false,
      mailAuthFail: false,
    });
  }
}

async function save(req, res) {
  const mailer = require('../config/mailer');
  const errors = validationResult(req);
  const mailUser = String(req.body.mail_user || '').trim();
  const mailPass = String(req.body.mail_pass || '').trim().replace(/\s+/g, '');

  let existingPass = '';
  try {
    const row = await configModel.get('mail_pass');
    existingPass = row?.valor ? String(row.valor).trim() : '';
  } catch {
    /* ignore */
  }

  const mailFieldErrors = {};
  if (!mailUser) {
    mailFieldErrors.mail_user = { msg: 'Indique su Gmail para enviar reportes.' };
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailUser)) {
    mailFieldErrors.mail_user = { msg: 'Correo no válido.' };
  }
  if (!mailPass && !existingPass) {
    mailFieldErrors.mail_pass = {
      msg: 'Ingrese la contraseña de aplicación de 16 caracteres (primera vez).',
    };
  } else if (mailPass && mailPass.length < 16) {
    mailFieldErrors.mail_pass = {
      msg: `La contraseña de aplicación debe tener al menos 16 caracteres (tiene ${mailPass.length}).`,
    };
  }

  if (!errors.isEmpty() || Object.keys(mailFieldErrors).length) {
    const rows = await configModel.getAll();
    const map = {};
    rows.forEach((r) => {
      map[r.clave] = req.body[r.clave] ?? r.valor;
    });
    if (mailUser) map.mail_user = mailUser;
    const mailStatus = await mailer.getMailSetupStatus();
    return res.status(422).render('settings/index', {
      title: 'Configuración',
      map,
      errors: { ...errors.mapped(), ...mailFieldErrors },
      mailConfigured: mailStatus.configured,
      mailHasCredentials: mailStatus.hasCredentials,
      mailSmtpOk: mailStatus.smtpOk,
      mailUserSaved: mailStatus.userSaved,
      mailPassSaved: mailStatus.passSaved,
      mailSaved: false,
      mailWarn: false,
      mailAuthFail: false,
    });
  }

  const pairs = [
    ['date_format', req.body.date_format, 'Formato de fecha'],
    ['currency', req.body.currency, 'Moneda'],
    ['default_units', req.body.default_units, 'Unidades'],
    ['default_stock_min', req.body.default_stock_min, 'Stock mínimo por defecto'],
    ['system_name', req.body.system_name, 'Nombre del sistema'],
  ];
  for (const [k, v, d] of pairs) {
    await configModel.set(k, v, d);
  }

  await configModel.set('mail_user', mailUser, 'Gmail remitente (envía reportes)');
  if (mailPass) {
    await configModel.set('mail_pass', mailPass, 'Contraseña de aplicación Gmail');
  }
  await configModel.set('mail_host', req.body.mail_host || 'smtp.gmail.com', 'Servidor SMTP');
  await configModel.set('mail_port', String(req.body.mail_port || 587), 'Puerto SMTP');
  await configModel.set('mail_service', 'gmail', 'Servicio de correo');

  const verify = await mailer.verifySmtp(true);
  await recordAudit(req, {
    accion: 'Configuración actualizada',
    entidad: 'configuracion',
    resumen: `Sistema: ${req.body.system_name || 'WarehouseIQ'} · correo ${mailUser ? 'configurado' : 'sin cambiar'}`,
    datos_nuevos: {
      system_name: req.body.system_name,
      currency: req.body.currency,
      mail_configured: Boolean(mailUser),
    },
  });
  if (!verify.ok) {
    if (verify.code === 'auth') {
      return res.redirect('/settings?mail_auth=1');
    }
    return res.redirect('/settings?mail_warn=1');
  }
  res.redirect('/settings?mail_saved=1');
}

module.exports = { index, save };
