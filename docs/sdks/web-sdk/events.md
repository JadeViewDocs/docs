---
title: on
order: 2
group:
  title: JADE
  order: 1
---

# 宿主推送订阅

宿主通过 `send_ipc_message` 向指定 WebView 推送应用自己的消息，前端用 `jade.on()` 接收。宿主可以主动推送，不需要先收到 `jade.invoke()` 请求，也不属于它的返回值。

JadeView 内置通知走所属对象的 [`JadeWindow.onStateChanged()`](/sdks/web-sdk/window#onstatechanged) 或 [`WebContentsView.onNavigationChanged()`](/sdks/web-sdk/webview#onnavigationchanged)，不通过这里的宿主消息入口。

## 方法

### on

订阅前端事件、接收负载，并返回取消订阅的函数。自定义事件名须与宿主推送时使用的名称一致。

```typescript
jade.on<T = unknown>(name: string, callback: (payload: T) => void): () => void
```

调用示例：

```javascript
import { jade } from "jadeview";

const stop = jade.on("status-changed", status => console.log(status));
window.addEventListener("pagehide", stop, { once: true });
```

本例中的 `status-changed` 需要宿主推送给当前 WebView。发送端代码见[宿主 IPC 示例](/docs/v3api/messaging/ipc-api)。
