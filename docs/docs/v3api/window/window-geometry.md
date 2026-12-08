---
title: 位置与尺寸
order: 3
group:
  title: 窗口
  order: 1
---

# 位置与尺寸

![窗口位置和尺寸示意图：屏幕坐标、可见窗体大小与查询结果](/screenshot/v3-window-geometry.svg)

## 快速上手：移动窗口并检查尺寸

1. 等[窗口已就绪](/docs/v3api/window/window-objects)，拿到 **Window ID**。
2. 从宿主调用 `arrange_window`，让窗口移动到 `(120, 80)`，并把可见宽高改成 `960 × 600` 逻辑像素。
3. 窗口移动、调整完毕后，再从宿主调用 `print_window_bounds`。查询值是物理像素；非 100% 缩放时，不要把它直接当作下一次设置的参数。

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

**看到什么：** 标题变为 `Geometry Demo`，窗口移动并改变大小。查询输出含 `x`、`y`、`width`、`height`；三个设置函数返回 `1` 仅表示请求已受理，不要紧接着读取坐标来判断请求是否完成。

## 位置、尺寸与标题

### 设置窗口标题

改变窗口标题栏上显示的文字（和 HTML 里的 `<title>` 可以不同）。

```c
int32_t set_window_title(uint32_t window_id, const char* title);
```

- `window_id` `uint32_t` - 目标 Window ID
- `title` `string` - 新的窗口标题

---

### 设置窗口大小

按逻辑像素改变窗口宽度和高度。Windows 按可见窗体计算。

```c
int32_t set_window_size(uint32_t window_id, int32_t width, int32_t height);
```

- `window_id` `uint32_t` - 目标 Window ID
- `width` / `height` `int32_t` - 新的宽高（逻辑像素）

---

### 设置窗口位置

按逻辑像素设置窗口外框左上角的位置。和 `get_window_bounds` 返回的物理像素不是同一单位。

```c
int32_t set_window_position(uint32_t window_id, int32_t x, int32_t y);
```

- `window_id` `uint32_t` - 目标 Window ID
- `x` / `y` `int32_t` - 新的坐标

---

### 获取窗口位置和尺寸（`get_window_bounds`）

返回已缓存的窗口位置和尺寸，单位为物理像素。位置是窗口外框左上角；Windows 的宽高按可见窗体计算，Linux 按客户区计算。

```c
int32_t get_window_bounds(uint32_t window_id, char* buffer, int32_t buffer_size);
```

- `window_id` `uint32_t` - 目标 Window ID
- `buffer` `char*` - 输出缓冲区
- `buffer_size` `int32_t` - 缓冲区大小
- **返回值**：`1` 成功，`buffer` 写入 JSON `{"x":0,"y":0,"width":800,"height":600}`；`0` 失败

---
