// logcenter.go — 日志中心 Go 接入（单文件，仅标准库）
// 用法：logcenter.Init("lc_app_你的密钥", "1.0.0")
//       logcenter.Info("app", "启动完成")
//       logcenter.Error("net", "请求超时", err)
package logcenter

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"runtime"
	"time"
)

const url = "https://log.700370.xyz/api/v1/ingest"

var (
	apiKey     string
	appVersion string
	session    = fmt.Sprintf("%08x", rand.Uint32())
	client     = &http.Client{Timeout: 5 * time.Second}
)

func Init(key, version string) { apiKey, appVersion = key, version }

func Log(level, tag, message, stack string) {
	if apiKey == "" {
		return
	}
	body := map[string]any{
		"level": level, "tag": tag, "message": message,
		"app_version": appVersion, "session_id": session,
		"os": runtime.GOOS + "/" + runtime.GOARCH,
	}
	if stack != "" {
		body["stack"] = stack
	}
	data, _ := json.Marshal(body)
	go func() {
		req, err := http.NewRequest("POST", url, bytes.NewReader(data))
		if err != nil {
			return
		}
		req.Header.Set("Authorization", "Bearer "+apiKey)
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("User-Agent", "LogCenter-SDK/1.0 (Go)")
		if resp, err := client.Do(req); err == nil {
			resp.Body.Close()
		}
	}()
}

func Debug(tag, msg string) { Log("debug", tag, msg, "") }
func Info(tag, msg string)  { Log("info", tag, msg, "") }
func Warn(tag, msg string)  { Log("warn", tag, msg, "") }
func Error(tag, msg string, err error) {
	stack := ""
	if err != nil {
		stack = fmt.Sprintf("%+v", err)
	}
	Log("error", tag, msg, stack)
}
func Fatal(tag, msg string, err error) {
	stack := ""
	if err != nil {
		stack = fmt.Sprintf("%+v", err)
	}
	Log("fatal", tag, msg, stack)
}
