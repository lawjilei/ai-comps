import { activityDays, day, guestLifetime, now, ownerLifetime, workspaces } from './config.mjs';
import { digest } from './routes.mjs';
import { sql } from './sql.mjs';

const encode = new TextEncoder();
const rounds = 100_000;
const base64url = data => btoa(String.fromCharCode(...data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = bytes => base64url(crypto.getRandomValues(new Uint8Array(bytes)));

async function derive(passphrase, salt) {
  // The Workers WebCrypto API limits each PBKDF2 call to 100,000 iterations.
  let material = encode.encode(passphrase);
  for (let round = 0; round < 6; round++) {
    const key = await crypto.subtle.importKey('raw', material, 'PBKDF2', false, ['deriveBits']);
    material = new Uint8Array(await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt: encode.encode(salt + ':' + round), iterations: rounds,
    }, key, 256));
  }
  return material;
}

export function createD1Store(db) {
  const statement = (query, ...values) => db.prepare(query).bind(...values);
  const by = (name, ...values) => statement(sql[name], ...values);
  const withGrants = row => row && { ...row, grants: row.grants ? JSON.parse(row.grants) : Object.keys(workspaces) };

  return {
    ownerHash: async () => (await by('owner').first())?.password_hash,
    async claimOwner(passphrase) {
      const salt = random(16);
      const hash = salt + ':' + base64url(await derive(passphrase, salt));
      await statement('INSERT INTO owner VALUES (1, ?) ON CONFLICT(id) DO NOTHING', hash).run();
    },
    async verifyOwner(passphrase, stored) {
      if (!stored || passphrase.length > 256) return false;
      const [salt, expected] = stored.split(':');
      const actual = base64url(await derive(passphrase, salt));
      if (actual.length !== expected.length) return false;
      let different = 0;
      for (let i = 0; i < expected.length; i++) different |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
      return different === 0;
    },
    async createCode(label, grants, expiry) {
      const secret = 'HLJ-' + random(18);
      const result = await by('newCode', label, await digest(secret), JSON.stringify(grants), now(), expiry).run();
      return { id: result.meta.last_row_id, secret };
    },
    lookupCode: async secret => (await by('codeByHash', await digest(secret), now()).first())?.id,
    async createSession(id, ownerHash) {
      const secret = random(32);
      const hash = await digest(secret);
      const time = now();
      const result = id === null
        ? await statement('INSERT INTO sessions SELECT ?, NULL, ? FROM owner WHERE id = 1 AND password_hash = ?',
          hash, time + ownerLifetime, ownerHash).run()
        : await statement(`INSERT INTO sessions SELECT ?, id, ? FROM passcodes
           WHERE id = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)`,
          hash, time + guestLifetime, id, time).run();
      return result.meta.changes ? secret : null;
    },
    async session(secret) {
      if (!/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
      const time = now();
      return withGrants(await by('getSession', await digest(secret), time, time).first());
    },
    endSession: async secret => by('dropSession', await digest(secret)).run(),
    code: async id => withGrants(await by('code', id).first()),
    updateCode: (id, label, grants, expiry) => db.batch([
      by('updateCode', label, JSON.stringify(grants), expiry, id), by('clearCodeSessions', id),
    ]),
    revokeCode: id => db.batch([by('revokeCode', now(), id), by('clearCodeSessions', id)]),
    log: (id, workspace, network, place) => by('log', id, workspace, now(), network, place).run(),
    async dashboard({ before, id, workspace }) {
      const cutoff = now() - activityDays * day;
      const [passcodes, counts, events] = await db.batch([
        by('codes'), by('counts', cutoff), by('events', cutoff, before, id, id, workspace, workspace),
      ]);
      return { passcodes: passcodes.results.map(withGrants), counts: counts.results, events: events.results };
    },
    async limited(bucket, max) {
      const time = now();
      const cutoff = time - 15 * 60;
      return (await by('rate', bucket, time, cutoff, cutoff).first()).count > max;
    },
    clean() {
      const time = now();
      return db.batch([by('cleanSessions', time), by('cleanLimits', time - day), by('cleanEvents', time - activityDays * day)]);
    },
  };
}
