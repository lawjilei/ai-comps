import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { isIP } from 'node:net';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { digest, guestLifetime, now, openStore, ownerLifetime, verifyOwner, workspaces } from './store.mjs';
import * as view from './views.mjs';

const appRoot = fileURLToPath(new URL('../', import.meta.url));
const sectors = Object.keys(workspaces);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
};
const publicFiles = new Map([
  ['/_access/ui.css', 'access/ui.css'],
  ['/_access/ui.js', 'access/ui.js'],
  ['/_access/workspace.js', 'access/workspace.js'],
  ['/assets/hlj-crest.svg', 'assets/hlj-crest.svg'],
]);
const authCsp = "default-src 'none'; style-src 'self'; img-src 'self'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const appCsp = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
const normalizedIp = value => value?.replace(/^::ffff:(?=\d)/i, '') || '';
const numeric = value => /^\d{1,15}$/.test(value || '') ? Number(value) : 0;

function locationInfo(request, proxy) {
  const socket = normalizedIp(request.socket.remoteAddress);
  const trusted = proxy && socket === proxy;
  const forwarded = trusted ? normalizedIp(request.headers['x-access-client-ip']) : '';
  const ip = isIP(forwarded) ? forwarded : socket;
  let network = '';
  if (isIP(ip) === 4) network = ip.split('.').slice(0, 3).join('.') + '.0/24';
  if (isIP(ip) === 6) {
    const normalized = new URL('http://[' + ip + ']/').hostname.slice(1, -1);
    const [left, right] = normalized.split('::');
    const prefix = left ? left.split(':') : [];
    const suffix = right ? right.split(':') : [];
    if (right !== undefined) prefix.push(...Array(8 - prefix.length - suffix.length).fill('0'), ...suffix);
    network = prefix.slice(0, 4).join(':') + '::/64';
  }
  const text = header => {
    const value = request.headers[header];
    if (typeof value !== 'string') return '';
    try { return decodeURIComponent(value).replace(/[^\p{L}\p{N}\p{M} .,\-']/gu, '').trim().slice(0, 64); }
    catch { return ''; }
  };
  const place = trusted && isIP(forwarded) ? Array.from(new Set(['city', 'region', 'country']
    .map(field => text('x-access-' + field)).filter(Boolean))).join(', ') : '';
  return { ip, network, place };
}

function parsePath(url) {
  const raw = url.split('?')[0];
  const path = decodeURIComponent(raw);
  if (!path.startsWith('/') || path.includes('//') || /[\\\x00-\x1f\x7f?#%]/.test(path) ||
      path.split('/').some(part => part === '..' || part === '.')) throw new Error('Invalid path');
  return path;
}

function target(value, origin) {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\') || value.length > 2048) return '/';
  try {
    const url = new URL(value, origin);
    const path = parsePath(url.pathname);
    const clean = path.replace(/(?:\/index\.html|\/$)/, '').slice(1);
    return url.origin === origin && (path === '/' || path === '/index.html' || sectors.includes(clean))
      ? (clean ? '/' + clean + '/' : '/') + url.search + url.hash : '/';
  } catch {
    return '/';
  }
}

function timestamp(value) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return NaN;
  return date.valueOf() / 1000 + 86_400;
}

function sessionSecret(request, key) {
  return request.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(key + '='))
    ?.slice(key.length + 1) || '';
}

function isWorkspaceVisit(request) {
  if (request.method !== 'GET' || /prefetch|prerender/i.test([request.headers['sec-purpose'], request.headers.purpose].join(' '))) return false;
  const mode = request.headers['sec-fetch-mode'];
  return mode ? mode === 'navigate' && request.headers['sec-fetch-dest'] === 'document'
    : /(?:^|,\s*)text\/html(?:[;,]|$)/.test(request.headers.accept || '');
}

async function formData(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') return null;
  // A form is only a few short fields. Reject oversized bodies before allocating memory.
  if (Number(request.headers['content-length']) > 4096) return null;
  let length = 0;
  const parts = [];
  for await (const part of request) {
    length += part.length;
    if (length > 4096) return null;
    parts.push(part);
  }
  return new URLSearchParams(Buffer.concat(parts).toString());
}

export function createAccessServer({ filename, origin, trustedProxy = '', dev = false }) {
  const publicOrigin = new URL(origin);
  if (publicOrigin.origin !== origin || publicOrigin.username || publicOrigin.password ||
      (publicOrigin.protocol !== 'https:' && !(dev && ['localhost', '127.0.0.1', '[::1]'].includes(publicOrigin.hostname)
        && publicOrigin.protocol === 'http:'))) {
    throw new Error('Set ACCESS_ORIGIN to the HTTPS origin, or enable local development with a loopback HTTP origin.');
  }
  const proxy = normalizedIp(trustedProxy);
  if (proxy && !isIP(proxy)) throw new Error('ACCESS_TRUSTED_PROXY must be the IP of the directly connected proxy.');
  const secure = publicOrigin.protocol === 'https:';
  const cookieKey = secure ? '__Host-hlj-session' : 'hlj-dev-session';
  const cookie = (value, age) => cookieKey + '=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + (secure ? '; Secure' : '');
  if (filename !== ':memory:') {
    const absolute = resolve(filename);
    const dashboardDirectories = ['assets', ...sectors].map(name => resolve(appRoot, name) + sep);
    if (dashboardDirectories.some(dir => absolute.startsWith(dir))) throw new Error('ACCESS_DB must be outside the dashboard directories.');
  }
  const store = openStore(filename);
  store.clean();
  const maintenance = setInterval(() => store.clean(), 60 * 60 * 1000);
  maintenance.unref();

  async function serveFile(relative, respond) {
    const file = await realpath(resolve(appRoot, relative)).catch(() => '');
    if (!file || !file.startsWith(appRoot) || !mime[extname(file)]) return false;
    // Prevent a symlink in the shared assets directory from exposing workspace data.
    if (relative.startsWith('assets/') && !file.startsWith(resolve(appRoot, 'assets') + sep)) return false;
    const data = await readFile(file);
    respond(200, data, mime[extname(file)]);
    return true;
  }

  async function run(request, response) {
    const method = request.method;
    const send = (status, body, type = mime['.html'], extra = {}) => {
      response.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': authCsp,
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        ...(secure ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
        ...extra,
      });
      response.end(method === 'HEAD' ? undefined : body);
    };
    const redirect = (where, headers = {}) => send(303, '', 'text/plain; charset=utf-8', { Location: where, ...headers });
    let path, url;
    try {
      path = parsePath(request.url);
      url = new URL(request.url, origin);
      if (url.origin !== origin) throw new Error('External request target');
    } catch {
      return send(400, 'Invalid request path.', 'text/plain; charset=utf-8');
    }
    const query = url.searchParams;
    const secret = sessionSecret(request, cookieKey);
    const viewer = store.session(secret);
    const owner = viewer?.passcode_id === null;
    const next = value => target(value, origin);
    const forbidden = () => send(403, view.notice('Access unavailable', 'This passcode does not include access to this workspace.', viewer));
    const missing = () => send(404, view.notice('Page not found', 'Check the URL and try again.', viewer));

    if (method === 'POST') {
      // With no-referrer, browsers may send the opaque Origin 'null' for native form posts.
      // Sec-Fetch-Site is browser-controlled and distinguishes same-origin from same-site.
      const submittedOrigin = request.headers.origin;
      const ownForm = submittedOrigin === origin ||
        (submittedOrigin === 'null' && request.headers['sec-fetch-site'] === 'same-origin');
      if (!ownForm) return send(403, view.notice('Request blocked', 'Return to the sign-in page and try again.', viewer));
    } else if (!['GET', 'HEAD'].includes(method)) {
      return send(405, 'Method not allowed.', 'text/plain; charset=utf-8', { Allow: 'GET, HEAD, POST' });
    }

    if (path === '/login' || path === '/admin/login') {
      const adminLogin = path === '/admin/login';
      const loginView = (code, data, headers) => send(code, view.login({ owner: adminLogin, ...data }), mime['.html'], headers);
      if (method !== 'POST') {
        if (adminLogin && owner) return redirect('/admin/');
        if (!adminLogin && viewer) return redirect(next(query.get('next')));
        return loginView(200, { next: next(query.get('next')), expired: query.get('expired') === '1' });
      }
      const form = await formData(request);
      if (!form) return loginView(400, { error: 'Submit the sign-in form again.' });
      const address = locationInfo(request, proxy);
      const isLimited = store.limited((adminLogin ? 'owner:' : 'guest:') + digest(address.ip), adminLogin ? 8 : 20);
      const state = { next: next(form.get('next')) };
      if (isLimited || (adminLogin && store.limited('owner:all', 80))) {
        return loginView(429, { ...state, error: 'Too many attempts. Try again in 15 minutes.' }, { 'Retry-After': '900' });
      }
      const input = form.get('secret') || '';
      const ownerHash = adminLogin ? store.ownerHash() : undefined;
      const id = adminLogin
        ? await verifyOwner(input, ownerHash) ? null : undefined
        : /^HLJ-[\w-]{24}$/.test(input.trim()) ? store.lookupCode(input.trim()) : undefined;
      if (id === undefined) return loginView(401, { ...state, error: adminLogin ? 'The owner passphrase is invalid.' : 'This passcode is invalid, expired, or revoked.' });
      const issued = store.createSession(id, ownerHash);
      if (!issued) return loginView(401, { ...state, error: 'Sign in again with the current passphrase.' });
      if (secret) store.endSession(secret);
      return redirect(adminLogin ? '/admin/' : state.next, { 'Set-Cookie': cookie(issued, adminLogin ? ownerLifetime : guestLifetime) });
    }

    if (path === '/logout' && method === 'POST') {
      if (secret) store.endSession(secret);
      return redirect(owner ? '/admin/login' : '/login', { 'Set-Cookie': cookie('', 0) });
    }
    if (path === '/account/' && method !== 'POST') {
      return viewer ? send(200, view.account(viewer)) : redirect('/login');
    }

    if (path === '/admin' || path.startsWith('/admin/')) {
      if (!owner) {
        return method !== 'POST' && !viewer ? redirect('/admin/login')
          : send(403, view.notice('Owner access required', 'Sign in with the owner passphrase to manage passcodes.', viewer));
      }
      const render = (status, props = {}) => {
        const workspace = sectors.includes(query.get('workspace')) ? query.get('workspace') : '';
        const filters = { id: numeric(query.get('code')), workspace, before: numeric(query.get('before')) || Number.MAX_SAFE_INTEGER };
        const edit = store.code(numeric(query.get('edit')));
        return send(status, view.admin({
          passcodes: store.codes(), counts: store.counts(), events: store.events(filters), filters,
          edit: edit && !edit.revoked_at ? edit : null,
          status: query.get('saved') === '1' ? 'Passcode permissions updated.' : query.get('revoked') === '1' ? 'Passcode revoked.' : '',
          ...props,
        }));
      };
      if (['/admin', '/admin/'].includes(path) && method !== 'POST') return render(200);
      const action = /^\/admin\/passcodes(?:\/(\d+)(\/revoke)?)?$/.exec(path);
      if (!action || method !== 'POST') return missing();
      const id = numeric(action[1]);
      const existing = id ? store.code(id) : null;
      if (action[1] && (!existing || existing.revoked_at)) return missing();
      if (action[2]) {
        store.revokeCode(id);
        return redirect('/admin/?revoked=1');
      }
      const form = await formData(request);
      if (!form) return render(400, { error: 'Submit the passcode form again.' });
      const label = (form.get('label') || '').trim();
      const requested = form.getAll('grant');
      const grants = sectors.filter(item => requested.includes(item));
      const expiry = timestamp(form.get('expiry'));
      const validLabel = label && label.length <= 100 && !/[\x00-\x1f\x7f]/.test(label);
      const error = !validLabel ? 'Enter a recipient or team name of up to 100 characters.'
        : !grants.length ? 'Select at least one workspace.'
        : Number.isNaN(expiry) || (expiry !== null && expiry <= now()) ? 'Enter an expiry of today or later.' : '';
      if (error) return render(400, { error, edit: { id, label, grants, expires_at: expiry } });
      if (id) {
        store.updateCode(id, label, grants, expiry);
        return redirect('/admin/?saved=1');
      }
      const generated = store.createCode(label, grants, expiry);
      return render(201, { generated: { ...generated, label } });
    }

    if (method === 'POST') return missing();
    if (publicFiles.has(path) && await serveFile(publicFiles.get(path), send)) return;

    const workspacePath = /^\/(colo|neocloud|btm-power|projects)(\/index\.html|\/)?$/.exec(path);
    const workspace = workspacePath?.[1];
    const home = path === '/' || path === '/index.html';
    if (workspace || home) {
      if (workspace && !viewer && request.headers['sec-fetch-mode'] && !isWorkspaceVisit(request)) {
        return send(401, 'Sign in to access this workspace.', 'text/plain; charset=utf-8');
      }
      if (!viewer) {
        return redirect('/login?' + new URLSearchParams({ next: next(path + url.search), ...(secret ? { expired: '1' } : {}) }));
      }
      if (workspace && !viewer.grants.includes(workspace)) return forbidden();
      if ((workspace && !path.endsWith('/')) || path === '/index.html') return redirect(next(path + url.search));
      const file = resolve(appRoot, workspace || '', 'index.html');
      const source = await readFile(file, 'utf8');
      const boot = `<meta name="hlj-grants" content="${viewer.grants.join(',')}"><meta name="hlj-viewer" content="${viewer.passcode_id ?? 'owner'}"><script src="/_access/workspace.js" defer></script>`;
      if (workspace && !owner && isWorkspaceVisit(request)) {
        const where = locationInfo(request, proxy);
        store.log(viewer.passcode_id, workspace, where.network, where.place);
      }
      return send(200, source.replace(/<head\b[^>]*>/i, match => match + boot), mime['.html'], { 'Content-Security-Policy': appCsp });
    }

    if (path === '/projects/records.json' || path.startsWith('/assets/')) {
      if (!viewer) return send(401, 'Sign in to access this data.', 'text/plain; charset=utf-8');
      if (path === '/projects/records.json') {
        if (!viewer.grants.includes('projects')) return send(403, 'Projects access is required.', 'text/plain; charset=utf-8');
        if (await serveFile('projects/records.json', send)) return;
      }
      if (path === '/assets/research-history.json') {
        const history = JSON.parse(await readFile(resolve(appRoot, 'assets/research-history.json'), 'utf8'));
        return send(200, JSON.stringify(history.filter(item => viewer.grants.includes(item.sector))), mime['.json']);
      }
      if (/^\/assets\/(?:[\w.-]+\/)*[\w.-]+\.(?:js|css|svg|webp)$/.test(path) && await serveFile(path.slice(1), send)) return;
    }
    return missing();
  }

  const server = createServer({
    requestTimeout: 15_000, headersTimeout: 10_000, maxHeaderSize: 16_384,
  }, (request, response) => {
    run(request, response).catch(error => {
      console.error('Access request failed:', error.code || error.name);
      if (!response.headersSent) response.writeHead(500, { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('The access service could not complete this request.');
    });
  });
  server.on('close', () => { clearInterval(maintenance); store.close(); });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { ACCESS_DB, ACCESS_ORIGIN, ACCESS_TRUSTED_PROXY, ACCESS_DEV, HOST, PORT } = process.env;
  if (!ACCESS_DB || !ACCESS_ORIGIN) throw new Error('ACCESS_DB and ACCESS_ORIGIN are required.');
  const server = createAccessServer({ filename: ACCESS_DB, origin: ACCESS_ORIGIN, trustedProxy: ACCESS_TRUSTED_PROXY, dev: ACCESS_DEV === '1' });
  server.listen(Number(PORT || 3000), HOST || '127.0.0.1');
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
}
