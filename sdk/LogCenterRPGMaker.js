//=============================================================================
// LogCenterRPGMaker.js — 日志中心 RPG Maker MZ / MV 插件
// 放到 js/plugins/ 并在插件管理器启用，填上应用密钥即可。
// 脚本调用：LogCenter.info('app', '启动完成'); LogCenter.error('net', '请求超时');
// 插件指令（MZ）：LogCenter 上报日志（选级别、标签、内容）
// 全局 JS 异常会自动上报为 fatal。
//=============================================================================
/*:
 * @target MZ
 * @plugindesc 日志中心接入：把游戏日志/崩溃上报到日志中心
 * @author Log Center
 *
 * @param apiKey
 * @text 应用密钥
 * @desc 日志中心里该应用的 lc_app_ 密钥
 * @default lc_app_你的密钥
 *
 * @param appVersion
 * @text 游戏版本
 * @default 1.0.0
 *
 * @command report
 * @text 上报日志
 * @arg level
 * @text 级别
 * @type select
 * @option debug
 * @option info
 * @option warn
 * @option error
 * @option fatal
 * @default info
 * @arg tag
 * @text 标签
 * @default game
 * @arg message
 * @text 内容
 * @default
 */
(() => {
    const pluginName = 'LogCenterRPGMaker';
    const params = (typeof PluginManager !== 'undefined')
        ? PluginManager.parameters(pluginName) : {};
    const URL = 'https://log.700370.xyz/api/v1/ingest';
    const sessionId = Math.random().toString(16).slice(2, 10);
    let apiKey = params.apiKey || '';
    let appVersion = params.appVersion || '';

    function send(level, tag, message, stack) {
        if (!apiKey || apiKey.indexOf('你的密钥') >= 0) return;
        const body = {
            level, tag, message,
            app_version: appVersion,
            session_id: sessionId,
            os: navigator.platform || '',
            device_model: navigator.userAgent.slice(0, 80),
        };
        if (stack) body.stack = stack;
        try {
            fetch(URL, {
                method: 'POST', keepalive: true,
                headers: {
                    Authorization: 'Bearer ' + apiKey,
                    'Content-Type': 'application/json',
                    'User-Agent': 'LogCenter-SDK/1.0 (RPGMaker)',
                },
                body: JSON.stringify(body),
            }).catch(() => {});
        } catch (e) { /* 日志失败不影响游戏 */ }
    }

    window.LogCenter = {
        init(key, version) { apiKey = key; appVersion = version || appVersion; },
        debug: (tag, msg) => send('debug', tag, msg),
        info: (tag, msg) => send('info', tag, msg),
        warn: (tag, msg) => send('warn', tag, msg),
        error: (tag, msg, err) => send('error', tag, msg, err && err.stack ? err.stack : ''),
        fatal: (tag, msg, err) => send('fatal', tag, msg, err && err.stack ? err.stack : ''),
    };

    window.addEventListener('error', (e) =>
        send('fatal', 'crash', String(e.message || e), e.error && e.error.stack ? e.error.stack : ''));
    window.addEventListener('unhandledrejection', (e) =>
        send('fatal', 'crash', 'Unhandled rejection: ' + String(e.reason),
            e.reason && e.reason.stack ? e.reason.stack : ''));

    if (typeof PluginManager !== 'undefined' && PluginManager.registerCommand) {
        PluginManager.registerCommand(pluginName, 'report', (args) => {
            send(args.level || 'info', args.tag || 'game', args.message || '');
        });
    }
})();
