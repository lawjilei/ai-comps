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
