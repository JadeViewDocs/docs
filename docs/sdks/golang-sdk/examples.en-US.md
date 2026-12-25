---
order: 4
---

# Examples

## Download the full v3 Go Playground

Download the appropriate `jadeview-playground-go-v3.3.2-*` asset from [JadeViewGo v3.3.2](https://github.com/luoxueyousheng/JadeViewGo/releases/tag/v3.3.2). The Go host and React frontend use the Web SDK and are built with Go SDK `v3.3.2`.

| System | Architectures | Launch |
| --- | --- | --- |
| Windows | amd64, 386, arm64 | Extract and run `playground-go.exe`. WebView2 Runtime is required. |
| Linux | amd64, arm64 | Extract and run `./playground-go`. Keep `libJadeView.so` beside it and install GTK 3, WebKitGTK 4.1, and their runtime dependencies. |

Keep the packaged `web/` and `assets/` directories. Verify downloads against `SHA256SUMS.txt`. The Playground demonstrates window appearance, multi-WebView layout, IPC, tray menus, resource previews, permissions, and the Windows splash screen. For a minimal standalone Go program, see the [Quick Start](/en-US/sdks/golang-sdk/quickstart).

## Run a script and read its result

This Go helper uses `fmt`, `time`, and the SDK. Start with `GetDefaultWebView(windowID)`, wait for the page to load, then call it outside a native callback. `Message` carries the serialized script result; decode it with `encoding/json` when needed. A local timeout does not cancel the native operation.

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

To navigate or reload instead, submit `NavigateWebView(viewID, url)` or `ReloadWebView(viewID)` and use the same request lifecycle. For DOM-dependent code, wait for the target page to finish loading.

## Frameless window

In the app-ready handler, set `NoFrame` on the window options and pass them to `CreateWindow`.

```go
opts := jadeview.DefaultWindowOptions()
opts.NoFrame = true
windowID := jadeview.CreateWindow("about:blank", 0, &opts, nil)
if windowID == 0 {
    return
}
```

## Windows corners and custom border color

Use the options when creating a window after app readiness. Corner presets apply at creation and are ignored for borderless windows. The runtime border color API changes the drawn window border, not menu borders.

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
