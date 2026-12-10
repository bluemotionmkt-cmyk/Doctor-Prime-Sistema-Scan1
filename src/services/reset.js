'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config');
const db = require('../db');
const util = require('../util');

// Palavras para a confirmação. A combinação muda a cada vez que a aba é aberta.
const WORDS = ['CAPIVARA', 'GIRASSOL', 'TROVOADA', 'MARACUJA', 'PIRILAMPO', 'JABUTICABA', 'TUCANO', 'ARAPONGA',
  'CAJUEIRO', 'VAGALUME', 'MANDACARU', 'SABIA', 'PITANGA', 'JACARANDA', 'IPE', 'GUARANA'];
const TOKEN_MINUTES = 15;

function challenge(userId) {
  const word = `${WORDS[crypto.randomInt(WORDS.length)]}-${crypto.randomInt(100, 1000)}`;
  const token = util.sign(`reset|${userId}|${word}|${Date.now()}`);
  return { word, token };
}

// Confere se a palavra digitada é a mesma mostrada na tela, para este usuário e dentro do prazo
function checkChallenge(token, typed, userId) {
  const raw = util.unsign(String(token || ''));
  if (!raw) return 'expired';
  const [kind, uid, word, ts] = raw.split('|');
  if (kind !== 'reset' || Number(uid) !== userId) return 'expired';
  if (Date.now() - Number(ts) > TOKEN_MINUTES * 60000) return 'expired';
  if (String(typed || '').trim().toUpperCase() !== word) return 'word';
  return null;
}

// Apaga todos os dados do sistema. Fica apenas a conta de quem fez o reset, para não perder o acesso.
function resetAll(keepUserId) {
  const conn = db.get();
  const tables = ['commissions', 'payments', 'conversions', 'lead_events', 'leads', 'visits', 'visitors', 'qr_codes', 'audit_log'];
  const counts = {};
  conn.transaction(() => {
    for (const t of ['leads', 'partners', 'commissions', 'payments', 'visits']) counts[t] = conn.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
    for (const t of tables) conn.prepare(`DELETE FROM ${t}`).run();
    conn.prepare('DELETE FROM sessions WHERE user_id <> ?').run(keepUserId);
    conn.prepare('DELETE FROM users WHERE id <> ?').run(keepUserId);
    conn.prepare('DELETE FROM partners').run();
    conn.prepare('DELETE FROM settings').run();
    const ins = conn.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of Object.entries(db.DEFAULT_SETTINGS)) ins.run(k, v);
    try { conn.prepare("DELETE FROM sqlite_sequence WHERE name <> 'users'").run(); } catch { /* sem sequência */ }
  })();
  // fotos e vídeos enviados pelo painel
  let files = 0;
  try {
    for (const name of fs.readdirSync(config.uploadsDir)) {
      fs.rmSync(path.join(config.uploadsDir, name), { force: true, recursive: true });
      files += 1;
    }
  } catch { /* pasta ainda não existe */ }
  counts.files = files;
  return counts;
}

module.exports = { challenge, checkChallenge, resetAll };
