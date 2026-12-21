-- Log Center D1 schema. The Worker also creates these tables lazily on
-- first request, so this file is for reference / manual setup.
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
CREATE TABLE IF NOT EXISTS apps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  package_name TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL DEFAULT 'other',
  description TEXT DEFAULT '',
  color TEXT DEFAULT '#f5a623',
  enabled INTEGER NOT NULL DEFAULT 1,
  retention_days INTEGER NOT NULL DEFAULT 30,
  webhook_url TEXT DEFAULT '',
  webhook_levels TEXT DEFAULT 'fatal',
  key_hash TEXT NOT NULL,
  key_prefix TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app_id INTEGER NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  tag TEXT DEFAULT '',
  message TEXT NOT NULL,
  stack TEXT DEFAULT '',
  fingerprint TEXT,
  session_id TEXT DEFAULT '',
  device_id TEXT DEFAULT '',
  device_model TEXT DEFAULT '',
  os TEXT DEFAULT '',
  app_version TEXT DEFAULT '',
  user_id TEXT DEFAULT '',
  extra TEXT DEFAULT '',
  country TEXT DEFAULT '',
  client_ts INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_logs_app_time ON logs(app_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_logs_app_level ON logs(app_id, level, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_logs_fp ON logs(fingerprint);
CREATE INDEX IF NOT EXISTS idx_logs_session ON logs(session_id);
CREATE TABLE IF NOT EXISTS issue_states (
  fingerprint TEXT PRIMARY KEY,
  app_id INTEGER,
  status TEXT NOT NULL DEFAULT 'open',
  note TEXT DEFAULT '',
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS agent_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  token_prefix TEXT DEFAULT '',
  scope TEXT NOT NULL DEFAULT 'read',
  created_at INTEGER NOT NULL,
  last_used_at INTEGER
);
