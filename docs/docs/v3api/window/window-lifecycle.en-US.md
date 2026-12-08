---
title: Close and Count Windows
order: 9
group:
  title: Windows
  order: 1
---

# Close and Count Windows

## Tutorial: Keep a window open while it has unsaved changes

1. After `app-ready`, create the editor window, keep its Window ID and subscribe to `window-closing`.
2. Set `has_unsaved_changes` to `1` when a document changes and to `0` after it saves. This example assumes the flag is updated on the GUI thread.
3. Click the title-bar Close button or press Alt+F4. The window stays open while edits are unsaved and closes normally after you save and try again.

![Close flow: the Close button requests closing, the host checks for unsaved edits, and JadeView reports the completed close](/screenshot/v3-window-lifecycle.en.svg)

```c
#include "JadeView.h"

static uint32_t editor_window;
static int has_unsaved_changes = 1;

static const char* JADEVIEW_CALL before_close(uint32_t id, const char* event_data) {
    (void)event_data;
    if (id == editor_window && has_unsaved_changes) {
        return (const char*)(uintptr_t)1; /* Keep the window open. */
    }
    return NULL; /* Allow closing. */
}

uint32_t protect_editor(uint32_t window_id) {
    editor_window = window_id;
    return jade_on("window-closing", before_close);
}
```

Call `protect_editor(window_id)` with the ID of the window you created; `0` means the subscription failed. In a real editor, clear the flag after a successful save. The host's `close_window(window_id)` bypasses this check, so handle unsaved changes before calling it.

## Closing and Counting

### Close the Window

Queues a close from the host, bypassing `window-closing`. Returns `1` if accepted or `0` if rejected. Listen for `window-closed` to know when the window is actually gone.

```c
int32_t close_window(uint32_t window_id);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id

#### Close Flow

Calling `window.close()` in the page, clicking the title-bar Close button and pressing Alt+F4 share one flow:

1. Dispatch `window-closing` first (the host can intercept it; return a non-null pointer from the callback to block closing — see [Event Types](/en-US/docs/v3api/messaging/event-types));
2. Close the window and dispatch `window-closed`;
3. When the last window closes, dispatch `window-all-closed`.

:::info{title=Notes}
- The title-bar close button can be intercepted by the `window-closing` callback, like `window.close()` and Alt+F4.
- `close_window()` uses "programmatic close" semantics and **bypasses `window-closing`**, closing the window directly.
:::

**Close source and page URL:** the `event_data` of the `window-closing` callback now distinguishes the source — `{"source":"system"}` means user-initiated (Alt+F4, system close button, title-bar close button); `{"source":"frontend","url":"<page's current URL>"}` means initiated by the frontend `window.close()`. The page URL is read directly from the WebView's current address by JadeView, not taken from a value the page reports.

**Fallback:** if a window is destroyed for any reason without going through the normal close flow, `window-closed` (and `window-all-closed` when all windows are closed) is still emitted afterward and the window state is cleaned up, so the host will not miss the close notification.

***

### Get the Window Count

Queries how many windows are still open in the current JadeView.

```c
uint32_t get_window_count(void);
```

Maximized or fixed-size windows retain the title-bar buttons.
