---
title: 显隐与焦点
order: 4
group:
  title: 窗口
  order: 1
---

# 显隐与焦点

## 快速上手：从托盘唤回主窗口

适合「关掉界面但让应用继续运行」的桌面工具。下例里的 `window_id` 是已经就绪的主窗口 **Window ID**，不是 WebView ID。把两个函数分别接到“隐藏”按钮和托盘的“打开主窗口”菜单项上。

1. **隐藏窗口**：传 `0` 给 `set_window_visible`。窗口不再显示，已打开的页面仍然存在。
2. **从外部入口恢复**：在托盘回调里先显示窗口，再请求焦点。不要把唯一的恢复入口放在已隐藏的页面里。
3. **检查结果**：单击托盘菜单后，原窗口恢复，不需要重新建窗。焦点仍由系统决定，不要把请求受理等同于已经获得焦点。

```c
int32_t hide_main_window(uint32_t window_id) {
    return set_window_visible(window_id, 0);
}

int32_t open_main_window(uint32_t window_id) {
    if (set_window_visible(window_id, 1) != 1) return 0;
    return set_window_focus(window_id);
}
```

![显隐与焦点：同一窗口先隐藏，再从托盘显示并请求焦点](/screenshot/v3-window-visibility.svg)

仅需确保窗口盖在普通窗口上时，使用 `set_window_always_on_top(window_id, 1)`；置顶不是获取键盘焦点。若开启了鼠标穿透，也要保留一个托盘菜单或其他窗口来恢复鼠标输入。

## 显隐与焦点

### 显示或隐藏窗口

```c
int32_t set_window_visible(uint32_t window_id, int32_t visible);
```

- `window_id` `uint32_t` - 目标 Window ID
- `visible` `int32_t` - 非 `0` 显示，`0` 隐藏

---

### 让窗口获得焦点

```c
int32_t set_window_focus(uint32_t window_id);
```

- `window_id` `uint32_t` - 目标 Window ID

---

### 设置窗口置顶

```c
int32_t set_window_always_on_top(uint32_t window_id, int32_t always_on_top);
```

- `window_id` `uint32_t` - 目标 Window ID
- `always_on_top` `int32_t` - 非 `0` 置顶，`0` 取消置顶

---

### 设置忽略鼠标事件（`set_window_ignore_cursor_events`）

设置窗口是否忽略鼠标事件（鼠标穿透），适用于悬浮窗 / overlay 场景。

```c
int32_t set_window_ignore_cursor_events(uint32_t window_id, int32_t ignore);
```

- **参数**：`window_id`；`ignore`（`1` 忽略鼠标事件 / 穿透，`0` 正常）
- **返回值**：`1` 成功，`0` 失败

---
