import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

export const workspaces = Object.freeze({
  colo: 'Colocation',
  neocloud: 'Neocloud',
  'btm-power': 'BTM Power',
  projects: 'Projects',
});

const derive = promisify(scrypt);
const day = 86_400;
export const guestLifetime = 7 * day;
export const ownerLifetime = 8 * 3_600;
export const activityDays = 90;

export const now = () => Math.floor(Date.now() / 1000);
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
      CREATE TABLE IF NOT EXISTS owner (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        password_hash TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS passcodes (
        id INTEGER PRIMARY KEY,
        label TEXT NOT NULL,
        hash TEXT NOT NULL UNIQUE,
        grants TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER,
        revoked_at INTEGER
      ) STRICT;
      CREATE TABLE IF NOT EXISTS sessions (
        hash TEXT PRIMARY KEY,
        passcode_id INTEGER REFERENCES passcodes (id),
        expires_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS session_passcode ON sessions (passcode_id);
      CREATE TABLE IF NOT EXISTS activity (
        id INTEGER PRIMARY KEY,
        passcode_id INTEGER NOT NULL REFERENCES passcodes (id),
        workspace TEXT NOT NULL,
        happened_at INTEGER NOT NULL,
        network TEXT NOT NULL,
        place TEXT NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS activity_time ON activity (happened_at, id);
      CREATE INDEX IF NOT EXISTS activity_passcode ON activity (passcode_id, happened_at);
      CREATE TABLE IF NOT EXISTS limits (
        bucket TEXT PRIMARY KEY,
        start_at INTEGER NOT NULL,
        count INTEGER NOT NULL
      ) STRICT;
    `);
  } finally {
    process.umask(previousUmask);
  }
  const owner = db.prepare('SELECT password_hash FROM owner WHERE id = 1');
  const updateOwner = db.prepare('INSERT INTO owner VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash');
  const clearOwners = db.prepare('DELETE FROM sessions WHERE passcode_id IS NULL');
  const newCode = db.prepare('INSERT INTO passcodes (label, hash, grants, created_at, expires_at) VALUES (?, ?, ?, ?, ?)');
  const codeByHash = db.prepare('SELECT id FROM passcodes WHERE hash = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)');
  const createSession = db.prepare('INSERT INTO sessions VALUES (?, ?, ?)');
  const getSession = db.prepare(`
    SELECT s.passcode_id, p.label, p.grants FROM sessions s
    LEFT JOIN passcodes p ON s.passcode_id = p.id
    WHERE s.hash = ? AND s.expires_at > ?
      AND (s.passcode_id IS NULL OR (p.revoked_at IS NULL AND (p.expires_at IS NULL OR p.expires_at > ?)))
  `);
  const dropSession = db.prepare('DELETE FROM sessions WHERE hash = ?');
  const updateCode = db.prepare('UPDATE passcodes SET label = ?, grants = ?, expires_at = ? WHERE id = ? AND revoked_at IS NULL');
  const revokeCode = db.prepare('UPDATE passcodes SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL');
  const clearCodeSessions = db.prepare('DELETE FROM sessions WHERE passcode_id = ?');
  const code = db.prepare('SELECT id, label, grants, created_at, expires_at, revoked_at FROM passcodes WHERE id = ?');
  const codes = db.prepare('SELECT id, label, grants, created_at, expires_at, revoked_at FROM passcodes ORDER BY id DESC');
  const events = db.prepare(`
    SELECT a.id, a.passcode_id, p.label, a.workspace, a.happened_at, a.network, a.place
    FROM activity a JOIN passcodes p ON p.id = a.passcode_id
    WHERE a.happened_at >= ? AND a.id < ? AND (? = 0 OR a.passcode_id = ?) AND (? = '' OR a.workspace = ?)
    ORDER BY a.id DESC LIMIT 51
  `);
  const counts = db.prepare(`
    SELECT passcode_id, workspace, count(*) AS total, max(happened_at) AS latest
    FROM activity WHERE happened_at >= ? GROUP BY passcode_id, workspace
  `);
  const log = db.prepare('INSERT INTO activity (passcode_id, workspace, happened_at, network, place) VALUES (?, ?, ?, ?, ?)');
  const rate = db.prepare(`
    INSERT INTO limits VALUES (?, ?, 1)
    ON CONFLICT (bucket) DO UPDATE SET
      start_at = CASE WHEN start_at <= ? THEN excluded.start_at ELSE start_at END,
      count = CASE WHEN start_at <= ? THEN 1 ELSE count + 1 END
    RETURNING count
  `);
  const cleanEvents = db.prepare('DELETE FROM activity WHERE happened_at < ?');
  const cleanLimits = db.prepare('DELETE FROM limits WHERE start_at < ?');
  const cleanSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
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
