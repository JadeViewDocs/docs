---
order: 5
---

# FAQ and Migration

## What changes when upgrading from v2 or v3.0.x?

| Old usage | v3.3.0 |
| --- | --- |
| Go import without `/v3` | `github.com/luoxueyousheng/JadeViewGo/v3` |
| Check readiness with the `app-ready` source ID | The source ID is `0`. Parse the JSON `ok` field. |
| Pass a Window ID to script, navigation, or IPC APIs | Get the WebView ID with `DefaultWebView(windowID)`. |
| `FrameStyle` | Use `NoFrame` and `TitleBarStyle` at creation; use `SetWindowFrame` to change the title bar. |
| `CORSAllowedOrigins` / `PostMessageAllowedOrigins` | Use `IPCAllowedOrigins`; legacy PostMessage forwarding was removed. |
| `window.jade` / `EventPostMessageReceived` | Import `jade` from the Web SDK and pair `jade.invoke()` with `RegisterIPCHandler`. |
| `javascript-result` event | Query and release the `RequestID` returned by `ExecuteJavaScript`. |
| JSON array in `MessageBoxParams.Buttons` | Pass a pipe-delimited string such as `"OK\|Cancel"`. |
| Boolean result from `SetWebviewPermissionHandler` | Use `SetWebviewPermissionDecisionHandler` to return default, allow, or deny. |
| Old tray or context-menu handle APIs | Use flat `MenuItem` entries, `PopupMenu`, and `SetContextMenu`. |

## Why do I get a DLL, SO, or ABI mismatch?

`v3.3.0` uses ABI `0x00030004`. Rebuild the application when changing ABI. On Windows check for an older DLL beside the EXE and for WebView2 Runtime. On Linux check `JADEVIEW_LIBRARY`, the SO architecture, and the system dependencies. Call `Preload()` to get the load error early.

## Why does Go compile but frontend IPC fail?

JadeView 3.3 no longer injects `window.jade`; import the Web SDK in the frontend. Check the channel name, handler registration timing, and `IPCAllowedOrigins`. For Vite, match the actual scheme, host, and port.

## Can I use @latest?

Yes, but that selects the latest Go module version. Pin `@v3.3.0` to reproduce this documentation. The GitHub Release Latest badge does not control Go version resolution.

## Does Linux require a C compiler?

Not for the default purego backend; the external SO and system runtime libraries are still required. The optional Linux amd64 `jadeview_cgo` backend requires a C toolchain.
