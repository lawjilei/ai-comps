export const sql = {
  owner: 'SELECT password_hash FROM owner WHERE id = 1',
  updateOwner: 'INSERT INTO owner VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash',
  clearOwners: 'DELETE FROM sessions WHERE passcode_id IS NULL',
  newCode: 'INSERT INTO passcodes (label, hash, grants, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
  codeByHash: 'SELECT id FROM passcodes WHERE hash = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)',
  createSession: 'INSERT INTO sessions VALUES (?, ?, ?)',
  getSession: `
    SELECT s.passcode_id, p.label, p.grants FROM sessions s
    LEFT JOIN passcodes p ON s.passcode_id = p.id
    WHERE s.hash = ? AND s.expires_at > ?
      AND (s.passcode_id IS NULL OR (p.revoked_at IS NULL AND (p.expires_at IS NULL OR p.expires_at > ?)))
  `,
  dropSession: 'DELETE FROM sessions WHERE hash = ?',
  updateCode: 'UPDATE passcodes SET label = ?, grants = ?, expires_at = ? WHERE id = ? AND revoked_at IS NULL',
  revokeCode: 'UPDATE passcodes SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL',
  clearCodeSessions: 'DELETE FROM sessions WHERE passcode_id = ?',
  code: 'SELECT id, label, grants, created_at, expires_at, revoked_at FROM passcodes WHERE id = ?',
  codes: 'SELECT id, label, grants, created_at, expires_at, revoked_at FROM passcodes ORDER BY id DESC',
  events: `
    SELECT a.id, a.passcode_id, p.label, a.workspace, a.happened_at, a.network, a.place
    FROM activity a JOIN passcodes p ON p.id = a.passcode_id
    WHERE a.happened_at >= ? AND a.id < ? AND (? = 0 OR a.passcode_id = ?) AND (? = '' OR a.workspace = ?)
    ORDER BY a.id DESC LIMIT 51
  `,
  counts: `
    SELECT passcode_id, workspace, count(*) AS total, max(happened_at) AS latest
    FROM activity WHERE happened_at >= ? GROUP BY passcode_id, workspace
  `,
  log: 'INSERT INTO activity (passcode_id, workspace, happened_at, network, place) VALUES (?, ?, ?, ?, ?)',
  rate: `
    INSERT INTO limits VALUES (?, ?, 1)
    ON CONFLICT (bucket) DO UPDATE SET
      start_at = CASE WHEN start_at <= ? THEN excluded.start_at ELSE start_at END,
      count = CASE WHEN start_at <= ? THEN 1 ELSE count + 1 END
    RETURNING count
  `,
  cleanEvents: 'DELETE FROM activity WHERE happened_at < ?',
  cleanLimits: 'DELETE FROM limits WHERE start_at < ?',
  cleanSessions: 'DELETE FROM sessions WHERE expires_at <= ?',
};
