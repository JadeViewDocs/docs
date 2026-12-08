---
title: Position and Size
order: 3
group:
  title: Windows
  order: 1
---

# Position and Size

![Position and size diagram: screen coordinates, visible window size, and bounds query](/screenshot/v3-window-geometry.en.svg)

## Quick start: Move a window and check its size

1. Wait for the [window to become Ready](/en-US/docs/v3api/window/window-objects) and keep its **Window ID**.
2. Call `arrange_window` to move it to `(120, 80)` and resize it to `960 × 600` logical pixels.
3. After it has moved and resized, call `print_window_bounds`. The query returns physical pixels. At scaling other than 100%, do not feed these numbers directly into the setters.

```c
#include <stdio.h>
#include "JadeView.h"

int arrange_window(uint32_t window_id) {
    if (!set_window_title(window_id, "Geometry Demo")) return 0;
    if (!set_window_size(window_id, 960, 600)) return 0;
    return set_window_position(window_id, 120, 80);
}

void print_window_bounds(uint32_t window_id) {
    char json[256];
    if (get_window_bounds(window_id, json, sizeof json)) puts(json);
}
```

**What you should see:** The title changes to `Geometry Demo` and the window moves and resizes. The query prints `x`, `y`, `width` and `height`. A setter returning `1` has accepted the request; reading the bounds immediately does not prove it has taken effect.

## Position, Size, and Title

### Set the Window Title

Changes the text shown in the window's title bar (which can differ from the `<title>` in the HTML).

```c
int32_t set_window_title(uint32_t window_id, const char* title);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id
- `title` `string` - The new window title

***

### Set the Window Size

Changes the window's width and height in logical pixels. On Windows these dimensions measure the visible window.

```c
int32_t set_window_size(uint32_t window_id, int32_t width, int32_t height);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id
- `width` `int32_t` - The new width (logical pixels)
- `height` `int32_t` - The new height (logical pixels)

***

### Set the Window Position

Sets the outer window origin in logical pixels. These are not the same units as the physical pixels reported by `get_window_bounds`.

```c
int32_t set_window_position(uint32_t window_id, int32_t x, int32_t y);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id
- `x` `int32_t` - The new X coordinate
- `y` `int32_t` - The new Y coordinate

***

### Get Window Position and Size (`get_window_bounds`)

Returns cached bounds in physical pixels. The position is the outer origin; dimensions measure the visible window on Windows and the client area on Linux.

```c
int32_t get_window_bounds(uint32_t window_id, char* buffer, int32_t buffer_size);
```

**Parameters:**

- `window_id` `uint32_t` - Target window id
- `buffer` `char*` - Output buffer
- `buffer_size` `int` - Buffer size

**Return value:** `1` = success, with the buffer written as JSON `{"x":0,"y":0,"width":800,"height":600}`; `0` = failure

***
