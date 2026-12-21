// Log Center — software/game log collection on Cloudflare Workers + D1.
// Web UI at /, REST API at /api/v1/*, agent docs at /llms.txt and /openapi.json.
import { UI_HTML } from './ui.js';
import { DOCS_MD, LLMS_TXT, openApiSpec } from './docs.js';
import { SDK_LIST, SDK_FILES } from './sdk.js';

const VERSION = '1.0.0';
const LEVELS = ['verbose', 'debug', 'info', 'warn', 'error', 'fatal'];
const LEVEL_ALIAS = { warning: 'warn', crash: 'fatal', exception: 'error', trace: 'verbose', log: 'info' };
const PLATFORMS = ['android', 'ios', 'harmonyos', 'windows', 'macos', 'linux', 'web',
  'wechat_mp', 'alipay_mp', 'android_tv', 'wearos', 'game', 'unity', 'unreal', 'godot',
  'steam', 'xbox', 'playstation', 'nintendo', 'vr', 'server', 'embedded', 'extension', 'cli', 'other'];
const MAX_BODY = 512 * 1024;
const MAX_BATCH = 100;

// ---------- small helpers ----------
const enc = new TextEncoder();
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(), ...extraHeaders },
  });
}
function err(message, status = 400, code = undefined) {
  return json({ ok: false, error: message, ...(code ? { code } : {}) }, status);
}
function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'access-control-allow-headers': 'authorization,content-type,x-api-key',
    'access-control-max-age': '86400',
  };
}
function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}
function randomToken(prefix, bytes = 24) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  const s = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return prefix + s;
}
function safeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function clampStr(v, max) {
  if (v === undefined || v === null) return '';
  return String(v).slice(0, max);
}
function parseTime(v) {
  if (!v) return null;
  if (/^\d+$/.test(v)) {
    const n = Number(v);
    return n < 1e12 ? n * 1000 : n;
  }
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
}
// Start of today in Asia/Shanghai (UTC+8), as epoch ms.
function shanghaiDayStart(now = Date.now()) {
  const d = new Date(now + 8 * 3600 * 1000);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 8 * 3600 * 1000;
}
async function readJson(req) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX_BODY) throw new Error('body_too_large');
  const text = await req.text();
  if (text.length > MAX_BODY) throw new Error('body_too_large');
  if (!text.trim()) return {};
  return JSON.parse(text);
}

// ---------- schema ----------
let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS apps (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
        package_name TEXT NOT NULL UNIQUE, platform TEXT NOT NULL DEFAULT 'other',
        description TEXT DEFAULT '', color TEXT DEFAULT '#f5a623',
        enabled INTEGER NOT NULL DEFAULT 1, retention_days INTEGER NOT NULL DEFAULT 30,
        webhook_url TEXT DEFAULT '', webhook_levels TEXT DEFAULT 'fatal',
        key_hash TEXT NOT NULL, key_prefix TEXT DEFAULT '',
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        app_id INTEGER NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
        level TEXT NOT NULL, tag TEXT DEFAULT '', message TEXT NOT NULL,
        stack TEXT DEFAULT '', fingerprint TEXT, session_id TEXT DEFAULT '',
        device_id TEXT DEFAULT '', device_model TEXT DEFAULT '', os TEXT DEFAULT '',
        app_version TEXT DEFAULT '', user_id TEXT DEFAULT '', extra TEXT DEFAULT '',
        country TEXT DEFAULT '', client_ts INTEGER, created_at INTEGER NOT NULL)`),
      env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_logs_app_time ON logs(app_id, created_at DESC)`),
      env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_logs_app_level ON logs(app_id, level, created_at DESC)`),
      env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_logs_fp ON logs(fingerprint)`),
      env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_logs_session ON logs(session_id)`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS issue_states (
        fingerprint TEXT PRIMARY KEY, app_id INTEGER,
        status TEXT NOT NULL DEFAULT 'open', note TEXT DEFAULT '',
        updated_at INTEGER NOT NULL)`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS agent_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
        token_hash TEXT NOT NULL, token_prefix TEXT DEFAULT '',
        scope TEXT NOT NULL DEFAULT 'read', created_at INTEGER NOT NULL,
        last_used_at INTEGER)`),
    ]).catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

// ---------- auth ----------
// Password hashing must stay well under the Workers free-plan CPU limit
// (PBKDF2 60k iterations blew it and first-time setup failed). Use a salted
// HMAC keyed by the ADMIN_TOKEN secret as pepper: fast, and a leaked D1
// dump alone cannot brute-force the password without the secret.
async function hashPassword(env, password, saltHex) {
  const salt = saltHex || hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const key = await crypto.subtle.importKey('raw', enc.encode(env.ADMIN_TOKEN || 'unset'),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  let digest = await crypto.subtle.sign('HMAC', key, enc.encode(`${salt}:${password}`));
  // A hundred cheap rounds via repeated HMAC on the digest (pepper above
  // is the main defense; keep total CPU a few ms for the free plan).
  for (let i = 0; i < 100; i++) {
    digest = await crypto.subtle.sign('HMAC', key, digest);
  }
  return `v2:${salt}:${hex(digest)}`;
}
async function verifyPassword(env, password, stored) {
  if (!stored || !stored.includes(':')) return false;
  if (stored.startsWith('v2:')) {
    const [, salt, hash] = stored.split(':');
    const candidate = await hashPassword(env, password, salt);
    return safeEqual(candidate.split(':')[2], hash);
  }
  // Legacy PBKDF2 format (pre-v2), kept so old hashes still verify.
  const [saltHex, hash] = stored.split(':');
  const salt = Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 60000, hash: 'SHA-256' }, key, 256);
  return safeEqual(hex(bits), hash);
}
async function signSession(env) {
  const payload = btoa(JSON.stringify({ role: 'admin', exp: Date.now() + 30 * 86400 * 1000 }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const key = await crypto.subtle.importKey('raw', enc.encode(env.ADMIN_TOKEN || 'unset'),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = hex(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
  return `${payload}.${sig}`;
}
async function verifySession(env, token) {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const key = await crypto.subtle.importKey('raw', enc.encode(env.ADMIN_TOKEN || 'unset'),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expect = hex(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
  if (!safeEqual(sig, expect)) return false;
  try {
    const data = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return data.role === 'admin' && data.exp > Date.now();
  } catch { return false; }
}
function cookieValue(req, name) {
  const raw = req.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return null;
}
// Returns { role: 'admin'|'agent'|'app', scope?, app? } or null.
async function authenticate(req, env) {
  if (await verifySession(env, cookieValue(req, 'lc_session'))) return { role: 'admin', via: 'cookie' };
  let token = '';
  const authz = req.headers.get('authorization') || '';
  if (authz.toLowerCase().startsWith('bearer ')) token = authz.slice(7).trim();
  if (!token) token = (req.headers.get('x-api-key') || '').trim();
  if (!token) return null;
  if (env.ADMIN_TOKEN && safeEqual(token, env.ADMIN_TOKEN)) return { role: 'admin', via: 'token' };
  const hash = await sha256(token);
  if (token.startsWith('lc_agent_')) {
    const row = await env.DB.prepare(
      'SELECT id, name, scope FROM agent_tokens WHERE token_hash = ?').bind(hash).first();
    if (!row) return null;
    env.DB.prepare('UPDATE agent_tokens SET last_used_at = ? WHERE id = ?')
      .bind(Date.now(), row.id).run().catch(() => {});
    return { role: 'agent', scope: row.scope, name: row.name, via: 'token' };
  }
  if (token.startsWith('lc_app_')) {
    const app = await env.DB.prepare('SELECT * FROM apps WHERE key_hash = ?').bind(hash).first();
    if (!app) return null;
    return { role: 'app', app, via: 'token' };
  }
  return null;
}
const canRead = (auth) => auth && (auth.role === 'admin' || auth.role === 'agent' || auth.role === 'app');
const canWrite = (auth) => auth && (auth.role === 'admin' || (auth.role === 'agent' && auth.scope === 'write'));
const isAdmin = (auth) => auth && auth.role === 'admin';

// ---------- ingest ----------
const rateBuckets = new Map(); // appId -> {windowStart, count} (per-isolate, approximate)
function rateLimited(appId, n) {
  const now = Date.now();
  const bucket = rateBuckets.get(appId);
  if (!bucket || now - bucket.windowStart > 60000) {
    rateBuckets.set(appId, { windowStart: now, count: n });
    return false;
  }
  bucket.count += n;
  return bucket.count > 1200; // 1200 log lines / minute / app
}
const webhookThrottle = new Map(); // fingerprint -> last sent ms
const loginBuckets = new Map(); // ip -> {start, fails}
async function fingerprintFor(level, message, stack) {
  if (level !== 'error' && level !== 'fatal') return null;
  const norm = message.toLowerCase()
    .replace(/0x[0-9a-f]+/g, '0x#').replace(/\d+/g, '#').slice(0, 200);
  const firstStackLine = (stack || '').split('\n').map((s) => s.trim()).filter(Boolean)[0] || '';
  return (await sha256(`${norm}|${firstStackLine.slice(0, 200)}`)).slice(0, 16);
}
function normalizeLog(raw) {
  if (!raw || typeof raw !== 'object') return null;
  let level = String(raw.level || 'info').toLowerCase();
  level = LEVEL_ALIAS[level] || level;
  if (!LEVELS.includes(level)) level = 'info';
  const message = clampStr(raw.message ?? raw.msg ?? raw.text, 4000);
  if (!message) return null;
  let extra = '';
  if (raw.extra !== undefined && raw.extra !== null) {
    extra = typeof raw.extra === 'string' ? raw.extra : JSON.stringify(raw.extra);
    extra = extra.slice(0, 8000);
  }
  return {
    level,
    tag: clampStr(raw.tag ?? raw.category, 100),
    message,
    stack: clampStr(raw.stack ?? raw.stacktrace ?? raw.traceback, 20000),
    session_id: clampStr(raw.session_id ?? raw.sessionId, 128),
    device_id: clampStr(raw.device_id ?? raw.deviceId, 128),
    device_model: clampStr(raw.device_model ?? raw.deviceModel ?? raw.device, 128),
    os: clampStr(raw.os, 128),
    app_version: clampStr(raw.app_version ?? raw.appVersion ?? raw.version, 64),
    user_id: clampStr(raw.user_id ?? raw.userId, 128),
    extra,
    client_ts: parseTime(raw.ts ?? raw.timestamp ?? raw.time),
  };
}
async function handleIngest(req, env, ctx, auth, body) {
  let app = auth && auth.role === 'app' ? auth.app : null;
  if (!app && body && body.api_key) {
    const hash = await sha256(String(body.api_key));
    app = await env.DB.prepare('SELECT * FROM apps WHERE key_hash = ?').bind(hash).first();
  }
  if (!app) return err('需要应用密钥：Authorization: Bearer lc_app_... 或 X-API-Key', 401, 'unauthorized');
  if (!app.enabled) return err('该应用已被停用', 403, 'app_disabled');
  const items = Array.isArray(body.logs) ? body.logs : [body];
  if (items.length === 0) return err('没有日志内容');
  if (items.length > MAX_BATCH) return err(`单次最多 ${MAX_BATCH} 条，请分批上传`, 413);
  if (rateLimited(app.id, items.length)) return err('上传太频繁，请稍后再试', 429, 'rate_limited');
  const now = Date.now();
  const country = (req.cf && req.cf.country) || '';
  const stmts = [];
  const accepted = [];
  for (const raw of items) {
    const log = normalizeLog(raw);
    if (!log) continue;
    const fp = await fingerprintFor(log.level, log.message, log.stack);
    accepted.push({ ...log, fingerprint: fp });
    stmts.push(env.DB.prepare(
      `INSERT INTO logs (app_id, level, tag, message, stack, fingerprint, session_id,
         device_id, device_model, os, app_version, user_id, extra, country, client_ts, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      app.id, log.level, log.tag, log.message, log.stack, fp, log.session_id,
      log.device_id, log.device_model, log.os, log.app_version, log.user_id,
      log.extra, country, log.client_ts, now));
  }
  if (stmts.length === 0) return err('日志缺少 message 字段');
  const results = await env.DB.batch(stmts);
  const ids = results.map((r) => r.meta && r.meta.last_row_id).filter(Boolean);
  // Webhook for serious levels (throttled per fingerprint).
  if (app.webhook_url) {
    const levels = String(app.webhook_levels || 'fatal').split(',').map((s) => s.trim());
    for (const log of accepted) {
      if (!levels.includes(log.level)) continue;
      const key = `${app.id}:${log.fingerprint || log.message.slice(0, 50)}`;
      if (Date.now() - (webhookThrottle.get(key) || 0) < 10 * 60 * 1000) continue;
      webhookThrottle.set(key, Date.now());
      ctx.waitUntil(fetch(app.webhook_url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          source: 'log-center', app: app.name, package_name: app.package_name,
          level: log.level, tag: log.tag, message: log.message, stack: log.stack,
          app_version: log.app_version, device_model: log.device_model,
          fingerprint: log.fingerprint, time: new Date(now).toISOString(),
        }),
      }).catch(() => {}));
    }
  }
  return json({ ok: true, accepted: accepted.length, ids }, 201);
}

// ---------- apps ----------
function publicApp(row, stats = {}) {
  return {
    id: row.id, name: row.name, package_name: row.package_name,
    platform: row.platform, description: row.description, color: row.color,
    enabled: !!row.enabled, retention_days: row.retention_days,
    webhook_url: row.webhook_url, webhook_levels: row.webhook_levels,
    key_prefix: row.key_prefix, created_at: row.created_at, updated_at: row.updated_at,
    ...stats,
  };
}
async function appStats(env, appId) {
  const dayStart = shanghaiDayStart();
  const since24 = Date.now() - 86400 * 1000;
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS today,
       SUM(CASE WHEN created_at >= ? AND level IN ('error','fatal') THEN 1 ELSE 0 END) AS errors_24h,
       SUM(CASE WHEN created_at >= ? AND level = 'fatal' THEN 1 ELSE 0 END) AS fatals_24h,
       MAX(created_at) AS last_log_at
     FROM logs WHERE app_id = ?`).bind(dayStart, since24, since24, appId).first();
  return {
    total_logs: row.total || 0, today_logs: row.today || 0,
    errors_24h: row.errors_24h || 0, fatals_24h: row.fatals_24h || 0,
    last_log_at: row.last_log_at || null,
  };
}
async function listApps(env, auth) {
  let rows;
  if (auth.role === 'app') {
    rows = [auth.app];
  } else {
    rows = (await env.DB.prepare('SELECT * FROM apps ORDER BY created_at ASC').all()).results;
  }
  const apps = [];
  for (const row of rows) apps.push(publicApp(row, await appStats(env, row.id)));
  return json({ ok: true, apps });
}
function validateAppInput(body, partial = false) {
  const out = {};
  if (!partial || body.name !== undefined) {
    out.name = clampStr(body.name, 80).trim();
    if (!out.name) return { error: '软件名不能为空' };
  }
  if (!partial || body.package_name !== undefined) {
    out.package_name = clampStr(body.package_name, 160).trim();
    if (!out.package_name) return { error: '包名不能为空' };
    if (!/^[A-Za-z0-9_.\-]+$/.test(out.package_name)) {
      return { error: '包名只能包含字母、数字、点、下划线和横线，如 com.example.app' };
    }
  }
  if (body.platform !== undefined) {
    out.platform = PLATFORMS.includes(body.platform) ? body.platform : 'other';
  }
  if (body.description !== undefined) out.description = clampStr(body.description, 500);
  if (body.color !== undefined) out.color = /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : '#f5a623';
  if (body.enabled !== undefined) out.enabled = body.enabled ? 1 : 0;
  if (body.retention_days !== undefined) {
    const n = Math.round(Number(body.retention_days));
    out.retention_days = Number.isFinite(n) ? Math.min(365, Math.max(1, n)) : 30;
  }
  if (body.webhook_url !== undefined) {
    out.webhook_url = clampStr(body.webhook_url, 500).trim();
    if (out.webhook_url && !/^https:\/\//.test(out.webhook_url)) {
      return { error: 'Webhook 地址必须以 https:// 开头' };
    }
  }
  if (body.webhook_levels !== undefined) {
    const lv = String(body.webhook_levels).split(',').map((s) => s.trim()).filter((s) => LEVELS.includes(s));
    out.webhook_levels = lv.join(',') || 'fatal';
  }
  return { value: out };
}
async function createApp(env, body) {
  const { value, error } = validateAppInput(body);
  if (error) return err(error);
  const existing = await env.DB.prepare('SELECT id FROM apps WHERE package_name = ?')
    .bind(value.package_name).first();
  if (existing) return err(`包名 ${value.package_name} 已存在`, 409, 'duplicate_package');
  const apiKey = randomToken('lc_app_');
  const now = Date.now();
  const res = await env.DB.prepare(
    `INSERT INTO apps (name, package_name, platform, description, color, enabled,
       retention_days, webhook_url, webhook_levels, key_hash, key_prefix, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    value.name, value.package_name, value.platform || 'other', value.description || '',
    value.color || '#f5a623', value.enabled ?? 1, value.retention_days ?? 30,
    value.webhook_url || '', value.webhook_levels || 'fatal',
    await sha256(apiKey), apiKey.slice(0, 14) + '…', now, now).run();
  const row = await env.DB.prepare('SELECT * FROM apps WHERE id = ?')
    .bind(res.meta.last_row_id).first();
  return json({ ok: true, app: publicApp(row), api_key: apiKey,
    note: 'api_key 只显示这一次，请保存好；丢失可在应用设置里轮换新密钥' }, 201);
}
async function updateApp(env, id, body) {
  const row = await env.DB.prepare('SELECT * FROM apps WHERE id = ?').bind(id).first();
  if (!row) return err('应用不存在', 404);
  const { value, error } = validateAppInput(body, true);
  if (error) return err(error);
  if (value.package_name && value.package_name !== row.package_name) {
    const dup = await env.DB.prepare('SELECT id FROM apps WHERE package_name = ? AND id != ?')
      .bind(value.package_name, id).first();
    if (dup) return err(`包名 ${value.package_name} 已被其他应用使用`, 409, 'duplicate_package');
  }
  const fields = Object.keys(value);
  if (fields.length) {
    await env.DB.prepare(
      `UPDATE apps SET ${fields.map((f) => `${f} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
      .bind(...fields.map((f) => value[f]), Date.now(), id).run();
  }
  const updated = await env.DB.prepare('SELECT * FROM apps WHERE id = ?').bind(id).first();
  return json({ ok: true, app: publicApp(updated, await appStats(env, id)) });
}
async function rotateAppKey(env, id) {
  const row = await env.DB.prepare('SELECT id FROM apps WHERE id = ?').bind(id).first();
  if (!row) return err('应用不存在', 404);
  const apiKey = randomToken('lc_app_');
  await env.DB.prepare('UPDATE apps SET key_hash = ?, key_prefix = ?, updated_at = ? WHERE id = ?')
    .bind(await sha256(apiKey), apiKey.slice(0, 14) + '…', Date.now(), id).run();
  return json({ ok: true, api_key: apiKey, note: '旧密钥已立即失效，api_key 只显示这一次' });
}

// ---------- logs query ----------
function logFilters(url, auth) {
  const where = [];
  const binds = [];
  const appId = url.searchParams.get('app_id');
  const pkg = url.searchParams.get('package_name') || url.searchParams.get('package');
  if (auth.role === 'app') {
    where.push('l.app_id = ?'); binds.push(auth.app.id);
  } else if (appId) {
    where.push('l.app_id = ?'); binds.push(Number(appId));
  } else if (pkg) {
    where.push('a.package_name = ?'); binds.push(pkg);
  }
  const level = url.searchParams.get('level');
  if (level) {
    const lv = level.split(',').map((s) => LEVEL_ALIAS[s.trim()] || s.trim()).filter((s) => LEVELS.includes(s));
    if (lv.length) { where.push(`l.level IN (${lv.map(() => '?').join(',')})`); binds.push(...lv); }
  }
  const q = url.searchParams.get('q');
  if (q) {
    where.push('(l.message LIKE ? OR l.tag LIKE ? OR l.stack LIKE ?)');
    const like = `%${q}%`; binds.push(like, like, like);
  }
  for (const [param, col] of [['tag', 'l.tag'], ['version', 'l.app_version'],
    ['session_id', 'l.session_id'], ['device_id', 'l.device_id'],
    ['user_id', 'l.user_id'], ['fingerprint', 'l.fingerprint']]) {
    const v = url.searchParams.get(param);
    if (v) { where.push(`${col} = ?`); binds.push(v); }
  }
  const from = parseTime(url.searchParams.get('from'));
  const to = parseTime(url.searchParams.get('to'));
  if (from) { where.push('l.created_at >= ?'); binds.push(from); }
  if (to) { where.push('l.created_at <= ?'); binds.push(to); }
  return { where, binds };
}
function publicLog(row) {
  let extra = null;
  if (row.extra) { try { extra = JSON.parse(row.extra); } catch { extra = row.extra; } }
  return {
    id: row.id, app_id: row.app_id, app_name: row.app_name, package_name: row.package_name,
    level: row.level, tag: row.tag, message: row.message, stack: row.stack,
    fingerprint: row.fingerprint, session_id: row.session_id, device_id: row.device_id,
    device_model: row.device_model, os: row.os, app_version: row.app_version,
    user_id: row.user_id, extra, country: row.country,
    client_ts: row.client_ts, created_at: row.created_at,
    time: new Date(row.created_at).toISOString(),
  };
}
const LOG_SELECT = `SELECT l.*, a.name AS app_name, a.package_name AS package_name
  FROM logs l JOIN apps a ON a.id = l.app_id`;
async function queryLogs(env, url, auth) {
  const { where, binds } = logFilters(url, auth);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 50));
  const sinceId = Number(url.searchParams.get('since_id')) || 0;
  if (sinceId > 0) {
    // Live tail: oldest-first after since_id.
    const sql = `${LOG_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') + ' AND' : 'WHERE'}
      l.id > ? ORDER BY l.id ASC LIMIT ?`;
    const rows = (await env.DB.prepare(sql).bind(...binds, sinceId, limit).all()).results;
    return json({ ok: true, logs: rows.map(publicLog),
      next_since_id: rows.length ? rows[rows.length - 1].id : sinceId });
  }
  const cursor = Number(url.searchParams.get('cursor')) || 0;
  const conds = [...where];
  const allBinds = [...binds];
  if (cursor > 0) { conds.push('l.id < ?'); allBinds.push(cursor); }
  const sql = `${LOG_SELECT} ${conds.length ? 'WHERE ' + conds.join(' AND ') : ''}
    ORDER BY l.id DESC LIMIT ?`;
  const rows = (await env.DB.prepare(sql).bind(...allBinds, limit + 1).all()).results;
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  return json({ ok: true, logs: page.map(publicLog),
    next_cursor: hasMore ? page[page.length - 1].id : null });
}
async function exportLogs(env, url, auth) {
  const { where, binds } = logFilters(url, auth);
  const format = url.searchParams.get('format') || 'json';
  const sql = `${LOG_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY l.id DESC LIMIT 5000`;
  const rows = (await env.DB.prepare(sql).bind(...binds).all()).results.map(publicLog);
  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    const cols = ['id', 'time', 'app_name', 'package_name', 'level', 'tag', 'message',
      'app_version', 'device_model', 'os', 'session_id', 'device_id', 'user_id', 'fingerprint'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    return new Response('\ufeff' + csv, { headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="logs-${stamp}.csv"`, ...corsHeaders() } });
  }
  return new Response(JSON.stringify({ exported_at: new Date().toISOString(), logs: rows }, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="logs-${stamp}.json"`, ...corsHeaders() } });
}

// ---------- stats / issues / agent summary ----------
async function statsFor(env, appId /* null = all */) {
  const now = Date.now();
  const since24 = now - 86400 * 1000;
  const since48 = now - 2 * 86400 * 1000;
  const scope = appId ? 'app_id = ? AND ' : '';
  const scopeBind = appId ? [appId] : [];
  const totals = await env.DB.prepare(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS today,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS last24,
       SUM(CASE WHEN created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS prev24,
       SUM(CASE WHEN created_at >= ? AND level IN ('error','fatal') THEN 1 ELSE 0 END) AS errors24,
       SUM(CASE WHEN created_at >= ? AND level = 'fatal' THEN 1 ELSE 0 END) AS fatals24
     FROM logs WHERE ${scope}1 = 1`)
    .bind(shanghaiDayStart(now), since24, since48, since24, since24, since24, ...scopeBind).first();
  const levels = (await env.DB.prepare(
    `SELECT level, COUNT(*) AS n FROM logs WHERE ${scope}created_at >= ? GROUP BY level`)
    .bind(...scopeBind, since24).all()).results;
  const hourlyRows = (await env.DB.prepare(
    `SELECT CAST((created_at - ?) / 3600000 AS INTEGER) AS bucket, COUNT(*) AS n,
       SUM(CASE WHEN level IN ('error','fatal') THEN 1 ELSE 0 END) AS errors
     FROM logs WHERE ${scope}created_at >= ? GROUP BY bucket`)
    .bind(since24, ...scopeBind, since24).all()).results;
  const hourly = Array.from({ length: 24 }, (_, i) => {
    const row = hourlyRows.find((r) => r.bucket === i);
    return { hour_start: since24 + i * 3600 * 1000, total: row ? row.n : 0, errors: row ? row.errors : 0 };
  });
  const topVersions = (await env.DB.prepare(
    `SELECT app_version AS version, COUNT(*) AS n,
       SUM(CASE WHEN level IN ('error','fatal') THEN 1 ELSE 0 END) AS errors
     FROM logs WHERE ${scope}created_at >= ? AND app_version != ''
     GROUP BY app_version ORDER BY n DESC LIMIT 8`)
    .bind(...scopeBind, now - 7 * 86400 * 1000).all()).results;
  const topTags = (await env.DB.prepare(
    `SELECT tag, COUNT(*) AS n FROM logs WHERE ${scope}created_at >= ? AND tag != ''
     GROUP BY tag ORDER BY n DESC LIMIT 8`)
    .bind(...scopeBind, since24).all()).results;
  const devices = await env.DB.prepare(
    `SELECT COUNT(DISTINCT device_id) AS devices, COUNT(DISTINCT session_id) AS sessions
     FROM logs WHERE ${scope}created_at >= ? AND device_id != ''`)
    .bind(...scopeBind, now - 7 * 86400 * 1000).first();
  return {
    total_logs: totals.total || 0, today_logs: totals.today || 0,
    last_24h: totals.last24 || 0, prev_24h: totals.prev24 || 0,
    errors_24h: totals.errors24 || 0, fatals_24h: totals.fatals24 || 0,
    error_rate_24h: totals.last24 ? +(100 * (totals.errors24 || 0) / totals.last24).toFixed(2) : 0,
    levels_24h: Object.fromEntries(LEVELS.map((l) => [l, (levels.find((r) => r.level === l) || {}).n || 0])),
    hourly_24h: hourly, top_versions_7d: topVersions, top_tags_24h: topTags,
    devices_7d: devices.devices || 0, sessions_7d: devices.sessions || 0,
  };
}
async function listIssues(env, url, auth) {
  const where = [`l.level IN ('error','fatal')`, 'l.fingerprint IS NOT NULL'];
  const binds = [];
  if (auth.role === 'app') { where.push('l.app_id = ?'); binds.push(auth.app.id); }
  else if (url.searchParams.get('app_id')) { where.push('l.app_id = ?'); binds.push(Number(url.searchParams.get('app_id'))); }
  else if (url.searchParams.get('package_name')) { where.push('a.package_name = ?'); binds.push(url.searchParams.get('package_name')); }
  const status = url.searchParams.get('status') || 'open';
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 50));
  const rows = (await env.DB.prepare(
    `SELECT l.fingerprint, l.app_id, a.name AS app_name, a.package_name,
       COUNT(*) AS count, MIN(l.created_at) AS first_seen, MAX(l.created_at) AS last_seen,
       COUNT(DISTINCT l.device_id) AS devices, COUNT(DISTINCT l.app_version) AS versions,
       MAX(l.id) AS sample_id, COALESCE(s.status, 'open') AS status, COALESCE(s.note, '') AS note
     FROM logs l JOIN apps a ON a.id = l.app_id
     LEFT JOIN issue_states s ON s.fingerprint = l.fingerprint
     WHERE ${where.join(' AND ')}
     GROUP BY l.fingerprint, l.app_id
     HAVING (? = 'all' OR COALESCE(s.status, 'open') = ?)
     ORDER BY last_seen DESC LIMIT ?`).bind(...binds, status, status, limit).all()).results;
  const issues = [];
  for (const row of rows) {
    const sample = await env.DB.prepare(`${LOG_SELECT} WHERE l.id = ?`).bind(row.sample_id).first();
    issues.push({ ...row, sample: sample ? publicLog(sample) : null });
  }
  return json({ ok: true, issues });
}
async function agentSummary(env, url, auth) {
  let app = null;
  if (auth.role === 'app') app = auth.app;
  else if (url.searchParams.get('app_id')) {
    app = await env.DB.prepare('SELECT * FROM apps WHERE id = ?').bind(Number(url.searchParams.get('app_id'))).first();
  } else if (url.searchParams.get('package_name')) {
    app = await env.DB.prepare('SELECT * FROM apps WHERE package_name = ?').bind(url.searchParams.get('package_name')).first();
  }
  if ((url.searchParams.get('app_id') || url.searchParams.get('package_name')) && !app) {
    return err('应用不存在', 404);
  }
  const stats = await statsFor(env, app ? app.id : null);
  const issueUrl = new URL(url);
  issueUrl.searchParams.set('status', 'open');
  issueUrl.searchParams.set('limit', '5');
  if (app) issueUrl.searchParams.set('app_id', String(app.id));
  const issues = (await (await listIssues(env, issueUrl, auth)).json()).issues;
  const recentFatals = (await env.DB.prepare(
    `${LOG_SELECT} WHERE l.level = 'fatal' ${app ? 'AND l.app_id = ?' : ''}
     ORDER BY l.id DESC LIMIT 5`).bind(...(app ? [app.id] : [])).all()).results.map(publicLog);
  const scopeName = app ? `${app.name}（${app.package_name}）` : '全部应用';
  const trend = stats.prev_24h
    ? `${stats.last_24h >= stats.prev_24h ? '上升' : '下降'} ${Math.abs(Math.round(100 * (stats.last_24h - stats.prev_24h) / stats.prev_24h))}%`
    : '无前一日数据';
  const summaryText =
    `${scopeName}：近24小时 ${stats.last_24h} 条日志（较前24小时${trend}），` +
    `错误/崩溃 ${stats.errors_24h} 条（错误率 ${stats.error_rate_24h}%），其中崩溃 ${stats.fatals_24h} 条；` +
    `未处理问题组 ${issues.length} 个` +
    (issues.length ? `，最频繁的是「${issues[0].sample ? issues[0].sample.message.slice(0, 60) : issues[0].fingerprint}」共 ${issues[0].count} 次` : '') +
    `；近7天活跃设备 ${stats.devices_7d} 台。`;
  return json({ ok: true, generated_at: new Date().toISOString(),
    app: app ? publicApp(app) : null, stats, top_open_issues: issues,
    recent_fatals: recentFatals, summary_text: summaryText });
}
async function runCleanup(env) {
  const apps = (await env.DB.prepare('SELECT id, retention_days FROM apps').all()).results;
  let deleted = 0;
  for (const app of apps) {
    const cutoff = Date.now() - app.retention_days * 86400 * 1000;
    const res = await env.DB.prepare('DELETE FROM logs WHERE app_id = ? AND created_at < ?')
      .bind(app.id, cutoff).run();
    deleted += (res.meta && res.meta.changes) || 0;
  }
  return deleted;
}

// ---------- router ----------
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = req.method;
    if (method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
    try {
      // Public, no auth.
      if (path === '/' && method === 'GET') {
        return new Response(UI_HTML, { headers: {
          'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }
      if (path === '/health') {
        return json({ ok: true, service: 'log-center', version: VERSION, time: new Date().toISOString() });
      }
      if (path === '/llms.txt') {
        return new Response(LLMS_TXT.replaceAll('__ORIGIN__', url.origin),
          { headers: { 'content-type': 'text/plain; charset=utf-8', ...corsHeaders() } });
      }
      if (path === '/openapi.json') return json(openApiSpec(url.origin));
      if (path === '/docs' || path === '/api/v1/docs') {
        return new Response(DOCS_MD.replaceAll('__ORIGIN__', url.origin),
          { headers: { 'content-type': 'text/markdown; charset=utf-8', ...corsHeaders() } });
      }
      if (path === '/sdk' && method === 'GET') {
        const list = SDK_LIST.map((s) => ({ ...s, url: `${url.origin}/sdk/${s.file}` }));
        if ((req.headers.get('accept') || '').includes('text/html')) {
          const rows = list.map((s) =>
            `<a class="card" href="/sdk/${s.file}"><b>${s.language}</b><span>${s.file}</span></a>`).join('');
          const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>日志中心 SDK</title>
<script>var t=localStorage.getItem('lc_theme');if(t)document.documentElement.setAttribute('data-theme',t);
else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.setAttribute('data-theme','dark');</script>
<style>
:root{--bg:#f6f5f2;--card:#fffefb;--text:#1c1a17;--muted:#6f6a61;--border:rgba(28,26,23,.09);
--gold:#e8a317;--gold-deep:#b97a08;--on-gold:#241a02;--hover:rgba(28,26,23,.045)}
html[data-theme=dark]{--bg:#121110;--card:#1b1a18;--text:#ece9e2;--muted:#a39c91;
--border:rgba(236,233,226,.09);--gold-deep:#f0b63c;--hover:rgba(236,233,226,.055)}
*{box-sizing:border-box}
body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:var(--bg);
color:var(--text);margin:0;-webkit-font-smoothing:antialiased}
header{border-bottom:1px solid var(--border)}
.hwrap{max-width:1120px;margin:0 auto;padding:0 16px;height:56px;display:flex;align-items:center;gap:9px}
.logo{display:flex;align-items:center;gap:9px;font-weight:700;font-size:17px;color:var(--text);text-decoration:none}
.logo em{font-style:normal;color:var(--gold-deep)}
.lic{width:30px;height:30px;border-radius:9px;background:var(--gold);color:var(--on-gold);
display:grid;place-items:center;font-size:15px;box-shadow:inset 0 -1px 0 rgba(0,0,0,.12)}
main{max-width:1120px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:20px;margin:0 0 6px;letter-spacing:-.01em}
p{color:var(--muted);font-size:14px;margin:0 0 20px}
a{color:var(--gold-deep)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.card{display:flex;flex-direction:column;justify-content:space-between;gap:6px;min-height:84px;
background:var(--card);border:1px solid var(--border);border-radius:14px;padding:16px;
color:inherit;text-decoration:none;transition:border-color .16s,transform .16s cubic-bezier(.23,1,.32,1)}
.card:hover{border-color:rgba(232,163,23,.55);transform:translateY(-1px)}
.card:active{transform:scale(.99)}
.card b{font-size:15px}
.card span{color:var(--muted);font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px}
</style></head><body>
<header><div class="hwrap"><a class="logo" href="/"><span class="lic">▤</span><span>日志<em>中心</em></span></a></div></header>
<main><h1>SDK（${list.length} 种语言）</h1>
<p>点开任意文件即可在网页直接阅读源码；需要保存时在文件页用浏览器另存，或地址后加 <code>?download=1</code>。接入说明见 <a href="/docs">/docs</a>。</p>
<div class="grid">${rows}</div></main></body></html>`;
          return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
        }
        return json({ ok: true, sdks: list });
      }
      if (path.startsWith('/sdk/') && method === 'GET') {
        const file = decodeURIComponent(path.slice(5));
        if (!Object.prototype.hasOwnProperty.call(SDK_FILES, file)) {
          return err('没有这个 SDK 文件，GET /sdk 查看列表', 404);
        }
        const download = url.searchParams.get('download') === '1';
        return new Response(SDK_FILES[file], { headers: {
          'content-type': 'text/plain; charset=utf-8',
          'content-disposition': download ? `attachment; filename="${file}"` : 'inline',
          ...corsHeaders() } });
      }
      if (path === '/mcp') return handleMcp(req, env, ctx, url);
      if (!path.startsWith('/api/v1/')) return err('不存在的路径', 404);

      await ensureSchema(env);
      const auth = await authenticate(req, env);
      const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
        ? await readJson(req).catch((e) => { throw e; }) : {};
      const seg = path.split('/').filter(Boolean); // ['api','v1',...]

      // Auth endpoints
      if (seg[2] === 'auth') {
        if (seg[3] === 'status' && method === 'GET') {
          const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'")
            .first();
          return json({ ok: true, setup_done: !!row, authed: isAdmin(auth) });
        }
        if (seg[3] === 'setup' && method === 'POST') {
          const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'")
            .first();
          if (row) return err('管理员密码已设置，请直接登录', 409);
          // If a one-time setup code was provisioned, it is required so a
          // stranger cannot claim the admin password before the owner.
          const codeRow = await env.DB.prepare(
            "SELECT value FROM settings WHERE key = 'setup_code'").first();
          if (codeRow) {
            const [hash, expires] = String(codeRow.value).split(':');
            if (Date.now() > Number(expires)) return err('设置链接已过期，请联系管理员重新生成', 410);
            if (!safeEqual(await sha256(String(body.setup_code || '')), hash)) {
              return err('需要有效的设置链接才能首次设置密码', 401, 'setup_code_required');
            }
          }
          const password = String(body.password || '');
          if (password.length < 6) return err('密码至少 6 位');
          await env.DB.batch([
            env.DB.prepare("INSERT INTO settings (key, value) VALUES ('admin_password', ?)")
              .bind(await hashPassword(env, password)),
            env.DB.prepare("DELETE FROM settings WHERE key = 'setup_code'"),
          ]);
          return json({ ok: true }, 201, { 'set-cookie': await sessionCookie(env) });
        }
        if (seg[3] === 'login' && method === 'POST') {
          // Brute-force throttle: max 10 failed logins / 10 min / IP (per isolate).
          const ip = req.headers.get('cf-connecting-ip') || 'unknown';
          const bucket = loginBuckets.get(ip);
          if (bucket && Date.now() - bucket.start < 10 * 60 * 1000 && bucket.fails >= 10) {
            return err('登录失败次数过多，请 10 分钟后再试', 429, 'login_throttled');
          }
          const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'")
            .first();
          if (!row) return err('尚未设置管理员密码', 409, 'setup_required');
          if (!(await verifyPassword(env, String(body.password || ''), row.value))) {
            if (!bucket || Date.now() - bucket.start >= 10 * 60 * 1000) {
              loginBuckets.set(ip, { start: Date.now(), fails: 1 });
            } else bucket.fails++;
            return err('密码错误', 401);
          }
          loginBuckets.delete(ip);
          return json({ ok: true }, 200, { 'set-cookie': await sessionCookie(env) });
        }
        if (seg[3] === 'logout' && method === 'POST') {
          return json({ ok: true }, 200,
            { 'set-cookie': 'lc_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' });
        }
        if (seg[3] === 'change-password' && method === 'POST') {
          if (!isAdmin(auth)) return err('需要管理员登录', 401);
          const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'")
            .first();
          if (row && !(await verifyPassword(env, String(body.old_password || ''), row.value))) {
            return err('旧密码错误', 401);
          }
          const password = String(body.new_password || '');
          if (password.length < 6) return err('新密码至少 6 位');
          await env.DB.prepare(
            "INSERT INTO settings (key, value) VALUES ('admin_password', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
            .bind(await hashPassword(env, password)).run();
          return json({ ok: true });
        }
        return err('不存在的路径', 404);
      }

      // Ingest (app key; body api_key also accepted)
      if (seg[2] === 'ingest' && method === 'POST') {
        return handleIngest(req, env, ctx, auth, body);
      }

      // Everything below needs some credential.
      if (!canRead(auth)) return err('未登录或令牌无效', 401, 'unauthorized');

      if (seg[2] === 'apps') {
        if (seg.length === 3 && method === 'GET') return listApps(env, auth);
        if (seg.length === 3 && method === 'POST') {
          if (!canWrite(auth)) return err('需要管理员或可写 Agent 令牌', 403);
          return createApp(env, body);
        }
        const id = Number(seg[3]);
        if (!id) return err('应用 ID 无效', 400);
        if (auth.role === 'app' && auth.app.id !== id) return err('无权访问其他应用', 403);
        if (seg.length === 4 && method === 'GET') {
          const row = await env.DB.prepare('SELECT * FROM apps WHERE id = ?').bind(id).first();
          if (!row) return err('应用不存在', 404);
          return json({ ok: true, app: publicApp(row, await appStats(env, id)) });
        }
        if (seg.length === 4 && (method === 'PUT' || method === 'PATCH')) {
          if (!canWrite(auth)) return err('需要管理员或可写 Agent 令牌', 403);
          return updateApp(env, id, body);
        }
        if (seg.length === 4 && method === 'DELETE') {
          if (!isAdmin(auth)) return err('删除应用需要管理员', 403);
          await env.DB.batch([
            env.DB.prepare('DELETE FROM logs WHERE app_id = ?').bind(id),
            env.DB.prepare('DELETE FROM issue_states WHERE app_id = ?').bind(id),
            env.DB.prepare('DELETE FROM apps WHERE id = ?').bind(id),
          ]);
          return json({ ok: true, deleted: true });
        }
        if (seg[4] === 'rotate-key' && method === 'POST') {
          if (!canWrite(auth)) return err('需要管理员或可写 Agent 令牌', 403);
          return rotateAppKey(env, id);
        }
        if (seg[4] === 'stats' && method === 'GET') {
          return json({ ok: true, stats: await statsFor(env, id) });
        }
        if (seg[4] === 'test-log' && method === 'POST') {
          if (!canWrite(auth)) return err('需要管理员或可写 Agent 令牌', 403);
          const row = await env.DB.prepare('SELECT id FROM apps WHERE id = ?').bind(id).first();
          if (!row) return err('应用不存在', 404);
          const res = await env.DB.prepare(
            `INSERT INTO logs (app_id, level, tag, message, app_version, device_model, created_at)
             VALUES (?, 'info', 'test', '这是一条来自日志中心界面的测试日志', 'test', 'web-ui', ?)`)
            .bind(id, Date.now()).run();
          return json({ ok: true, id: res.meta.last_row_id }, 201);
        }
        if (seg[4] === 'logs' && method === 'DELETE') {
          if (!isAdmin(auth)) return err('清空日志需要管理员', 403);
          const before = parseTime(url.searchParams.get('before'));
          const res = before
            ? await env.DB.prepare('DELETE FROM logs WHERE app_id = ? AND created_at < ?').bind(id, before).run()
            : await env.DB.prepare('DELETE FROM logs WHERE app_id = ?').bind(id).run();
          return json({ ok: true, deleted: (res.meta && res.meta.changes) || 0 });
        }
        return err('不存在的路径', 404);
      }

      if (seg[2] === 'logs') {
        if (seg.length === 3 && method === 'GET') return queryLogs(env, url, auth);
        if (seg[3] === 'export' && method === 'GET') {
          if (auth.role === 'app') return err('应用密钥不能导出，请用管理员或 Agent 令牌', 403);
          return exportLogs(env, url, auth);
        }
        const id = Number(seg[3]);
        if (id && method === 'GET') {
          const row = await env.DB.prepare(`${LOG_SELECT} WHERE l.id = ?`).bind(id).first();
          if (!row) return err('日志不存在', 404);
          if (auth.role === 'app' && row.app_id !== auth.app.id) return err('无权访问', 403);
          return json({ ok: true, log: publicLog(row) });
        }
        if (id && method === 'DELETE') {
          if (!isAdmin(auth)) return err('删除日志需要管理员', 403);
          await env.DB.prepare('DELETE FROM logs WHERE id = ?').bind(id).run();
          return json({ ok: true, deleted: true });
        }
        return err('不存在的路径', 404);
      }

      if (seg[2] === 'stats' && seg[3] === 'overview' && method === 'GET') {
        const scopeId = auth.role === 'app' ? auth.app.id : null;
        const stats = await statsFor(env, scopeId);
        const appCount = auth.role === 'app' ? 1
          : (await env.DB.prepare('SELECT COUNT(*) AS n FROM apps').first()).n;
        const recentErrors = (await env.DB.prepare(
          `${LOG_SELECT} WHERE l.level IN ('error','fatal') ${scopeId ? 'AND l.app_id = ?' : ''}
           ORDER BY l.id DESC LIMIT 8`).bind(...(scopeId ? [scopeId] : [])).all())
          .results.map(publicLog);
        return json({ ok: true, app_count: appCount, stats, recent_errors: recentErrors });
      }

      if (seg[2] === 'issues') {
        if (seg.length === 3 && method === 'GET') return listIssues(env, url, auth);
        if (seg[4] === 'status' && method === 'POST') {
          if (!canWrite(auth)) return err('需要管理员或可写 Agent 令牌', 403);
          const status = ['open', 'resolved', 'ignored'].includes(body.status) ? body.status : null;
          if (!status) return err('status 只能是 open / resolved / ignored');
          const sample = await env.DB.prepare(
            'SELECT app_id FROM logs WHERE fingerprint = ? LIMIT 1').bind(seg[3]).first();
          await env.DB.prepare(
            `INSERT INTO issue_states (fingerprint, app_id, status, note, updated_at)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(fingerprint) DO UPDATE SET status = excluded.status,
               note = excluded.note, updated_at = excluded.updated_at`)
            .bind(seg[3], sample ? sample.app_id : null, status,
              clampStr(body.note, 500), Date.now()).run();
          return json({ ok: true, fingerprint: seg[3], status });
        }
        return err('不存在的路径', 404);
      }

      if (seg[2] === 'agent' && seg[3] === 'summary' && method === 'GET') {
        return agentSummary(env, url, auth);
      }

      if (seg[2] === 'admin') {
        if (!isAdmin(auth)) return err('需要管理员', 403);
        if (seg[3] === 'cleanup' && method === 'POST') {
          return json({ ok: true, deleted: await runCleanup(env) });
        }
        if (seg[3] === 'agent-tokens' && method === 'GET') {
          const rows = (await env.DB.prepare(
            'SELECT id, name, token_prefix, scope, created_at, last_used_at FROM agent_tokens ORDER BY id DESC')
            .all()).results;
          return json({ ok: true, tokens: rows });
        }
        if (seg[3] === 'agent-tokens' && method === 'POST') {
          const name = clampStr(body.name, 80).trim() || 'agent';
          const scope = body.scope === 'write' ? 'write' : 'read';
          const token = randomToken('lc_agent_');
          const res = await env.DB.prepare(
            `INSERT INTO agent_tokens (name, token_hash, token_prefix, scope, created_at)
             VALUES (?, ?, ?, ?, ?)`)
            .bind(name, await sha256(token), token.slice(0, 16) + '…', scope, Date.now()).run();
          return json({ ok: true, id: res.meta.last_row_id, name, scope, token,
            note: 'token 只显示这一次' }, 201);
        }
        if (seg[3] === 'agent-tokens' && seg[4] && method === 'DELETE') {
          await env.DB.prepare('DELETE FROM agent_tokens WHERE id = ?').bind(Number(seg[4])).run();
          return json({ ok: true, deleted: true });
        }
        return err('不存在的路径', 404);
      }

      return err('不存在的路径', 404);
    } catch (e) {
      if (e && e.message === 'body_too_large') return err('请求体过大（上限 512KB）', 413);
      if (e instanceof SyntaxError) return err('JSON 格式错误', 400);
      console.error('log-center error', e && e.stack || e);
      return err('服务器内部错误', 500);
    }
  },
  async scheduled(event, env, ctx) {
    await ensureSchema(env);
    const deleted = await runCleanup(env);
    console.log(`log-center retention cleanup deleted ${deleted} logs`);
  },
};
// ---------- MCP (Streamable HTTP, stateless, Authorization: Bearer) ----------
// Endpoint: POST /mcp  JSON-RPC 2.0. Auth: admin token / agent token
// (lc_agent_, read|write) / app key (lc_app_, own app only). No token -> 401.
const MCP_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const MCP_TOOLS = [
  { name: 'log_summary', description: '一句话健康摘要：统计+未处理问题+最近崩溃+summary_text。查日志前先调这个。不传 package_name 为全部应用。',
    inputSchema: { type: 'object', properties: { package_name: { type: 'string', description: '应用包名，如 com.example.game' } } } },
  { name: 'list_apps', description: '列出全部应用（软件名、包名、平台、今日/24h错误数）。',
    inputSchema: { type: 'object', properties: {} } },
  { name: 'create_app', description: '新建应用，返回 api_key（只显示一次，交给软件端保存，不要公开）。需要 write 权限。',
    inputSchema: { type: 'object', properties: {
      name: { type: 'string' }, package_name: { type: 'string' },
      platform: { type: 'string', enum: PLATFORMS }, description: { type: 'string' },
      retention_days: { type: 'integer' }, webhook_url: { type: 'string' } },
      required: ['name', 'package_name'] } },
  { name: 'update_app', description: '修改应用（按包名定位）。需要 write 权限。',
    inputSchema: { type: 'object', properties: {
      package_name: { type: 'string' }, name: { type: 'string' },
      platform: { type: 'string', enum: PLATFORMS }, description: { type: 'string' },
      retention_days: { type: 'integer' }, enabled: { type: 'boolean' },
      webhook_url: { type: 'string' }, webhook_levels: { type: 'string' } },
      required: ['package_name'] } },
  { name: 'rotate_app_key', description: '轮换应用上传密钥，旧密钥立即失效，返回新 api_key（只显示一次）。需要 write 权限。',
    inputSchema: { type: 'object', properties: { package_name: { type: 'string' } }, required: ['package_name'] } },
  { name: 'query_logs', description: '查询日志，支持包名/级别/关键词/标签/版本/会话/设备/指纹/时间筛选，cursor 分页。',
    inputSchema: { type: 'object', properties: {
      package_name: { type: 'string' },
      level: { type: 'string', description: '逗号分隔，如 error,fatal' },
      q: { type: 'string', description: '关键词' }, tag: { type: 'string' },
      version: { type: 'string' }, session_id: { type: 'string' },
      device_id: { type: 'string' }, fingerprint: { type: 'string' },
      from: { type: 'string' }, to: { type: 'string' },
      limit: { type: 'integer' }, cursor: { type: 'integer' } } } },
  { name: 'get_log', description: '按 ID 查看单条日志详情（含堆栈和附加数据）。',
    inputSchema: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } },
  { name: 'list_issues', description: '问题分组：相同错误/崩溃自动合并。status: open/resolved/ignored/all。',
    inputSchema: { type: 'object', properties: {
      package_name: { type: 'string' },
      status: { type: 'string', enum: ['open', 'resolved', 'ignored', 'all'] },
      limit: { type: 'integer' } } } },
  { name: 'set_issue_status', description: '标记问题状态 open/resolved/ignored，可附备注。需要 write 权限。',
    inputSchema: { type: 'object', properties: {
      fingerprint: { type: 'string' },
      status: { type: 'string', enum: ['open', 'resolved', 'ignored'] },
      note: { type: 'string' } }, required: ['fingerprint', 'status'] } },
  { name: 'app_stats', description: '统计：24h 量、错误率、小时分布、版本/标签 TOP。不传包名为全局。',
    inputSchema: { type: 'object', properties: { package_name: { type: 'string' } } } },
  { name: 'ingest_log', description: '代发一条日志（测试用）。应用密钥只能发自己；管理员/write Agent 需指定 package_name。',
    inputSchema: { type: 'object', properties: {
      package_name: { type: 'string' },
      level: { type: 'string', enum: LEVELS }, tag: { type: 'string' },
      message: { type: 'string' }, stack: { type: 'string' },
      app_version: { type: 'string' }, session_id: { type: 'string' } },
      required: ['message'] } },
  { name: 'clear_app_logs', description: '清空某应用全部日志。危险操作：需要管理员且 confirm=true。',
    inputSchema: { type: 'object', properties: {
      package_name: { type: 'string' }, confirm: { type: 'boolean' } },
      required: ['package_name', 'confirm'] } },
  { name: 'delete_app', description: '删除应用及其全部日志。危险操作：需要管理员且 confirm=true。',
    inputSchema: { type: 'object', properties: {
      package_name: { type: 'string' }, confirm: { type: 'boolean' } },
      required: ['package_name', 'confirm'] } },
];
function mcpResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}
function mcpError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}
function toolText(data, isError = false) {
  return { content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }],
    ...(typeof data === 'object' ? { structuredContent: data } : {}),
    ...(isError ? { isError: true } : {}) };
}
async function respJson(resp) {
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
  return data;
}
async function findAppByPackage(env, pkg) {
  if (!pkg) return null;
  return env.DB.prepare('SELECT * FROM apps WHERE package_name = ?').bind(pkg).first();
}
async function callMcpTool(name, args, req, env, ctx, auth, origin) {
  args = args || {};
  const needWrite = () => { if (!canWrite(auth)) throw new Error('需要管理员或 write 权限的 Agent 令牌'); };
  const needAdmin = () => { if (!isAdmin(auth)) throw new Error('需要管理员令牌'); };
  switch (name) {
    case 'log_summary': {
      const u = new URL(origin + '/api/v1/agent/summary');
      if (args.package_name) u.searchParams.set('package_name', args.package_name);
      return respJson(await agentSummary(env, u, auth));
    }
    case 'list_apps': return respJson(await listApps(env, auth));
    case 'create_app': needWrite(); return respJson(await createApp(env, args));
    case 'update_app': {
      needWrite();
      const app = await findAppByPackage(env, args.package_name);
      if (!app) throw new Error('应用不存在: ' + args.package_name);
      const { package_name, ...rest } = args;
      return respJson(await updateApp(env, app.id, rest));
    }
    case 'rotate_app_key': {
      needWrite();
      const app = await findAppByPackage(env, args.package_name);
      if (!app) throw new Error('应用不存在: ' + args.package_name);
      return respJson(await rotateAppKey(env, app.id));
    }
    case 'query_logs': {
      const u = new URL(origin + '/api/v1/logs');
      for (const k of ['package_name', 'level', 'q', 'tag', 'version', 'session_id',
        'device_id', 'fingerprint', 'from', 'to', 'limit', 'cursor']) {
        if (args[k] !== undefined && args[k] !== '') u.searchParams.set(k, String(args[k]));
      }
      return respJson(await queryLogs(env, u, auth));
    }
    case 'get_log': {
      const row = await env.DB.prepare(`${LOG_SELECT} WHERE l.id = ?`).bind(Number(args.id)).first();
      if (!row) throw new Error('日志不存在');
      if (auth.role === 'app' && row.app_id !== auth.app.id) throw new Error('无权访问其他应用的日志');
      return { ok: true, log: publicLog(row) };
    }
    case 'list_issues': {
      const u = new URL(origin + '/api/v1/issues');
      if (args.package_name) u.searchParams.set('package_name', args.package_name);
      if (args.status) u.searchParams.set('status', args.status);
      if (args.limit) u.searchParams.set('limit', String(args.limit));
      return respJson(await listIssues(env, u, auth));
    }
    case 'set_issue_status': {
      needWrite();
      if (!['open', 'resolved', 'ignored'].includes(args.status)) throw new Error('status 无效');
      const sample = await env.DB.prepare(
        'SELECT app_id FROM logs WHERE fingerprint = ? LIMIT 1').bind(args.fingerprint).first();
      await env.DB.prepare(
        `INSERT INTO issue_states (fingerprint, app_id, status, note, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(fingerprint) DO UPDATE SET status = excluded.status,
           note = excluded.note, updated_at = excluded.updated_at`)
        .bind(args.fingerprint, sample ? sample.app_id : null, args.status,
          clampStr(args.note, 500), Date.now()).run();
      return { ok: true, fingerprint: args.fingerprint, status: args.status };
    }
    case 'app_stats': {
      if (auth.role === 'app') return { ok: true, stats: await statsFor(env, auth.app.id) };
      if (args.package_name) {
        const app = await findAppByPackage(env, args.package_name);
        if (!app) throw new Error('应用不存在: ' + args.package_name);
        return { ok: true, app: publicApp(app), stats: await statsFor(env, app.id) };
      }
      return { ok: true, stats: await statsFor(env, null) };
    }
    case 'ingest_log': {
      let app = auth.role === 'app' ? auth.app : null;
      if (!app) {
        needWrite();
        app = await findAppByPackage(env, args.package_name);
        if (!app) throw new Error('请指定存在的 package_name');
      }
      const { package_name, ...log } = args;
      return respJson(await handleIngest(req, env, ctx, { role: 'app', app }, log));
    }
    case 'clear_app_logs': {
      needAdmin();
      if (args.confirm !== true) throw new Error('危险操作，请先向用户确认，再传 confirm=true');
      const app = await findAppByPackage(env, args.package_name);
      if (!app) throw new Error('应用不存在: ' + args.package_name);
      const res = await env.DB.prepare('DELETE FROM logs WHERE app_id = ?').bind(app.id).run();
      return { ok: true, deleted: (res.meta && res.meta.changes) || 0 };
    }
    case 'delete_app': {
      needAdmin();
      if (args.confirm !== true) throw new Error('危险操作，请先向用户确认，再传 confirm=true');
      const app = await findAppByPackage(env, args.package_name);
      if (!app) throw new Error('应用不存在: ' + args.package_name);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM logs WHERE app_id = ?').bind(app.id),
        env.DB.prepare('DELETE FROM issue_states WHERE app_id = ?').bind(app.id),
        env.DB.prepare('DELETE FROM apps WHERE id = ?').bind(app.id),
      ]);
      return { ok: true, deleted: true, package_name: args.package_name };
    }
    default: throw new Error('未知工具: ' + name);
  }
}
async function handleMcp(req, env, ctx, url) {
  if (req.method === 'GET' || req.method === 'DELETE') {
    // Stateless server: no server-initiated SSE stream / session to delete.
    return new Response(JSON.stringify(mcpError(null, -32000,
      '本 MCP 服务为无状态 Streamable HTTP，请用 POST 发送 JSON-RPC 请求')),
      { status: 405, headers: { 'content-type': 'application/json', allow: 'POST', ...corsHeaders() } });
  }
  if (req.method !== 'POST') return err('只支持 POST', 405);
  await ensureSchema(env);
  const auth = await authenticate(req, env);
  if (!canRead(auth)) {
    return new Response(JSON.stringify(mcpError(null, -32001,
      '未授权：请带 Authorization: Bearer <管理员/Agent 令牌或应用密钥>')),
      { status: 401, headers: { 'content-type': 'application/json',
        'www-authenticate': 'Bearer realm="log-center-mcp"', ...corsHeaders() } });
  }
  let payload;
  try { payload = await readJson(req); }
  catch { return json(mcpError(null, -32700, 'JSON 解析失败'), 400); }
  const isBatch = Array.isArray(payload);
  const messages = isBatch ? payload : [payload];
  const responses = [];
  for (const msg of messages) {
    if (!msg || msg.jsonrpc !== '2.0' || !msg.method) {
      responses.push(mcpError(msg && msg.id !== undefined ? msg.id : null, -32600, '无效的 JSON-RPC 请求'));
      continue;
    }
    const isNotification = msg.id === undefined || msg.id === null;
    try {
      let result;
      switch (msg.method) {
        case 'initialize': {
          const asked = msg.params && msg.params.protocolVersion;
          result = {
            protocolVersion: MCP_PROTOCOLS.includes(asked) ? asked : MCP_PROTOCOLS[0],
            capabilities: { tools: { listChanged: false }, resources: {}, prompts: {} },
            serverInfo: { name: 'log-center', title: '日志中心', version: VERSION },
            instructions: '软件/游戏日志中心。先调 log_summary 了解健康状况，再用 query_logs/list_issues 深挖；' +
              '转述 summary_text，不要泄露任何密钥；删除/清空前必须先向用户确认。',
          };
          break;
        }
        case 'ping': result = {}; break;
        case 'tools/list': result = { tools: MCP_TOOLS }; break;
        case 'tools/call': {
          const toolName = msg.params && msg.params.name;
          if (!MCP_TOOLS.some((t) => t.name === toolName)) {
            result = toolText('未知工具: ' + toolName, true);
          } else {
            try {
              result = toolText(await callMcpTool(toolName, msg.params.arguments, req, env, ctx, auth, url.origin));
            } catch (e) {
              result = toolText('工具执行失败: ' + e.message, true);
            }
          }
          break;
        }
        case 'resources/list':
          result = { resources: [
            { uri: 'logcenter://summary', name: '健康摘要', mimeType: 'application/json',
              description: '全部应用的统计、问题与 summary_text' },
            { uri: 'logcenter://apps', name: '应用列表', mimeType: 'application/json' },
            { uri: 'logcenter://docs', name: '接入文档', mimeType: 'text/markdown' },
          ] };
          break;
        case 'resources/read': {
          const uri = msg.params && msg.params.uri;
          let text;
          if (uri === 'logcenter://summary') {
            text = JSON.stringify(await respJson(
              await agentSummary(env, new URL(url.origin + '/api/v1/agent/summary'), auth)), null, 2);
          } else if (uri === 'logcenter://apps') {
            text = JSON.stringify(await respJson(await listApps(env, auth)), null, 2);
          } else if (uri === 'logcenter://docs') {
            text = DOCS_MD.replaceAll('__ORIGIN__', url.origin);
          } else throw new Error('未知资源: ' + uri);
          result = { contents: [{ uri, mimeType: uri.endsWith('docs') ? 'text/markdown' : 'application/json', text }] };
          break;
        }
        case 'prompts/list':
          result = { prompts: [{ name: 'analyze_errors', title: '分析错误',
            description: '分析某应用最近的错误与崩溃并给出修复建议',
            arguments: [{ name: 'package_name', description: '应用包名（可选）', required: false }] }] };
          break;
        case 'prompts/get': {
          if (!msg.params || msg.params.name !== 'analyze_errors') throw new Error('未知提示词');
          const pkg = (msg.params.arguments && msg.params.arguments.package_name) || '';
          result = { description: '分析错误', messages: [{ role: 'user', content: { type: 'text',
            text: `请用日志中心工具分析${pkg ? '应用 ' + pkg : '全部应用'}的健康状况：` +
              '先调 log_summary，再调 list_issues 看未处理问题，必要时 query_logs 查堆栈；' +
              '最后用中文汇报：错误率、崩溃数、最严重的问题（次数/影响设备/版本）、可能原因和修复建议。不要泄露任何密钥。' } }] };
          break;
        }
        default:
          if (msg.method.startsWith('notifications/')) { result = undefined; break; }
          if (!isNotification) responses.push(mcpError(msg.id, -32601, '方法不存在: ' + msg.method));
          continue;
      }
      if (!isNotification && result !== undefined) responses.push(mcpResult(msg.id, result));
    } catch (e) {
      if (!isNotification) responses.push(mcpError(msg.id, -32602, e.message));
    }
  }
  if (responses.length === 0) return new Response(null, { status: 202, headers: corsHeaders() });
  return json(isBatch ? responses : responses[0]);
}
async function sessionCookie(env) {
  const token = await signSession(env);
  return `lc_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 86400}`;
}
