---
title: 页面生命周期
order: 2
group:
  title: 页面
  order: 1.5
---

# 页面生命周期

在 JadeView 中，一个**页面**对应一个 WebView 实例。页面 API 使用 **WebView ID**，不是 Window ID。先从[创建页面](/docs/v3api/page/webview-api)取得 WebView ID。

## 快速上手：隐藏并恢复页面

1. 等页面 Ready 后，传入它的 WebView ID 和 `0`，让页面隐藏。
2. 等隐藏请求完成后，再传 `1` 恢复显示；如果要让它接收键盘输入，再调用 `focus_webview`。
3. **预期结果：** 只有目标页面隐藏再出现，窗口一直保留。返回非零值是请求 ID，需[查询请求结果](/docs/v3api)确认操作完成。

```c
#include "JadeView.h"

uint64_t show_page(uint32_t page_id, int32_t visible) {
    return set_webview_visible(page_id, visible);
}
```

![隐藏与恢复同一页面时，宿主窗口始终保持打开](/screenshot/v3-page-lifecycle.svg)

## 视图生命周期

以下操作除查询类接口外，返回值都是 `uint64_t` 请求 ID，结果见[核心 API](/docs/v3api)。

### 销毁视图（`destroy_webview`）

```c
uint64_t destroy_webview(uint32_t webview_id);
```

销毁指定 WebView。若它是窗口的默认视图，默认关联会被清空而不自动改选其它实例。

---

### 重建视图（`recreate_webview`）

```c
uint64_t recreate_webview(uint32_t webview_id, const char* url, const struct WebViewSettings* settings);
```

用新的 URL / 设置重建视图。换页或重建前的旧请求结果不能写入新实例。

---

### 显示 / 隐藏（`set_webview_visible`）

```c
uint64_t set_webview_visible(uint32_t webview_id, int32_t visible);
```

`visible` 传 `0` / `1`。

---

### 聚焦（`focus_webview`）

```c
uint64_t focus_webview(uint32_t webview_id);
```

---
