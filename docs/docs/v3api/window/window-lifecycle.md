---
title: 关闭窗口
order: 9
group:
  title: 窗口
  order: 1
---

# 关闭窗口

## 教程：有未保存的内容时拦住关闭

1. 在宿主收到 `app-ready` 并创建编辑器窗口后，为它记住 Window ID，订阅 `window-closing`。
2. 编辑后把 `has_unsaved_changes` 设为 `1`；保存成功后设回 `0`。示例假定该标志在 GUI 线程更新。
3. 点击右上角关闭按钮或按 Alt+F4。未保存时窗口留下，保存后再试即正常关闭。

![关闭流程示意：关闭按钮触发关闭请求，宿主判断未保存状态，放行后收到关闭通知](/screenshot/v3-window-lifecycle.svg)

```c
#include "JadeView.h"

static uint32_t editor_window;
static int has_unsaved_changes = 1;

static const char* JADEVIEW_CALL before_close(uint32_t id, const char* event_data) {
    (void)event_data;
    if (id == editor_window && has_unsaved_changes) {
        return (const char*)(uintptr_t)1; /* 保留窗口 */
    }
    return NULL; /* 放行 */
}

uint32_t protect_editor(uint32_t window_id) {
    editor_window = window_id;
    return jade_on("window-closing", before_close);
}
```

用已创建的窗口 ID 调用 `protect_editor(window_id)`；返回 `0` 表示订阅失败。实际编辑器应在保存成功后清零。宿主主动调用 `close_window(window_id)` 会绕过这层拦截，因此应先处理保存，再调用。

## 关闭窗口

### 关闭窗口（`close_window`）

向 JadeView 提交宿主关闭请求，绕过 `window-closing` 拦截。返回 `1` 表示已受理，`0` 表示未受理。要等待实际关闭，请监听 `window-closed`。

```c
int32_t close_window(uint32_t window_id);
```

- `window_id` `uint32_t` - 目标 Window ID

#### 关闭流程

前端调用 `window.close()`、点击标题栏关闭按钮和按 Alt+F4 走同一条流程：

1. 先派发 `window-closing`（宿主可拦截，回调返回非空指针即阻止关闭，见 [事件类型](/docs/v3api/messaging/event-types)）；
2. 关闭窗口并派发 `window-closed`；
3. 最后一个窗口关闭时派发 `window-all-closed`。

:::info{title=说明}
- **标题栏关闭按钮可拦截**：与 `window.close()`、Alt+F4 一致，可被 `window-closing` 回调拦住。
- **`close_window()`**：走「程序化关闭」语义，绕过 `window-closing` 直接关闭窗口。
:::

**关闭来源与页面地址：** `window-closing` 回调的 `event_data` 区分来源——`{"source":"system"}` 表示用户发起（Alt+F4、系统关闭按钮、标题栏关闭按钮）；`{"source":"frontend","url":"<页面当前地址>"}` 表示由前端 `window.close()` 发起。页面地址由 JadeView 直接读取 WebView 当前地址得到，不采用页面自报值。

**兜底：** 窗口若未经正常关闭流程就被销毁，仍会补发 `window-closed`（以及所有窗口都关闭时的 `window-all-closed`）并清理窗口状态，宿主不会漏收关闭通知。

最大化或固定尺寸窗口仍保留标题栏按钮。
