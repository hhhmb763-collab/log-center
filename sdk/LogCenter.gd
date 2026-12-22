# LogCenter.gd — 日志中心 Godot 4 接入（设为 Autoload 单例）
# 用法：LogCenter.init("lc_app_你的密钥", "1.0.0")
#       LogCenter.info("app", "启动完成")
#       LogCenter.error("net", "请求超时")
extends Node

const URL := "https://log.700370.xyz/api/v1/ingest"
var api_key := ""
var app_version := ""
var session_id := "%08x" % randi()

func init(key: String, version := "") -> void:
	api_key = key
	app_version = version

func log_msg(level: String, tag: String, message: String, stack := "") -> void:
	if api_key.is_empty():
		return
	var body := {
		"level": level, "tag": tag, "message": message,
		"app_version": app_version, "session_id": session_id,
		"os": OS.get_name(), "device_model": OS.get_model_name(),
		"device_id": OS.get_unique_id().md5_text().substr(0, 12),
		"extra": {"engine": "Godot " + Engine.get_version_info().string},
	}
	if stack != "":
		body["stack"] = stack
	var http := HTTPRequest.new()
	add_child(http)
	http.request_completed.connect(func(_r, _c, _h, _b): http.queue_free())
	http.request(URL,
		["Authorization: Bearer " + api_key, "Content-Type: application/json", "User-Agent: LogCenter-SDK/1.0 (Godot)"],
		HTTPClient.METHOD_POST, JSON.stringify(body))

func debug(tag: String, msg: String) -> void: log_msg("debug", tag, msg)
func info(tag: String, msg: String) -> void: log_msg("info", tag, msg)
func warn(tag: String, msg: String) -> void: log_msg("warn", tag, msg)
func error(tag: String, msg: String, stack := "") -> void:
	if stack == "":
		stack = "\n".join(get_stack().map(func(f): return "%s:%d %s" % [f.source, f.line, f.function]))
	log_msg("error", tag, msg, stack)
func fatal(tag: String, msg: String, stack := "") -> void: log_msg("fatal", tag, msg, stack)
