<?php
// LogCenter.php — 日志中心 PHP 接入（单文件，需 curl 扩展）
// 用法：LogCenter::init('lc_app_你的密钥', '1.0.0');
//       LogCenter::info('app', '启动完成');
//       LogCenter::error('net', '请求超时', $e); // $e 为 Throwable 时自动带堆栈
//       LogCenter::installCrashHandler();
class LogCenter
{
    private const URL = 'https://log.700370.xyz/api/v1/ingest';
    private static string $apiKey = '';
    private static string $appVersion = '';
    private static string $session = '';

    public static function init(string $key, string $version = ''): void
    {
        self::$apiKey = $key;
        self::$appVersion = $version;
        self::$session = substr(bin2hex(random_bytes(4)), 0, 8);
    }

    public static function log(string $level, string $tag, string $message, ?string $stack = null): void
    {
        if (self::$apiKey === '') return;
        $body = ['level' => $level, 'tag' => $tag, 'message' => $message,
                 'app_version' => self::$appVersion, 'session_id' => self::$session,
                 'os' => PHP_OS];
        if ($stack !== null) $body['stack'] = $stack;
        $ch = curl_init(self::URL);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . self::$apiKey,
                                   'Content-Type: application/json', 'User-Agent: LogCenter-SDK/1.0 (PHP)'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 5,
        ]);
        curl_exec($ch);
        curl_close($ch);
    }
    public static function debug(string $tag, string $msg): void { self::log('debug', $tag, $msg); }
    public static function info(string $tag, string $msg): void { self::log('info', $tag, $msg); }
    public static function warn(string $tag, string $msg): void { self::log('warn', $tag, $msg); }
    public static function error(string $tag, string $msg, ?Throwable $e = null): void
    { self::log('error', $tag, $msg, $e ? (string) $e : null); }
    public static function fatal(string $tag, string $msg, ?Throwable $e = null): void
    { self::log('fatal', $tag, $msg, $e ? (string) $e : null); }

    public static function installCrashHandler(): void
    {
        set_exception_handler(function (Throwable $e) {
            self::fatal('crash', $e->getMessage(), $e);
            throw $e;
        });
    }
}
