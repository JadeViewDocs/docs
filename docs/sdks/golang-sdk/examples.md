---
order: 4
---

# 示例

## 下载完整 v3 Go Playground

从 [JadeViewGo v3.3.2 发行版](https://github.com/luoxueyousheng/JadeViewGo/releases/tag/v3.3.2) 下载 `jadeview-playground-go-v3.3.2-*`。这套 Go 宿主与 React 示例使用 Web SDK，并锁定 Go SDK `v3.3.2`。

| 系统 | 可选架构 | 启动 |
| --- | --- | --- |
| Windows | amd64、386、arm64 | 解压后运行 `playground-go.exe`；需 WebView2 Runtime。 |
| Linux | amd64、arm64 | 解压后运行 `./playground-go`；保留同目录的 `libJadeView.so`，安装 GTK 3、WebKitGTK 4.1 等运行依赖。 |

保留包内的 `web/` 与 `assets/`；`SHA256SUMS.txt` 用于校验。示例展示窗口外观、多 WebView 布局、IPC、托盘、资源预览、权限和 Windows 启动画面。只想运行最小 Go 程序时，参照[快速开始](/sdks/golang-sdk/quickstart)。

## 执行脚本并读取结果

这个 Go 辅助函数需要导入 `fmt`、`time` 和 SDK。先获取 `GetDefaultWebView(windowID)`，并等待其页面加载完成，再从非原生回调路径调用。`Message` 是序列化后的脚本结果；根据预期类型决定是否用 `encoding/json` 解码。超时返回并不意味着撤销了原生请求。

```go
// Run only after the target page has loaded. This is a helper for the Go host.
func evalTitle(viewID uint32) (string, error) {
    id := jadeview.ExecuteWebViewScript(viewID, "document.title")
    if id == 0 {
        return "", fmt.Errorf("script request rejected")
    }
    defer jadeview.ReleaseRequest(id)

    deadline := time.Now().Add(5 * time.Second)
    for time.Now().Before(deadline) {
        result, code := jadeview.GetRequestResult(id)
        if code != jadeview.StatusOK {
            return "", fmt.Errorf("get request result: %d", code)
        }
        switch result.State {
        case jadeview.RequestSucceeded:
            return result.Message, nil // serialized JavaScript result
        case jadeview.RequestFailed, jadeview.RequestCancelled:
            return "", fmt.Errorf("script failed (%d): %s", result.ErrorCode, result.Message)
        }
        time.Sleep(20 * time.Millisecond)
    }
    return "", fmt.Errorf("script request timed out")
}
```

导航或重载时，可调用 `NavigateWebView(viewID, url)` 或 `ReloadWebView(viewID)`，沿用相同的请求查询与释放流程。依赖 DOM 的代码仍应等目标页面加载完成。

## 无边框窗口

在应用就绪回调中设置 `NoFrame`，再将配置传给 `CreateWindow`。

```go
opts := jadeview.DefaultWindowOptions()
opts.NoFrame = true
windowID := jadeview.CreateWindow("about:blank", 0, &opts, nil)
if windowID == 0 {
    return
}
```

## Windows 窗口圆角与自绘边框

把配置填入应用已就绪后的建窗代码。圆角是创建期设置，并且无边框窗口忽略该设置。运行中修改自绘边框色，不会修改菜单边框。

```go
opts := jadeview.DefaultWindowOptions()
opts.CornerRadius = jadeview.CornerRadiusLarge
opts.TitleBarStyle = jadeview.TitleBarStyle.OverlayRounded
windowID := jadeview.CreateWindow("about:blank", 0, &opts, nil)
if windowID == 0 {
    return
}
// After this Window reaches ObjectReady, call:
// jadeview.SetWindowBorderColor(windowID, "#4C8DFF80")
// jadeview.SetWindowBorderColor(windowID, "") // restore the default
```
