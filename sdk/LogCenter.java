// LogCenter.java — 日志中心 Java 接入（单文件，JDK 11+，零依赖）
// 用法：LogCenter.init("lc_app_你的密钥", "1.0.0");
//       LogCenter.info("app", "启动完成"); LogCenter.error("net", "请求超时", e);
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.time.Duration;
import java.util.UUID;

public final class LogCenter {
    private static final String URL = "https://log.700370.xyz/api/v1/ingest";
    private static String apiKey = "";
    private static String appVersion = "";
    private static final String SESSION = UUID.randomUUID().toString().substring(0, 8);
    private static final HttpClient CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5)).build();

    public static void init(String key, String version) { apiKey = key; appVersion = version; }

    public static void log(String level, String tag, String message, String stack) {
        if (apiKey.isEmpty()) return;
        String json = "{\"level\":\"" + esc(level) + "\",\"tag\":\"" + esc(tag)
                + "\",\"message\":\"" + esc(message) + "\""
                + (stack != null ? ",\"stack\":\"" + esc(stack) + "\"" : "")
                + ",\"app_version\":\"" + esc(appVersion) + "\",\"session_id\":\"" + SESSION
                + "\",\"os\":\"" + esc(System.getProperty("os.name")) + "\"}";
        HttpRequest req = HttpRequest.newBuilder(URI.create(URL))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .header("User-Agent", "LogCenter-SDK/1.0 (Java)")
                .timeout(Duration.ofSeconds(5))
                .POST(HttpRequest.BodyPublishers.ofString(json)).build();
        CLIENT.sendAsync(req, HttpResponse.BodyHandlers.discarding())
                .exceptionally(e -> null);
    }
    public static void debug(String tag, String msg) { log("debug", tag, msg, null); }
    public static void info(String tag, String msg) { log("info", tag, msg, null); }
    public static void warn(String tag, String msg) { log("warn", tag, msg, null); }
    public static void error(String tag, String msg, Throwable e) { log("error", tag, msg, stackOf(e)); }
    public static void fatal(String tag, String msg, Throwable e) { log("fatal", tag, msg, stackOf(e)); }

    public static void installCrashHandler() {
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            fatal("crash", String.valueOf(e.getMessage()), e);
            try { Thread.sleep(600); } catch (InterruptedException ignored) {}
            System.exit(1);
        });
    }
    private static String stackOf(Throwable e) {
        if (e == null) return null;
        StringWriter sw = new StringWriter();
        e.printStackTrace(new PrintWriter(sw));
        return sw.toString();
    }
    private static String esc(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\n", "\\n").replace("\r", "\\r").replace("\t", "\\t");
    }
}
