const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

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
  '.webmanifest': 'application/manifest+json'
};

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // API Mocks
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
    serveFile(res, path.join(PUBLIC_DIR, 'api/config-subway-demo.json'));
    return;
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
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, message: 'Nenhuma roleta ativa' }));
    return;
  }

  // Normalize path
  if (pathname === '/') {
    pathname = '/index.html';
  } else if (pathname.endsWith('/')) {
    pathname += 'index.html';
  }

  let filePath = path.join(PUBLIC_DIR, pathname);

  // Check if file exists, if not check without trailing index.html or with .html
  if (!fs.existsSync(filePath)) {
    if (fs.existsSync(filePath + '.html')) {
      filePath = filePath + '.html';
    } else if (fs.existsSync(path.join(filePath, 'index.html'))) {
      filePath = path.join(filePath, 'index.html');
    } else {
      // Fallback for SPA routing if not an asset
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
  console.log(`Server running at http://localhost:${PORT}`);
});
