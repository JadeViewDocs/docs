---
order: 2
---

# API Reference

Signatures are from JadeViewGo `v3.3.2`. Import `github.com/luoxueyousheng/JadeViewGo/v3`. The native ABI is `0x00030004`. See the [Go package documentation](https://pkg.go.dev/github.com/luoxueyousheng/JadeViewGo/v3@v3.3.2) and [native header](https://github.com/luoxueyousheng/JadeViewGo/blob/v3.3.2/include/JadeView.h) for complete types and platform restrictions.

- `WindowOptions` includes `NoFrame`, `TitleBarStyle`, `CornerRadius`, and `Splash`. Title bar styles include `TitleBarStyle.Default`, `Hidden`, `Overlay`, and `OverlayRounded`. Windows materials include `Backdrop.JadeMica`.
- `WebViewSettings` includes `IPCAllowedOrigins`, `PreloadJS`, `ProfileName`, and `ZoomFactor`.
- Functions may return a bool, an ID, or a numeric status. `StatusOK` applies to APIs that specify zero as success.

## Lifecycle and ABI

Register for `app-ready` before initialization. `Preload` checks the native ABI and layout. `RunMessageLoop` blocks until shutdown. Read `LastError` on the OS thread that made the failed call.

```go
func Preload() error
func GetABIInfo() (ABIInfo, error)
func Version() string
func Init(enableDevmod bool, logPath, dataDir, appName, appSignature string, singleInstance bool) bool
func RunMessageLoop()
func Exit()
func ExitWait(timeoutMs uint32) int32
func LastError() (code int32, message string)
func LastErrorCode() int32
func LastErrorMessage() string
```

## Windows: creation and appearance

`CreateWindow` returns a Window ID. `CreateEmptyWindow` omits the default view. A `nil` configuration uses native defaults. `NoFrame` and `TitleBarStyle` are independent. `CornerRadius` is creation-only. `SetWindowTitle(id, "")` resumes following the page title. Windows custom borders accept `#RRGGBB` / `#RRGGBBAA`; an empty string restores the default. For a frameless window, set `NoFrame: true` on the options passed to `CreateWindow`.

```go
func DefaultWindowOptions() WindowOptions
func CreateWindow(url string, parentID uint32, opts *WindowOptions, settings *WebViewSettings) uint32
func CreateEmptyWindow(parentID uint32, opts *WindowOptions) uint32
func CloseWindow(windowID uint32) bool
func GetWindowState(windowID uint32) (ObjectState, int32)
func GetWindowBounds(windowID uint32) (string, bool)
func GetWindowCount() uint32
func SetWindowTitle(windowID uint32, title string) bool
func SetWindowSize(windowID uint32, width, height int) bool
func SetWindowPosition(windowID uint32, x, y int) bool
func SetWindowMinSize(windowID uint32, width, height int) bool
func SetWindowMaxSize(windowID uint32, width, height int) bool
func SetWindowVisible(windowID uint32, visible bool) bool
func SetWindowFocus(windowID uint32) bool
func SetWindowAlwaysOnTop(windowID uint32, on bool) bool
func MinimizeWindow(windowID uint32) bool
func ToggleWindowMaximize(windowID uint32) bool
func SetWindowResizable(windowID uint32, resizable bool) bool
func SetWindowFullscreen(windowID uint32, fullscreen bool) bool
func SetWindowEnabled(windowID uint32, enabled bool) bool
func SetWindowLevel(windowID uint32, level string) bool
func SetWindowNoActivate(windowID uint32, noActivate bool) bool
func SetWindowIgnoreCursorEvents(windowID uint32, ignore bool) bool
func SetWindowSkipTaskbar(windowID uint32, skip bool) bool
func SetWindowContentProtection(windowID uint32, on bool) bool
func SetWindowProgress(windowID uint32, progress, state int) bool
func SetWindowFrame(windowID uint32, titleBarStyle string) bool
func SetWindowTitleBarStyle(windowID uint32, style TitlebarStyleOptions) bool
func SetWindowTitleBarComponents(windowID uint32, back, refresh, icon, minimize, maximize bool) bool
func SetWindowTheme(windowID uint32, theme string) bool
func GetWindowTheme(windowID uint32) int32
func SetWindowBackdrop(windowID uint32, backdropType string) bool
func SetWindowBackgroundColor(windowID uint32, colorHex string) bool
func SetWindowBorderColor(windowID uint32, colorHex string) bool
func RequestWindowRedraw(windowID uint32) bool
func FlashWindow(windowID uint32, count uint32) bool
func IsWindowFocused(windowID uint32) bool
func IsWindowFullscreen(windowID uint32) bool
func IsWindowMaximized(windowID uint32) bool
func IsWindowMinimized(windowID uint32) bool
func IsWindowVisible(windowID uint32) bool
func GetWindowHWND(windowID uint32) uintptr
func GetWindowID(hwnd uintptr) uint32
func ShowAboutDialog(windowID uint32) bool
```

## WebViews, layout, and requests

Page operations take a WebView ID. `WebViewBounds` uses string layout expressions. `NavigateWebView`, `ReloadWebView`, and `ExecuteWebViewScript` return a `RequestID`: zero means the request was rejected; nonzero does not mean it succeeded. Read the terminal state with `GetRequestResult` and free the record with `ReleaseRequest`. `NavigateWebViewWithHeaders` accepts a JSON string for custom HTTP headers and returns acceptance only.

```go
func DefaultWebViewSettings() WebViewSettings
func GetDefaultWebView(windowID uint32) uint32
func SetDefaultWebView(windowID, webviewID uint32) bool
func GetWebViewParentWindow(webviewID uint32) uint32
func GetWindowWebViews(windowID uint32) ([]uint32, int32)
func CreateWebView(url string, settings *WebViewSettings) uint32
func AddWebView(windowID uint32, url string, settings *WebViewSettings, bounds *WebViewBounds) uint32
func AttachWebView(windowID, webviewID uint32, bounds *WebViewBounds) RequestID
func DestroyWebView(webviewID uint32) RequestID
func RecreateWebView(webviewID uint32, url string, settings *WebViewSettings) RequestID
func GetWebViewState(webviewID uint32) (ObjectState, int32)
func SetWebViewBounds(webviewID uint32, bounds *WebViewBounds) RequestID
func GetWebViewBounds(webviewID uint32) (WebViewLayout, int32)
func SetWebViewVisible(webviewID uint32, visible bool) RequestID
func FocusWebView(webviewID uint32) RequestID
func NavigateWebView(webviewID uint32, url string) RequestID
func ReloadWebView(webviewID uint32) RequestID
func ExecuteWebViewScript(webviewID uint32, script string) RequestID
func GetRequestResult(id RequestID) (RequestResult, int32)
func ReleaseRequest(id RequestID) int32
func NavigateWebViewWithHeaders(webviewID uint32, url, headersJSON string) bool
func GetWebViewURL(webviewID uint32) (string, bool)
func GetWebViewVersion() (string, bool)
func WebViewGoBack(webviewID uint32) bool
func WebViewGoForward(webviewID uint32) bool
func WebViewCanGoBack(webviewID uint32) bool
func WebViewCanGoForward(webviewID uint32) bool
func SetWebViewZoom(webviewID uint32, level float64) bool
func OpenWebViewDevTools(webviewID uint32) bool
func CloseWebViewDevTools(webviewID uint32) bool
func IsWebViewDevToolsOpen(webviewID uint32) bool
func ClearWebViewBrowsingData(webviewID uint32) bool
```

## Events, IPC, and permissions

Use `TypedEvent.Clone()` for an independent copy. `Off` submits named-event removal and the SDK cleans up its request. `OffWait` (named) and `UnsubscribeEvent` (structured) let the caller track completion; do not wait inside the callback being removed. `OffImmediate` has no completion request. IPC uses a WebView ID. Permission handlers should promptly return `PermissionDefault`, `PermissionAllow`, or `PermissionDeny`.

```go
func On(event string, handler EventHandler) (uint32, bool)
func Off(event string, cbID uint32) bool
func OffWait(event string, cbID uint32) RequestID
func OffImmediate(event string, id uint32) bool
func OnAppEvent(eventType EventType, h TypedEventHandler) SubscriptionID
func OnWindowEvent(windowID uint32, eventType EventType, h TypedEventHandler) SubscriptionID
func OnWebViewEvent(viewID uint32, eventType EventType, h TypedEventHandler) SubscriptionID
func UnsubscribeEvent(id SubscriptionID) RequestID
func RegisterIPCHandler(channel string, handler EventHandler) bool
func SendIPCMessage(webviewID uint32, messageType, messageContent string) bool
func SetWebViewPermissionDecisionHandler(handler PermissionDecisionHandler) bool
func ClearWebViewPermissionHandler() bool
```

## Dialogs, notifications, tray, and menus

A dialog owner is a Window ID. Message box `Buttons` uses pipe-delimited text such as `OK|Cancel`. File-dialog `Properties` still uses a JSON array string. Async dialog bools indicate acceptance. `MenuItem` uses string IDs and parent IDs and supports `Dangerous`. Use `PopupMenu` for tray menus.

```go
func ShowOpenDialog(p FileDialogParams) string
func ShowSaveDialog(p FileDialogParams) string
func ShowMessageBox(p MessageBoxParams) string
func ShowErrorBox(windowID uint32, title, content string) bool
func ShowOpenDialogAsync(p FileDialogParams, handler DialogResultHandler) bool
func ShowSaveDialogAsync(p FileDialogParams, handler DialogResultHandler) bool
func ShowMessageBoxAsync(p MessageBoxParams, handler DialogResultHandler) bool
func ShowNotification(p NotificationParams) bool
func TrayCreate() uint32
func TrayDestroy(trayID uint32) bool
func TraySetVisible(trayID uint32, visible bool) bool
func TraySetTooltip(trayID uint32, tooltip string) bool
func TraySetIconFromFile(trayID uint32, iconPath string) bool
func TraySetIconFromData(trayID uint32, data []byte) bool
func PopupMenu(windowID uint32, items []MenuItem, position *MenuPosition) bool
func SetApplicationMenu(items []MenuItem) bool
func SetWindowMenu(windowID uint32, items []MenuItem) bool
func SetWebViewContextMenu(webviewID uint32, items []ContextMenuItem) bool
func ClearWebViewContextMenu(view uint32) bool
```

## Local content, resources, and JAPK

Use `SetProtocolServicePath` to serve local content. Delivery defaults to `ResourceControlled`. `ResourceNative` is available only on supported Windows setups. Archive IDs and system mount IDs are distinct; unmount before unregistering.

```go
func SetProtocolServicePath(rootPath string, hotReload bool) (string, bool)
func RegisterResource(path string, webviewID, ttlSeconds uint32) (string, bool)
func RegisterResourceEx(path string, view, ttl uint32, options *ResourceOptions) (string, bool)
func UnregisterResource(tokenOrURL string) bool
func ClearWebViewResources(webviewID uint32) int32
func GetFileIcon(path string, size int, webviewID, ttlSeconds uint32) (string, bool)
func GetResourceCapabilities(view uint32) (ResourceCapabilities, int32)
func GetResourceDeliveryInfo(url string, view uint32) (ResourceDeliveryInfo, int32)
func GetResourceDeliveryMode(url string, view uint32) (ResourceMode, int32)
func LoadFromBytes(data []byte) int32
func IsLoaded() bool
func GetAppSignature() string
func GetSignatureInfo() string
func Unload() int32
func RegisterJAPK(path string) JAPKArchiveID
func RegisterLoadedJAPK() JAPKArchiveID
func MountJAPK(id JAPKArchiveID, root string) JAPKMountID
func UnmountJAPK(id JAPKMountID) int32
func UnregisterJAPK(id JAPKArchiveID) int32
func GetJAPKMountCapabilities() (JAPKMountCapabilities, int32)
func GetJAPKMountRoot(id JAPKMountID) (string, bool)
func GetJAPKMountState(id JAPKMountID) (JAPKMountState, int32)
```

## YAML and system utilities

System features depend on the target platform. Check return values.

```go
func ClearDataDirectory(confirmToken string) bool
func ClipboardReadText() (string, bool)
func ClipboardWriteText(text string) bool
func GetCursorPosition() (string, bool)
func GetDisplaysInfo() (string, bool)
func GetLocale() (string, bool)
func GetLoginAutostart() bool
func GetPath(name string) (string, bool)
func GetPrinterList() (string, int32, bool)
func IsWindows11() bool
func NTPNow(server string) int64
func PrintWebView(webviewID uint32) bool
func PrintFile(filePath string) bool
func RegisterFileAssociation(extension, friendlyName string) bool
func RegisterGlobalHotkey(modifiers, vk uint32) uint32
func RegisterURLScheme(scheme string) bool
func SetLoginAutostart(enable bool, args string) bool
func SmartConvertEncoding(input []byte, targetEncoding string) (string, string, bool)
func UnregisterFileAssociation(extension string) bool
func UnregisterGlobalHotkey(hotkeyID uint32) bool
func UnregisterURLScheme(scheme string) bool
func YAMLClear(fileName string) bool
func YAMLDelete(fileName, keyPath string) int32
func YAMLDeleteFile(fileName string) int32
func YAMLGet(fileName, keyPath string) (string, bool)
func YAMLGetAll(fileName string) (string, bool)
func YAMLGetStr(fileName, keyPath string) (string, bool)
func YAMLHas(fileName, keyPath string) bool
func YAMLKeys(fileName, keyPath string) (string, bool)
func YAMLLen(fileName, keyPath string) int32
func YAMLSet(fileName, keyPath, value string) int32
func YAMLSetStr(fileName, keyPath, value string) int32
```
