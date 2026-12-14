---
title: WebContentsView
order: 2
---

# WebContentsView Navigation and Zoom

The `WebContentsView` module controls the WebView containing the current document. No WebView ID is needed.

## Events

### onNavigationChanged

Navigation state (`NavigationState`). Check `jade.supports("webview.navigationEvents")` first.

```typescript
WebContentsView.onNavigationChanged(callback: (state: NavigationState) => void): () => void
```

Example:

```javascript
import { jade, WebContentsView } from "jadeview";

if (jade.supports("webview.navigationEvents")) {
  const stop = WebContentsView.onNavigationChanged(state => console.log(state.url));
  window.addEventListener("pagehide", stop, { once: true });
}
```

JadeView emits this event without a host push. The first listener receives an initial navigation snapshot, then updates when navigation state changes. Subscribe again in the new document after a full navigation.

## Methods

### getNavigationState

Returns `NavigationState` with `url`, `canGoBack`, and `canGoForward`.

```typescript
WebContentsView.getNavigationState(): Promise<NavigationState>
```

Example:

```javascript
import { WebContentsView } from "jadeview";

console.log((await WebContentsView.getNavigationState()).url);
```

### goBack

Navigates back. Returns `false` if there is no previous history entry.

```typescript
WebContentsView.goBack(): Promise<boolean>
```

Example:

```javascript
import { WebContentsView } from "jadeview";

await WebContentsView.goBack();
```

### goForward

Navigates forward. Returns `false` if there is no forward history entry.

```typescript
WebContentsView.goForward(): Promise<boolean>
```

Example:

```javascript
import { WebContentsView } from "jadeview";

await WebContentsView.goForward();
```

### reload

Reloads the current page.

```typescript
WebContentsView.reload(): Promise<boolean>
```

Example:

```javascript
import { WebContentsView } from "jadeview";

await WebContentsView.reload();
```

### setZoom

Sets the zoom factor from `0.25` to `5`, where `1` is the original scale.

```typescript
WebContentsView.setZoom(factor: number): Promise<boolean>
```

Example:

```javascript
import { jade, WebContentsView } from "jadeview";

if (jade.supports("webview.setZoom")) {
  await WebContentsView.setZoom(1.25);
}
```

Navigation and zoom actions return `Promise<boolean>`. A full navigation can replace the calling document.
