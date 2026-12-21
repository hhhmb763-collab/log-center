-- logcenter.lua — 日志中心 Lua 接入（游戏脚本常用，需 luasocket + ssl.https，或引擎自带 http）
-- 用法：local log = require("logcenter")
--       log.init("lc_app_你的密钥", "1.0.0")
--       log.info("app", "启动完成")
--       log.error("net", "请求超时", debug.traceback())
local https = require("ssl.https")
local ltn12 = require("ltn12")

local M = { api_key = "", app_version = "",
            session = string.format("%08x", math.random(0, 0xffffffff)) }

local function esc(s)
  return tostring(s):gsub("\\", "\\\\"):gsub('"', '\\"')
    :gsub("\n", "\\n"):gsub("\r", "\\r"):gsub("\t", "\\t")
end

function M.init(key, version)
  M.api_key = key
  M.app_version = version or ""
end

function M.log(level, tag, message, stack)
  if M.api_key == "" then return end
  local body = string.format(
    '{"level":"%s","tag":"%s","message":"%s"%s,"app_version":"%s","session_id":"%s"}',
    esc(level), esc(tag), esc(message),
    stack and string.format(',"stack":"%s"', esc(stack)) or "",
    esc(M.app_version), M.session)
  https.request({
    url = "https://log.700370.xyz/api/v1/ingest",
    method = "POST",
    headers = {
      ["Authorization"] = "Bearer " .. M.api_key,
      ["Content-Type"] = "application/json",
      ["User-Agent"] = "LogCenter-SDK/1.0 (Lua)",
      ["Content-Length"] = #body,
    },
    source = ltn12.source.string(body),
    sink = ltn12.sink.null(),
  })
end

function M.debug(tag, msg) M.log("debug", tag, msg) end
function M.info(tag, msg) M.log("info", tag, msg) end
function M.warn(tag, msg) M.log("warn", tag, msg) end
function M.error(tag, msg, stack) M.log("error", tag, msg, stack) end
function M.fatal(tag, msg, stack) M.log("fatal", tag, msg, stack) end

return M
