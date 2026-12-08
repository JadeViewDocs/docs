---
title: Page Lifecycle
order: 2
group:
  title: Pages
  order: 1.5
---

# Page Lifecycle

In JadeView, a **page** is a WebView instance. Page APIs use its **WebView ID**, which is distinct from the Window ID. Start with the WebView ID from [Create a Page](/en-US/docs/v3api/page/webview-api).

## Quick start: Hide and restore a page

1. After the page is Ready, call the helper below with its WebView ID and pass `0` to hide it.
2. After the hide request completes, call it again with `1`, then call `focus_webview` if the page should receive keyboard input.
3. **Expected result:** Only the selected page disappears and reappears. The window stays open. A nonzero return value is a request ID; [check the request result](/en-US/docs/v3api) before treating the operation as complete.

```c
#include "JadeView.h"

uint64_t show_page(uint32_t page_id, int32_t visible) {
    return set_webview_visible(page_id, visible);
}
```

![Hiding and restoring the same page leaves the host window open](/screenshot/v3-page-lifecycle.en.svg)

## Page operations

The operations below return a `uint64_t` request ID. See [Core API](/en-US/docs/v3api) for checking results.

## Show / Hide (`set_webview_visible`)

```c
uint64_t set_webview_visible(uint32_t webview_id, int32_t visible);
```

Pass `0` / `1` for `visible`.

## Focus (`focus_webview`)

```c
uint64_t focus_webview(uint32_t webview_id);
```

## Destroy / Recreate (`destroy_webview` / `recreate_webview`)

```c
uint64_t destroy_webview(uint32_t webview_id);
uint64_t recreate_webview(uint32_t webview_id, const char* url, const struct WebViewSettings* settings);
```

---
