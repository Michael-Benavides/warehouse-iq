const nodemailer = require('nodemailer');

const PLACEHOLDER_MARKERS = [
  'tu_email',
  'tu_app_password',
  'su_correo',
  'your_email',
  'your_password',
  'example.com',
  'changeme',
  'password_aqui',
  'xxxx',
];

function trimEnv(name) {
  const v = process.env[name];
  return v == null ? '' : String(v).trim();
}

function isPlaceholderValue(value) {
  const v = String(value || '').toLowerCase();
  if (!v) return true;
  return PLACEHOLDER_MARKERS.some((m) => v.includes(m));
}

async function loadConfigMap() {
  try {
    const configModel = require('../models/configModel');
    return await configModel.map();
  } catch {
    return {};
  }
}

async function resolveCredentials() {
  const map = await loadConfigMap();
  const dbUser = String(map.mail_user || '').trim();
  const dbPass = String(map.mail_pass || '').replace(/\s+/g, '');

  // Si hay correo en BD, no mezclar con .env (evita "guardé Gmail" pero sigue el placeholder)
  const user = dbUser || trimEnv('MAIL_USER');
  const pass = dbUser ? dbPass : trimEnv('MAIL_PASS').replace(/\s+/g, '');
  const host = (map.mail_host || trimEnv('MAIL_HOST') || 'smtp.gmail.com').trim();
  const port = Number(map.mail_port || trimEnv('MAIL_PORT') || 587);
  const service = (map.mail_service || trimEnv('MAIL_SERVICE')).trim();

  return { user, pass, host, port, service, fromDb: Boolean(dbUser) };
}

let verifyCache = { at: 0, ok: false, code: null };

async function verifySmtp(force = false) {
  if (!force && Date.now() - verifyCache.at < 90000) {
    return verifyCache;
  }
  if (!(await isMailConfigured())) {
    verifyCache = { at: Date.now(), ok: false, code: 'no-config' };
    return verifyCache;
  }
  const creds = await resolveCredentials();
  try {
    const transporter = createTransport(creds);
    await transporter.verify();
    verifyCache = { at: Date.now(), ok: true, code: null };
  } catch (err) {
    console.error('[mailer] verify', err.code, err.message);
    verifyCache = { at: Date.now(), ok: false, code: err.code === 'EAUTH' ? 'auth' : 'error' };
  }
  return verifyCache;
}

async function getMailSetupStatus() {
  const map = await loadConfigMap();
  const dbUser = String(map.mail_user || '').trim();
  const dbPass = String(map.mail_pass || '').replace(/\s+/g, '');
  const hasCredentials = Boolean(dbUser && dbPass && !isPlaceholderValue(dbUser) && !isPlaceholderValue(dbPass));
  const verify = hasCredentials ? await verifySmtp() : { ok: false, code: 'no-config' };
  return {
    configured: hasCredentials && verify.ok,
    hasCredentials,
    smtpOk: verify.ok,
    smtpError: verify.code,
    userSaved: Boolean(dbUser),
    passSaved: Boolean(dbPass),
    displayUser: dbUser || trimEnv('MAIL_USER'),
  };
}

async function isMailConfigured() {
  const { user, pass } = await resolveCredentials();
  if (!user || !pass) return false;
  if (isPlaceholderValue(user) || isPlaceholderValue(pass)) return false;
  return true;
}

function createTransport(creds) {
  const { user, pass, host, port, service } = creds;
  const useGmail = !service && (host === 'smtp.gmail.com' || String(user).endsWith('@gmail.com'));

  if (service || useGmail) {
    return nodemailer.createTransport({
      service: service || 'gmail',
      auth: { user, pass },
    });
  }

  const secure = port === 465 || trimEnv('MAIL_SECURE') === 'true';
  return nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,
    auth: { user, pass },
    tls: { minVersion: 'TLSv1.2' },
  });
}

function mapSmtpError(err) {
  const code = err.code || 'UNKNOWN';
  if (code === 'EAUTH') {
    return {
      code: 'auth',
      hint: 'Gmail rechazó el usuario o la contraseña. Use una contraseña de aplicación (16 caracteres) en Configuración → Correo para envíos.',
    };
  }
  if (code === 'ESOCKET' || code === 'ETIMEDOUT' || code === 'ECONNECTION') {
    return {
      code: 'connection',
      hint: 'No se pudo conectar al servidor de correo. Revise internet y la configuración SMTP.',
    };
  }
  return { code: 'error', hint: err.message || 'Error al enviar el correo.' };
}

async function sendMail({ to, subject, html, text, attachments }) {
  if (!(await isMailConfigured())) {
    return {
      ok: false,
      skipped: true,
      code: 'no-config',
      hint: 'Configure su cuenta Gmail en Configuración (menú admin) con contraseña de aplicación. Luego podrá enviar a cualquier correo.',
    };
  }

  const creds = await resolveCredentials();

  try {
    const transporter = createTransport(creds);
    await transporter.verify();
    const info = await transporter.sendMail({
      from: `"${process.env.SYSTEM_NAME || 'WarehouseIQ'}" <${creds.user}>`,
      to,
      subject,
      text,
      html,
      attachments: attachments || [],
    });
    return { ok: true, mode: 'smtp', messageId: info.messageId };
  } catch (err) {
    console.error('[mailer]', err.code, err.message);
    const mapped = mapSmtpError(err);
    return { ok: false, skipped: false, ...mapped };
  }
}

module.exports = {
  sendMail,
  isMailConfigured,
  resolveCredentials,
  getMailSetupStatus,
  verifySmtp,
};
