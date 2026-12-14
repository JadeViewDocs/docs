---
title: on
order: 2
group:
  title: JADE
  order: 1
---

# Host Push Messages

The host sends an application-defined message to a WebView with `send_ipc_message`. The page subscribes with `jade.on()`. Unlike a reply from `jade.invoke()`, a host push does not require a matching request.

Use [`JadeWindow.onStateChanged()`](/en-US/sdks/web-sdk/window#onstatechanged) or [`WebContentsView.onNavigationChanged()`](/en-US/sdks/web-sdk/webview#onnavigationchanged) for built-in JadeView notifications. They do not go through this host message API.

## Methods

### on

Subscribes to events and delivers the payload to the callback. Names for custom events must match those used by the host.

```typescript
jade.on<T = unknown>(name: string, callback: (payload: T) => void): () => void
```

Example:

```javascript
import { jade } from "jadeview";

const stop = jade.on("status-changed", status => console.log(status));
window.addEventListener("pagehide", stop, { once: true });
```

In this example, the host sends `status-changed` to the same WebView. For the sending code, see the [host IPC example](/en-US/docs/v3api/messaging/ipc-api).
