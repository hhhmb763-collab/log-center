// LogCenter.swift — 日志中心 Swift / iOS 接入（单文件）
// 用法：LogCenter.init(key: "lc_app_你的密钥", version: "1.0.0")
//       LogCenter.info("app", "启动完成")
//       LogCenter.error("net", "请求超时", error)
import Foundation
#if canImport(UIKit)
import UIKit
#endif

public enum LogCenter {
    private static let url = URL(string: "https://log.700370.xyz/api/v1/ingest")!
    private static var apiKey = ""
    private static var appVersion = ""
    private static let session = String(UUID().uuidString.prefix(8))

    public static func `init`(key: String, version: String = "") {
        apiKey = key
        appVersion = version
    }

    public static func log(_ level: String, _ tag: String, _ message: String, stack: String? = nil) {
        guard !apiKey.isEmpty else { return }
        var body: [String: Any] = ["level": level, "tag": tag, "message": message,
                                   "app_version": appVersion, "session_id": session,
                                   "os": ProcessInfo.processInfo.operatingSystemVersionString]
        #if canImport(UIKit)
        body["device_model"] = UIDevice.current.model
        #endif
        if let stack { body["stack"] = stack }
        var req = URLRequest(url: url, timeoutInterval: 5)
        req.httpMethod = "POST"
        req.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("LogCenter-SDK/1.0 (Swift)", forHTTPHeaderField: "User-Agent")
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)
        URLSession.shared.dataTask(with: req).resume()
    }

    public static func debug(_ tag: String, _ msg: String) { log("debug", tag, msg) }
    public static func info(_ tag: String, _ msg: String) { log("info", tag, msg) }
    public static func warn(_ tag: String, _ msg: String) { log("warn", tag, msg) }
    public static func error(_ tag: String, _ msg: String, _ error: Error? = nil) {
        log("error", tag, msg, stack: error.map { String(describing: $0) })
    }
    public static func fatal(_ tag: String, _ msg: String, _ error: Error? = nil) {
        log("fatal", tag, msg, stack: error.map { String(describing: $0) })
    }
}
