---
title: Scripts, Debugging, and Printing
order: 5
group:
  title: Pages
  order: 1.5
---

# Scripts, Debugging, and Printing

In JadeView, a **page** is a WebView instance. Page APIs use its **WebView ID**, which is distinct from the Window ID. Start with the WebView ID from [Create a Page](/en-US/docs/v3api/page/webview-api).

## Quick start: Change page text from the host

1. Open any test HTML page containing `<h1>Before</h1>` and wait for its successful load event.
2. From the host, pass that WebView ID to the helper. Check and release the returned request ID using the [request API](/en-US/docs/v3api).
3. **Expected result:** The heading in that page becomes “Ready”. Other pages are unchanged.

```c
#include "JadeView.h"

uint64_t mark_page_ready(uint32_t page_id) {
    return execute_webview_script(page_id,
        "document.querySelector('h1').textContent = 'Ready'");
}
```

![A host script changes the heading in the target page from Before to Ready](/screenshot/v3-page-tools.en.svg)

## Executing Scripts

### `execute_webview_script`

Injects and runs JavaScript in the page, returning a `uint64_t` request ID.

```c
uint64_t execute_webview_script(uint32_t webview_id, const char* script);
```

**Parameters:**

- `webview_id` `uint32_t` - Target WebView ID
- `script` `string` - JavaScript code to execute

**Result**: Query the [64-bit request result](/en-US/docs/v3api) (`get_request_result` / `free_request_result` / `release_request`). A nonzero request ID only means the request was accepted, not that the script succeeded; a script waits for the document of the preceding navigation, and results from before a page change or recreation are never written to the new instance. Title-bar internal scripts use a no-return action.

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

> Enable devtools for the view (`WebViewSettings.devtools`, or `enable_devmod` in `JadeView_init`).

### Open DevTools (`open_devtools`)

```c
int32_t open_devtools(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID
- **Return**: Only indicates the request was submitted (asynchronous fire-and-forget); always returns `1` and does not say whether DevTools actually opened

---

### Close DevTools (`close_devtools`)

```c
int32_t close_devtools(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID
- **Return**: Only indicates the request was submitted (asynchronous fire-and-forget); always returns `1` and does not say whether DevTools actually closed
- **Platform note**: Called on all platforms; a no-op on Windows / WebView2 (no error, still returns `1`)

---

### Check Whether DevTools Is Open (`is_devtools_open`)

```c
int32_t is_devtools_open(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID
- **Return**: `1` = open, `0` = closed

---

## Printing

### Print WebView Content (`jade_print`)

Opens the system print dialog for the current WebView content.

```c
int32_t jade_print(uint32_t window_id);
```

**Parameters:**

- `window_id` `uint32_t` - Pass the target **WebView ID** (the header keeps the parameter name `window_id`)

**Return:**

- Only indicates the request was submitted (asynchronous fire-and-forget); always returns `1` and does not say whether the dialog actually opened or printing succeeded

:::info{title="Platform support"}
Available on both Windows (WebView2) and Linux (WebKitGTK) — backed by wry's cross-platform `webview.print()`.
:::

---

## Runtime Information

### Get the WebView Version (`get_webview_version`)

Reads the installed **Microsoft WebView2 Runtime** version (not the JadeView version) into `buffer` (UTF-8 + `\0`).

```c
int32_t get_webview_version(char* buffer, size_t buffer_size);
```

Consistent with the description in [Tools API](/en-US/docs/v3api/system/tools-api).

---
