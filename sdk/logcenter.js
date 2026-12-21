// logcenter.js — 日志中心 JavaScript 接入（浏览器 / Node 18+ / 网页游戏）
// 用法：import { LogCenter } from './logcenter.js'
//       LogCenter.init('lc_app_你的密钥', '1.0.0')
//       LogCenter.info('app', '启动完成'); LogCenter.error('net', '请求超时', err)
//       LogCenter.installCrashHandler()
const URL = 'https://log.700370.xyz/api/v1/ingest';
let apiKey = '', appVersion = '';
const sessionId = Math.random().toString(36).slice(2, 10);

function log(level, tag, message, stack, extra) {
  if (!apiKey) return;
  const body = { level, tag, message: String(message), app_version: appVersion,
    session_id: sessionId, os: typeof navigator !== 'undefined' ? navigator.platform : process.platform };
  if (stack) body.stack = String(stack);
  if (extra) body.extra = extra;
  fetch(URL, { method: 'POST', keepalive: true,
    headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'User-Agent': 'LogCenter-SDK/1.0 (JavaScript)' },
    body: JSON.stringify(body) }).catch(() => {});
}
export const LogCenter = {
  init(key, version = '') { apiKey = key; appVersion = version; },
  log,
  debug: (tag, msg) => log('debug', tag, msg),
  info: (tag, msg) => log('info', tag, msg),
  warn: (tag, msg) => log('warn', tag, msg),
  error: (tag, msg, err) => log('error', tag, msg, err && err.stack),
  fatal: (tag, msg, err) => log('fatal', tag, msg, err && err.stack),
  installCrashHandler() {
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (e) => log('fatal', 'crash', e.message, e.error && e.error.stack));
      window.addEventListener('unhandledrejection', (e) =>
        log('error', 'crash', String(e.reason && e.reason.message || e.reason), e.reason && e.reason.stack));
    } else if (typeof process !== 'undefined') {
      process.on('uncaughtException', (err) => { log('fatal', 'crash', err.message, err.stack); });
      process.on('unhandledRejection', (err) => log('error', 'crash', String(err && err.message || err), err && err.stack));
    }
  },
};
export default LogCenter;
