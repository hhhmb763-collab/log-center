// logcenter.ts — 日志中心 TypeScript 接入（浏览器 / Node 18+ / Deno / Bun）
// 用法：import { LogCenter } from './logcenter'
//       LogCenter.init('lc_app_你的密钥', '1.0.0')
//       LogCenter.info('app', '启动完成'); LogCenter.error('net', '请求超时', err)
const URL = 'https://log.700370.xyz/api/v1/ingest';
let apiKey = '';
let appVersion = '';
const sessionId = Math.random().toString(36).slice(2, 10);

export type LogLevel = 'verbose' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

function log(level: LogLevel, tag: string, message: string,
             stack?: string, extra?: Record<string, unknown>): void {
  if (!apiKey) return;
  const body: Record<string, unknown> = {
    level, tag, message: String(message),
    app_version: appVersion, session_id: sessionId,
  };
  if (stack) body.stack = stack;
  if (extra) body.extra = extra;
  fetch(URL, {
    method: 'POST', keepalive: true,
    headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'User-Agent': 'LogCenter-SDK/1.0 (TypeScript)' },
    body: JSON.stringify(body),
  }).catch(() => {});
}

export const LogCenter = {
  init(key: string, version = ''): void { apiKey = key; appVersion = version; },
  log,
  debug: (tag: string, msg: string) => log('debug', tag, msg),
  info: (tag: string, msg: string) => log('info', tag, msg),
  warn: (tag: string, msg: string) => log('warn', tag, msg),
  error: (tag: string, msg: string, err?: unknown) =>
    log('error', tag, msg, err instanceof Error ? err.stack : undefined),
  fatal: (tag: string, msg: string, err?: unknown) =>
    log('fatal', tag, msg, err instanceof Error ? err.stack : undefined),
};
export default LogCenter;
