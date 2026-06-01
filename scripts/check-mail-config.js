require('dotenv').config();
const pool = require('../config/database');
const mailer = require('../config/mailer');

(async () => {
  const r = await pool.query(
    "SELECT clave, length(valor) AS len FROM configuracion WHERE clave LIKE 'mail%' ORDER BY clave"
  );
  console.log('DB mail keys:', r.rows);
  const status = await mailer.getMailSetupStatus();
  console.log('Mail status:', status);
  const creds = await mailer.resolveCredentials();
  console.log('Resolved user:', creds.user);
  console.log('Resolved pass length:', creds.pass.length);
  console.log('isMailConfigured:', await mailer.isMailConfigured());
  await pool.end();
})();
