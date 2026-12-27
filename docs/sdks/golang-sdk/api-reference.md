---
order: 2
---

# API 参考

签名对应 JadeViewGo `v3.3.2`，导入 `github.com/luoxueyousheng/JadeViewGo/v3`，原生 ABI `0x00030004`。完整类型、字段与平台限制见 [Go 包文档](https://pkg.go.dev/github.com/luoxueyousheng/JadeViewGo/v3@v3.3.2) 和[原生头文件](https://github.com/luoxueyousheng/JadeViewGo/blob/v3.3.2/include/JadeView.h)。

- `WindowOptions`：`NoFrame`、`TitleBarStyle`、`CornerRadius`、`Splash` 等；标题栏样式包括 `TitleBarStyle.Default`、`Hidden`、`Overlay`、`OverlayRounded`。Windows 材质包括 `Backdrop.JadeMica`。
- `WebViewSettings`：`IPCAllowedOrigins`、`PreloadJS`、`ProfileName`、`ZoomFactor` 等。
- Go 接口可能返回 bool、ID 或数值状态。`StatusOK` 只适用于约定 `0` 表示成功的接口。

## 生命周期与 ABI

先注册 `app-ready`，再初始化。`Preload` 验证 ABI 和结构体布局。`RunMessageLoop` 阻塞到退出。`LastError` 须在发生失败的同一 OS 线程读取。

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

## Window：创建与外观

`CreateWindow` 返回 Window ID；`CreateEmptyWindow` 不创建默认视图。`nil` 配置采用原生默认值。`NoFrame` 与 `TitleBarStyle` 独立；`CornerRadius` 只在创建时设置。`SetWindowTitle(id, "")` 恢复跟随页面标题。Windows 自绘窗口边框支持 `#RRGGBB` / `#RRGGBBAA`，空字符串恢复默认。 创建无边框窗口时，把 `NoFrame: true` 写入传给 `CreateWindow` 的配置。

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

## WebView、布局与请求

页面操作使用 WebView ID。`WebViewBounds` 使用字符串布局表达式。`NavigateWebView`、`ReloadWebView` 和 `ExecuteWebViewScript` 返回 `RequestID`：零表示未受理，非零不代表执行成功。用 `GetRequestResult` 查询终态，再用 `ReleaseRequest` 释放记录。`NavigateWebViewWithHeaders` 接收自定义 HTTP 请求头的 JSON 字符串，布尔返回值只表示是否受理。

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

## 事件、IPC 与权限

事件快照可用 `TypedEvent.Clone()` 独立复制。`Off` 提交命名事件注销，由 SDK 清理请求；`OffWait`（命名事件）和 `UnsubscribeEvent`（结构化事件）由调用者查询注销是否完成。不要在被注销的回调内等待。`OffImmediate` 不返回完成请求。IPC 来源是 WebView ID。权限处理器应尽快返回 `PermissionDefault`、`PermissionAllow` 或 `PermissionDeny`。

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

## 对话框、通知、托盘与菜单

对话框归属用 Window ID。消息框 `Buttons` 用 `确定|取消` 分隔；文件对话框 `Properties` 仍是 JSON 数组字符串。异步对话框布尔值只表示是否受理。`MenuItem` 用字符串 ID、ParentID 建立层级，支持 `Dangerous`；托盘用 `PopupMenu`。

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

## 本地内容、资源与 JAPK

使用 `SetProtocolServicePath` 提供本地内容。资源默认采用 `ResourceControlled`，`ResourceNative` 仅在支持的 Windows 环境可用。签名包 ID 与系统挂载 ID 不同；先卸载，再注销。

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

## YAML 与系统工具

系统功能依赖目标平台；请检查返回值。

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
