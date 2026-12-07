import { createD1Store } from './d1-store.mjs';
import { createRouter, mime, networkLocation } from './routes.mjs';
import files from './site-files.generated.mjs';

const data = path => Object.hasOwn(files, path) ? Uint8Array.from(atob(files[path]), char => char.charCodeAt(0)) : null;
const decoder = new TextDecoder();
const readText = path => decoder.decode(data(path));
const serveFile = (path, respond) => {
  const body = data(path);
  if (!body) return false;
  respond(200, body, mime[path.slice(path.lastIndexOf('.'))]);
  return true;
};
let maintenanceDue = 0;

export default {
  async fetch(request, env, context) {
    try {
      const url = new URL(request.url);
      const origin = env.ACCESS_ORIGIN || url.origin;
      const store = createD1Store(env.DB);
      if (Date.now() > maintenanceDue && context?.waitUntil) {
        maintenanceDue = Date.now() + 60 * 60 * 1000;
        context.waitUntil(store.clean().catch(() => {
          maintenanceDue = 0;
          console.error('Access database cleanup failed.');
        }));
      }
      const locate = () => {
        const places = [request.cf?.city, request.cf?.region, request.cf?.country]
          .filter(value => typeof value === 'string').map(value => value.slice(0, 64));
        return networkLocation(request.headers.get('cf-connecting-ip'), Array.from(new Set(places)).join(', '));
      };
      const run = createRouter({
        store, origin, secure: origin.startsWith('https:'), locate, serveFile, readText,
        bootstrapHash: env.ACCESS_BOOTSTRAP_SHA256 || '',
      });
      const incoming = {
        url: url.pathname + url.search,
        method: request.method,
        headers: Object.fromEntries(request.headers),
        async *[Symbol.asyncIterator]() {
          if (request.body) yield* request.body;
        },
      };
      let response;
      let statusCode, responseHeaders;
      await run(incoming, {
        writeHead(status, headers) {
          statusCode = status;
          responseHeaders = headers;
        },
        end(body) {
          response = new Response(body, { status: statusCode, headers: responseHeaders });
        },
      });
      return response;
    } catch (error) {
      console.error('Access request failed:', error.name);
      return new Response('The access service could not complete this request.', { status: 500, headers: { 'Cache-Control': 'no-store' } });
    }
  },
};
