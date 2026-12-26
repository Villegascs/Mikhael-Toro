// Servidor sin dependencias. Uso: node server.js  (ADMIN_PASSWORD=xxx para cambiar la clave)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const USER = process.env.ADMIN_USER || 'mikhael';
const PASSWORD = process.env.ADMIN_PASSWORD || 'mika2027';
const ROOT = path.join(__dirname, 'public');
const DATA = path.join(__dirname, 'data', 'content.json');
const UPLOADS = path.join(ROOT, 'uploads');
const tokens = new Set();

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.mp4': 'video/mp4', '.otf': 'font/otf', '.ttf': 'font/ttf' };

const DEFAULTS = {
  gallery: { left: '2021', right: 'Nacional\nde Downhill\n(Venezuela)', images: ['/img/about.png'] },
  career: { title: 'CAREER\nHIGHLIGHTS', subtitle: '3Ã— Venezuelan National Champion', image: '/img/about.png' },
  logos: []
};

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA, 'utf8')); }
  catch { fs.mkdirSync(path.dirname(DATA), { recursive: true }); fs.writeFileSync(DATA, JSON.stringify(DEFAULTS, null, 2)); return DEFAULTS; }
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
const authed = req => tokens.has((req.headers.authorization || '').replace('Bearer ', ''));
function body(req, limit = 25e6) {
  return new Promise((ok, fail) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { fail(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks)));
  });
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);

    if (p === '/api/content' && req.method === 'GET') return json(res, 200, readData());

    if (p === '/api/instagram' && req.method === 'GET') {
      try {
        const { getInstagramReels } = await import('./api/_lib/instagram.mjs');
        let override = null;
        if (url.searchParams.get('nocache') === '1' && authed(req)) {
          const qFeed = (url.searchParams.get('feedUrl') || '').trim();
          const qReels = url.searchParams.get('reelsOnly');
          override = {
            feedUrl: qFeed || undefined,
            reelsOnly: qReels !== null ? qReels !== '0' : undefined,
          };
        }
        const result = await getInstagramReels(override);
        return json(res, 200, {
          connected: result.connected,
          provider: result.provider,
          updatedAt: new Date().toISOString(),
          items: result.items,
        });
      } catch (err) {
        return json(res, 200, { connected: false, error: err.message, items: [] });
      }
    }

    if (p === '/api/login' && req.method === 'POST') {
      const { user, password } = JSON.parse((await body(req)).toString() || '{}');
      if (user !== USER || password !== PASSWORD) return json(res, 401, { error: 'Usuario o clave incorrectos' });
      const t = crypto.randomBytes(24).toString('hex'); tokens.add(t); return json(res, 200, { token: t });
    }

    if (p === '/api/content' && req.method === 'PUT') {
      if (!authed(req)) return json(res, 401, { error: 'No autorizado' });
      const d = JSON.parse((await body(req)).toString());
      fs.writeFileSync(DATA, JSON.stringify(d, null, 2)); return json(res, 200, { ok: true });
    }

    if (p === '/api/upload' && req.method === 'POST') {
      if (!authed(req)) return json(res, 401, { error: 'No autorizado' });
      const ext = path.extname(url.searchParams.get('name') || '.png').toLowerCase();
      if (!MIME[ext] || ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json') return json(res, 400, { error: 'Tipo no permitido' });
      const file = crypto.randomBytes(8).toString('hex') + ext;
      fs.mkdirSync(UPLOADS, { recursive: true });
      fs.writeFileSync(path.join(UPLOADS, file), await body(req));
      return json(res, 200, { url: '/uploads/' + file });
    }

    // estÃ¡ticos
    let f = p === '/' ? '/index.html' : p === '/admin' ? '/admin/index.html' : p;
    const full = path.normalize(path.join(ROOT, f));
    if (!full.startsWith(ROOT) || !fs.existsSync(full)) { res.writeHead(404); return res.end('Not found'); }
    const stat = fs.statSync(full);
    if (stat.isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    const contentType = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range) {
      const [s, e] = range.replace(/bytes=/, '').split('-');
      const start = parseInt(s, 10) || 0;
      const end = e ? parseInt(e, 10) : stat.size - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType,
      });
      return fs.createReadStream(full, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': contentType, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(full).pipe(res);
  } catch (e) { json(res, 500, { error: e.message }); }
}).listen(PORT, () => console.log(`Web:   http://localhost:${PORT}\nAdmin: http://localhost:${PORT}/admin  (usuario: ${USER} / clave: ${PASSWORD})`));

