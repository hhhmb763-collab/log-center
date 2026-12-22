// Agent-facing docs served by the Worker: /llms.txt, /docs, /openapi.json.

export const LLMS_TXT = `# Log Center（日志中心）— AI Agent 操作指南

Base URL: __ORIGIN__
用途：收集软件/游戏日志。每个软件是一个「应用」（软件名 + 包名），有独立上传密钥。
Web 界面：__ORIGIN__/ （管理员密码登录，首次打开设置密码）
完整文档：__ORIGIN__/docs   OpenAPI：__ORIGIN__/openapi.json   健康检查：__ORIGIN__/health
各语言 SDK（单文件下载）：__ORIGIN__/sdk （Kotlin/Java/JS/TS/Python/C#/Go/Rust/PHP/Ruby/Swift/Dart/C++/Lua/Godot/Shell/PowerShell/Unreal/Cocos/Defold/RPGMaker/Ren'Py/GameMaker/Roblox）

## 鉴权（任选其一，放在请求头）
- 管理员令牌 / Agent 令牌：Authorization: Bearer <token>（Agent 令牌在 Web 界面「设置」里创建，read 只读 / write 可写）
- 应用密钥（只能上传和查自己应用的日志）：Authorization: Bearer lc_app_... 或 X-API-Key: lc_app_...
- CLI 终端：logctl 命令（见文档 CLI 一节），环境变量 LOG_CENTER_URL / LOG_CENTER_TOKEN
- MCP：POST __ORIGIN__/mcp（Streamable HTTP，无状态），Authorization: Bearer <令牌>，工具 log_summary/list_apps/query_logs/list_issues 等

## 最常用操作
1. 一句话健康摘要（Agent 首选）：GET /api/v1/agent/summary[?package_name=com.example.app]
   返回 stats + top_open_issues + recent_fatals + summary_text（可直接转述给用户）。
2. 应用列表：GET /api/v1/apps
3. 新建应用：POST /api/v1/apps  {"name":"我的游戏","package_name":"com.example.game","platform":"android"}
   返回 api_key（只显示一次，交给软件端保存，不要写进公开仓库）。
4. 查日志：GET /api/v1/logs?package_name=com.example.game&level=error,fatal&q=关键词&limit=50
   分页用返回的 next_cursor；实时追踪用 since_id（返回 next_since_id）。
5. 问题分组（相同错误自动合并）：GET /api/v1/issues?status=open[&package_name=...]
   处理：POST /api/v1/issues/{fingerprint}/status {"status":"resolved"|"ignored"|"open","note":"..."}
6. 上传日志（软件端）：POST /api/v1/ingest，头带应用密钥，
   单条 {"level":"error","tag":"net","message":"...","stack":"...","app_version":"1.2.0","session_id":"...","device_model":"..."}
   批量 {"logs":[ {...}, {...} ]}，单次最多 100 条。
7. 统计：GET /api/v1/stats/overview ；单应用 GET /api/v1/apps/{id}/stats
8. 导出：GET /api/v1/logs/export?format=csv|json&package_name=...

## 约定
- level：verbose/debug/info/warn/error/fatal（crash 等同 fatal，warning 等同 warn）。
- 时间参数 from/to 支持 ISO 时间或毫秒时间戳；返回 created_at 为毫秒时间戳，time 为 ISO。
- 错误返回 {"ok":false,"error":"中文说明","code":"..."}。
- 删除应用/清空日志需要管理员令牌；Agent write 令牌可建应用、改问题状态。
`;

export const DOCS_MD = `# 日志中心接入文档

- 服务地址：__ORIGIN__
- Web 界面：__ORIGIN__/（首次打开设置管理员密码）
- Agent 指南：__ORIGIN__/llms.txt ｜ OpenAPI：__ORIGIN__/openapi.json

## 1. 概念

| 概念 | 说明 |
|---|---|
| 应用 | 一个软件/游戏，有软件名、包名（如 com.example.game）、平台 |
| 应用密钥 | lc_app_ 开头，软件端上传日志用，每个应用独立，可轮换 |
| Agent 令牌 | lc_agent_ 开头，给 AI Agent / CLI 用，read 只读、write 可写，在 Web「设置」创建 |
| 管理员 | Web 密码登录，或管理员令牌；可删除应用、清空日志 |
| 问题组 | error/fatal 按内容指纹自动合并相同错误，可标记已解决/忽略 |

## 2. 软件端上传日志

\`POST /api/v1/ingest\`，请求头 \`Authorization: Bearer <应用密钥>\`（或 \`X-API-Key\`）。
单条直接传对象，批量传 \`{"logs":[...]}\`（最多 100 条，请求体上限 512KB）。

| 字段 | 必填 | 说明 |
|---|---|---|
| level | 否 | verbose/debug/info/warn/error/fatal，默认 info；crash=fatal |
| message | 是 | 日志正文（也可用 msg） |
| tag | 否 | 分类，如 net / ui / crash |
| stack | 否 | 堆栈文本 |
| app_version | 否 | 软件版本（也可用 version） |
| session_id | 否 | 一次启动的会话 ID，便于串联整段日志 |
| device_id / device_model / os | 否 | 设备标识、型号、系统 |
| user_id | 否 | 用户标识（请勿传手机号等隐私原文，建议哈希） |
| extra | 否 | 任意 JSON 附加数据 |
| ts | 否 | 客户端时间，ISO 或毫秒时间戳 |

### curl
\`\`\`bash
curl -X POST __ORIGIN__/api/v1/ingest \\
  -H "Authorization: Bearer lc_app_你的密钥" \\
  -H "Content-Type: application/json" \\
  -d '{"level":"error","tag":"net","message":"请求超时","app_version":"1.2.0","session_id":"s-001"}'
\`\`\`

### Android (Kotlin)
\`\`\`kotlin
object RemoteLog {
    private const val URL = "__ORIGIN__/api/v1/ingest"
    private const val KEY = "lc_app_你的密钥"
    private val client = OkHttpClient()
    fun log(level: String, tag: String, message: String, stack: String? = null) {
        val body = JSONObject().apply {
            put("level", level); put("tag", tag); put("message", message)
            stack?.let { put("stack", it) }
            put("app_version", BuildConfig.VERSION_NAME)
            put("device_model", Build.MODEL)
            put("os", "Android " + Build.VERSION.RELEASE)
        }
        val req = Request.Builder().url(URL)
            .header("Authorization", "Bearer $KEY")
            .post(body.toString().toRequestBody("application/json".toMediaType()))
            .build()
        client.newCall(req).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {}
            override fun onResponse(call: Call, response: Response) { response.close() }
        })
    }
    fun crash(e: Throwable) = log("fatal", "crash", e.message ?: e.toString(), Log.getStackTraceString(e))
}
\`\`\`

### JavaScript / 网页游戏
\`\`\`js
const LOG_URL = '__ORIGIN__/api/v1/ingest';
const LOG_KEY = 'lc_app_你的密钥';
export function remoteLog(level, tag, message, extra) {
  fetch(LOG_URL, {
    method: 'POST', keepalive: true,
    headers: { 'Authorization': 'Bearer ' + LOG_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ level, tag, message, extra,
      app_version: '1.0.0', session_id: sessionStorage.getItem('sid') ||
        (sessionStorage.setItem('sid', Math.random().toString(36).slice(2)), sessionStorage.getItem('sid')) }),
  }).catch(() => {});
}
window.addEventListener('error', (e) =>
  remoteLog('fatal', 'crash', e.message, { stack: e.error && e.error.stack }));
\`\`\`

### Python
\`\`\`python
import requests, traceback
def remote_log(level, tag, message, stack=None):
    try:
        requests.post('__ORIGIN__/api/v1/ingest', timeout=5,
            headers={'Authorization': 'Bearer lc_app_你的密钥'},
            json={'level': level, 'tag': tag, 'message': message, 'stack': stack,
                  'app_version': '1.0.0'})
    except Exception:
        pass
# 崩溃时: remote_log('fatal', 'crash', str(e), traceback.format_exc())
\`\`\`

### Unity (C#)
\`\`\`csharp
// 用 UnityWebRequest POST 到 __ORIGIN__/api/v1/ingest
// 头: Authorization: Bearer lc_app_你的密钥, Content-Type: application/json
// Application.logMessageReceived 里把 LogType.Error/Exception 转发为 error/fatal。
\`\`\`

### 更多语言 SDK（单文件下载，改密钥即可用）

全部 SDK 列表：\`GET __ORIGIN__/sdk\`，下载：\`__ORIGIN__/sdk/<文件名>\`。
每个 SDK 都是单文件、统一 API：init(密钥, 版本) + debug/info/warn/error/fatal(tag, 消息)，
自动带会话 ID，多数字带崩溃自动上报。

| 语言 | 文件 | 下载 |
|---|---|---|
| Kotlin / Android | LogCenter.kt | __ORIGIN__/sdk/LogCenter.kt |
| Java | LogCenter.java | __ORIGIN__/sdk/LogCenter.java |
| JavaScript / Node / 网页游戏 | logcenter.js | __ORIGIN__/sdk/logcenter.js |
| TypeScript | logcenter.ts | __ORIGIN__/sdk/logcenter.ts |
| Python | logcenter.py | __ORIGIN__/sdk/logcenter.py |
| C# / .NET / Unity | LogCenter.cs | __ORIGIN__/sdk/LogCenter.cs |
| Go | logcenter.go | __ORIGIN__/sdk/logcenter.go |
| Rust | logcenter.rs | __ORIGIN__/sdk/logcenter.rs |
| PHP | LogCenter.php | __ORIGIN__/sdk/LogCenter.php |
| Ruby | logcenter.rb | __ORIGIN__/sdk/logcenter.rb |
| Swift / iOS | LogCenter.swift | __ORIGIN__/sdk/LogCenter.swift |
| Dart / Flutter | log_center.dart | __ORIGIN__/sdk/log_center.dart |
| C++ | logcenter.hpp | __ORIGIN__/sdk/logcenter.hpp |
| Lua | logcenter.lua | __ORIGIN__/sdk/logcenter.lua |
| GDScript / Godot | LogCenter.gd | __ORIGIN__/sdk/LogCenter.gd |
| Shell / Bash | logcenter.sh | __ORIGIN__/sdk/logcenter.sh |
| PowerShell | logcenter.ps1 | __ORIGIN__/sdk/logcenter.ps1 |
| Unreal Engine C++ | LogCenterUnreal.h | __ORIGIN__/sdk/LogCenterUnreal.h |
| Cocos Creator | logcenter_cocos.ts | __ORIGIN__/sdk/logcenter_cocos.ts |
| Defold | logcenter_defold.lua | __ORIGIN__/sdk/logcenter_defold.lua |
| RPG Maker MZ/MV | LogCenterRPGMaker.js | __ORIGIN__/sdk/LogCenterRPGMaker.js |
| Ren'Py | logcenter_renpy.rpy | __ORIGIN__/sdk/logcenter_renpy.rpy |
| GameMaker | logcenter_gamemaker.gml | __ORIGIN__/sdk/logcenter_gamemaker.gml |
| Roblox Luau | logcenter_roblox.lua | __ORIGIN__/sdk/logcenter_roblox.lua |

用法示例（其余语言同理，文件头注释里都有）：
\`\`\`go
// Go
logcenter.Init("lc_app_你的密钥", "1.0.0")
logcenter.Info("app", "启动完成")
logcenter.Error("net", "请求超时", err)
\`\`\`
\`\`\`csharp
// C# / Unity
LogCenter.Init("lc_app_你的密钥", "1.0.0");
LogCenter.Info("app", "启动完成");
Application.logMessageReceived += LogCenter.OnUnityLog; // Unity 崩溃自动转发
\`\`\`
\`\`\`swift
// Swift / iOS
LogCenter.init(key: "lc_app_你的密钥", version: "1.0.0")
LogCenter.info("app", "启动完成")
\`\`\`
\`\`\`bash
# Shell（模块脚本/服务器脚本，POSIX sh 通用，curl 或 wget 即可）
. ./logcenter.sh
lc_init "lc_app_你的密钥" "1.0.0"
lc_info app "启动完成"
lc_error net "请求超时"
# 也可以直接执行：LOG_CENTER_KEY=lc_app_你的密钥 ./logcenter.sh info app "启动完成"
\`\`\`
游戏引擎：Unity 用 C# SDK（LogCenter.cs，含 OnUnityLog 转发）；Godot 用 LogCenter.gd 设为 Autoload；
Unreal 用 LogCenterUnreal.h（Build.cs 加 HTTP/Json 模块）；Cocos Creator 用 logcenter_cocos.ts；
其余 Defold / RPG Maker / Ren'Py / GameMaker / Roblox 各有单文件，文件头注释里有用法。
Roblox 需在游戏设置开启允许 HTTP 请求，且只能服务端上报。
微信小程序：用 wx.request POST 到 __ORIGIN__/api/v1/ingest，
头带 Authorization: Bearer 密钥，body 同上 JSON 即可（需在小程序后台把 log.700370.xyz 加为 request 合法域名）。

## 3. 查询与管理 API

鉴权头：\`Authorization: Bearer <管理员/Agent/应用密钥>\`。应用密钥只能查自己的日志。

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/v1/agent/summary?package_name= | Agent 一句话摘要+统计+问题（首选） |
| GET | /api/v1/apps | 应用列表（含今日/24h 错误数） |
| POST | /api/v1/apps | 新建应用 {name, package_name, platform, description, retention_days, webhook_url, webhook_levels}，返回 api_key |
| GET/PUT/DELETE | /api/v1/apps/{id} | 查看/修改/删除应用（删除需管理员） |
| POST | /api/v1/apps/{id}/rotate-key | 轮换应用密钥（旧的立即失效） |
| POST | /api/v1/apps/{id}/test-log | 发一条测试日志 |
| DELETE | /api/v1/apps/{id}/logs?before= | 清空/按时间删日志（需管理员） |
| GET | /api/v1/logs | 查日志：app_id/package_name、level（逗号多选）、q 关键词、tag、version、session_id、device_id、user_id、fingerprint、from、to、limit、cursor 分页、since_id 实时追踪 |
| GET/DELETE | /api/v1/logs/{id} | 单条详情/删除 |
| GET | /api/v1/logs/export?format=csv\\|json | 导出（最多 5000 条，筛选参数同查日志） |
| GET | /api/v1/stats/overview | 全局统计：24h 量、错误率、小时分布、版本/标签 TOP |
| GET | /api/v1/apps/{id}/stats | 单应用统计 |
| GET | /api/v1/issues?status=open\\|resolved\\|ignored\\|all | 问题分组列表 |
| POST | /api/v1/issues/{fingerprint}/status | {status, note} 标记问题 |
| POST | /api/v1/admin/agent-tokens | 创建 Agent 令牌 {name, scope: read\\|write}（需管理员） |
| GET/DELETE | /api/v1/admin/agent-tokens[/{id}] | 列出/吊销 Agent 令牌 |
| POST | /api/v1/admin/cleanup | 立即按保留天数清理过期日志 |

平台 platform 取值：android / ios / harmonyos / windows / macos / linux / web / wechat_mp / alipay_mp / android_tv / wearos / game / unity / unreal / godot / steam / xbox / playstation / nintendo / vr / server / embedded / extension / cli / other。
日志保留：每个应用可设 retention_days（默认 30 天），每天凌晨自动清理。
Webhook：应用可填 webhook_url，出现 webhook_levels（默认 fatal）时 POST 通知，同一问题 10 分钟内只通知一次。
限流：每个应用每分钟最多 1200 条。

## 4. CLI 终端（logctl）

单文件 Node 脚本，无需安装依赖（Node 18+）。配置二选一：
- 环境变量：LOG_CENTER_URL=__ORIGIN__ LOG_CENTER_TOKEN=<管理员或Agent令牌>
- 或 \`logctl config set --url __ORIGIN__ --token <令牌>\`（存 ~/.config/log-center/config.json）

\`\`\`bash
logctl health                      # 健康检查
logctl summary [包名]              # 一句话摘要（Agent 首选）
logctl apps                        # 应用列表
logctl apps add --name 我的游戏 --package com.example.game --platform android
logctl apps rotate-key <id>        # 轮换密钥
logctl logs com.example.game --level error,fatal -n 50
logctl logs com.example.game -q 超时 --json
logctl tail com.example.game       # 实时追踪（Ctrl+C 退出）
logctl issues [包名]               # 未处理问题组
logctl issues resolve <指纹> --note 已修复
logctl stats [包名]
logctl send com.example.game --level info --tag cli "手动发一条"   # 需应用密钥时用 --key
echo "一行日志" | logctl send --key lc_app_xxx --level warn --tag pipe
logctl export com.example.game --format csv -o logs.csv
logctl tokens list / tokens create --name 奶龙 --scope write
\`\`\`
所有查询命令支持 --json 输出原始 JSON，方便 AI Agent 解析。

## 5. MCP（Streamable HTTP）

端点：\`POST __ORIGIN__/mcp\`，无状态 Streamable HTTP（JSON-RPC 2.0），
**必须带鉴权头** \`Authorization: Bearer <管理员令牌 / Agent 令牌 / 应用密钥>\`，无令牌返回 401。
权限与 REST 一致：read 令牌只能查，write 令牌可建应用/改问题，删除/清空需管理员且传 confirm=true，
应用密钥只能操作自己应用。

客户端配置示例（支持远程 MCP 的客户端，如 Cherry Studio / Cursor / Claude Code 等）：
\`\`\`json
{
  "mcpServers": {
    "log-center": {
      "type": "streamable-http",
      "url": "__ORIGIN__/mcp",
      "headers": { "Authorization": "Bearer lc_agent_你的令牌" }
    }
  }
}
\`\`\`

工具：log_summary（首选）、list_apps、create_app、update_app、rotate_app_key、
query_logs、get_log、list_issues、set_issue_status、app_stats、ingest_log、
clear_app_logs、delete_app。资源：logcenter://summary、logcenter://apps、logcenter://docs。
提示词：analyze_errors。

手动测试：
\`\`\`bash
curl -X POST __ORIGIN__/mcp \\
  -H "Authorization: Bearer lc_agent_你的令牌" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"log_summary","arguments":{}}}'
\`\`\`

## 6. 给 AI Agent 的约定

- 先调 /api/v1/agent/summary 或 \`logctl summary\` 了解全局，再按需查 logs/issues。
- 转述 summary_text 即可，不要把密钥/token 发到聊天或写进公开仓库。
- 标记问题已解决前先确认修复已发布；不确定就只汇报不改状态。
- 删除应用、清空日志属于破坏性操作，先向用户确认。
`;

export function openApiSpec(origin) {
  const bearer = [{ bearerAuth: [] }];
  const ok = (desc) => ({ description: desc, content: { 'application/json': { schema: { type: 'object' } } } });
  return {
    openapi: '3.0.3',
    info: { title: 'Log Center API', version: '1.0.0',
      description: '软件/游戏日志收集：应用（软件名+包名）管理、日志上传/查询、问题分组、统计、Agent 摘要。' },
    servers: [{ url: origin }],
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer',
      description: '管理员令牌 / Agent 令牌(lc_agent_) / 应用密钥(lc_app_，仅上传与查自己)' } } },
    paths: {
      '/health': { get: { summary: '健康检查', responses: { 200: ok('ok') } } },
      '/api/v1/ingest': { post: { summary: '上传日志（单条或 {logs:[...]} 批量≤100）', security: bearer,
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object',
          properties: {
            level: { type: 'string', enum: ['verbose', 'debug', 'info', 'warn', 'error', 'fatal'] },
            tag: { type: 'string' }, message: { type: 'string' }, stack: { type: 'string' },
            app_version: { type: 'string' }, session_id: { type: 'string' },
            device_id: { type: 'string' }, device_model: { type: 'string' }, os: { type: 'string' },
            user_id: { type: 'string' }, extra: { type: 'object' },
            logs: { type: 'array', items: { type: 'object' } } },
          required: ['message'] } } } },
        responses: { 201: ok('{ok,accepted,ids}') } } },
      '/api/v1/agent/summary': { get: { summary: 'Agent 摘要：统计+问题+崩溃+summary_text', security: bearer,
        parameters: [{ name: 'package_name', in: 'query', schema: { type: 'string' } },
          { name: 'app_id', in: 'query', schema: { type: 'integer' } }],
        responses: { 200: ok('summary') } } },
      '/api/v1/apps': {
        get: { summary: '应用列表', security: bearer, responses: { 200: ok('{apps}') } },
        post: { summary: '新建应用，返回 api_key（只显示一次）', security: bearer,
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object',
            properties: { name: { type: 'string' }, package_name: { type: 'string' },
              platform: { type: 'string', enum: ['android', 'ios', 'harmonyos', 'windows', 'macos', 'linux', 'web', 'wechat_mp', 'alipay_mp', 'android_tv', 'wearos', 'game', 'unity', 'unreal', 'godot', 'steam', 'xbox', 'playstation', 'nintendo', 'vr', 'server', 'embedded', 'extension', 'cli', 'other'] },
              description: { type: 'string' }, retention_days: { type: 'integer' },
              webhook_url: { type: 'string' }, webhook_levels: { type: 'string' } },
            required: ['name', 'package_name'] } } } },
          responses: { 201: ok('{app,api_key}') } } },
      '/api/v1/apps/{id}': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        get: { summary: '应用详情', security: bearer, responses: { 200: ok('{app}') } },
        put: { summary: '修改应用', security: bearer, responses: { 200: ok('{app}') } },
        delete: { summary: '删除应用及日志（管理员）', security: bearer, responses: { 200: ok('deleted') } } },
      '/api/v1/apps/{id}/rotate-key': { post: { summary: '轮换应用密钥', security: bearer,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: ok('{api_key}') } } },
      '/api/v1/apps/{id}/stats': { get: { summary: '单应用统计', security: bearer,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: ok('{stats}') } } },
      '/api/v1/logs': { get: { summary: '查日志（筛选/分页 cursor/实时 since_id）', security: bearer,
        parameters: ['package_name', 'level', 'q', 'tag', 'version', 'session_id', 'device_id',
          'fingerprint', 'from', 'to', 'limit', 'cursor', 'since_id']
          .map((name) => ({ name, in: 'query', schema: { type: 'string' } })),
        responses: { 200: ok('{logs,next_cursor}') } } },
      '/api/v1/logs/export': { get: { summary: '导出日志 csv/json', security: bearer,
        parameters: [{ name: 'format', in: 'query', schema: { type: 'string', enum: ['csv', 'json'] } },
          { name: 'package_name', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: 'file' } } } },
      '/api/v1/stats/overview': { get: { summary: '全局统计', security: bearer, responses: { 200: ok('{stats}') } } },
      '/api/v1/issues': { get: { summary: '问题分组列表', security: bearer,
        parameters: [{ name: 'status', in: 'query', schema: { type: 'string', enum: ['open', 'resolved', 'ignored', 'all'] } },
          { name: 'package_name', in: 'query', schema: { type: 'string' } }],
        responses: { 200: ok('{issues}') } } },
      '/api/v1/issues/{fingerprint}/status': { post: { summary: '标记问题状态', security: bearer,
        parameters: [{ name: 'fingerprint', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object',
          properties: { status: { type: 'string', enum: ['open', 'resolved', 'ignored'] },
            note: { type: 'string' } }, required: ['status'] } } } },
        responses: { 200: ok('ok') } } },
    },
  };
}
