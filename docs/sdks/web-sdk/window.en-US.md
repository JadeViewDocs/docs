---
title: JadeWindow
order: 1
---

# Window Controls

`JadeWindow` controls the current window without a window ID. It does not replace the browser’s global `window`.

## Events

### onStateChanged

Window state (`WindowState`). Check `jade.supports("window.stateEvents")` first.

```typescript
JadeWindow.onStateChanged(callback: (state: WindowState) => void): () => void
```

Example:

```javascript
import { JadeWindow, jade } from "jadeview";

if (jade.supports("window.stateEvents")) {
  const stop = JadeWindow.onStateChanged(state => console.log(state.maximized));
  window.addEventListener("pagehide", stop, { once: true });
}
```

JadeView emits this event without a host push. The first listener gets an initial window snapshot, then updates when the state changes. Call the returned function to unsubscribe.

## Methods

### getState

Returns `WindowState`: outer bounds in logical pixels, with `x` and `y` set to `null` when unavailable. State also includes `focused`, `visible`, `minimized`, `maximized`, and `fullscreen`.

```typescript
JadeWindow.getState(): Promise<WindowState>
```

Example:

```javascript
import { JadeWindow } from "jadeview";

console.log((await JadeWindow.getState()).maximized);
```

### setTitle

Sets the title. Pass an empty string to follow the default page again.

```typescript
JadeWindow.setTitle(title: string): Promise<boolean>
```

Example:

```javascript
import { JadeWindow, jade } from "jadeview";

if (jade.supports("window.setTitle")) {
  await JadeWindow.setTitle("JadeView Editor");
}
```

### minimize

Minimizes the window.

```typescript
JadeWindow.minimize(): Promise<boolean>
```

Example:

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.minimize();
```

### toggleMaximize

Toggles between maximized and restored.

```typescript
JadeWindow.toggleMaximize(): Promise<boolean>
```

Example:

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.toggleMaximize();
```

### maximize

Maximizes the current window. Repeating the call does not restore it. Returns `false` if the window does not allow maximization.

```typescript
JadeWindow.maximize(): Promise<boolean>
```

Example:

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.maximize();
```

### unmaximize

Restores the current window from maximized state. Leaves it unchanged if it is not maximized.

```typescript
JadeWindow.unmaximize(): Promise<boolean>
```

Example:

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.unmaximize();
```

### setProgressBar

Updates taskbar progress on Windows only. Pass `null` to clear it. `normal` (default), `paused`, and `error` require an integer `value` from 0 to 100; `indeterminate` does not require a value.

```typescript
JadeWindow.setProgressBar(progress: TaskbarProgress | null): Promise<boolean>
```

Example:

```javascript
import { JadeWindow, jade } from "jadeview";

if (jade.supports("window.setProgressBar")) {
  await JadeWindow.setProgressBar({ value: 42 });
  // Clear the taskbar indicator when the job finishes:
  // await JadeWindow.setProgressBar(null);
}
```

### close

Requests closure. Returns `false` if the host vetoes it. An accepted close can destroy the calling document.

```typescript
JadeWindow.close(): Promise<boolean>
```

Example:

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.close();
```

Window actions return `Promise<boolean>`; `getState()` returns `Promise<WindowState>`. For custom title-bar drag and interaction regions, see [Window Interaction Controls](/en-US/docs/v3api/frontend/window-styling).
