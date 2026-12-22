-- logcenter_defold.lua — 日志中心 Defold 接入（单文件）
-- 用法：local log = require("logcenter_defold")
--       log.init("lc_app_你的密钥", "1.0.0")
--       log.info("app", "启动完成")
--       log.error("net", "请求超时")
local M = {}

local URL = "https://log.700370.xyz/api/v1/ingest"
local api_key = ""
local app_version = ""
local session_id = string.format("%08x", math.random(0, 0xffffffff))

function M.init(key, version)
    api_key = key
    app_version = version or ""
end

local function send(level, tag, message, stack)
    if api_key == "" then return end
    local sysinfo = sys.get_sys_info()
    local body = {
        level = level, tag = tag, message = message,
        app_version = app_version, session_id = session_id,
        os = sysinfo.system_name, device_model = sysinfo.device_model,
    }
    if stack and stack ~= "" then body.stack = stack end
    http.request(URL, "POST", function(self, id, response) end, {
        ["Authorization"] = "Bearer " .. api_key,
        ["Content-Type"] = "application/json",
        ["User-Agent"] = "LogCenter-SDK/1.0 (Defold)",
    }, json.encode(body), { timeout = 5 })
end

function M.debug(tag, msg) send("debug", tag, msg) end
function M.info(tag, msg) send("info", tag, msg) end
function M.warn(tag, msg) send("warn", tag, msg) end
function M.error(tag, msg, stack) send("error", tag, msg, stack) end
function M.fatal(tag, msg, stack) send("fatal", tag, msg, stack) end

return M
