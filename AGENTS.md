# AGENTS.md — 日志中心 Log Center

给后续维护者（人或 AI Agent）的项目说明。用户向说明见 README.md，接入细节见 docs/接入文档.md。

## 是什么

软件/游戏日志收集服务：Cloudflare Worker + D1。Web 界面、REST API、CLI（logctl）、
MCP（Streamable HTTP）、24 种语言/引擎单文件 SDK。无构建步骤，原生 JS。

## 目录结构

```
src/index.js      Worker 入口：REST API + 鉴权 + MCP + 定时清理 + /sdk 列表/源码页
src/ui.js         Web 界面：单文件 SPA（HTML/CSS/JS 全在一个模板字符串里）
src/docs.js       /llms.txt、/docs、/openapi.json 的内容源
src/sdk.js        SDK 打包产物（生成文件，勿手改）
sdk/              24 种语言/引擎 SDK 源码（改这里，再跑生成脚本）
cli/logctl.mjs    CLI 终端（Node 18+ 零依赖）
scripts/gen-sdk.mjs  sdk/ → src/sdk.js
schema.sql        D1 表结构参考（Worker 首次请求自动建表）
docs/接入文档.md   由 src/docs.js 生成，勿手改（见下）
wrangler.toml     本地真实部署配置（gitignore，不进仓库）
wrangler.example.toml  仓库里的配置模板
.secrets/         管理员令牌等（gitignore，绝不提交/打印）
```

## 构建与部署

```bash
node --check src/index.js src/ui.js src/docs.js cli/logctl.mjs   # 语法检查
node scripts/gen-sdk.mjs        # 改过 sdk/ 后必须跑
npx wrangler deploy             # 部署（用本地 wrangler.toml）
```

- 改 `src/docs.js` 后同步生成 `docs/接入文档.md`：
  用 node import DOCS_MD，把 `__ORIGIN__` 替换为实际域名后写入。
- 部署后至少验：`/health`、无令牌访问 API 返回 401、`logctl summary`、`logctl mcp test`、Web 首页。
- 改完部署后 commit + push 到公开仓库；push 前扫一遍密钥（lc_app_/lc_agent_ 真实值、邮箱、database_id）。

## 前端设计约定（2026-12-21 完全重构）

- 应用外壳：桌面左侧深色边栏导航（logo/导航/主题/退出）+ 顶栏页标题；移动端（≤820px）
  顶栏 + 底部标签栏。登录页左右分屏（深色品牌区 + 表单），移动端堆叠。
- 定调：Impeccable（paper & ink, gold as jewelry）——中性纸面 + 墨色文字，金色（#e8a317）
  只作点缀；主按钮金底深色字，侧栏选中态金色高亮。深浅两套主题，CSS 变量在 ui.js 顶部。
- 动效：Emil Kowalski 规范——ease-out 自定义曲线 `cubic-bezier(.23,1,.32,1)`，
  时长 120–320ms，只动画 transform/opacity；按钮 `:active` scale(.97)；
  弹窗 scale(.965)+淡入；尊重 prefers-reduced-motion。工具型页面不堆光效。
- CDN（jsDelivr）：Inter 字体、Chart.js（总览图表）、Lucide 图标；加载失败要有兜底
  （CSS 条形图、无图标不崩）。
- 改版前备份：git 分支 `backup/pre-ui-refactor-20261221` 是重构前版本。
- 验收：用浏览器打开页面截图看排版、点关键交互、查移动端宽度，不只看代码。

## 注意事项 / 踩过的坑

- **ui.js 是模板字符串**：内嵌 JS 不能出现裸反引号；给浏览器 JS 用的 `\'`、`\n`
  在 ui.js 里要写成 `\\'`、`\\n`。改完抽内嵌 `<script>` 做语法检查：
  `new Function(html.split('<script>')[1].split('</script>')[0])`。
- **密码哈希别用 PBKDF2 高迭代**：60k 迭代超 Workers 免费版 CPU 上限，首次设密码会失败。
  现为盐 + HMAC(ADMIN_TOKEN 作 pepper) 100 轮。改 auth 前先想 CPU 预算。
- **SDK 必须带 User-Agent**（`LogCenter-SDK/1.0`）：Cloudflare 会拦 Python-urllib 等默认 UA（error 1010）。
- `/sdk/<文件>` 默认内嵌显示源码（网页直接读），`?download=1` 才下载；
  `/sdk` 带浏览器 Accept 时是列表页，否则返回 JSON。
- 平台枚举在三处保持一致：`src/index.js` 的 PLATFORMS、`src/ui.js` 的 PLATS（带中文名）、
  `src/docs.js` 的说明与 OpenAPI enum。当前 25 种。
- 鉴权四层：Web 密码、管理员令牌（Worker secret ADMIN_TOKEN）、Agent 令牌（read/write）、
  应用密钥（仅自己应用）。无令牌 API/MCP 一律 401，不要为了方便关鉴权。
- 删除应用、清空日志、轮换密钥是破坏性操作，执行前先向用户确认。
