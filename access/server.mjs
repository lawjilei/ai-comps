import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { isIP } from 'node:net';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openStore } from './store.mjs';
import { createRouter, mime, networkLocation, sectors } from './routes.mjs';

const appRoot = fileURLToPath(new URL('../', import.meta.url));
const normalizedIp = value => value?.replace(/^::ffff:(?=\d)/i, '') || '';

function locationInfo(request, proxy) {
  const socket = normalizedIp(request.socket.remoteAddress);
  const trusted = proxy && socket === proxy;
  const forwarded = trusted ? normalizedIp(request.headers['x-access-client-ip']) : '';
  const ip = isIP(forwarded) ? forwarded : socket;
  const text = header => {
    const value = request.headers[header];
    if (typeof value !== 'string') return '';
    try { return decodeURIComponent(value).replace(/[^\p{L}\p{N}\p{M} .,\-']/gu, '').trim().slice(0, 64); }
    catch { return ''; }
  };
  const place = trusted && isIP(forwarded) ? Array.from(new Set(['city', 'region', 'country']
    .map(field => text('x-access-' + field)).filter(Boolean))).join(', ') : '';
  return networkLocation(ip, place);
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

  const run = createRouter({
    store, origin, secure, serveFile, locate: request => locationInfo(request, proxy),
    readText: path => readFile(resolve(appRoot, path), 'utf8'),
  });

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
