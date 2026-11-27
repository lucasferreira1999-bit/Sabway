/**
 * Net Subway Database Module (SQLite nativo Node.js)
 * Banco de dados relacional para persistência de usuários, sessões, saldo e transações.
 */

const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');

const DB_PATH = path.join(__dirname, 'data', 'database.sqlite');

// Garantir diretório data/
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);

// Ativar foreign keys e WAL mode para alta performance
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

// Inicializar tabelas
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL COLLATE NOCASE,
    cpf TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    balance REAL NOT NULL DEFAULT 50.00,
    bonus_balance REAL NOT NULL DEFAULT 50.00,
    pix_key TEXT DEFAULT '',
    pix_key_type TEXT DEFAULT 'CPF',
    avatar TEXT DEFAULT '/assets/pessoas/homens/h04.jpg',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'completed',
    title TEXT NOT NULL,
    details TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bet REAL NOT NULL,
    meta REAL NOT NULL,
    result TEXT NOT NULL DEFAULT 'in_progress',
    winnings REAL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_users_cpf ON users(cpf);
  CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
  CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);
`);

// Funções criptográficas para senha
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

function verifyPassword(password, hash, salt) {
  const check = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return check === hash;
}

// Métodos de Usuário
function createUser({ name, email, cpf, phone, password }) {
  // Limpar formatação de CPF e email
  const cleanCpf = cpf.replace(/\D/g, '');
  const cleanEmail = email.trim().toLowerCase();
  const now = new Date().toISOString();
  const uuid = 'usr_' + crypto.randomUUID();

  // Verificar se já existe
  const existing = db.prepare('SELECT id, email, cpf FROM users WHERE email = ? OR cpf = ?').get(cleanEmail, cleanCpf);
  if (existing) {
    if (existing.email.toLowerCase() === cleanEmail) {
      throw new Error('E-mail já cadastrado.');
    }
    if (existing.cpf === cleanCpf) {
      throw new Error('CPF já cadastrado.');
    }
  }

  const { hash, salt } = hashPassword(password);
  const initialBalance = 50.00; // Saldo de boas-vindas

  const stmt = db.prepare(`
    INSERT INTO users (uuid, name, email, cpf, phone, password_hash, password_salt, balance, bonus_balance, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(uuid, name, cleanEmail, cleanCpf, phone, hash, salt, initialBalance, initialBalance, now, now);
  const userId = result.lastInsertRowid;

  // Registrar bônus no extrato
  createTransaction(userId, 'bonus', initialBalance, 'Bônus de Cadastro (+100%)', 'Bônus creditado para sua primeira corrida');

  const user = getUserById(userId);
  const session = createSession(userId);

  return { user, token: session.token };
}

function authenticateUser(identifier, password) {
  const clean = identifier.trim().toLowerCase();
  const cleanCpf = identifier.replace(/\D/g, '');

  const user = db.prepare(`
    SELECT * FROM users WHERE email = ? OR cpf = ?
  `).get(clean, cleanCpf);

  if (!user) {
    throw new Error('Usuário não encontrado.');
  }

  const isValid = verifyPassword(password, user.password_hash, user.password_salt);
  if (!isValid) {
    throw new Error('Senha incorreta.');
  }

  const session = createSession(user.id);
  return { user: sanitizeUser(user), token: session.token };
}

function createSession(userId) {
  const token = 'ns_' + crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 dias

  db.prepare(`
    INSERT INTO sessions (token, user_id, created_at, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(token, userId, now.toISOString(), expires.toISOString());

  return { token };
}

function getUserByToken(token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.* FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > datetime('now')
  `).get(token);

  return row ? sanitizeUser(row) : null;
}

function getUserById(id) {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  return row ? sanitizeUser(row) : null;
}

function sanitizeUser(u) {
  const copy = { ...u };
  delete copy.password_hash;
  delete copy.password_salt;
  copy.balance = parseFloat(copy.balance || 0);
  copy.bonus_balance = parseFloat(copy.bonus_balance || 0);
  return copy;
}

function updateBalance(userId, deltaAmount) {
  const delta = parseFloat(deltaAmount);
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE users
    SET balance = MAX(0, ROUND(balance + ?, 2)), updated_at = ?
    WHERE id = ?
  `).run(delta, now, userId);

  return getUserById(userId);
}

function createTransaction(userId, type, amount, title, details = '', status = 'completed') {
  const uuid = 'tx_' + crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO transactions (uuid, user_id, type, amount, status, title, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuid, userId, type, parseFloat(amount), status, title, details, now);

  return { uuid, type, amount, title, details, status, created_at: now };
}

function getUserTransactions(userId, limit = 50) {
  return db.prepare(`
    SELECT uuid as id, type, amount, status, title, details, created_at as date
    FROM transactions
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT ?
  `).all(userId, limit);
}

function recordMatchStart(userId, bet, meta) {
  const uuid = 'match_' + crypto.randomUUID();
  const now = new Date().toISOString();

  // Debitar aposta
  updateBalance(userId, -bet);

  createTransaction(userId, 'bet', bet, 'Aposta Subway Surfers', `Meta: R$ ${meta.toFixed(2).replace('.', ',')}`);

  db.prepare(`
    INSERT INTO matches (uuid, user_id, bet, meta, result, winnings, created_at)
    VALUES (?, ?, ?, ?, 'in_progress', 0, ?)
  `).run(uuid, userId, bet, meta, now);

  return { matchId: uuid, newBalance: getUserById(userId).balance };
}

function recordMatchFinish(userId, winnings) {
  const win = parseFloat(winnings) || 0;
  if (win > 0) {
    updateBalance(userId, win);
    createTransaction(userId, 'win', win, '🏆 Vitória no Subway Surfers', 'Meta batida e saldo resgatado!');
  } else {
    createTransaction(userId, 'loss', 0, '💥 Colisão no Subway Surfers', 'Obstáculo atingido');
  }

  return { success: true, newBalance: getUserById(userId).balance };
}

function listAllUsersCount() {
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get();
  return row.count;
}

function listUsers(limit = 100) {
  return db.prepare(`
    SELECT id, uuid, name, email, cpf, phone, balance, bonus_balance, created_at, updated_at
    FROM users
    ORDER BY id DESC
    LIMIT ?
  `).all(limit);
}

module.exports = {
  db,
  createUser,
  authenticateUser,
  getUserByToken,
  getUserById,
  updateBalance,
  createTransaction,
  getUserTransactions,
  recordMatchStart,
  recordMatchFinish,
  listAllUsersCount,
  listUsers
};
