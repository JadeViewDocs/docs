---
title: 页面布局
order: 3
group:
  title: 页面
  order: 1.5
---

# 页面布局

在 JadeView 中，一个**页面**对应一个 WebView 实例。页面 API 使用 **WebView ID**，不是 Window ID。

## 快速上手：一个窗口放左右两个网页

适合做双栏预览。先准备两个可访问的页面，例如标题分别为「左栏」「右栏」的本地网页。

```c
#include "JadeView.h"

/* 在收到成功的 app-ready 后调用；left_url、right_url 由宿主提供。 */
int open_split_view(const char *left_url, const char *right_url,
                    uint32_t *window, uint32_t *left, uint32_t *right) {
    const struct WebViewBounds lhs = { "0", "0", "50%", "100%" };
    const struct WebViewBounds rhs = { "50%", "0", "50%", "100%" };

    *window = create_window(0, NULL, NULL);
    if (*window == 0) return 0;

    *left  = add_webview(*window, left_url,  NULL, &lhs);
    *right = add_webview(*window, right_url, NULL, &rhs);
    if (*left != 0 && *right != 0) return 1; /* 已受理，不是 Ready */

    close_window(*window);
    return 0;
}
```

1. 保存三个 ID；`create_window` 不创建默认 WebView，左右页面使用各自的 ID。
2. 用 `get_webview_state(id, &state)` 检查两个视图均为 `JADE_STATE_READY`。如果还要确认网页加载成功，再看 `webview-did-finish-load` 的结果。
3. 将窗口拉宽。**预期结果：** 两栏始终各占客户区的一半；刷新右栏只需要把右侧 WebView ID 传给 `reload_webview`，不会刷新左栏。

![一个 Window ID，左右两个 WebView 分别有自己的 ID 和 50% 宽度](/screenshot/v3-page-webview.svg)

## 布局

### 布局结构（`WebViewBounds`）

```c
typedef struct WebViewBounds {
  const char *x;
  const char *y;
  const char *width;
  const char *height;
} WebViewBounds;
```

四个字段都是 **UTF-8 字符串**，不是数值。默认值为 `0, 0, 100%, 100%`。表达式支持：

| 写法 | 说明 |
| --- | --- |
| `100%` | 百分比 |
| `20px` | 逻辑像素 |
| `50%-20px` | 混合运算 |
| `calc` 风格表达式、括号、标量乘除 | 按表达式求值 |

约束与行为：

- `px` 为逻辑像素；窗口尺寸与 DPI 变化时会重新计算，初始布局与 resize 共用同一套计算逻辑，相同布局不重复调用原生设置。
- 宽高为负的动态结果**钳制为零**。
- 非法表达式**整组拒绝并保留旧布局**，不会出现部分字段生效。
- Windows 子 WebView 在创建时即计算并应用初始 CSS 布局，原生处理器及边界就绪后才开始初始导航；默认创建、增加和重建复用此流程。

---

### 设置布局（`set_webview_bounds`）

```c
uint64_t set_webview_bounds(uint32_t webview_id, const struct WebViewBounds* bounds);
```

返回 `uint64_t` 请求 ID，结果见[核心 API](/docs/v3api)。

```c
struct WebViewBounds b = {"10px", "0", "50%-20px", "100%"};
uint64_t rid = set_webview_bounds(view_id, &b);
```

---

### 查询布局（`get_webview_bounds` / `free_webview_bounds_result`）

```c
int32_t get_webview_bounds(uint32_t webview_id, struct WebViewBoundsResult* out);
void free_webview_bounds_result(struct WebViewBoundsResult* out);
```

返回**已应用布局的快照**，不等待 UI 线程；调用前把 `out` 中所有字符串指针置 `NULL`，复用结构体前必须先调用 `free_webview_bounds_result` 释放。

```c
typedef struct WebViewBoundsResult {
  struct WebViewBounds bounds;      /* 原始表达式（四个字符串） */
  struct LogicalRect logical;      /* 应用后的逻辑矩形 */
  struct PhysicalRect physical;    /* 应用后的物理矩形 */
} WebViewBoundsResult;

typedef struct LogicalRect {
  double x;  double y;  double width;  double height;
} LogicalRect;

typedef struct PhysicalRect {
  int32_t x;  int32_t y;  uint32_t width;  uint32_t height;
} PhysicalRect;
```

| 结构体 | 字段 | C 类型 |
| --- | --- | --- |
| `LogicalRect` | `x` / `y` / `width` / `height` | `double` |
| `PhysicalRect` | `x` / `y` | `int32_t` |
| `PhysicalRect` | `width` / `height` | `uint32_t` |
