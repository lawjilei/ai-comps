import { guestLifetime, now, ownerLifetime, workspaces } from './config.mjs';
import * as view from './views.mjs';

export const sectors = Object.keys(workspaces);
export const mime = {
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
const numeric = value => /^\d{1,15}$/.test(value || '') ? Number(value) : 0;
const ipV4 = value => /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value) && value.split('.').every(n => Number(n) <= 255);
const ipV6 = value => /:/.test(value) && /^[\da-f.:]+$/i.test(value);

export async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function networkLocation(value, place = '') {
  const ip = value?.replace(/^::ffff:(?=\d)/i, '') || '';
  let network = '';
  if (ipV4(ip)) network = ip.split('.').slice(0, 3).join('.') + '.0/24';
  let normalized;
  if (ipV6(ip)) {
    try { normalized = new URL('http://[' + ip + ']/').hostname.slice(1, -1); } catch {}
  }
  if (normalized) {
    const [left, right] = normalized.split('::');
    const prefix = left ? left.split(':') : [];
    const suffix = right ? right.split(':') : [];
    if (right !== undefined) prefix.push(...Array(8 - prefix.length - suffix.length).fill('0'), ...suffix);
    network = prefix.slice(0, 4).join(':') + '::/64';
  }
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
  const decoder = new TextDecoder();
  let body = '';
  for await (const part of request) {
    length += part.length;
    if (length > 4096) return null;
    body += decoder.decode(part, { stream: true });
  }
  return new URLSearchParams(body + decoder.decode());
}

export function createRouter({ store, origin, secure, locate, serveFile, readText, bootstrapHash = '' }) {
  const cookieKey = secure ? '__Host-hlj-session' : 'hlj-dev-session';
  const cookie = (value, age) => cookieKey + '=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + (secure ? '; Secure' : '');
  return async function run(request, response) {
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
    const viewer = await store.session(secret);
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

    if (path === '/admin/setup' && bootstrapHash) {
      if (await store.ownerHash()) return redirect('/admin/login');
      if (method !== 'POST') return send(200, view.setup());
      const form = await formData(request);
      const address = locate(request);
      if (await store.limited('setup:' + await digest(address.ip), 6) || await store.limited('setup:all', 60)) {
        return send(429, view.setup('Too many attempts. Try again in 15 minutes.'));
      }
      const key = form?.get('setup')?.trim() || '';
      const password = form?.get('password') || '';
      if (!/^[A-Za-z0-9_-]{43}$/.test(key) || await digest(key) !== bootstrapHash) {
        return send(401, view.setup('The setup key is invalid.'));
      }
      if (password.length < 20 || password.length > 256 || password !== form.get('confirm')) {
        return send(400, view.setup('Use a matching passphrase of 20 to 256 characters.'));
      }
      await store.claimOwner(password);
      return redirect('/admin/login');
    }

    if (path === '/login' || path === '/admin/login') {
      const adminLogin = path === '/admin/login';
      const loginView = (code, data, headers) => send(code, view.login({ owner: adminLogin, ...data }), mime['.html'], headers);
      if (method !== 'POST') {
        if (adminLogin && owner) return redirect('/admin/');
        if (!adminLogin && viewer) return redirect(next(query.get('next')));
        return loginView(200, { next: next(query.get('next')), expired: query.get('expired') === '1', setup: adminLogin && bootstrapHash && !await store.ownerHash() });
      }
      const form = await formData(request);
      if (!form) return loginView(400, { error: 'Submit the sign-in form again.' });
      const address = locate(request);
      const isLimited = await store.limited((adminLogin ? 'owner:' : 'guest:') + await digest(address.ip), adminLogin ? 8 : 20);
      const state = { next: next(form.get('next')) };
      if (isLimited || (adminLogin && await store.limited('owner:all', 80))) {
        return loginView(429, { ...state, error: 'Too many attempts. Try again in 15 minutes.' }, { 'Retry-After': '900' });
      }
      const input = form.get('secret') || '';
      const ownerHash = adminLogin ? await store.ownerHash() : undefined;
      const id = adminLogin
        ? await store.verifyOwner(input, ownerHash) ? null : undefined
        : /^HLJ-[\w-]{24}$/.test(input.trim()) ? await store.lookupCode(input.trim()) : undefined;
      if (id === undefined) return loginView(401, { ...state, error: adminLogin ? 'The owner passphrase is invalid.' : 'This passcode is invalid, expired, or revoked.' });
      const issued = await store.createSession(id, ownerHash);
      if (!issued) return loginView(401, { ...state, error: 'Sign in again with the current passphrase.' });
      if (secret) await store.endSession(secret);
      return redirect(adminLogin ? '/admin/' : state.next, { 'Set-Cookie': cookie(issued, adminLogin ? ownerLifetime : guestLifetime) });
    }

    if (path === '/logout' && method === 'POST') {
      if (secret) await store.endSession(secret);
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
      const render = async (status, props = {}) => {
        const workspace = sectors.includes(query.get('workspace')) ? query.get('workspace') : '';
        const filters = { id: numeric(query.get('code')), workspace, before: numeric(query.get('before')) || Number.MAX_SAFE_INTEGER };
        const edit = await store.code(numeric(query.get('edit')));
        return send(status, view.admin({
          ...await store.dashboard(filters), filters,
          edit: edit && !edit.revoked_at ? edit : null,
          status: query.get('saved') === '1' ? 'Passcode permissions updated.' : query.get('revoked') === '1' ? 'Passcode revoked.' : '',
          ...props,
        }));
      };
      if (['/admin', '/admin/'].includes(path) && method !== 'POST') return render(200);
      const action = /^\/admin\/passcodes(?:\/(\d+)(\/revoke)?)?$/.exec(path);
      if (!action || method !== 'POST') return missing();
      const id = numeric(action[1]);
      const existing = id ? await store.code(id) : null;
      if (action[1] && (!existing || existing.revoked_at)) return missing();
      if (action[2]) {
        await store.revokeCode(id);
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
        await store.updateCode(id, label, grants, expiry);
        return redirect('/admin/?saved=1');
      }
      const generated = await store.createCode(label, grants, expiry);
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
      const source = await readText((workspace ? workspace + '/' : '') + 'index.html');
      const boot = `<meta name="hlj-grants" content="${viewer.grants.join(',')}"><meta name="hlj-viewer" content="${viewer.passcode_id ?? 'owner'}"><script src="/_access/workspace.js" defer></script>`;
      if (workspace && !owner && isWorkspaceVisit(request)) {
        const where = locate(request);
        await store.log(viewer.passcode_id, workspace, where.network, where.place);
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
        const history = JSON.parse(await readText('assets/research-history.json'));
        return send(200, JSON.stringify(history.filter(item => viewer.grants.includes(item.sector))), mime['.json']);
      }
      if (/^\/assets\/(?:[\w.-]+\/)*[\w.-]+\.(?:js|css|svg|webp)$/.test(path) && await serveFile(path.slice(1), send)) return;
    }
    return missing();
  };
}
