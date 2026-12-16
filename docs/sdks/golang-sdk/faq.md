---
order: 5
---

# 常见问题与迁移

## 从 v2 或 v3.0.x 升级需要改什么？

| 旧写法 | v3.3.0 |
| --- | --- |
| 无 `/v3` 的 Go 导入路径 | `github.com/luoxueyousheng/JadeViewGo/v3` |
| 用 `app-ready` 的来源 ID 判断初始化成功 | 来源 ID 为 `0`，解析 JSON 的 `ok` |
| 用 Window ID 调脚本、导航或 IPC | 先用 `DefaultWebView(windowID)` 获取 WebView ID |
| `FrameStyle` | 创建时用 `NoFrame` 和 `TitleBarStyle`；运行时用 `SetWindowFrame` 切换标题栏 |
| `CORSAllowedOrigins` / `PostMessageAllowedOrigins` | 只保留 `IPCAllowedOrigins`；旧 PostMessage 事件已移除 |
| `window.jade` / `EventPostMessageReceived` | 导入 Web SDK 的 `jade`，用 `jade.invoke()` 与 `RegisterIPCHandler` 对接 |
| `javascript-result` | 使用 `ExecuteJavaScript` 返回的 `RequestID`，查询后释放 |
| `MessageBoxParams.Buttons` 为 JSON 数组 | 传 `"确定\|取消"` |
| `SetWebviewPermissionHandler` 的布尔结果 | `SetWebviewPermissionDecisionHandler` 返回默认、允许或拒绝 |
| 旧托盘与右键菜单句柄 API | 扁平 `MenuItem`、`PopupMenu` 和 `SetContextMenu` |

## 为什么报 DLL/SO 或 ABI 不匹配？

`v3.3.0` 使用 ABI `0x00030004`。不要只为旧程序更换新运行库，也不要让旧 DLL 覆盖新 EXE 内嵌的库。Windows 检查 EXE 同目录的 DLL 和 WebView2 Runtime。Linux 检查 `JADEVIEW_LIBRARY`、SO 架构和系统依赖。优先执行 `Preload()` 获取加载错误。

## 为什么 Go 能编译但页面 IPC 不通？

JadeView 3.3 不注入 `window.jade`；前端必须导入 Web SDK。检查通道名、宿主注册时机和 `IPCAllowedOrigins`。Vite 开发地址的协议、主机和端口都要与配置一致。

## 能否直接用 @latest？

可以，但这会选择 Go 模块当前最新版本。如果需要完全复现本文档，固定 `@v3.3.0`；GitHub Release 的 Latest 标记不是 Go 版本解析规则。

## Linux 运行是否需要 C 编译器？

默认 purego 路径不需要；运行时仍需要系统库与外置 SO。只有显式构建旧 `jadeview_cgo` 后端才需要 C 工具链，该后端限 Linux amd64。
