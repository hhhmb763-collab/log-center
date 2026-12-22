/// logcenter_gamemaker.gml — 日志中心 GameMaker (GMS2.3+) 接入
/// 把本文件内容放进一个 Script 资源（如 scr_logcenter），
/// 在游戏启动时调用 logcenter_init，再随处打日志：
///   logcenter_init("lc_app_你的密钥", "1.0.0");
///   logcenter_info("app", "启动完成");
///   logcenter_error("net", "请求超时");
/// 注意：HTML5 导出时浏览器 CORS 需服务器放行（日志中心已放行）。

function logcenter_init(_key, _version = "") {
    global.__lc_key = _key;
    global.__lc_version = _version;
    global.__lc_session = string(irandom(0xffffffff));
}

function __logcenter_send(_level, _tag, _message, _stack = "") {
    if (!variable_global_exists("__lc_key") || global.__lc_key == "") return;
    var _body = {
        level: _level,
        tag: _tag,
        message: string(_message),
        app_version: global.__lc_version,
        session_id: global.__lc_session,
        os: os_type == os_windows ? "Windows" : os_type == os_android ? "Android"
            : os_type == os_ios ? "iOS" : os_type == os_macosx ? "macOS"
            : os_type == os_linux ? "Linux" : "other",
        device_model: os_device,
    };
    if (_stack != "") _body.stack = _stack;
    var _headers = ds_map_create();
    ds_map_add(_headers, "Authorization", "Bearer " + global.__lc_key);
    ds_map_add(_headers, "Content-Type", "application/json");
    ds_map_add(_headers, "User-Agent", "LogCenter-SDK/1.0 (GameMaker)");
    http_request("https://log.700370.xyz/api/v1/ingest", "POST", _headers, json_stringify(_body));
    ds_map_destroy(_headers);
}

function logcenter_debug(_tag, _msg) { __logcenter_send("debug", _tag, _msg); }
function logcenter_info(_tag, _msg) { __logcenter_send("info", _tag, _msg); }
function logcenter_warn(_tag, _msg) { __logcenter_send("warn", _tag, _msg); }
function logcenter_error(_tag, _msg, _stack = "") { __logcenter_send("error", _tag, _msg, _stack); }
function logcenter_fatal(_tag, _msg, _stack = "") { __logcenter_send("fatal", _tag, _msg, _stack); }
