'use strict';
const path = require('path');

const env = process.env;
const isProd = env.NODE_ENV === 'production';
const port = Number(env.PORT || 3000);

const secret = env.APP_SECRET || (isProd ? '' : 'dev-secret-troque-em-producao-0000000000');
if (!secret || secret.length < 32) {
  throw new Error('APP_SECRET precisa ter pelo menos 32 caracteres (obrigatório em produção).');
}

function parseTrustProxy(v) {
  if (v === undefined || v === '') return isProd ? 1 : false;
  if (v === 'true') return true;
  if (v === 'false') return false;
  const n = Number(v);
  return Number.isNaN(n) ? v : n;
}

module.exports = {
  isProd,
  port,
  // URL pública usada nos QR Codes. Defina o domínio definitivo ANTES de imprimir os totens.
  baseUrl: (env.PUBLIC_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  dbPath: env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'doctorprime.db'),
  secret,
  trustProxy: parseTrustProxy(env.TRUST_PROXY),
  sessionDays: Number(env.SESSION_DAYS || 7),
  timezone: 'America/Sao_Paulo',
  // Deslocamento usado para agrupar datas no SQLite (Brasília, sem horário de verão desde 2019)
  tzOffsetHours: -3,
};
