---
title: WebContentsView
order: 2
---

# WebContentsView 导航与缩放

`WebContentsView` 模块只操作当前页面所在的 WebView，不需要 WebView ID。

## 事件

### onNavigationChanged

页面导航状态 `NavigationState`。先用 `jade.supports("webview.navigationEvents")` 检查。

```typescript
WebContentsView.onNavigationChanged(callback: (state: NavigationState) => void): () => void
```

调用示例：

```javascript
import { jade, WebContentsView } from "jadeview";

if (jade.supports("webview.navigationEvents")) {
  const stop = WebContentsView.onNavigationChanged(state => console.log(state.url));
  window.addEventListener("pagehide", stop, { once: true });
}
```

这是 JadeView 自动发出的事件，不需要宿主转发。首个监听器会先收到当前导航状态，再收到后续变化。整页导航后要在新页面重新订阅。

## 方法

### getNavigationState

返回 `NavigationState`，包含 `url`、`canGoBack` 和 `canGoForward`。

```typescript
WebContentsView.getNavigationState(): Promise<NavigationState>
```

调用示例：

```javascript
import { WebContentsView } from "jadeview";

console.log((await WebContentsView.getNavigationState()).url);
```

### goBack

回到上一条可用的历史记录。没有上一条历史时返回 `false`。

```typescript
WebContentsView.goBack(): Promise<boolean>
```

调用示例：

```javascript
import { WebContentsView } from "jadeview";

await WebContentsView.goBack();
```

### goForward

前往下一条可用的历史记录。没有下一条历史时返回 `false`。

```typescript
WebContentsView.goForward(): Promise<boolean>
```

调用示例：

```javascript
import { WebContentsView } from "jadeview";

await WebContentsView.goForward();
```

### reload

重新加载当前页面。

```typescript
WebContentsView.reload(): Promise<boolean>
```

调用示例：

```javascript
import { WebContentsView } from "jadeview";

await WebContentsView.reload();
```

### setZoom

设定缩放倍数，范围 `0.25` 至 `5`，`1` 为原始比例。

```typescript
WebContentsView.setZoom(factor: number): Promise<boolean>
```

调用示例：

```javascript
import { jade, WebContentsView } from "jadeview";

if (jade.supports("webview.setZoom")) {
  await WebContentsView.setZoom(1.25);
}
```

导航和缩放操作返回 `Promise<boolean>`。整页导航可能替换当前文档。
