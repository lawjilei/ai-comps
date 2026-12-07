import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { sql } from './sql.mjs';

import { day, activityDays, guestLifetime, now, ownerLifetime, workspaces } from './config.mjs';

export { activityDays, guestLifetime, now, ownerLifetime, workspaces } from './config.mjs';

const schema = readFileSync(new URL('./migrations/0000_access.sql', import.meta.url), 'utf8');
const derive = promisify(scrypt);
export const token = () => randomBytes(32).toString('base64url');
export const digest = value => createHash('sha256').update(value).digest('hex');

export async function hashOwner(secret) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(secret, salt, 64);
  return salt + ':' + hash.toString('hex');
}

export async function verifyOwner(secret, stored) {
  if (!stored || secret.length > 256) return false;
  const [salt, hash] = stored.split(':');
  const derived = await derive(secret, salt, 64);
  return timingSafeEqual(derived, Buffer.from(hash, 'hex'));
}

export function openStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  // Restrict both the database and SQLite's adjacent WAL files to the service account.
  const previousUmask = process.umask(0o077);
  let db;
  try {
    db = new DatabaseSync(filename);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 3000;
    `);
    db.exec(schema);
  } finally {
    process.umask(previousUmask);
  }
  const owner = db.prepare(sql.owner);
  const updateOwner = db.prepare(sql.updateOwner);
  const clearOwners = db.prepare(sql.clearOwners);
  const newCode = db.prepare(sql.newCode);
  const codeByHash = db.prepare(sql.codeByHash);
  const createSession = db.prepare(sql.createSession);
  const getSession = db.prepare(sql.getSession);
  const dropSession = db.prepare(sql.dropSession);
  const updateCode = db.prepare(sql.updateCode);
  const revokeCode = db.prepare(sql.revokeCode);
  const clearCodeSessions = db.prepare(sql.clearCodeSessions);
  const code = db.prepare(sql.code);
  const codes = db.prepare(sql.codes);
  const events = db.prepare(sql.events);
  const counts = db.prepare(sql.counts);
  const log = db.prepare(sql.log);
  const rate = db.prepare(sql.rate);
  const cleanEvents = db.prepare(sql.cleanEvents);
  const cleanLimits = db.prepare(sql.cleanLimits);
  const cleanSessions = db.prepare(sql.cleanSessions);
  const withGrants = row => row && { ...row, grants: row.grants ? JSON.parse(row.grants) : Object.keys(workspaces) };

  function transaction(operation) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = operation();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return {
    close: () => db.close(),
    ownerHash: () => owner.get()?.password_hash,
    verifyOwner,
    setOwner: hash => transaction(() => { updateOwner.run(hash); clearOwners.run(); }),
    createCode(label, grants, expiry) {
      const secret = 'HLJ-' + randomBytes(18).toString('base64url');
      const { lastInsertRowid: id } = newCode.run(label, digest(secret), JSON.stringify(grants), now(), expiry);
      return { id, secret };
    },
    lookupCode: secret => codeByHash.get(digest(secret), now())?.id,
    createSession(id, ownerHash) {
      // A password rotation may occur while the async password verification is running.
      return transaction(() => {
        if (id === null && owner.get()?.password_hash !== ownerHash) return null;
        const secret = token();
        createSession.run(digest(secret), id, now() + (id === null ? ownerLifetime : guestLifetime));
        return secret;
      });
    },
    session(secret) {
      if (!/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
      const time = now();
      return withGrants(getSession.get(digest(secret), time, time));
    },
    endSession: secret => dropSession.run(digest(secret)),
    code: id => withGrants(code.get(id)),
    codes: () => codes.all().map(withGrants),
    updateCode: (id, label, grants, expiry) => transaction(() => {
      const result = updateCode.run(label, JSON.stringify(grants), expiry, id);
      if (result.changes) clearCodeSessions.run(id);
      return result.changes;
    }),
    revokeCode: id => transaction(() => {
      const result = revokeCode.run(now(), id);
      if (result.changes) clearCodeSessions.run(id);
      return result.changes;
    }),
    log: (id, workspace, network, place) => log.run(id, workspace, now(), network, place),
    counts: () => counts.all(now() - activityDays * day),
    events: ({ before, id, workspace }) => events.all(now() - activityDays * day, before, id, id, workspace, workspace),
    dashboard(filters) {
      const cutoff = now() - activityDays * day;
      const { before, id, workspace } = filters;
      return { passcodes: codes.all().map(withGrants), counts: counts.all(cutoff),
        events: events.all(cutoff, before, id, id, workspace, workspace) };
    },
    limited(bucket, max) {
      const time = now();
      const cutoff = time - 15 * 60;
      return rate.get(bucket, time, cutoff, cutoff).count > max;
    },
    clean() {
      const time = now();
      cleanSessions.run(time);
      cleanLimits.run(time - day);
      cleanEvents.run(time - activityDays * day);
    },
  };
}
