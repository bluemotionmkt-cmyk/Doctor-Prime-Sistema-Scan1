'use strict';
const db = require('./db');
const auth = require('./auth');
const util = require('./util');

// Cria o primeiro administrador a partir das variáveis ADMIN_EMAIL / ADMIN_PASSWORD (apenas se não houver nenhum)
function ensureAdminFromEnv() {
  const conn = db.get();
  const hasAdmin = conn.prepare("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").get();
  if (hasAdmin) return null;
  const email = util.normalizeEmail(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_PASSWORD;
  if (!util.isEmail(email) || !password) {
    console.warn('[setup] Nenhum administrador cadastrado. Defina ADMIN_EMAIL e ADMIN_PASSWORD ou rode: npm run create-admin -- email@empresa.com "Nome"');
    return null;
  }
  const problem = auth.validatePassword(password);
  if (problem) throw new Error(`ADMIN_PASSWORD inválida: ${problem}`);
  conn.prepare(`INSERT INTO users (name, email, password_hash, role, active, must_change_password, created_at)
    VALUES (?, ?, ?, 'admin', 1, 0, ?)`).run(process.env.ADMIN_NAME || 'Administrador', email, auth.hashPassword(password), util.now());
  console.log(`[setup] Administrador ${email} criado.`);
  return email;
}

module.exports = { ensureAdminFromEnv };
