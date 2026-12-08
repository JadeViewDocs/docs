---
title: Visibility and Focus
order: 4
group:
  title: Windows
  order: 1
---

# Visibility and Focus

## Quick start: bring a window back from the tray

Use this pattern when a tool should keep running after its UI is hidden. The examples take the **Window ID** of an existing, ready main window, not its WebView ID. Wire the two functions to your Hide button and an Open Main Window tray item, respectively.

1. **Hide the window:** Pass `0` to `set_window_visible`. The window disappears without destroying its page.
2. **Restore it from outside the window:** In the tray callback, show the window, then request focus. Do not put the only way to restore a hidden window inside that window.
3. **Check the result:** The tray item reopens the same window. The OS still decides whether to grant focus; an accepted request does not guarantee focus.

```c
int32_t hide_main_window(uint32_t window_id) {
    return set_window_visible(window_id, 0);
}

int32_t open_main_window(uint32_t window_id) {
    if (set_window_visible(window_id, 1) != 1) return 0;
    return set_window_focus(window_id);
}
```

![Visibility and focus: hide a window, then show and focus it from the tray](/screenshot/v3-window-visibility.en.svg)

Use `set_window_always_on_top(window_id, 1)` when the window needs to stay above ordinary windows. Being on top does not grant keyboard focus. If you make the window mouse-transparent, keep a tray item or another window that can restore mouse input.

## Visibility and Focus

### Show or Hide the Window

Shows or hides the window (visibility changes other than minimizing).

```c
int32_t set_window_visible(uint32_t window_id, int32_t visible);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id
- `visible` `int32_t` - Non-`0` shows, `0` hides

***

### Give the Window Focus

Gives the window keyboard focus.

```c
int32_t set_window_focus(uint32_t window_id);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id

***

### Set the Window Always on Top

Whether to keep the window on top so it isn't covered by other normal windows.

```c
int32_t set_window_always_on_top(uint32_t window_id, int32_t always_on_top);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id
- `always_on_top` `int32_t` - Non-`0` pins it on top, `0` unpins it

***

### Set Ignore Cursor Events (`set_window_ignore_cursor_events`)

Sets whether the window ignores mouse events (mouse pass-through), suitable for floating window / overlay scenarios.

```c
int32_t set_window_ignore_cursor_events(uint32_t window_id, int32_t ignore);
```

- **Parameters**: `window_id`, `ignore` (`1` = ignore mouse events / pass-through, `0` = normal)
- **Return value**: `1` = success, `0` = failure

***
