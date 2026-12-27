---
order: 5
---

# 常见问题与迁移

## 升级到 v3.3.2 需要改什么？

- Go 导入路径保留 `/v3`，并用新版 SDK 重新编译宿主。窗口操作使用 `SetWindowTitle`、`CloseWindow` 等明确的名称，旧 Go 接口名不再导出。
- 用 `GetDefaultWebView(windowID)` 取得导航、脚本和 IPC 所需的 WebView ID；反向查找用 `GetWebViewParentWindow(webviewID)`。两者都是 `uint32`，但不可混用。
- 无边框窗口用 `CreateWindow` 创建，在 `WindowOptions` 中设置 `NoFrame: true`。标题栏单独用 `TitleBarStyle` 配置，运行时可用 `SetWindowFrame` 切换标题栏。
- 需要确认导航、重载和脚本执行结果时，使用 `NavigateWebView`、`ReloadWebView`、`ExecuteWebViewScript`。用 `GetRequestResult` 查询，用 `ReleaseRequest` 释放记录。
- 外部 IPC 来源通过 `IPCAllowedOrigins` 配置；前端用 Web SDK 的 `jade.invoke()`，宿主用 `RegisterIPCHandler`。网页权限用 `SetWebViewPermissionDecisionHandler` 返回默认、允许或拒绝。
- 消息框 `MessageBoxParams.Buttons` 用竖线分隔，例如 `"确定|取消"`。菜单使用扁平 `MenuItem`，托盘使用 `PopupMenu`，页面右键菜单使用 `SetWebViewContextMenu`。

## 为什么报 DLL/SO 或 ABI 不匹配？

`v3.3.2` 使用 ABI `0x00030004`。不要只为旧程序更换新运行库，也不要让旧 DLL 覆盖新 EXE 内嵌的库。Windows 检查 EXE 同目录的 DLL 和 WebView2 Runtime。Linux 检查 `JADEVIEW_LIBRARY`、SO 架构和系统依赖。优先执行 `Preload()` 获取加载错误。

## 为什么 Go 能编译但页面 IPC 不通？

JadeView 3.3 不注入 `window.jade`；前端必须导入 Web SDK。检查通道名、宿主注册时机和 `IPCAllowedOrigins`。Vite 开发地址的协议、主机和端口都要与配置一致。

## 能否直接用 @latest？

可以，但这会选择 Go 模块当前最新版本。如果需要完全复现本文档，固定 `@v3.3.2`；GitHub Release 的 Latest 标记不是 Go 版本解析规则。

## Linux 运行是否需要 C 编译器？

默认 purego 路径不需要；运行时仍需要系统库与外置 SO。只有显式构建旧 `jadeview_cgo` 后端才需要 C 工具链，该后端限 Linux amd64。
