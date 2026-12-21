# logcenter.py — 日志中心 Python 接入（单文件，仅标准库）
# 用法：import logcenter
#       logcenter.init('lc_app_你的密钥', '1.0.0')
#       logcenter.info('app', '启动完成')
#       logcenter.error('net', '请求超时', exc)   # exc 为异常对象时自动带堆栈
#       logcenter.install_crash_handler()
import json
import platform
import sys
import threading
import traceback
import urllib.request
import uuid

URL = 'https://log.700370.xyz/api/v1/ingest'
_api_key = ''
_app_version = ''
_session = uuid.uuid4().hex[:8]


def init(key, version=''):
    global _api_key, _app_version
    _api_key, _app_version = key, version


def _send(body):
    try:
        req = urllib.request.Request(URL, data=json.dumps(body).encode(),
            headers={'Authorization': 'Bearer ' + _api_key,
                     'Content-Type': 'application/json', 'User-Agent': 'LogCenter-SDK/1.0 (Python)'})
        urllib.request.urlopen(req, timeout=5).close()
    except Exception:
        pass


def log(level, tag, message, stack=None, extra=None):
    if not _api_key:
        return
    body = {'level': level, 'tag': tag, 'message': str(message),
            'app_version': _app_version, 'session_id': _session,
            'os': platform.platform()}
    if stack:
        body['stack'] = stack
    if extra:
        body['extra'] = extra
    threading.Thread(target=_send, args=(body,), daemon=True).start()


def debug(tag, msg): log('debug', tag, msg)
def info(tag, msg): log('info', tag, msg)
def warn(tag, msg): log('warn', tag, msg)


def _stack_of(exc):
    if exc is None:
        return None
    return ''.join(traceback.format_exception(type(exc), exc, exc.__traceback__))


def error(tag, msg, exc=None): log('error', tag, msg, _stack_of(exc))
def fatal(tag, msg, exc=None): log('fatal', tag, msg, _stack_of(exc))


def install_crash_handler():
    prev = sys.excepthook

    def hook(exc_type, exc, tb):
        fatal('crash', str(exc), exc)
        prev(exc_type, exc, tb)

    sys.excepthook = hook
