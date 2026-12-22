-- logcenter_roblox.lua — 日志中心 Roblox (Luau) 接入，ModuleScript 放 ServerScriptService
-- 前置：游戏设置里开启「允许 HTTP 请求」(Game Settings → Security → Allow HTTP Requests)
-- 只能在服务端调用（HttpService 限制），客户端日志请用 RemoteEvent 转发到服务端再上报。
-- 用法：local LogCenter = require(game.ServerScriptService.LogCenter)
--       LogCenter.init("lc_app_你的密钥", "1.0.0")
--       LogCenter.info("app", "服务器启动")
--       LogCenter.error("net", "请求超时")
local HttpService = game:GetService("HttpService")
local RunService = game:GetService("RunService")

local LogCenter = {}
local URL = "https://log.700370.xyz/api/v1/ingest"
local apiKey = ""
local appVersion = ""
local sessionId = string.sub(HttpService:GenerateGUID(false), 1, 8)

function LogCenter.init(key, version)
	apiKey = key
	appVersion = version or ""
end

local function send(level, tag, message, stack)
	if apiKey == "" then return end
	local body = {
		level = level, tag = tag, message = tostring(message),
		app_version = appVersion, session_id = sessionId,
		os = "Roblox", device_model = RunService:IsStudio() and "Studio" or "Server",
		extra = { placeId = game.PlaceId, jobId = game.JobId },
	}
	if stack and stack ~= "" then body.stack = stack end
	task.spawn(function()
		pcall(function()
			HttpService:RequestAsync({
				Url = URL,
				Method = "POST",
				Headers = {
					["Authorization"] = "Bearer " .. apiKey,
					["Content-Type"] = "application/json",
					["User-Agent"] = "LogCenter-SDK/1.0 (Roblox)",
				},
				Body = HttpService:JSONEncode(body),
			})
		end)
	end)
end

function LogCenter.debug(tag, msg) send("debug", tag, msg) end
function LogCenter.info(tag, msg) send("info", tag, msg) end
function LogCenter.warn(tag, msg) send("warn", tag, msg) end
function LogCenter.error(tag, msg, stack) send("error", tag, msg, stack) end
function LogCenter.fatal(tag, msg, stack) send("fatal", tag, msg, stack) end

-- 服务端脚本报错自动上报为 fatal
local LogService = game:GetService("LogService")
LogService.MessageOut:Connect(function(message, messageType)
	if messageType == Enum.MessageType.MessageError then
		send("fatal", "crash", message)
	end
end)

return LogCenter
