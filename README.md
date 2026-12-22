# 日志中心 Log Center

给软件 / 游戏用的日志收集服务，跑在 **Cloudflare Worker + D1** 上（免费额度够用）。
软件端拿密钥往这里发日志，网页、CLI、AI Agent 都能查。


## 功能

- **应用管理**：每个软件/游戏一个应用（软件名 + 包名 + 平台），独立上传密钥（可轮换、停用），日志保留天数，崩溃 Webhook 通知
- **日志上传**：单条/批量（≤100 条/次），级别 verbose/debug/info/warn/error/fatal，标签、堆栈、版本、会话、设备、用户、附加 JSON
- **Web 界面**：总览统计与图表、应用卡片、日志筛选/搜索/实时追踪/导出、问题分组、网页终端、文档、设置；深浅主题，移动端适配
- **问题分组**：相同错误/崩溃按指纹自动合并，可标记已解决/忽略
- **多语言 SDK**：24 种语言/引擎单文件（Kotlin、Java、JS、TS、Python、C#/Unity、Go、Rust、PHP、Ruby、Swift、Dart/Flutter、C++、Lua、Godot、Shell、PowerShell、Unreal、Cocos Creator、Defold、RPG Maker、Ren'Py、GameMaker、Roblox），
  `GET /sdk` 列表页，点开文件即可在网页直接阅读源码（加 `?download=1` 下载）
- **CLI 终端**：`cli/logctl.mjs`，Node 18+ 零依赖，查日志、实时 tail、管应用、导出、管令牌
- **AI Agent**：`GET /api/v1/agent/summary` 一句话摘要、`/llms.txt` 指南、OpenAPI `/openapi.json`、
  **MCP**（Streamable HTTP，`POST /mcp`，13 个工具，Authorization 鉴权）
- **鉴权四层**：Web 管理员密码、管理员令牌、Agent 令牌（read/write）、应用密钥（只能传/查自己应用）；登录失败限流
- **定时清理**：每天按各应用保留天数删除过期日志

## 部署

需要一个 Cloudflare 账号和 Node 18+。

```bash
# 1. 建 D1 数据库
npx wrangler d1 create log-center

# 2. 准备配置：把上一步输出的 database_id 填进去
cp wrangler.example.toml wrangler.toml
#    编辑 wrangler.toml：填 database_id；想绑自己域名就取消 routes 的注释改成你的域名

# 3. 设置管理员令牌（自己生成一串随机值，妥善保存，这是最高权限）
npx wrangler secret put ADMIN_TOKEN

# 4. 部署
npx wrangler deploy
```

部署后立刻打开你的 Worker 地址设置管理员密码（首次设置，先到先得，设完别人就设不了了）。
更稳妥的做法是部署前先预置一次性设置码，设置密码时必须带码：

```bash
# 生成设置码并把它的 sha256 写入 D1（7 天有效）
CODE=$(openssl rand -hex 16); echo "设置链接: https://你的域名/?setup=$CODE"
HASH=$(printf %s "$CODE" | sha256sum | cut -d' ' -f1)
EXP=$(( $(date +%s) * 1000 + 7 * 24 * 3600 * 1000 ))
npx wrangler d1 execute log-center --remote \
  --command "INSERT OR REPLACE INTO settings (key,value) VALUES ('setup_code','$HASH:$EXP')"
```

> 注意：`settings` 表由 Worker 首次请求时自动创建，先访问一次 `/health` 再执行上面的命令。

## 接入

1. 在 Web 界面「应用」页添加应用（软件名 + 包名），拿到应用密钥 `lc_app_...`（只显示一次）。
2. 软件端选对应语言的 SDK（`/sdk` 页直接看源码），把密钥和域名换成你的，三行接入：

```bash
# Shell 示例（模块脚本/服务器脚本）
. ./logcenter.sh
lc_init "lc_app_你的密钥" "1.0.0"
lc_info app "启动完成"
lc_error net "请求超时"
```

```kotlin
// Kotlin / Android 示例
LogCenter.init("lc_app_你的密钥", BuildConfig.VERSION_NAME)
LogCenter.installCrashHandler()
LogCenter.info("app", "启动完成")
```

也可以不用 SDK 直接 POST：

```bash
curl -X POST https://你的域名/api/v1/ingest \
  -H "Authorization: Bearer lc_app_你的密钥" \
  -H "Content-Type: application/json" \
  -d '{"level":"error","tag":"net","message":"请求超时","app_version":"1.0.0"}'
```

完整字段、批量上传、查询 API、MCP 配置见 [docs/接入文档.md](docs/接入文档.md) 或部署后的 `/docs` 页面。

> SDK 和文档里的默认域名是作者的示例部署，自部署请全局替换成你自己的域名。
> SDK 请求必须带 `User-Agent`（已内置），Cloudflare 会拦截部分语言的默认 UA。

## CLI

```bash
export LOG_CENTER_URL=https://你的域名
export LOG_CENTER_TOKEN=你的管理员或Agent令牌
node cli/logctl.mjs summary          # 一句话摘要
node cli/logctl.mjs apps             # 应用列表
node cli/logctl.mjs logs com.example.demo --level error,fatal -n 50
node cli/logctl.mjs tail com.example.demo   # 实时追踪
node cli/logctl.mjs help             # 全部命令
```

## MCP（AI Agent）

支持远程 MCP 的客户端（Cherry Studio / Cursor / Claude Code 等）这样配，
令牌在 Web 界面「设置」里创建 Agent 令牌（read 只读 / write 可写）：

```json
{ "mcpServers": { "log-center": {
  "type": "streamable-http",
  "url": "https://你的域名/mcp",
  "headers": { "Authorization": "Bearer lc_agent_你的令牌" } } } }
```

工具：log_summary（首选）、list_apps、create_app、update_app、rotate_app_key、query_logs、
get_log、list_issues、set_issue_status、app_stats、ingest_log、clear_app_logs、delete_app。

## 项目结构

```
src/index.js      Worker：REST API + 鉴权 + MCP + 定时清理
src/ui.js         Web 界面（单文件 SPA，无构建步骤，CDN 图表/图标）
src/docs.js       /llms.txt、/docs、/openapi.json 内容
src/sdk.js        SDK 文件打包（由 scripts/gen-sdk.mjs 从 sdk/ 生成）
sdk/              24 种语言/引擎单文件 SDK 源码
cli/logctl.mjs    CLI 终端
scripts/gen-sdk.mjs  改完 sdk/ 后跑它重新生成 src/sdk.js
schema.sql        D1 表结构（Worker 也会自动建表）
docs/接入文档.md   接入文档
wrangler.example.toml  部署配置模板（复制为 wrangler.toml 修改）
```

改 SDK 后重新部署：`node scripts/gen-sdk.mjs && npx wrangler deploy`

## 安全说明

- 管理员令牌只存在 Cloudflare secret 里，不要写进代码或仓库；`wrangler.toml`、`.secrets/` 已在 `.gitignore` 中。
- 应用密钥只能上传和查询自己应用的日志；Agent 令牌分 read/write，删除类操作只有管理员能做。
- 无令牌访问 API/MCP 一律 401；公开的只有界面外壳、`/health`、`/docs`、`/llms.txt`、`/openapi.json`、`/sdk`。
