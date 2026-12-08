---
title: 页面权限
order: 6
group:
  title: 页面
  order: 1.5
---

# 页面权限

<span id="网页权限-api"></span>

网页请求摄像头、麦克风、录屏、文件访问、剪贴板读取、地理位置、通知等权限时，主进程可通过统一处理器集中决定允许或拒绝。

## 注册处理器

```c
set_webview_permission_handler(permission_callback);
```

清除处理器：

```c
clear_webview_permission_handler();
```

## 回调签名

```c
int32_t JADEVIEW_CALL permission_callback(uint32_t webview_id, const char* event_data);
```

- `webview_id`：发起权限请求的 **WebView ID**。
- `event_data`：UTF-8 JSON，例如：

```json
{
  "webview_id": 1,
  "kind": "camera",
  "requestingUrl": "https://example.com/",
  "origin": "https://example.com",
  "isUserInitiated": true,
  "mediaTypes": ["video"]
}
```

## 权限类型

| `kind` | 含义 |
| --- | --- |
| `camera` | 摄像头 |
| `microphone` | 麦克风 |
| `display-capture` | 屏幕 / 窗口 / 标签页录制 |
| `file-system-access` | 文件系统访问，如 `showOpenFilePicker`、`showDirectoryPicker` |
| `clipboard-read` | 读取剪贴板 |
| `geolocation` | 地理位置 |
| `notifications` | 网页通知 |
| `midi` | MIDI 设备 |
| `sensors` | 传感器 |
| `local-fonts` | 本地字体访问 |
| `window-management` | 多窗口管理 |
| `pointer-lock` | 指针锁定 |
| `automatic-downloads` | 自动下载 |
| `autoplay` | 媒体自动播放 |
| `other` | 其它或未识别权限 |

## 回调返回值

回调返回的整数决定权限结果：

| 返回值 | 处理结果 |
| --- | --- |
| `0` | 使用浏览器默认行为 |
| `1` | 允许该权限 |
| `-1` | 拒绝该权限 |
| 其它值 | 拒绝该权限 |

未设置处理器时使用浏览器默认行为。

## 示例

```c
#include "JadeView.h"

static uint32_t preview_id = 0;

static int32_t JADEVIEW_CALL on_permission(uint32_t webview_id, const char *data) {
    (void)data;
    return preview_id != 0 && webview_id == preview_id ? -1 : 0;
}

/* 在预览页发出权限请求前，由宿主完成配置。 */
void protect_preview(uint32_t webview_id) {
    preview_id = webview_id;
    set_webview_permission_handler(on_permission);
}
```

此示例拒绝预览视图请求的所有权限，摄像头只用来验证效果。

### 验证步骤

1. 用支持摄像头 API 的 HTTPS 测试页创建预览 WebView，在用户点击测试按钮之前，用它的 WebView ID 调用 `protect_preview(view_id)`。
2. 在测试页按钮的点击处理器中调用 `navigator.mediaDevices.getUserMedia({ video: true })`，并捕获 Promise 错误。建议在有摄像头、且该站点没有预先保存权限决定的测试环境里验证。
3. **预期结果：** 预览视图的相机请求被拒绝，页面捕获拒绝错误（WebView2 通常为 `NotAllowedError`）；其它 WebView 保持浏览器默认策略。需要允许某个站点时，请解析回调 JSON，并核对 WebView ID、权限类型和可信来源，避免全局放行。

![预览 WebView 发出摄像头请求，宿主按 WebView ID 阻止，其他视图维持浏览器默认行为](/screenshot/v3-page-permission.svg)

## 平台支持

- Windows：完整支持 WebView2 权限类型，事件数据中的 `requestingUrl` 和 `origin` 可用。
- Linux：受 WebKitGTK 限制，`requestingUrl` 和 `origin` 可能为空；`file-system-access` 等 Windows 专属类型可能进入 `other`。

## 错误处理建议

- 权限回调是同步调用，不要在回调中长时间阻塞或执行耗时操作。
- 未设置处理器时使用浏览器默认行为；需要严格统一放行 / 拒绝时，请先调用 `set_webview_permission_handler`。
- 权限处理器在 GUI 线程内联同步调用，相关说明见 [事件类型](/docs/v3api/messaging/event-types#ipc-callback-returns)。
