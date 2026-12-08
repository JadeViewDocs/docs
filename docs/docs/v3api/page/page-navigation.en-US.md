---
title: Navigation and History
order: 4
group:
  title: Pages
  order: 1.5
---

# Navigation and History

In JadeView, a **page** is a WebView instance. Page APIs use its **WebView ID**, which is distinct from the Window ID. Start with the WebView ID from [Create a Page](/en-US/docs/v3api/page/webview-api).

## Quick start: Add a Back button

1. Open the first URL in a page, then call `navigate_webview` with a second reachable URL on the same WebView ID.
2. After it loads successfully, update the Back button from `webview_can_go_back`. When clicked, call the helper from outside the event callback.
3. **Expected result:** Only that page returns to the first URL. Other pages in the window do not navigate.

```c
#include "JadeView.h"

int32_t go_to_previous_page(uint32_t page_id) {
    if (!webview_can_go_back(page_id)) return 0;
    return webview_go_back(page_id);
}
```

![The Back button takes the current page from the second address to the first](/screenshot/v3-page-navigation.en.svg)

## Navigation Reference

### Navigate to a URL (`navigate_to_url`)

Loads another address (http, file, custom protocol, etc.) in the specified view.

```c
int32_t navigate_to_url(uint32_t webview_id, const char* url, const char* headers_json);
```

**Parameters:**

- `webview_id` `uint32_t` - Target WebView ID
- `url` `string` - Address to navigate to
- `headers_json` `string` (optional) - Request headers as a JSON object, e.g. `{"Authorization":"Bearer xxx","X-Custom":"value"}`. Passing `NULL` or an empty string adds no custom headers

---

### Go Back (`webview_go_back`)

```c
int32_t webview_go_back(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID.
- **Return**: `1` means the command entered the message queue, `0` means invalid arguments or an unavailable queue.

---

### Go Forward (`webview_go_forward`)

```c
int32_t webview_go_forward(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID.
- **Return**: `1` means the command entered the message queue, `0` means invalid arguments or an unavailable queue.

---

### Check Whether Back Is Possible (`webview_can_go_back`)

```c
int32_t webview_can_go_back(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID.
- **Return**: `1` if back navigation is possible, `0` if not or the view does not exist.

---

### Check Whether Forward Is Possible (`webview_can_go_forward`)

```c
int32_t webview_can_go_forward(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID.
- **Return**: `1` if forward navigation is possible, `0` if not or the view does not exist.

---

### Usage Notes

- Back / forward operate on the native WebView history stack, including entries created by `window.history.pushState`.
- `webview_can_go_back` / `webview_can_go_forward` are synchronous queries, suitable for updating toolbar button state.
- A freshly created page has no history, so `webview_can_go_back()` usually returns `0`; query after `webview-did-finish-load`.
- Do not call synchronous queries inside an event callback, to avoid deadlocking the event loop thread.

```c
uint32_t window_id = create_webview_window("https://example.com/page-a", 0, NULL, NULL, NULL);
uint32_t view_id   = get_default_webview(window_id);

/* Call after webview-did-finish-load */
if (webview_can_go_back(view_id)) {
    webview_go_back(view_id);
}

if (webview_can_go_forward(view_id)) {
    webview_go_forward(view_id);
}
```

---

### Reload the Page (`reload_webview_window`)

Reloads the current page, similar to pressing F5.

```c
int32_t reload_webview_window(uint32_t webview_id);
```

**Parameters:**

- `webview_id` `uint32_t` - Target WebView ID

An asynchronous variant, `reload_webview`, returns a `uint64_t` request ID; see [Async Requests](/en-US/docs/v3api).

---

### Set Page Zoom (`set_webview_zoom`)

Zooms the whole page; `1.0` is 100%, `1.5` is 150%.

```c
int32_t set_webview_zoom(uint32_t webview_id, double level);
```

**Parameters:**

- `webview_id` `uint32_t` - Target WebView ID
- `level` `double` - Zoom factor

---

### Clear Browsing Data (`clear_browsing_data`)

Clears all browsing data (cookies / cache / LocalStorage, etc.) for the specified view.

```c
int32_t clear_browsing_data(uint32_t webview_id);
```

- **Parameter**: `webview_id` `uint32_t`, target WebView ID
- **Return**: Only indicates the request was submitted (asynchronous fire-and-forget); always returns `1` and does not say whether the data was actually cleared

---

### Query the Page URL (`get_webview_url`)

```c
int32_t get_webview_url(uint32_t webview_id, char* buffer, int32_t buffer_size);
```

The URL is written to `buffer` as a UTF-8 string. On failure, read the current thread's error with [`jade_last_error_code`](/en-US/docs/v3api).

---

### Navigate (`navigate_webview`)

```c
uint64_t navigate_webview(uint32_t webview_id, const char* url);
```

### Reload (`reload_webview`)

```c
uint64_t reload_webview(uint32_t webview_id);
```

Returns a `uint64_t` request ID. See the [Core API](/en-US/docs/v3api) to check the result.
