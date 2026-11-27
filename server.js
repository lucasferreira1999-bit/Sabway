const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const db = require('./db');

const PORT = process.env.PORT || 8080;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.gb': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.sql': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 1e6) req.destroy(); // 1MB max
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function getAuthUser(req) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  return token ? db.getUserByToken(token) : null;
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  // CORS Preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // --- API COM BANCO DE DADOS (SQLite) ---

  // 1. Cadastro de Usuário
  if (pathname === '/api/auth/register' && req.method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      if (!body.email || !body.password || !body.name) {
        return sendJson(res, 400, { success: false, error: 'Nome, E-mail e Senha são obrigatórios.' });
      }
      const { user, token } = db.createUser({
        name: body.name,
        email: body.email,
        cpf: body.cpf || '000.000.000-00',
        phone: body.phone || '',
        password: body.password
      });
      return sendJson(res, 201, { success: true, user, token, message: 'Usuário cadastrado com sucesso no banco de dados!' });
    } catch (err) {
      return sendJson(res, 400, { success: false, error: err.message });
    }
  }

  // 2. Login de Usuário
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      const identifier = body.email || body.username || body.cpf;
      if (!identifier || !body.password) {
        return sendJson(res, 400, { success: false, error: 'E-mail/CPF e Senha são obrigatórios.' });
      }
      const { user, token } = db.authenticateUser(identifier, body.password);
      return sendJson(res, 200, { success: true, user, token });
    } catch (err) {
      return sendJson(res, 401, { success: false, error: err.message });
    }
  }

  // 3. Obter Usuário Atual (Me)
  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const user = getAuthUser(req);
    if (!user) {
      return sendJson(res, 401, { success: false, error: 'Não autenticado' });
    }
    return sendJson(res, 200, { success: true, user });
  }

  // 4. Depósito (Confirmação / Simulação)
  if (pathname === '/api/wallet/deposit' && req.method === 'POST') {
    const user = getAuthUser(req);
    if (!user) return sendJson(res, 401, { success: false, error: 'Não autenticado' });
    const body = await parseJsonBody(req);
    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount <= 0) return sendJson(res, 400, { success: false, error: 'Valor inválido' });

    db.updateBalance(user.id, amount);
    db.createTransaction(user.id, 'deposit', amount, 'Depósito PIX Aprovado', 'Transferência confirmada no Banco de Dados');
    const updated = db.getUserById(user.id);
    return sendJson(res, 200, { success: true, balance: updated.balance });
  }

  // 5. Saque PIX
  if (pathname === '/api/wallet/withdraw' && req.method === 'POST') {
    const user = getAuthUser(req);
    if (!user) return sendJson(res, 401, { success: false, error: 'Não autenticado' });
    const body = await parseJsonBody(req);
    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount < 20) return sendJson(res, 400, { success: false, error: 'Valor mínimo R$ 20' });
    if (amount > user.balance) return sendJson(res, 400, { success: false, error: 'Saldo insuficiente' });

    db.updateBalance(user.id, -amount);
    const protocol = 'TED-' + Date.now().toString().slice(-8);
    db.createTransaction(user.id, 'withdraw', amount, 'Saque PIX Transferido', `Chave ${body.key_type || 'PIX'}: ${body.pix_key || ''}`);
    const updated = db.getUserById(user.id);
    return sendJson(res, 200, { success: true, balance: updated.balance, protocol });
  }

  // 6. Extrato de Transações do Usuário
  if (pathname === '/api/wallet/transactions' && req.method === 'GET') {
    const user = getAuthUser(req);
    if (!user) return sendJson(res, 401, { success: false, error: 'Não autenticado' });
    const txs = db.getUserTransactions(user.id);
    return sendJson(res, 200, { success: true, transactions: txs });
  }

  // 7. Aposta no Jogo
  if (((pathname.includes('/games/') && pathname.endsWith('/play')) || pathname.endsWith('/bet')) && req.method === 'POST') {
    const user = getAuthUser(req);
    const body = await parseJsonBody(req);
    const bet = parseFloat(body.amount || body.bet || 30);
    const meta = bet * 1.5;

    if (user) {
      if (bet > user.balance) return sendJson(res, 400, { ok: false, error: 'Saldo insuficiente' });
      const resMatch = db.recordMatchStart(user.id, bet, meta);
      return sendJson(res, 200, {
        ok: true,
        success: true,
        new_balance: resMatch.newBalance,
        redirect_url: '/presell/subway/index.html'
      });
    } else {
      return sendJson(res, 200, { ok: true, success: true, redirect_url: '/presell/subway/index.html' });
    }
  }

  // 8. Vitória no Jogo
  if ((pathname.includes('/win') || pathname.endsWith('/win')) && req.method === 'POST') {
    const user = getAuthUser(req);
    const body = await parseJsonBody(req);
    const win = parseFloat(body.ganho || body.amount || 0);
    if (user && win > 0) {
      const resFinish = db.recordMatchFinish(user.id, win);
      return sendJson(res, 200, { ok: true, success: true, new_balance: resFinish.newBalance });
    }
    return sendJson(res, 200, { ok: true, success: true });
  }

  // 9. Estatísticas e Listagem do Banco de Dados
  if (pathname === '/api/admin/stats') {
    const totalUsers = db.listAllUsersCount();
    return sendJson(res, 200, { success: true, totalUsers, databaseEngine: 'SQLite (node:sqlite)' });
  }

  if (pathname === '/api/admin/users') {
    const users = db.listUsers();
    return sendJson(res, 200, { success: true, count: users.length, users });
  }

  // --- API Mocks Legados e Assets da Plataforma ---
  if (pathname.startsWith('/api/platform-asset/site_logo')) {
    serveFile(res, path.join(PUBLIC_DIR, 'assets/platform/logo.png'));
    return;
  }
  if (pathname.startsWith('/api/platform-asset/favicon')) {
    serveFile(res, path.join(PUBLIC_DIR, 'favicon.ico'));
    return;
  }
  if (pathname.startsWith('/api/banners/6/image')) {
    serveFile(res, path.join(PUBLIC_DIR, 'assets/banners/banner_6.webp'));
    return;
  }
  if (pathname.startsWith('/api/banners/7/image')) {
    serveFile(res, path.join(PUBLIC_DIR, 'assets/banners/banner_7.webp'));
    return;
  }
  if (pathname.startsWith('/api/banners/5/image')) {
    serveFile(res, path.join(PUBLIC_DIR, 'assets/banners/banner_5.webp'));
    return;
  }
  if (pathname.startsWith('/api/game-lang/subway')) {
    serveFile(res, path.join(PUBLIC_DIR, 'api/game-lang-subway.json'));
    return;
  }
  if (pathname.startsWith('/api/config/subway/demo')) {
    // Injetar dados do usuário atual se autenticado
    const user = getAuthUser(req);
    try {
      const raw = fs.readFileSync(path.join(PUBLIC_DIR, 'api/config-subway-demo.json'), 'utf8');
      const cfg = JSON.parse(raw);
      if (user) {
        cfg.user = { id: user.id, name: user.name, balance: user.balance };
        cfg.last_balance = { amount: user.balance, user_id: user.id };
      }
      return sendJson(res, 200, cfg);
    } catch (_) {
      serveFile(res, path.join(PUBLIC_DIR, 'api/config-subway-demo.json'));
      return;
    }
  }
  if (pathname.startsWith('/api/games')) {
    serveFile(res, path.join(PUBLIC_DIR, 'api/games.json'));
    return;
  }
  if (pathname.startsWith('/api/banners')) {
    serveFile(res, path.join(PUBLIC_DIR, 'api/banners.json'));
    return;
  }
  if (pathname.startsWith('/api/roulette/active')) {
    return sendJson(res, 200, { success: false, message: 'Nenhuma roleta ativa' });
  }

  // --- Normalização de Arquivos Estáticos ---
  if (pathname === '/') {
    pathname = '/index.html';
  } else if (pathname.endsWith('/')) {
    pathname += 'index.html';
  }

  let filePath = path.join(PUBLIC_DIR, pathname);

  if (!fs.existsSync(filePath)) {
    if (fs.existsSync(filePath + '.html')) {
      filePath = filePath + '.html';
    } else if (fs.existsSync(path.join(filePath, 'index.html'))) {
      filePath = path.join(filePath, 'index.html');
    } else {
      const ext = path.extname(pathname);
      if (!ext || ext === '.html') {
        filePath = path.join(PUBLIC_DIR, 'index.html');
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found: ' + pathname);
        return;
      }
    }
  }

  serveFile(res, filePath);
});

function serveFile(res, filePath) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'no-cache'
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
}

server.listen(PORT, () => {
  console.log(`[NetSubway Server] Rodando com Banco de Dados SQLite em http://localhost:${PORT}`);
});
