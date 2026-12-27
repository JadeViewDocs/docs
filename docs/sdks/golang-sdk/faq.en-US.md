---
order: 5
---

# FAQ and Migration

## What should I change when upgrading to v3.3.2?

- Keep `/v3` in Go imports. Rebuild the host with this SDK: window operations use explicit names such as `SetWindowTitle` and `CloseWindow`. Previous Go API names are not exported.
- Use `GetDefaultWebView(windowID)` before passing an ID to navigation, scripts, or IPC. Use `GetWebViewParentWindow(webviewID)` to go the other way. Both IDs are `uint32`, but they are not interchangeable.
- Use `CreateWindow` with `WindowOptions.NoFrame` set to `true` for a frameless window. Configure the title bar separately with `TitleBarStyle`; use `SetWindowFrame` to switch the title bar at runtime.
- Use `NavigateWebView`, `ReloadWebView`, and `ExecuteWebViewScript` for operations whose completion you need to track. Read the result with `GetRequestResult` and free the record with `ReleaseRequest`.
- Configure external IPC origins with `IPCAllowedOrigins` and pair the Web SDK's `jade.invoke()` with `RegisterIPCHandler`. Use `SetWebViewPermissionDecisionHandler` for default, allow, or deny decisions.
- Set `MessageBoxParams.Buttons` to pipe-delimited text such as `"OK|Cancel"`. Build menus with flat `MenuItem` entries and use `PopupMenu` for the tray or `SetWebViewContextMenu` for page context menus.

## Why do I get a DLL, SO, or ABI mismatch?

`v3.3.2` uses ABI `0x00030004`. Rebuild the application when changing ABI. On Windows check for an older DLL beside the EXE and for WebView2 Runtime. On Linux check `JADEVIEW_LIBRARY`, the SO architecture, and the system dependencies. Call `Preload()` to get the load error early.

## Why does Go compile but frontend IPC fail?

JadeView 3.3 no longer injects `window.jade`; import the Web SDK in the frontend. Check the channel name, handler registration timing, and `IPCAllowedOrigins`. For Vite, match the actual scheme, host, and port.

## Can I use @latest?

Yes, but that selects the latest Go module version. Pin `@v3.3.2` to reproduce this documentation. The GitHub Release Latest badge does not control Go version resolution.

## Does Linux require a C compiler?

Not for the default purego backend; the external SO and system runtime libraries are still required. The optional Linux amd64 `jadeview_cgo` backend requires a C toolchain.
