---
title: 导航与历史
order: 4
group:
  title: 页面
  order: 1.5
---

# 导航与历史

在 JadeView 中，一个**页面**对应一个 WebView 实例。页面 API 使用 **WebView ID**，不是 Window ID。先从[创建页面](/docs/v3api/page/webview-api)取得 WebView ID。

## 快速上手：给页面加返回按钮

1. 在页面里打开第一个 URL，再用相同的 WebView ID 调用 `navigate_webview` 打开第二个可访问的 URL。
2. 等第二个地址加载成功后，用 `webview_can_go_back` 更新返回按钮的可用状态；按下按钮时，在事件回调外调用下面的函数。
3. **预期结果：** 只有该页面返回第一个地址，同一窗口的其他页面不受影响。

```c
#include "JadeView.h"

int32_t go_to_previous_page(uint32_t page_id) {
    if (!webview_can_go_back(page_id)) return 0;
    return webview_go_back(page_id);
}
```

![返回按钮让当前页面从第二个地址回到第一个地址](/screenshot/v3-page-navigation.svg)

## 导航接口

### 导航到 URL（`navigate_to_url`）

让指定视图打开另一个地址（http、file、自定义协议等）。

```c
int32_t navigate_to_url(uint32_t webview_id, const char* url, const char* headers_json);
```

- `webview_id` `uint32_t` - 目标 WebView ID
- `url` `string` - 要导航到的地址
- `headers_json` `string` (可选) - JSON 对象格式的请求头，如 `{"Authorization":"Bearer xxx","X-Custom":"value"}`。传入 `NULL` 或空字符串时不附加自定义请求头

---

### 后退（`webview_go_back`）

```c
int32_t webview_go_back(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID。
- **返回值**：`1` 表示指令已进入消息队列，`0` 表示参数无效或消息队列不可用。

---

### 前进（`webview_go_forward`）

```c
int32_t webview_go_forward(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID。
- **返回值**：`1` 表示指令已进入消息队列，`0` 表示参数无效或消息队列不可用。

---

### 查询是否可后退（`webview_can_go_back`）

```c
int32_t webview_can_go_back(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID。
- **返回值**：`1` 表示可以后退，`0` 表示不可以或视图不存在。

---

### 查询是否可前进（`webview_can_go_forward`）

```c
int32_t webview_can_go_forward(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID。
- **返回值**：`1` 表示可以前进，`0` 表示不可以或视图不存在。

---

### 使用说明

- 前进 / 后退操作的是 WebView 原生历史栈，对 `window.history.pushState` 产生的历史条目同样生效。
- `webview_can_go_back` / `webview_can_go_forward` 是同步查询，适合用于更新工具栏按钮状态。
- 页面刚创建且没有历史记录时，`webview_can_go_back()` 通常返回 `0`；建议在 `webview-did-finish-load` 之后再查询。
- 同步查询接口不要在事件回调内部调用，避免事件循环线程死锁。

```c
uint32_t window_id = create_webview_window("https://example.com/page-a", 0, NULL, NULL, NULL);
uint32_t view_id   = get_default_webview(window_id);

/* 等待 webview-did-finish-load 后再调用 */
if (webview_can_go_back(view_id)) {
    webview_go_back(view_id);
}

if (webview_can_go_forward(view_id)) {
    webview_go_forward(view_id);
}
```

---

### 刷新页面（`reload_webview_window`）

重新加载当前页，和用户按 F5 类似。

```c
int32_t reload_webview_window(uint32_t webview_id);
```

- `webview_id` `uint32_t` - 目标 WebView ID

---

### 异步导航与刷新（`navigate_webview` / `reload_webview`）

```c
uint64_t navigate_webview(uint32_t webview_id, const char* url);
uint64_t reload_webview(uint32_t webview_id);
```

返回 `uint64_t` 请求 ID，结果见[核心 API](/docs/v3api)。

---

### 设置网页缩放（`set_webview_zoom`）

整页缩放，例如 `1.0` 为 100%，`1.5` 为 150%。

```c
int32_t set_webview_zoom(uint32_t webview_id, double level);
```

- `webview_id` `uint32_t` - 目标 WebView ID
- `level` `double` - 缩放比例

---

### 清除浏览数据（`clear_browsing_data`）

清除指定视图的所有浏览数据（Cookie / 缓存 / LocalStorage 等）。

```c
int32_t clear_browsing_data(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID
- **返回值**：仅表示请求已提交（异步 fire-and-forget），恒返回 `1`；不代表浏览数据是否真正清除成功

---

### 查询页面 URL（`get_webview_url`）

```c
int32_t get_webview_url(uint32_t webview_id, char* buffer, int32_t buffer_size);
```

URL 以 UTF-8 字符串写入 `buffer`。调用失败时可用 [`jade_last_error_code`](/docs/v3api) 读取当前线程错误。

---
