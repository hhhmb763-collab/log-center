// logcenter.rs — 日志中心 Rust 接入（单文件）
// Cargo.toml 依赖：reqwest = { version = "0.12", features = ["json", "rustls-tls"], default-features = false }
//                 serde_json = "1"，tokio = { version = "1", features = ["rt", "time"] }
// 用法：logcenter::init("lc_app_你的密钥", "1.0.0");
//       logcenter::info("app", "启动完成");
//       logcenter::error("net", "请求超时", Some(&err.to_string()));
use std::sync::OnceLock;

const URL: &str = "https://log.700370.xyz/api/v1/ingest";
static CONFIG: OnceLock<(String, String, String)> = OnceLock::new();

pub fn init(key: &str, version: &str) {
    let session = format!("{:08x}", std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos() as u32).unwrap_or(0));
    let _ = CONFIG.set((key.to_string(), version.to_string(), session));
}

pub fn log(level: &str, tag: &str, message: &str, stack: Option<&str>) {
    let Some((key, version, session)) = CONFIG.get() else { return };
    let mut body = serde_json::json!({
        "level": level, "tag": tag, "message": message,
        "app_version": version, "session_id": session,
        "os": std::env::consts::OS,
    });
    if let Some(s) = stack { body["stack"] = serde_json::Value::String(s.to_string()); }
    let (key, body) = (key.clone(), body);
    tokio::spawn(async move {
        let _ = reqwest::Client::new().post(URL)
            .bearer_auth(key).header("User-Agent", "LogCenter-SDK/1.0 (Rust)").json(&body)
            .timeout(std::time::Duration::from_secs(5))
            .send().await;
    });
}

pub fn debug(tag: &str, msg: &str) { log("debug", tag, msg, None) }
pub fn info(tag: &str, msg: &str) { log("info", tag, msg, None) }
pub fn warn(tag: &str, msg: &str) { log("warn", tag, msg, None) }
pub fn error(tag: &str, msg: &str, stack: Option<&str>) { log("error", tag, msg, stack) }
pub fn fatal(tag: &str, msg: &str, stack: Option<&str>) { log("fatal", tag, msg, stack) }

/// panic 自动上报 fatal（在 main 开头调用，保留原有 panic 输出）
pub fn install_panic_hook() {
    let prev = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        fatal("crash", &info.to_string(), None);
        prev(info);
    }));
}
