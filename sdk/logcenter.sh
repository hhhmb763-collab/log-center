#!/bin/sh
# logcenter.sh — 日志中心 Shell 接入（POSIX sh / bash / zsh / Android mksh 通用）
# 依赖：curl（优先）或 wget。适合 KernelSU/Magisk 模块脚本、服务器脚本、CI。
#
# 用法一（在脚本里引用）：
#   . ./logcenter.sh
#   lc_init "lc_app_你的密钥" "1.0.0"
#   lc_info  app "启动完成"
#   lc_warn  net "网络较慢"
#   lc_error net "请求超时"
#   lc_fatal crash "脚本崩溃" "$(cat error.log)"
#
# 用法二（环境变量 + 直接执行）：
#   LOG_CENTER_KEY=lc_app_你的密钥 ./logcenter.sh info app "启动完成"
#
# 可选环境变量：LOG_CENTER_URL（默认 https://log.700370.xyz）
#               LOG_CENTER_VERSION、LC_SYNC=1（同步发送，默认后台异步不阻塞脚本）

LC_URL="${LOG_CENTER_URL:-https://log.700370.xyz}/api/v1/ingest"
LC_KEY="${LOG_CENTER_KEY:-$LC_KEY}"
LC_VERSION="${LOG_CENTER_VERSION:-$LC_VERSION}"
LC_SESSION="$(date +%s 2>/dev/null)$$"

lc_init() {
  LC_KEY="$1"
  [ -n "$2" ] && LC_VERSION="$2"
}

# JSON 字符串转义（纯 shell，无 jq 依赖）
_lc_esc() {
  printf '%s' "$1" | awk 'BEGIN{ORS=""} {
    gsub(/\\/,"\\\\"); gsub(/"/,"\\\""); gsub(/\t/,"\\t"); gsub(/\r/,"\\r");
    if (NR>1) printf "\\n"; printf "%s", $0
  }'
}

_lc_device() {
  if command -v getprop >/dev/null 2>&1; then
    getprop ro.product.model 2>/dev/null
  else
    uname -m 2>/dev/null
  fi
}

_lc_send() {
  _lc_body="$1"
  if command -v curl >/dev/null 2>&1; then
    curl -s -m 5 -o /dev/null -X POST "$LC_URL" \
      -H "Authorization: Bearer $LC_KEY" \
      -H "Content-Type: application/json" \
      -H "User-Agent: LogCenter-SDK/1.0 (Shell)" \
      -d "$_lc_body" 2>/dev/null
  elif command -v wget >/dev/null 2>&1; then
    wget -q -T 5 -O /dev/null \
      --header="Authorization: Bearer $LC_KEY" \
      --header="Content-Type: application/json" \
      --header="User-Agent: LogCenter-SDK/1.0 (Shell)" \
      --post-data="$_lc_body" "$LC_URL" 2>/dev/null
  fi
}

# lc_log <level> <tag> <message> [stack]
lc_log() {
  [ -z "$LC_KEY" ] && return 0
  _lc_level="$1"; _lc_tag="$2"; _lc_msg="$3"; _lc_stack="$4"
  _lc_json="{\"level\":\"$(_lc_esc "$_lc_level")\",\"tag\":\"$(_lc_esc "$_lc_tag")\",\"message\":\"$(_lc_esc "$_lc_msg")\""
  [ -n "$_lc_stack" ] && _lc_json="$_lc_json,\"stack\":\"$(_lc_esc "$_lc_stack")\""
  _lc_json="$_lc_json,\"app_version\":\"$(_lc_esc "$LC_VERSION")\",\"session_id\":\"$LC_SESSION\",\"device_model\":\"$(_lc_esc "$(_lc_device)")\",\"os\":\"$(_lc_esc "$(uname -s 2>/dev/null)")\"}"
  if [ "$LC_SYNC" = "1" ]; then
    _lc_send "$_lc_json"
  else
    ( _lc_send "$_lc_json" >/dev/null 2>&1 & )
  fi
  return 0
}

lc_debug() { lc_log debug "$1" "$2" "$3"; }
lc_info()  { lc_log info  "$1" "$2" "$3"; }
lc_warn()  { lc_log warn  "$1" "$2" "$3"; }
lc_error() { lc_log error "$1" "$2" "$3"; }
lc_fatal() { lc_log fatal "$1" "$2" "$3"; }

# bash/zsh：命令失败自动上报 error（在脚本开头调用一次）
# 注意：会覆盖已有 ERR trap；set -e 脚本慎用。
lc_install_trap() {
  trap 'lc_error trap "命令失败: $BASH_COMMAND (退出码 $?)"' ERR 2>/dev/null || true
}

# 直接执行模式：./logcenter.sh <level> <tag> <message> [stack]
case "$0" in
  *logcenter.sh)
    if [ $# -ge 3 ]; then
      LC_SYNC=1 lc_log "$1" "$2" "$3" "$4"
    else
      echo "用法: LOG_CENTER_KEY=lc_app_xxx $0 <level> <tag> <message> [stack]" >&2
      echo "或在脚本中: . ./logcenter.sh && lc_init 密钥 版本 && lc_info app 消息" >&2
      exit 1
    fi
    ;;
esac
