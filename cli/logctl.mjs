#!/usr/bin/env node
// logctl — 日志中心 CLI 终端。Node 18+，零依赖。
// 配置：环境变量 LOG_CENTER_URL / LOG_CENTER_TOKEN，
// 或 logctl config set --url https://log.700370.xyz --token <令牌>
// 令牌可以是管理员令牌、Agent 令牌(lc_agent_)；send 命令用应用密钥(lc_app_)。
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';

const CONFIG_PATH = join(homedir(), '.config', 'log-center', 'config.json');
const LEVEL_CN = { verbose: '详细', debug: '调试', info: '信息', warn: '警告', error: '错误', fatal: '崩溃' };
const LEVEL_COLOR = { verbose: 90, debug: 34, info: 32, warn: 33, error: 31, fatal: 35 };
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);

function loadConfig() {
  let file = {};
  try { file = JSON.parse(readFileSync(CONFIG_PATH, 'utf8')); } catch {}
  return {
    url: (process.env.LOG_CENTER_URL || file.url || 'https://log.700370.xyz').replace(/\/+$/, ''),
    token: process.env.LOG_CENTER_TOKEN || file.token || '',
  };
}
let cfg = loadConfig();
let jsonOut = false;

function parseArgs(argv) {
  const pos = [], opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') { jsonOut = true; }
    else if (a === '--yes' || a === '-y') opts.yes = true;
    else if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=', 2);
      opts[k] = v !== undefined ? v : (argv[i + 1] && !argv[i + 1].startsWith('-') ? argv[++i] : true);
    } else if (a === '-n') opts.limit = argv[++i];
    else if (a === '-q') opts.q = argv[++i];
    else if (a === '-o') opts.out = argv[++i];
    else pos.push(a);
  }
  if (opts.url) cfg.url = String(opts.url).replace(/\/+$/, '');
  if (opts.token) cfg.token = String(opts.token);
  return { pos, opts };
}
async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'content-type': 'application/json' };
  const t = token || cfg.token;
  if (t) headers.authorization = `Bearer ${t}`;
  let res;
  try {
    res = await fetch(cfg.url + path, {
      method, headers, body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error(`连不上 ${cfg.url}：${e.message}`);
  }
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
function out(data, human) {
  if (jsonOut) console.log(JSON.stringify(data, null, 2));
  else human();
}
function fmtTime(ms) {
  if (!ms) return '-';
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function logLine(l) {
  const lv = paint(LEVEL_COLOR[l.level] || 0, `[${LEVEL_CN[l.level] || l.level}]`);
  return `${fmtTime(l.created_at)} ${lv}${l.tag ? ` (${l.tag})` : ''} ${l.app_name}` +
    `${l.app_version ? ' v' + l.app_version : ''} ${l.message}`;
}
async function findApp(idOrPackage) {
  const { apps } = await api('/api/v1/apps');
  const app = apps.find((a) => String(a.id) === String(idOrPackage) || a.package_name === idOrPackage);
  if (!app) throw new Error(`找不到应用：${idOrPackage}（logctl apps 查看列表）`);
  return app;
}
const HELP = `logctl — 日志中心 CLI 终端

配置（二选一）:
  export LOG_CENTER_URL=https://log.700370.xyz
  export LOG_CENTER_TOKEN=<管理员或 Agent 令牌>
  logctl config set --url https://log.700370.xyz --token <令牌>
  logctl config show

命令:
  health                          健康检查（无需令牌）
  summary [包名]                  一句话摘要（Agent 首选）
  apps                            应用列表
  apps add --name 名字 --package 包名 [--platform android] [--desc 说明] [--retention 天数]
  apps show <id|包名>             应用详情
  apps edit <id> [--name --package --platform --desc --retention --webhook --enable/--disable]
  apps rotate-key <id>            轮换应用密钥
  apps test <id>                  发一条测试日志
  apps clear-logs <id> --yes      清空日志（管理员）
  apps delete <id> --yes          删除应用（管理员）
  logs [包名] [--level error,fatal] [-n 50] [-q 关键词] [--tag --version --session --device --fingerprint --from --to]
  tail [包名] [--level ...]       实时追踪，Ctrl+C 退出
  issues [包名] [--status open|resolved|ignored|all]
  issues resolve|ignore|reopen <指纹> [--note 备注]
  stats [包名]                    统计
  send [消息...] --key lc_app_xxx [--level info] [--tag cli] [--version 1.0]
                                  发日志；无消息时从管道逐行读取
  export [包名] [--format csv|json] [-o 文件]
  tokens list                     Agent 令牌列表（管理员）
  tokens create --name 名字 [--scope read|write]
  tokens revoke <id>
  cleanup                         立即清理过期日志（管理员）
  mcp config                      输出 MCP 客户端配置（Streamable HTTP + Authorization）
  mcp test                        测试 MCP initialize + tools/list

全局选项: --json 输出原始 JSON（Agent 用）  --url 地址  --token 令牌`;

async function main() {
  const { pos, opts } = parseArgs(process.argv.slice(2));
  const cmd = pos[0];
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') { console.log(HELP); return; }

  if (cmd === 'config') {
    if (pos[1] === 'set') {
      const next = { url: opts.url || cfg.url, token: opts.token || cfg.token };
      mkdirSync(dirname(CONFIG_PATH), { recursive: true });
      writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), { mode: 0o600 });
      console.log(`已保存到 ${CONFIG_PATH}（url=${next.url}，token=${next.token ? '已设置' : '未设置'}）`);
    } else {
      console.log(`url:   ${cfg.url}\ntoken: ${cfg.token ? cfg.token.slice(0, 12) + '…' : '(未设置)'}\n配置文件: ${CONFIG_PATH}${existsSync(CONFIG_PATH) ? '' : '（不存在）'}`);
    }
    return;
  }
  if (cmd === 'health') {
    const d = await api('/health');
    out(d, () => console.log(`服务正常 · 版本 ${d.version} · ${d.time}`));
    return;
  }
  if (cmd === 'summary') {
    const d = await api('/api/v1/agent/summary' + (pos[1] ? `?package_name=${encodeURIComponent(pos[1])}` : ''));
    out(d, () => console.log(d.summary_text));
    return;
  }
  if (cmd === 'apps') {
    const sub = pos[1] || 'list';
    if (sub === 'list') {
      const d = await api('/api/v1/apps');
      out(d, () => {
        if (!d.apps.length) return console.log('（还没有应用，logctl apps add 添加）');
        for (const a of d.apps) {
          console.log(`#${a.id} ${a.name}  ${a.package_name}  [${a.platform}]` +
            ` 今日${a.today_logs}条 24h错误${a.errors_24h} 崩溃${a.fatals_24h}` +
            ` 最后${a.last_log_at ? fmtTime(a.last_log_at) : '从未'}${a.enabled ? '' : ' （已停用）'}`);
        }
      });
    } else if (sub === 'add') {
      if (!opts.name || !opts.package) throw new Error('用法: logctl apps add --name 名字 --package 包名');
      const d = await api('/api/v1/apps', { method: 'POST', body: {
        name: opts.name, package_name: opts.package, platform: opts.platform || 'other',
        description: opts.desc || '', retention_days: opts.retention ? Number(opts.retention) : 30,
        webhook_url: opts.webhook || '',
      }});
      out(d, () => {
        console.log(`应用已创建 #${d.app.id} ${d.app.name}（${d.app.package_name}）`);
        console.log(`应用密钥（只显示一次）: ${d.api_key}`);
      });
    } else if (sub === 'show') {
      const app = await findApp(pos[2]);
      out({ ok: true, app }, () => console.log(JSON.stringify(app, null, 2)));
    } else if (sub === 'edit') {
      const app = await findApp(pos[2]);
      const body = {};
      if (opts.name) body.name = opts.name;
      if (opts.package) body.package_name = opts.package;
      if (opts.platform) body.platform = opts.platform;
      if (opts.desc !== undefined) body.description = opts.desc;
      if (opts.retention) body.retention_days = Number(opts.retention);
      if (opts.webhook !== undefined) body.webhook_url = opts.webhook;
      if (opts.enable) body.enabled = true;
      if (opts.disable) body.enabled = false;
      const d = await api(`/api/v1/apps/${app.id}`, { method: 'PUT', body });
      out(d, () => console.log(`已更新 #${d.app.id} ${d.app.name}（${d.app.package_name}）`));
    } else if (sub === 'rotate-key') {
      const app = await findApp(pos[2]);
      const d = await api(`/api/v1/apps/${app.id}/rotate-key`, { method: 'POST' });
      out(d, () => console.log(`新应用密钥（只显示一次，旧的已失效）: ${d.api_key}`));
    } else if (sub === 'test') {
      const app = await findApp(pos[2]);
      const d = await api(`/api/v1/apps/${app.id}/test-log`, { method: 'POST' });
      out(d, () => console.log(`测试日志已发送（id=${d.id}）`));
    } else if (sub === 'clear-logs' || sub === 'delete') {
      if (!opts.yes) throw new Error(`危险操作，请加 --yes 确认：logctl apps ${sub} ${pos[2] || ''} --yes`);
      const app = await findApp(pos[2]);
      const d = sub === 'delete'
        ? await api(`/api/v1/apps/${app.id}`, { method: 'DELETE' })
        : await api(`/api/v1/apps/${app.id}/logs`, { method: 'DELETE' });
      out(d, () => console.log(sub === 'delete' ? '应用已删除' : `已清空 ${d.deleted} 条日志`));
    } else throw new Error(`未知子命令 apps ${sub}，输入 logctl help`);
    return;
  }
  if (cmd === 'logs' || cmd === 'tail') {
    const p = new URLSearchParams();
    if (pos[1]) p.set('package_name', pos[1]);
    if (opts.level) p.set('level', opts.level);
    if (opts.q) p.set('q', opts.q);
    for (const k of ['tag', 'version', 'fingerprint', 'from', 'to']) if (opts[k]) p.set(k, opts[k]);
    if (opts.session) p.set('session_id', opts.session);
    if (opts.device) p.set('device_id', opts.device);
    if (cmd === 'logs') {
      p.set('limit', String(opts.limit || 50));
      if (opts.cursor) p.set('cursor', opts.cursor);
      const d = await api('/api/v1/logs?' + p);
      out(d, () => {
        if (!d.logs.length) return console.log('（没有符合条件的日志）');
        for (const l of d.logs.slice().reverse()) console.log(logLine(l));
        if (d.next_cursor) console.log(`… 还有更多，下一页: --cursor ${d.next_cursor}`);
      });
    } else {
      p.set('limit', '1');
      const first = await api('/api/v1/logs?' + p);
      let since = first.logs.length ? first.logs[0].id : 0;
      console.log(`实时追踪${pos[1] ? ' ' + pos[1] : '全部应用'}… Ctrl+C 退出`);
      for (;;) {
        await new Promise((r) => setTimeout(r, 3000));
        const pp = new URLSearchParams(p);
        pp.set('limit', '50'); pp.set('since_id', String(since));
        try {
          const d = await api('/api/v1/logs?' + pp);
          if (d.logs.length) {
            since = d.next_since_id;
            for (const l of d.logs) console.log(logLine(l));
          }
        } catch (e) { console.error('追踪出错，重试中:', e.message); }
      }
    }
    return;
  }
  if (cmd === 'issues') {
    const sub = pos[1];
    if (['resolve', 'ignore', 'reopen'].includes(sub)) {
      if (!pos[2]) throw new Error(`用法: logctl issues ${sub} <指纹>`);
      const status = { resolve: 'resolved', ignore: 'ignored', reopen: 'open' }[sub];
      const d = await api(`/api/v1/issues/${pos[2]}/status`, {
        method: 'POST', body: { status, note: opts.note || '' } });
      out(d, () => console.log(`问题 ${pos[2]} 已标记为 ${status}`));
    } else {
      const p = new URLSearchParams({ status: opts.status || 'open', limit: String(opts.limit || 50) });
      if (sub) p.set('package_name', sub);
      const d = await api('/api/v1/issues?' + p);
      out(d, () => {
        if (!d.issues.length) return console.log('没有问题 🎉');
        for (const it of d.issues) {
          console.log(`${it.fingerprint}  ${it.app_name}  ${it.count}次  设备${it.devices}台  ` +
            `最近${fmtTime(it.last_seen)}  ${(it.sample && it.sample.message) || ''}`);
        }
      });
    }
    return;
  }
  if (cmd === 'stats') {
    let d;
    if (pos[1]) {
      const app = await findApp(pos[1]);
      d = await api(`/api/v1/apps/${app.id}/stats`);
    } else d = await api('/api/v1/stats/overview');
    out(d, () => {
      const s = d.stats;
      if (d.app_count !== undefined) console.log(`应用数量: ${d.app_count}`);
      console.log(`总日志 ${s.total_logs} · 今日 ${s.today_logs} · 24h ${s.last_24h}（前24h ${s.prev_24h}）`);
      console.log(`24h错误 ${s.errors_24h} · 崩溃 ${s.fatals_24h} · 错误率 ${s.error_rate_24h}%`);
      console.log(`级别: ${Object.entries(s.levels_24h).map(([l, n]) => `${LEVEL_CN[l]} ${n}`).join(' / ')}`);
      console.log(`7天活跃设备 ${s.devices_7d} · 会话 ${s.sessions_7d}`);
      if (s.top_versions_7d.length) console.log('版本TOP: ' +
        s.top_versions_7d.map((v) => `${v.version}(${v.n}条,错误${v.errors})`).join(' '));
      if (s.top_tags_24h.length) console.log('标签TOP: ' +
        s.top_tags_24h.map((t) => `${t.tag}(${t.n})`).join(' '));
    });
    return;
  }
  if (cmd === 'send') {
    const key = opts.key || (cfg.token.startsWith('lc_app_') ? cfg.token : '');
    if (!key) throw new Error('send 需要应用密钥：--key lc_app_xxx（或把 LOG_CENTER_TOKEN 设为应用密钥）');
    const base = {
      level: opts.level || 'info', tag: opts.tag || 'cli',
      app_version: opts.version || '', session_id: opts.session || '',
      device_model: opts['device-model'] || '', os: opts.os || '',
      stack: opts.stack || '',
    };
    let messages = pos.slice(1);
    if (!messages.length && !process.stdin.isTTY) {
      const stdin = readFileSync(0, 'utf8');
      messages = stdin.split('\n').map((s) => s.trim()).filter(Boolean);
    }
    if (!messages.length) throw new Error('用法: logctl send "消息" --key lc_app_xxx，或 echo 消息 | logctl send --key ...');
    const logs = messages.map((message) => ({ ...base, message }));
    const d = await api('/api/v1/ingest', { method: 'POST', token: key,
      body: logs.length === 1 ? logs[0] : { logs } });
    out(d, () => console.log(`已发送 ${d.accepted} 条`));
    return;
  }
  if (cmd === 'export') {
    const format = opts.format || 'json';
    const p = new URLSearchParams({ format });
    if (pos[1]) p.set('package_name', pos[1]);
    if (opts.level) p.set('level', opts.level);
    if (opts.q) p.set('q', opts.q);
    const headers = {};
    if (cfg.token) headers.authorization = `Bearer ${cfg.token}`;
    const res = await fetch(`${cfg.url}/api/v1/logs/export?${p}`, { headers });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
    const text = await res.text();
    const file = opts.out || `logs-${new Date().toISOString().slice(0, 10)}.${format}`;
    writeFileSync(file, text);
    console.log(`已导出到 ${file}（${text.length} 字节）`);
    return;
  }
  if (cmd === 'tokens') {
    const sub = pos[1] || 'list';
    if (sub === 'list') {
      const d = await api('/api/v1/admin/agent-tokens');
      out(d, () => {
        if (!d.tokens.length) return console.log('（还没有 Agent 令牌）');
        for (const t of d.tokens) console.log(`#${t.id} ${t.name} [${t.scope}] ${t.token_prefix} 最后使用 ${t.last_used_at ? fmtTime(t.last_used_at) : '从未'}`);
      });
    } else if (sub === 'create') {
      const d = await api('/api/v1/admin/agent-tokens', { method: 'POST',
        body: { name: opts.name || 'agent', scope: opts.scope || 'read' } });
      out(d, () => console.log(`Agent 令牌（只显示一次）: ${d.token}`));
    } else if (sub === 'revoke') {
      const d = await api(`/api/v1/admin/agent-tokens/${pos[2]}`, { method: 'DELETE' });
      out(d, () => console.log('已吊销'));
    } else throw new Error(`未知子命令 tokens ${sub}`);
    return;
  }
  if (cmd === 'mcp') {
    const sub = pos[1] || 'config';
    if (sub === 'config') {
      const conf = { mcpServers: { 'log-center': {
        type: 'streamable-http', url: cfg.url + '/mcp',
        headers: { Authorization: 'Bearer ' + (cfg.token || 'lc_agent_你的令牌') } } } };
      console.log(JSON.stringify(conf, null, 2));
    } else if (sub === 'test') {
      const call = async (method, params, id) => {
        const res = await fetch(cfg.url + '/mcp', { method: 'POST',
          headers: { 'content-type': 'application/json',
            accept: 'application/json, text/event-stream',
            ...(cfg.token ? { authorization: 'Bearer ' + cfg.token } : {}) },
          body: JSON.stringify({ jsonrpc: '2.0', id, method, params }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
        return data.result;
      };
      const init = await call('initialize', { protocolVersion: '2025-06-18',
        capabilities: {}, clientInfo: { name: 'logctl', version: '1.0.0' } }, 1);
      const tools = await call('tools/list', {}, 2);
      out({ init, tools: tools.tools.map((t) => t.name) }, () => {
        console.log(`MCP 正常 · 协议 ${init.protocolVersion} · 服务 ${init.serverInfo.name} ${init.serverInfo.version}`);
        console.log('工具: ' + tools.tools.map((t) => t.name).join(', '));
      });
    } else throw new Error(`未知子命令 mcp ${sub}`);
    return;
  }
  if (cmd === 'cleanup') {
    const d = await api('/api/v1/admin/cleanup', { method: 'POST' });
    out(d, () => console.log(`清理完成，删除 ${d.deleted} 条过期日志`));
    return;
  }
  throw new Error(`未知命令 ${cmd}，输入 logctl help`);
}
main().catch((e) => { console.error('错误:', e.message); process.exit(1); });
