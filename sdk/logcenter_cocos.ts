// logcenter_cocos.ts — 日志中心 Cocos Creator 3.x 接入（单文件）
// 用法：import { LogCenter } from './logcenter_cocos';
//       LogCenter.init('lc_app_你的密钥', '1.0.0');
//       LogCenter.installCrashHandler();
//       LogCenter.info('app', '启动完成');
import { sys } from 'cc';

const URL = 'https://log.700370.xyz/api/v1/ingest';
let apiKey = '';
let appVersion = '';
const sessionId = Math.random().toString(16).slice(2, 10);

function send(level: string, tag: string, message: string, stack = ''): void {
    if (!apiKey) return;
    const body: Record<string, unknown> = {
        level, tag, message,
        app_version: appVersion,
        session_id: sessionId,
        os: sys.os,
        device_model: sys.platform,
        extra: { engine: 'Cocos Creator', native: sys.isNative, browser: sys.browserType },
    };
    if (stack) body.stack = stack;
    // 原生与 Web 都走 XMLHttpRequest，兼容性最好
    try {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', URL, true);
        xhr.setRequestHeader('Authorization', 'Bearer ' + apiKey);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.setRequestHeader('User-Agent', 'LogCenter-SDK/1.0 (Cocos)');
        xhr.timeout = 5000;
        xhr.send(JSON.stringify(body));
    } catch (e) { /* 日志失败不影响游戏 */ }
}

export const LogCenter = {
    init(key: string, version = ''): void { apiKey = key; appVersion = version; },
    debug(tag: string, msg: string): void { send('debug', tag, msg); },
    info(tag: string, msg: string): void { send('info', tag, msg); },
    warn(tag: string, msg: string): void { send('warn', tag, msg); },
    error(tag: string, msg: string, err?: unknown): void {
        send('error', tag, msg, err instanceof Error ? (err.stack || '') : String(err ?? ''));
    },
    fatal(tag: string, msg: string, err?: unknown): void {
        send('fatal', tag, msg, err instanceof Error ? (err.stack || '') : String(err ?? ''));
    },
    /** JS 全局异常自动上报为 fatal（Web / 小游戏有效） */
    installCrashHandler(): void {
        const g = globalThis as any;
        if (typeof g.addEventListener === 'function') {
            g.addEventListener('error', (e: any) =>
                send('fatal', 'crash', String(e.message || e), e.error?.stack || ''));
            g.addEventListener('unhandledrejection', (e: any) =>
                send('fatal', 'crash', 'Unhandled rejection: ' + String(e.reason),
                    e.reason?.stack || ''));
        }
    },
};
