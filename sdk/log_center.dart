// log_center.dart — 日志中心 Dart / Flutter 接入（单文件）
// 依赖：http 包（flutter pub add http）
// 用法：LogCenter.init('lc_app_你的密钥', '1.0.0');
//       LogCenter.info('app', '启动完成');
//       LogCenter.error('net', '请求超时', e, stackTrace);
// 崩溃转发：FlutterError.onError = (d) => LogCenter.fatal('crash', d.exceptionAsString(), d.exception, d.stack);
import 'dart:convert';
import 'dart:io' show Platform;
import 'dart:math';
import 'package:http/http.dart' as http;

class LogCenter {
  static const _url = 'https://log.700370.xyz/api/v1/ingest';
  static String _apiKey = '';
  static String _appVersion = '';
  static final String _session =
      Random().nextInt(0xffffffff).toRadixString(16).padLeft(8, '0');

  static void init(String key, [String version = '']) {
    _apiKey = key;
    _appVersion = version;
  }

  static void log(String level, String tag, String message,
      [String? stack]) {
    if (_apiKey.isEmpty) return;
    final body = {
      'level': level, 'tag': tag, 'message': message,
      'app_version': _appVersion, 'session_id': _session,
      'os': Platform.operatingSystem,
      if (stack != null) 'stack': stack,
    };
    http.post(Uri.parse(_url),
        headers: {'Authorization': 'Bearer $_apiKey',
                  'Content-Type': 'application/json', 'User-Agent': 'LogCenter-SDK/1.0 (Dart)'},
        body: jsonEncode(body)).catchError((_) => http.Response('', 0));
  }

  static void debug(String tag, String msg) => log('debug', tag, msg);
  static void info(String tag, String msg) => log('info', tag, msg);
  static void warn(String tag, String msg) => log('warn', tag, msg);
  static void error(String tag, String msg, [Object? e, StackTrace? st]) =>
      log('error', tag, msg, st?.toString());
  static void fatal(String tag, String msg, [Object? e, StackTrace? st]) =>
      log('fatal', tag, msg, st?.toString());
}
