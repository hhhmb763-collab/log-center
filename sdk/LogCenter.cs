// LogCenter.cs — 日志中心 C# 接入（.NET / Unity 通用，单文件）
// 用法：LogCenter.Init("lc_app_你的密钥", "1.0.0");
//       LogCenter.Info("app", "启动完成"); LogCenter.Error("net", "请求超时", ex);
// Unity 崩溃转发：Application.logMessageReceived += LogCenter.OnUnityLog;
using System;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;

public static class LogCenter
{
    private const string Url = "https://log.700370.xyz/api/v1/ingest";
    private static string _apiKey = "";
    private static string _appVersion = "";
    private static readonly string Session = Guid.NewGuid().ToString("N").Substring(0, 8);
    private static readonly HttpClient Client = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };

    public static void Init(string key, string version = "") { _apiKey = key; _appVersion = version; }

    public static void Log(string level, string tag, string message, string stack = null)
    {
        if (string.IsNullOrEmpty(_apiKey)) return;
        var json = "{\"level\":\"" + Esc(level) + "\",\"tag\":\"" + Esc(tag) +
            "\",\"message\":\"" + Esc(message) + "\"" +
            (stack != null ? ",\"stack\":\"" + Esc(stack) + "\"" : "") +
            ",\"app_version\":\"" + Esc(_appVersion) + "\",\"session_id\":\"" + Session + "\"}";
        Task.Run(async () =>
        {
            try
            {
                var req = new HttpRequestMessage(HttpMethod.Post, Url);
                req.Headers.Add("Authorization", "Bearer " + _apiKey);
                req.Headers.Add("User-Agent", "LogCenter-SDK/1.0 (CSharp)");
                req.Content = new StringContent(json, Encoding.UTF8, "application/json");
                (await Client.SendAsync(req)).Dispose();
            }
            catch { /* 日志上报失败不影响业务 */ }
        });
    }
    public static void Debug(string tag, string msg) => Log("debug", tag, msg);
    public static void Info(string tag, string msg) => Log("info", tag, msg);
    public static void Warn(string tag, string msg) => Log("warn", tag, msg);
    public static void Error(string tag, string msg, Exception ex = null) => Log("error", tag, msg, ex?.ToString());
    public static void Fatal(string tag, string msg, Exception ex = null) => Log("fatal", tag, msg, ex?.ToString());

#if UNITY_5_3_OR_NEWER
    // Unity: Application.logMessageReceived += LogCenter.OnUnityLog;
    public static void OnUnityLog(string condition, string stackTrace, UnityEngine.LogType type)
    {
        if (type == UnityEngine.LogType.Exception || type == UnityEngine.LogType.Error)
            Log(type == UnityEngine.LogType.Exception ? "fatal" : "error", "unity", condition, stackTrace);
        else if (type == UnityEngine.LogType.Warning)
            Log("warn", "unity", condition);
    }
#endif
    private static string Esc(string s) => (s ?? "")
        .Replace("\\", "\\\\").Replace("\"", "\\\"")
        .Replace("\n", "\\n").Replace("\r", "\\r").Replace("\t", "\\t");
}
