require('dotenv').config();

const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function main() {
  const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');
  const sql = fs.readFileSync(seedPath, 'utf8');

  console.log(`Ejecutando seed: ${seedPath}`);

  try {
    await pool.query(sql);
    console.log('Seed ejecutado correctamente.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error ejecutando seed:', err);
  process.exitCode = 1;
});

