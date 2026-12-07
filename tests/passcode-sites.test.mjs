import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { digest } from '../access/routes.mjs';

test('Sites artifact supports one-time setup, workspace grants and visit history', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'hlj-sites-tests-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  execFileSync(process.execPath, ['access/build-sites.mjs', 'appgprj_test', dir]);
  const { default: worker } = await import(join(dir, 'server/index.js'));
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec('PRAGMA foreign_keys = ON;');
  sql.exec(await readFile(join(dir, 'server/migrations/0000_access.sql'), 'utf8'));

  // Adapt SQLite to D1's async statement and batch API for the packaged Worker's regression test.
  const DB = {
    prepare(query) {
      return { bind(...args) {
        const statement = sql.prepare(query);
        return {
          async first() { return statement.get(...args) ?? null; },
          async run() {
            const { lastInsertRowid, changes } = statement.run(...args);
            return { meta: { last_row_id: lastInsertRowid, changes } };
          },
          result() { return { results: statement.all(...args) }; },
        };
      } };
    },
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.result());
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
  const origin = 'https://access.example.test';
  const key = 'a'.repeat(43);
  const phrase = 'Sites test only owner password';
  const env = { DB, ACCESS_ORIGIN: origin, ACCESS_BOOTSTRAP_SHA256: await digest(key) };
  const call = (path, options) => worker.fetch(new Request(origin + path, options), env);
  const submit = (path, fields, cookie, headers = {}) => call(path, {
    method: 'POST', body: new URLSearchParams(fields),
    headers: { Origin: origin, ...(cookie && { Cookie: cookie }), ...headers },
  });
  const cookie = response => response.headers.get('set-cookie').split(';')[0];
  const setup = { setup: key, password: phrase, confirm: phrase };

  assert.equal((await call('/assets/research-history.json')).status, 401);
  assert.equal((await call('/colo/')).status, 303);
  assert.match(await (await call('/admin/setup')).text(), /Choose|choose your owner passphrase/);
  assert.equal((await submit('/admin/setup', setup, '', { Origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await submit('/admin/setup', { ...setup, setup: 'b'.repeat(43) })).status, 401);
  assert.equal((await submit('/admin/setup', setup)).status, 303);
  assert.equal((await call('/admin/setup')).headers.get('location'), '/admin/login');
  assert.equal((await submit('/admin/setup', { ...setup, password: 'Replaced password invalid' })).status, 303);

  const owner = cookie(await submit('/admin/login', { secret: phrase }));
  const newPass = await submit('/admin/passcodes', { label: 'Sample', grant: 'projects' }, owner);
  assert.equal(newPass.status, 201);
  const passcode = /value="(HLJ-[\w-]{24})"/.exec(await newPass.text())[1];
  const guest = cookie(await submit('/login', { secret: passcode }));
  assert.equal((await call('/projects/records.json', { headers: { Cookie: guest } })).status, 200);
  assert.equal((await call('/colo/', { headers: { Cookie: guest } })).status, 403);
  assert.equal((await call('/admin/', { headers: { Cookie: guest } })).status, 403);
  const headers = { Cookie: guest, 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document', 'CF-Connecting-IP': '2001:db8::32' };
  const workspace = await call('/projects/', { headers });
  assert.equal(workspace.status, 200);
  assert.match(await workspace.text(), /name="hlj-grants" content="projects"/);
  const dashboard = await call('/admin/', { headers: { Cookie: owner } });
  assert.match(await dashboard.text(), /2001:db8:0:0::\/64/);
  assert.equal((await submit('/admin/passcodes/1/revoke', {}, owner)).status, 303);
  assert.equal((await call('/projects/records.json', { headers: { Cookie: guest } })).status, 401);
});
