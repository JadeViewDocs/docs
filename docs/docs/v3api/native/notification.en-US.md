---
title: Notifications
order: 1
group:
  title: Native UI
  order: 4
---

# Notifications

## Quick start: send an export-complete notification

Notify the user when an export finishes without creating another window. The OS notification service and Do Not Disturb settings decide whether to show a banner.

1. Set a summary and body, and optionally add a third text line and an Open Result button.
2. Call `show_notification` from your success handler. To implement the button, subscribe to `notification-action` first and check the `action` field (the first button uses `action_0`). A label alone does not open a file.
3. Click the button to check the event. Desktops that do not display notification actions may still show the title and body.

```c
#include "JadeView.h"

int32_t notify_export_complete(void) {
    NotificationParams options = {0};
    options.summary = "Export complete";
    options.body = "Your report was saved.";
    options.text3 = "It is available in the app.";
    options.button1 = "Open result";
    options.timeout = -1;
    return show_notification(&options);
}
```

![Use the system notification service, not a new window：Summary text, Body and optional third line, Explicit action button](/screenshot/v3-notification-completion.en.svg)

## Show a system notification (`show_notification`)

**Purpose**: Pop up a **system notification** on **Windows / Linux** (on Windows it appears in the Action Center / bottom-right corner; on Linux it goes through freedesktop `org.freedesktop.Notifications` / zbus), with a title, body, an optional icon, and buttons. Ideal for letting the user know a task has finished, that confirmation is needed, and so on.

```c
int32_t show_notification(const NotificationParams* params);
```

### What each `NotificationParams` field does

| Field | Purpose |
|------|------|
| `summary` | **Title**, required, the first thing the user sees. |
| `body` | The body text. |
| `icon` | **Absolute disk path** to the small icon. |
| `timeout` | How long it stays (in milliseconds). **Currently has no effect on Windows** (the toast duration is decided by system settings); on Linux, `<= 0` is decided by the notification service. |
| `button1` / `button2` | The button labels on the notification; clicking them triggers **`notification-action`** and similar events (see [Event Types](/en-US/docs/v3api/messaging/event-types#notification-events)). |
| `text3` | An extra line of supplementary text. |
| `action` | A parameter related to the notification action; it is passed into the system callback data. |

Returns `1` if the notification was sent for display, `0` on failure. **Supported on both Windows and Linux** (on Linux it goes through freedesktop `org.freedesktop.Notifications` / zbus and also returns `1` on success).

### Behavior

The library registers the application internally on the first notification; no separate registration call is needed. When the user clicks, dismisses or display fails, the main process receives the corresponding event via **`jade_on`** — see [Event Types · Notification-related events](/en-US/docs/v3api/messaging/event-types#notification-events).

**Example** (handle the result in the callback after calling from the C side):

```c
NotificationParams p = { 0 };
p.summary = "Task complete";
p.body = "Processing has finished";
show_notification(&p);
```
