// logcenter.hpp — 日志中心 C++ 接入（单头文件，依赖 libcurl，链接 -lcurl -pthread）
// 用法：logcenter::init("lc_app_你的密钥", "1.0.0");
//       logcenter::info("app", "启动完成");
//       logcenter::error("net", "请求超时");
#pragma once
#include <curl/curl.h>
#include <random>
#include <string>
#include <thread>

namespace logcenter {
inline std::string &api_key() { static std::string k; return k; }
inline std::string &app_version() { static std::string v; return v; }
inline std::string session_id() {
    static std::string s = [] {
        std::random_device rd;
        char buf[9];
        snprintf(buf, sizeof(buf), "%08x", rd());
        return std::string(buf);
    }();
    return s;
}
inline void init(const std::string &key, const std::string &version = "") {
    api_key() = key;
    app_version() = version;
    curl_global_init(CURL_GLOBAL_DEFAULT);
}
inline std::string esc(const std::string &s) {
    std::string out;
    for (char c : s) {
        switch (c) {
            case '"': out += "\\\""; break;
            case '\\': out += "\\\\"; break;
            case '\n': out += "\\n"; break;
            case '\r': out += "\\r"; break;
            case '\t': out += "\\t"; break;
            default: out += c;
        }
    }
    return out;
}
inline void log(const std::string &level, const std::string &tag,
                const std::string &message, const std::string &stack = "") {
    if (api_key().empty()) return;
    std::string json = "{\"level\":\"" + esc(level) + "\",\"tag\":\"" + esc(tag) +
        "\",\"message\":\"" + esc(message) + "\"" +
        (stack.empty() ? "" : ",\"stack\":\"" + esc(stack) + "\"") +
        ",\"app_version\":\"" + esc(app_version()) +
        "\",\"session_id\":\"" + session_id() + "\"}";
    std::string key = api_key();
    std::thread([json, key] {
        CURL *curl = curl_easy_init();
        if (!curl) return;
        struct curl_slist *headers = nullptr;
        headers = curl_slist_append(headers, ("Authorization: Bearer " + key).c_str());
        headers = curl_slist_append(headers, "Content-Type: application/json");
        headers = curl_slist_append(headers, "User-Agent: LogCenter-SDK/1.0 (Cpp)");
        curl_easy_setopt(curl, CURLOPT_URL, "https://log.700370.xyz/api/v1/ingest");
        curl_easy_setopt(curl, CURLOPT_POSTFIELDS, json.c_str());
        curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
        curl_easy_setopt(curl, CURLOPT_TIMEOUT, 5L);
        curl_easy_perform(curl);
        curl_slist_free_all(headers);
        curl_easy_cleanup(curl);
    }).detach();
}
inline void debug(const std::string &t, const std::string &m) { log("debug", t, m); }
inline void info(const std::string &t, const std::string &m) { log("info", t, m); }
inline void warn(const std::string &t, const std::string &m) { log("warn", t, m); }
inline void error(const std::string &t, const std::string &m, const std::string &s = "") { log("error", t, m, s); }
inline void fatal(const std::string &t, const std::string &m, const std::string &s = "") { log("fatal", t, m, s); }
} // namespace logcenter
