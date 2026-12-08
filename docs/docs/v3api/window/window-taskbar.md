---
title: 任务栏特效
order: 8
group:
  title: 窗口
  order: 1
---

# 任务栏特效

## 快速上手：给下载任务显示进度

以下功能仅在 **Windows** 上使用。先创建并显示窗口，确保它有任务栏按钮（不要开启 `skip_taskbar`）。把下面三次调用放到下载开始、进度更新和下载完成的回调里，而不是连续执行。

1. **总大小还未知**：用状态 `4` 显示不确定进度，此时进度值被忽略。
2. **已有百分比**：用状态 `1` 和 `0–100` 的整数更新进度。暂停用 `2`，错误用 `3`。
3. **任务结束**：传状态 `0` 清空进度；若需要提醒，可以单独闪烁任务栏按钮，再用 `0` 停止闪烁。

```c
// 各行分别放到对应的下载回调；window_id 为目标 Window ID。
set_window_progress(window_id, 0, 4);  // 下载开始，未知总大小
set_window_progress(window_id, 65, 1); // 下载到 65%
set_window_progress(window_id, 0, 0);  // 完成，清除进度
flash_window(window_id, 3);           // 可选：提醒用户
```

![任务栏进度示意：不确定、65% 以及任务完成后清除进度](/screenshot/v3-window-taskbar.svg)

调用返回 `1` 表示请求已提交给窗口事件循环，不代表 Windows 已经绘制出进度条。

## 任务栏特效

### 设置任务栏进度条（`set_window_progress`）

在任务栏按钮上显示进度条（如下载进度、安装进度等）。

```c
int32_t set_window_progress(uint32_t window_id, int32_t progress, int32_t state);
```

- **参数**：
  - `window_id` `uint32_t`
  - `progress` `int32_t` - 进度值（0–100）
  - `state` `int32_t` - 状态：`0` 无进度、`1` 正常、`2` 暂停（黄色）、`3` 错误（红色）、`4` 不确定
- **返回值**：`1` 请求已提交，`0` 未提交

:::warning
仅 Windows 平台。
:::

---

### 任务栏图标闪烁（`flash_window`）

```c
int32_t flash_window(uint32_t window_id, uint32_t count);
```

- **参数**：`window_id` `uint32_t`；`count` `uint32_t` - 闪烁次数，`0` 停止闪烁
- **返回值**：`1` 请求已提交，`0` 未提交

:::warning
仅 Windows 平台。
:::

---
