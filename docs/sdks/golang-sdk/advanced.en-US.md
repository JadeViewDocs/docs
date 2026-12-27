---
order: 3
---

# Advanced Usage

## Two-way IPC with Go and the Web SDK

Register the channel before loading the page. The first callback argument is a **WebView ID**. Use `GetWebViewParentWindow(webviewID)` before calling a window API. The Go fragment uses `encoding/json`, `log`, and the SDK; the JavaScript needs the `jadeview` npm package.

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

To push from Go, call `SendIPCMessage(webviewID, "status", payloadJSON)`. Validate the input and check the calling view before allowing sensitive operations. Use `WebViewSettings.IPCAllowedOrigins` to explicitly list external origins, such as `http://127.0.0.1:5173`. This is not a blanket browser CORS setting. An origin has a scheme, host, and optional port, but no path. Do not rely on `*` for frontend native APIs.

## Events, threads, and asynchronous requests

Use `On` / `Off` for named events, or `OnAppEvent`, `OnWindowEvent`, and `OnWebViewEvent` for structured events. `TypedEvent` is a Go-owned snapshot; use `Clone` for an independent copy. `Off` submits removal and the SDK handles its request. To confirm removal, use `OffWait` for named events or `UnsubscribeEvent` for structured events. Poll the returned `RequestID` with `GetRequestResult` and release it with `ReleaseRequest`. Do not wait for this from inside the callback being removed. Read `LastError` on the same locked OS thread as the failed native call.

## Local pages, JAPK, and resources

- For a local website directory, call `SetProtocolServicePath("./web", true)` after app readiness and open the returned URL. Use hot reload for development only. Keep website and application data directories separate.
- For a signed JAPK, check the `LoadFromBytes(data)` status, then call `SetProtocolServicePath("", false)` to serve the loaded content. The package must pass native signature verification. A system mount uses `RegisterJAPK` or `RegisterLoadedJAPK` → `MountJAPK` → `UnmountJAPK` → `UnregisterJAPK`. Check `GetJAPKMountCapabilities` first. Windows requires WinFsp; Linux requires FUSE3.
- To grant a view a file access URL, use `RegisterResourceEx`; inspect `GetResourceCapabilities` and `GetResourceDeliveryInfo` as needed. Call `UnregisterResource` when finished. Native delivery is only available on supported Windows environments.

When loading a signed JAPK, subscribe to `EventJapkLoadSuccess` before starting the load if the UI needs a success notification.

## Runtime distribution

Windows embeds the target DLL, but still needs WebView2 Runtime. On Linux the loader checks `JADEVIEW_LIBRARY`, then the executable's directory, then the system loader. Do not mix an older native runtime with the new ABI.
