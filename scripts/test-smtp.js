require('dotenv').config();
const nodemailer = require('nodemailer');
const mailer = require('../config/mailer');
const pool = require('../config/database');

(async () => {
  const r = await pool.query(
    "SELECT clave, length(valor) AS len, left(valor, 3) AS start FROM configuracion WHERE clave LIKE 'mail%' ORDER BY clave"
  );
  console.log('DB:', r.rows);

  const creds = await mailer.resolveCredentials();
  console.log('User:', creds.user);
  console.log('Pass len:', creds.pass.length);
  console.log('Host:', creds.host, 'Port:', creds.port, 'Service:', creds.service || '(none)');

  const configs = [
    { name: 'smtp:587', transport: { host: 'smtp.gmail.com', port: 587, secure: false, auth: { user: creds.user, pass: creds.pass } } },
    { name: 'smtp:465', transport: { host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: creds.user, pass: creds.pass } } },
    { name: 'service:gmail', transport: { service: 'gmail', auth: { user: creds.user, pass: creds.pass } } },
  ];

  for (const cfg of configs) {
    try {
      const t = nodemailer.createTransport(cfg.transport);
      await t.verify();
      console.log(cfg.name, '-> OK verify');
    } catch (e) {
      console.log(cfg.name, '-> FAIL', e.code, String(e.message).split('\n')[0]);
    }
  }

  const result = await mailer.sendMail({
    to: creds.user,
    subject: 'Test WarehouseIQ',
    text: 'test',
  });
  console.log('mailer.sendMail:', result.ok ? 'OK' : result.code, result.hint || '');

  await pool.end();
})();
