// LogCenter.kt — 日志中心 Android/Kotlin 接入（单文件，依赖 OkHttp）
// 用法：LogCenter.init("lc_app_你的密钥", BuildConfig.VERSION_NAME)
//       LogCenter.info("app", "启动完成"); LogCenter.error("net", "请求超时", e)
//       LogCenter.installCrashHandler() // 崩溃自动上报 fatal
import android.os.Build
import android.util.Log
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import org.json.JSONObject
import java.io.IOException
import java.util.UUID
import java.util.concurrent.TimeUnit

object LogCenter {
    private const val URL = "https://log.700370.xyz/api/v1/ingest"
    private var apiKey = ""
    private var appVersion = ""
    private val sessionId = UUID.randomUUID().toString().take(8)
    private val client = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS).writeTimeout(5, TimeUnit.SECONDS).build()

    fun init(key: String, version: String = "") { apiKey = key; appVersion = version }

    fun log(level: String, tag: String, message: String, stack: String? = null, extra: JSONObject? = null) {
        if (apiKey.isEmpty()) return
        val body = JSONObject().apply {
            put("level", level); put("tag", tag); put("message", message)
            stack?.let { put("stack", it) }
            extra?.let { put("extra", it) }
            put("app_version", appVersion); put("session_id", sessionId)
            put("device_model", Build.MODEL); put("os", "Android " + Build.VERSION.RELEASE)
        }
        val req = Request.Builder().url(URL)
            .header("Authorization", "Bearer $apiKey")
            .header("User-Agent", "LogCenter-SDK/1.0 (Kotlin)")
            .post(body.toString().toRequestBody("application/json".toMediaType())).build()
        client.newCall(req).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {}
            override fun onResponse(call: Call, response: Response) { response.close() }
        })
    }
    fun debug(tag: String, msg: String) = log("debug", tag, msg)
    fun info(tag: String, msg: String) = log("info", tag, msg)
    fun warn(tag: String, msg: String) = log("warn", tag, msg)
    fun error(tag: String, msg: String, e: Throwable? = null) =
        log("error", tag, msg, e?.let { Log.getStackTraceString(it) })
    fun fatal(tag: String, msg: String, e: Throwable? = null) =
        log("fatal", tag, msg, e?.let { Log.getStackTraceString(it) })

    fun installCrashHandler() {
        val prev = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, e ->
            fatal("crash", e.message ?: e.toString(), e)
            Thread.sleep(600) // 给上报留一点时间
            prev?.uncaughtException(thread, e)
        }
    }
}
