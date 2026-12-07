import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { hashOwner, now, openStore } from '../access/store.mjs';
import { createAccessServer } from '../access/server.mjs';

const origin = 'https://access.example.test';
const ownerPhrase = 'integration test only: owner passphrase';
const navigation = { 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document' };

test('passcode boundaries, activity, revocation, expiry and persistence', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'hlj-access-tests-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filename = join(directory, 'access.sqlite');
  let storage = openStore(filename);
  storage.setOwner(await hashOwner(ownerPhrase));
  const expired = storage.createCode('Expired', ['colo'], now() - 1);
  storage.close();

  const server = createAccessServer({ filename, origin, trustedProxy: '127.0.0.1' });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { if (server.listening) server.close(); });
  const local = 'http://127.0.0.1:' + server.address().port;
  const headers = {
    'X-Access-Client-IP': '203.0.113.70',
    'X-Access-City': 'New%20York',
    'X-Access-Country': 'US',
  };
  const call = (path, { method = 'GET', headers, body } = {}) => new Promise((resolve, reject) => {
    const request = httpRequest(local + path, {
      method, headers: { ...headers, ...(body && { 'Content-Type': 'application/x-www-form-urlencoded' }) },
    }, async response => {
      try {
        const parts = [];
        for await (const part of response) parts.push(part);
        resolve(new Response(Buffer.concat(parts), { status: response.statusCode, headers: response.headers }));
      } catch (error) { reject(error); }
    });
    request.on('error', reject);
    request.end(body?.toString());
  });
  const post = (path, fields, cookie, headers = {}) => call(path, {
    method: 'POST', body: new URLSearchParams(fields), headers: { Origin: origin, ...(cookie && { Cookie: cookie }), ...headers },
  });
  const extractCookie = response => response.headers.get('set-cookie')?.split(';')[0];
  const check = async (path, status, cookie) => assert.equal((await call(path, { headers: { ...navigation, ...(cookie && { Cookie: cookie }) } })).status, status, path);

  await check('/colo/', 303);
  await check('/colo/index.html', 303);
  await check('/projects/records.json', 401);
  await check('/assets/research-history.json', 401);
  await check('/assets/hlj-crest.svg', 200);
  assert.equal((await post('/login', { secret: expired.secret })).status, 401);
  assert.equal((await post('/admin/login', { secret: ownerPhrase }, '', { Origin: 'https://unrelated.example' })).status, 403);

  for (const site of ['cross-site', 'same-site', 'none']) {
    assert.equal((await post('/admin/login', { secret: ownerPhrase }, '', { Origin: 'null', 'Sec-Fetch-Site': site })).status, 403);
  }
  assert.equal((await post('/admin/login', { secret: ownerPhrase }, '', { Origin: 'null' })).status, 403);
  let response = await post('/admin/login', { secret: ownerPhrase }, '', { Origin: 'null', 'Sec-Fetch-Site': 'same-origin' });
  assert.equal(response.status, 303);
  assert.match(response.headers.get('set-cookie'), /^__Host-hlj-session=.*; Path=\/; HttpOnly; SameSite=Strict; Max-Age=28800; Secure$/);
  const owner = extractCookie(response);
  assert.equal((await post('/admin/passcodes', { label: 'No permissions' }, owner)).status, 400);
  assert.equal((await post('/admin/passcodes', { label: 'Invalid expiry', grant: 'colo', expiry: '0000-00-00' }, owner)).status, 400);
  response = await post('/admin/passcodes', { label: 'Recipient <test>', grant: 'colo' }, owner);
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const html = await response.text();
  assert.match(html, /Recipient &lt;test&gt;/);
  const code = /value="(HLJ-[\w-]{24})"/.exec(html)?.[1];
  assert.ok(code);
  assert.ok(!(await (await call('/admin/', { headers: { Cookie: owner } })).text()).includes(code));

  assert.equal((await post('/admin/login', { secret: code })).status, 401);
  response = await post('/login', { secret: code, next: '//external.example/path' });
  assert.equal(response.headers.get('location'), '/');
  const guest = extractCookie(response);
  response = await post('/login', { secret: code, next: '/colo/?deal=test#v-term1-standard' });
  assert.equal(response.headers.get('location'), '/colo/?deal=test#v-term1-standard');
  const guest2 = extractCookie(response);

  await check('/admin/', 403, guest);
  assert.equal((await post('/admin/passcodes', { label: 'Unauthorized', grant: 'colo' }, guest)).status, 403);
  for (const path of ['/neocloud/', '/neocloud/index.html', '/neocloud', '/%6eeocloud/', '/projects/', '/projects/records.json', '/btm-power/']) {
    await check(path, 403, guest);
  }
  await check('/data/comps.py', 404, guest);
  await check('/access/server.mjs', 404, guest);
  const history = await (await call('/assets/research-history.json', { headers: { Cookie: guest } })).json();
  assert.ok(history.length > 0 && history.every(item => item.sector === 'colo'));

  for (const request of [
    { headers: { Cookie: guest, ...navigation, ...headers } },
    { headers: { Cookie: guest, Accept: 'text/html', ...headers } },
    { headers: { Cookie: guest, 'Sec-Fetch-Mode': 'cors', ...headers } },
    { headers: { Cookie: guest, ...navigation, 'Sec-Purpose': 'prefetch', ...headers } },
    { headers: { Cookie: guest, ...navigation, ...headers }, method: 'HEAD' },
  ]) {
    response = await call('/colo/', request);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
  }

  const activity = await (await call('/admin/?workspace=colo', { headers: { Cookie: owner } })).text();
  assert.equal([...activity.matchAll(/203\.0\.113\.0\/24/g)].length, 2);
  assert.match(activity, /New York, US/);
  assert.doesNotMatch(activity, /203\.0\.113\.70/);
  const id = /edit=(\d+)/.exec(activity)[1];

  assert.equal((await post('/admin/passcodes/' + id, { label: 'Recipient', grant: 'projects' }, owner)).status, 303);
  await check('/colo/', 303, guest);
  await check('/colo/', 303, guest2);
  const updated = extractCookie(await post('/login', { secret: code }));
  await check('/colo/', 403, updated);
  await check('/projects/records.json', 200, updated);
  assert.equal((await post('/admin/passcodes/' + id + '/revoke', {}, owner)).status, 303);
  await check('/projects/', 303, updated);
  assert.equal((await post('/login', { secret: code })).status, 401);
  assert.equal((await post('/logout', {}, owner)).status, 303);
  await check('/admin/', 303, owner);

  // Throttling and the activity ledger survive a process restart through SQLite.
  for (let i = 0; i < 21; i++) {
    const invalid = await post('/login', { secret: 'invalid' }, '', { 'X-Access-Client-IP': '203.0.113.200' });
    assert.equal(invalid.status, i < 20 ? 401 : 429);
  }
  server.close();
  await once(server, 'close');
  storage = openStore(filename);
  assert.deepEqual(storage.counts().map(row => [row.workspace, row.total]), [['colo', 2]]);
  assert.ok(storage.codes().some(row => row.revoked_at));
  assert.equal(storage.lookupCode(code), undefined);
  storage.close();
});
