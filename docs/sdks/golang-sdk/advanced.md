---
order: 3
---

# 进阶用法

## 双向 IPC：Go 宿主与 Web SDK

Go 宿主在页面加载前注册通道，回调的第一个参数是 **WebView ID**。需要操作窗口时，先调用 `GetWebViewParentWindow(webviewID)`。以下 Go 片段需导入 `encoding/json`、`log` 和 SDK；JS 片段需安装 `jadeview`。

```go
if !jadeview.RegisterIPCHandler("echo", func(webviewID uint32, data string) string {
    // data is JSON supplied by the front end. Validate it before sensitive operations.
    var msg struct{ Text string }
    if err := json.Unmarshal([]byte(data), &msg); err != nil {
        return `{"ok":false}`
    }
    result, _ := json.Marshal(map[string]any{"ok": true, "text": msg.Text})
    return string(result)
}) {
    log.Fatal("IPC registration rejected")
}
```

```js
import { jade } from "jadeview";

const reply = await jade.invoke("echo", { text: "Hello" });
console.log(reply);
const unsubscribe = jade.on("status", value => console.log(value));
// Call unsubscribe() when the component or view no longer needs updates.
```

从 Go 推送使用 `SendIPCMessage(webviewID, "status", payloadJSON)`。选择允许的视图和输入参数，不要把整个本机接口不加检查地暴露给外部页面。`WebViewSettings.IPCAllowedOrigins` 用来明确列出外部来源，例如 `http://127.0.0.1:5173`；它不是浏览器 CORS 的总开关。来源只写协议、主机和可选端口，不含路径。不要依赖 `*` 放行前端原生接口。

## 事件、线程与异步请求

命名事件使用 `On` / `Off`，结构化事件使用 `OnAppEvent`、`OnWindowEvent`、`OnWebViewEvent`。`TypedEvent` 是 Go 管理的快照，可用 `Clone` 独立复制。`Off` 提交注销请求后由 SDK 清理；需要确认注销结果时，命名事件用 `OffWait`，结构化事件用 `UnsubscribeEvent`。对返回的 `RequestID` 调用 `GetRequestResult` 查询，完成后用 `ReleaseRequest` 释放。不要在被注销的回调里等待。函数失败时，在调用所在的锁定 OS 线程读取 `LastError`。

## 本地页面、JAPK 与资源

- 直接加载本地网页目录：在应用就绪后调用 `SetProtocolServicePath("./web", true)`，用返回地址建窗；热重载只用于开发。协议目录不要包含或嵌套在应用数据目录中。
- 加载签名 JAPK：先检查 `LoadFromBytes(data)` 的返回码，再用 `SetProtocolServicePath("", false)` 提供已加载内容。文件需要通过原生签名验证。系统挂载是另一套流程：`RegisterJAPK` 或 `RegisterLoadedJAPK` → `MountJAPK` → `UnmountJAPK` → `UnregisterJAPK`。先查询 `GetJAPKMountCapabilities`；Windows 使用 WinFsp，Linux 使用 FUSE3。
- 给单个视图发放文件访问 URL：用 `RegisterResourceEx`，按需查询 `GetResourceCapabilities` 和 `GetResourceDeliveryInfo`；不再使用时调用 `UnregisterResource`。原生交付模式仅在支持的 Windows 环境可用。

加载签名 JAPK 时，如果 UI 需要成功通知，可在发起加载前订阅 `EventJapkLoadSuccess`。

## 运行库分发

Windows EXE 内嵌目标架构 DLL；仍需要系统 WebView2 Runtime。Linux 可从 EXE 同目录加载 SO，也可用 `JADEVIEW_LIBRARY` 明确指定；两者都没有时由系统动态加载器查找。不要混用旧版库与新 ABI。
