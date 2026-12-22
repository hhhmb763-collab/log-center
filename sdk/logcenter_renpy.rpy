# logcenter_renpy.rpy — 日志中心 Ren'Py 接入（放进 game/ 目录即可）
# 用法（任意 .rpy 里）：
#   $ logcenter_init("lc_app_你的密钥", "1.0.0")
#   $ logcenter_info("app", "启动完成")
#   $ logcenter_error("net", "请求超时")
init -100 python:
    import json as _lc_json
    import threading as _lc_threading
    import uuid as _lc_uuid

    _lc_state = {"key": "", "version": "", "session": _lc_uuid.uuid4().hex[:8]}

    def logcenter_init(key, version=""):
        _lc_state["key"] = key
        _lc_state["version"] = version

    def _logcenter_send(level, tag, message, stack=""):
        if not _lc_state["key"]:
            return
        body = {
            "level": level, "tag": tag, "message": str(message),
            "app_version": _lc_state["version"],
            "session_id": _lc_state["session"],
            "os": renpy.platform,
            "extra": {"engine": "Ren'Py " + renpy.version()},
        }
        if stack:
            body["stack"] = stack
        data = _lc_json.dumps(body).encode("utf-8")
        headers = {
            "Authorization": "Bearer " + _lc_state["key"],
            "Content-Type": "application/json",
            "User-Agent": "LogCenter-SDK/1.0 (RenPy)",
        }

        def _post():
            try:
                # Ren'Py 8 内置 requests；旧版回退 urllib
                try:
                    import requests
                    requests.post("https://log.700370.xyz/api/v1/ingest",
                                  data=data, headers=headers, timeout=5)
                except ImportError:
                    import urllib.request
                    req = urllib.request.Request(
                        "https://log.700370.xyz/api/v1/ingest",
                        data=data, headers=headers)
                    urllib.request.urlopen(req, timeout=5).read()
            except Exception:
                pass  # 日志失败不影响游戏

        _lc_threading.Thread(target=_post, daemon=True).start()

    def logcenter_debug(tag, msg):
        _logcenter_send("debug", tag, msg)

    def logcenter_info(tag, msg):
        _logcenter_send("info", tag, msg)

    def logcenter_warn(tag, msg):
        _logcenter_send("warn", tag, msg)

    def logcenter_error(tag, msg, stack=""):
        _logcenter_send("error", tag, msg, stack)

    def logcenter_fatal(tag, msg, stack=""):
        _logcenter_send("fatal", tag, msg, stack)
