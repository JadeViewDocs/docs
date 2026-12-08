---
title: Page Layout
order: 3
group:
  title: Pages
  order: 1.5
---

# Page Layout

In JadeView, a **page** is a WebView instance. Page APIs use its **WebView ID**, which is distinct from the Window ID.

## Quick start: Put two pages side by side in one window

For a split preview, prepare two reachable pages, for example local pages with “Left pane” and “Right pane” headings.

```c
#include "JadeView.h"

/* Call after a successful app-ready. The host supplies both URLs. */
int open_split_view(const char *left_url, const char *right_url,
                    uint32_t *window, uint32_t *left, uint32_t *right) {
    const struct WebViewBounds lhs = { "0", "0", "50%", "100%" };
    const struct WebViewBounds rhs = { "50%", "0", "50%", "100%" };

    *window = create_window(0, NULL, NULL);
    if (*window == 0) return 0;

    *left  = add_webview(*window, left_url,  NULL, &lhs);
    *right = add_webview(*window, right_url, NULL, &rhs);
    if (*left != 0 && *right != 0) return 1; /* Accepted, not Ready. */

    close_window(*window);
    return 0;
}
```

1. Keep all three IDs. `create_window` does not create a default WebView; each pane has its own ID.
2. Call `get_webview_state(id, &state)` and check that both views reach `JADE_STATE_READY`. To confirm that a page loaded successfully, also check the `webview-did-finish-load` result.
3. Make the window wider. **Expected result:** Each pane still occupies half the client width. Calling `reload_webview` with the right WebView ID refreshes only the right pane.

![One Window ID contains two WebViews, each with its own ID and 50 percent width](/screenshot/v3-page-webview.en.svg)

## Layout Structure

```c
typedef struct WebViewBounds {
  const char *x;
  const char *y;
  const char *width;
  const char *height;
} WebViewBounds;
```

All four fields are **UTF-8 strings**, not numbers. The default is `0, 0, 100%, 100%`. Supported expressions:

| Syntax | Meaning |
| --- | --- |
| `100%` | Percentage |
| `20px` | Logical pixels |
| `50%-20px` | Mixed arithmetic |
| `calc`-style expressions, parentheses, scalar multiply/divide | Evaluated as an expression |

Constraints and behavior:

- `px` means logical pixels; bounds are recalculated on window resize and DPI changes. Initial layout and resize share the same calculation, and an unchanged layout does not call the native setter again.
- Negative dynamic width / height results are **clamped to zero**.
- An invalid expression **rejects the whole group and keeps the previous layout**; no partial field takes effect.
- On Windows, a child WebView computes and applies its initial CSS layout at creation time, and starts the initial navigation only after the native handler and bounds are ready; default creation, adding and recreation all reuse this flow.

```c
struct WebViewBounds b = {"10px", "0", "50%-20px", "100%"};
uint64_t rid = set_webview_bounds(view_id, &b);
```

---

## Set Bounds (`set_webview_bounds`)

```c
uint64_t set_webview_bounds(uint32_t webview_id, const struct WebViewBounds* bounds);
```

Returns a `uint64_t` request ID. See the [Core API](/en-US/docs/v3api) to check the result.

## Query Bounds (`get_webview_bounds` / `free_webview_bounds_result`)

```c
int32_t get_webview_bounds(uint32_t webview_id, struct WebViewBoundsResult* out);
void free_webview_bounds_result(struct WebViewBoundsResult* out);
```

Returns a **snapshot of the applied bounds** without waiting for the UI thread. Initialize all string pointers in `out` to `NULL`, and call `free_webview_bounds_result` before reusing the struct.

```c
typedef struct WebViewBoundsResult {
  struct WebViewBounds bounds;      /* Original expressions (four strings) */
  struct LogicalRect logical;      /* Applied logical rectangle */
  struct PhysicalRect physical;    /* Applied physical rectangle */
} WebViewBoundsResult;

typedef struct LogicalRect {
  double x;  double y;  double width;  double height;
} LogicalRect;

typedef struct PhysicalRect {
  int32_t x;  int32_t y;  uint32_t width;  uint32_t height;
} PhysicalRect;
```

| Struct | Fields | C type |
| --- | --- | --- |
| `LogicalRect` | `x` / `y` / `width` / `height` | `double` |
| `PhysicalRect` | `x` / `y` | `int32_t` |
| `PhysicalRect` | `width` / `height` | `uint32_t` |
