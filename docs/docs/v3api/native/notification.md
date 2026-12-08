---
title: 通知功能
order: 1
group:
  title: 原生 UI
  order: 4
---

# 通知功能

## 快速上手：发送导出完成通知

导出结束后，用系统通知告诉用户结果，不需要额外创建窗口。系统勿扰设置和通知服务决定是否弹出横幅。

1. 准备通知标题和正文，可加辅助一行与「打开结果」按钮。
2. 在任务成功回调里调用 `show_notification`。如果你处理按钮，先订阅 `notification-action`，再检查回调中的 `action`（首个按钮为 `action_0`）；按钮文字本身不会打开文件。
3. 退出测试前先点按钮检查事件。不支持通知按钮的桌面环境仍可显示标题和正文。

```c
#include "JadeView.h"

int32_t notify_export_complete(void) {
    NotificationParams options = {0};
    options.summary = "导出完成";
    options.body = "报告已保存。";
    options.text3 = "可在应用中查看。";
    options.button1 = "打开结果";
    options.timeout = -1;
    return show_notification(&options);
}
```

C 源文件请使用 UTF-8 编译，以正确显示示例中的中文。

![使用系统通知，不额外创建窗口：摘要标题、正文和辅助行、显式操作按钮](/screenshot/v3-notification-completion.svg)

## 显示系统通知（`show_notification`）

**用途**：在 **Windows / Linux** 上弹出一条**系统通知**（Windows 是操作中心 / 右下角那种；Linux 走 freedesktop `org.freedesktop.Notifications` / zbus），带标题、正文、可选图标和按钮。适合提醒用户任务完成、需要确认等。

```c
int32_t show_notification(const NotificationParams* params);
```

### `NotificationParams` 各字段是干什么的

| 字段 | 用途 |
|------|------|
| `summary` | **标题**，必填，用户第一眼看到的。 |
| `body` | 正文说明。 |
| `icon` | 小图标的**磁盘绝对路径**。 |
| `timeout` | 停留多久（毫秒）。**Windows 下当前不生效**（toast 停留时长由系统设置决定）；Linux 下 `<= 0` 由通知服务决定。 |
| `button1` / `button2` | 通知上的按钮文字；用户点击会触发 **`notification-action`** 等（见 [事件类型](/docs/v3api/messaging/event-types#notification-events)）。 |
| `text3` | 多一行辅助文字。 |
| `action` | 跟通知动作相关的参数，会进系统回调数据。 |

返回 `1` 表示已去显示，`0` 表示失败。**Windows 与 Linux 均支持**（Linux 走 freedesktop `org.freedesktop.Notifications` / zbus，成功同样返回 `1`）。

### 行为说明

库在第一次显示通知时内部完成应用注册，无需单独调用。用户点击、关闭或显示失败时，主进程通过 **`jade_on`** 收到相应事件，见 [事件类型 · 通知相关事件](/docs/v3api/messaging/event-types#notification-events)。

**示例**（C 侧调用后，在回调里处理结果）：

```c
NotificationParams p = { 0 };
p.summary = "任务完成";
p.body = "处理已结束";
show_notification(&p);
```
