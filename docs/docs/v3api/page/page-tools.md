---
title: 脚本、调试与打印
order: 5
group:
  title: 页面
  order: 1.5
---

# 脚本、调试与打印

在 JadeView 中，一个**页面**对应一个 WebView 实例。页面 API 使用 **WebView ID**，不是 Window ID。先从[创建页面](/docs/v3api/page/webview-api)取得 WebView ID。

## 快速上手：从宿主修改页面文字

1. 打开包含 `<h1>Before</h1>` 的测试 HTML，并等待加载成功事件。
2. 从宿主把该页面的 WebView ID 传给下面的函数，通过[请求 API](/docs/v3api)检查结果并释放请求 ID。
3. **预期结果：** 目标页面标题变为「Ready」，同窗口的其他页面不变。

```c
#include "JadeView.h"

uint64_t mark_page_ready(uint32_t page_id) {
    return execute_webview_script(page_id,
        "document.querySelector('h1').textContent = 'Ready'");
}
```

![宿主执行脚本后，目标页面的标题从 Before 变为 Ready](/screenshot/v3-page-tools.svg)

## 执行脚本

### `execute_webview_script`

往页面里注入并执行一段 JavaScript，返回 `uint64_t` 请求 ID。

```c
uint64_t execute_webview_script(uint32_t webview_id, const char* script);
```

- `webview_id` `uint32_t` - 目标 WebView ID
- `script` `string` - 要执行的 JavaScript 代码

**结果**：通过 [64 位请求结果](/docs/v3api) 查询（`get_request_result` / `free_request_result` / `release_request`）。非零请求 ID 只表示请求已受理，不代表脚本执行成功；脚本跟随前置导航等待对应文档，换页或重建后的旧结果不会写入新实例。标题栏内部脚本使用无返回值动作。

```c
struct JadeRequestResult r = {0};
uint64_t rid = execute_webview_script(view_id, "1 + 1");
if (get_request_result(rid, &r) == JADE_OK) {
    /* r.state / r.error_code / r.message */
    free_request_result(&r);
}
release_request(rid);
```

---

## DevTools

> 需在创建视图时启用 devtools（`WebViewSettings.devtools`，或 `JadeView_init` 的 `enable_devmod`）。

### 打开 DevTools（`open_devtools`）

```c
int32_t open_devtools(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID
- **返回值**：仅表示请求已提交（异步 fire-and-forget），恒返回 `1`；不代表 DevTools 是否真正打开

---

### 关闭 DevTools（`close_devtools`）

```c
int32_t close_devtools(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID
- **返回值**：仅表示请求已提交（异步 fire-and-forget），恒返回 `1`；不代表 DevTools 是否真正关闭
- **平台说明**：所有平台都会调用，Windows / WebView2 上为 no-op（不报错、仍返回 `1`）

---

### 查询 DevTools 是否打开（`is_devtools_open`）

```c
int32_t is_devtools_open(uint32_t webview_id);
```

- **参数**：`webview_id` `uint32_t`，目标 WebView ID
- **返回值**：`1` = 已打开，`0` = 未打开

---

## 打印

### 打印 WebView 内容（`jade_print`）

打开系统标准打印对话框，打印当前 WebView 内容。

```c
int32_t jade_print(uint32_t window_id);
```

- `window_id` `uint32_t` - 传入目标 **WebView ID**（头文件参数名沿用 `window_id`）
- **返回值**：仅表示请求已提交（异步 fire-and-forget），恒返回 `1`；不代表打印对话框真正弹出或打印成功

:::info{title=平台支持}
Windows（WebView2）与 Linux（WebKitGTK）均可用——底层走 wry 跨平台的 `webview.print()`。
:::

---

## 运行时信息

### 获取 WebView 版本（`get_webview_version`）

读出本机安装的 **Microsoft WebView2 运行时**版本号（不是 JadeView 版本）。写入 `buffer`（UTF-8 + `\0`）。

```c
int32_t get_webview_version(char* buffer, size_t buffer_size);
```

与 [工具 API](/docs/v3api/system/tools-api) 中的说明一致。

---
