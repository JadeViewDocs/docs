---
title: JadeWindow
order: 1
---

# 窗口控制

`JadeWindow` 操作当前窗口，不需要窗口 ID，也不会替换浏览器的全局 `window`。

## 事件

### onStateChanged

窗口状态 `WindowState`。先用 `jade.supports("window.stateEvents")` 检查。

```typescript
JadeWindow.onStateChanged(callback: (state: WindowState) => void): () => void
```

调用示例：

```javascript
import { JadeWindow, jade } from "jadeview";

if (jade.supports("window.stateEvents")) {
  const stop = JadeWindow.onStateChanged(state => console.log(state.maximized));
  window.addEventListener("pagehide", stop, { once: true });
}
```

这是 JadeView 自动发出的事件，不需要宿主转发。首个监听器会先收到当前窗口状态，再收到后续变化。调用返回的函数可取消订阅。

## 方法

### getState

返回 `WindowState`：外框位置与尺寸为逻辑像素，位置不可用时 `x`、`y` 为 `null`。状态还包括 `focused`、`visible`、`minimized`、`maximized` 和 `fullscreen`。

```typescript
JadeWindow.getState(): Promise<WindowState>
```

调用示例：

```javascript
import { JadeWindow } from "jadeview";

console.log((await JadeWindow.getState()).maximized);
```

### setTitle

设置标题，传空字符串恢复跟随默认页面。

```typescript
JadeWindow.setTitle(title: string): Promise<boolean>
```

调用示例：

```javascript
import { JadeWindow, jade } from "jadeview";

if (jade.supports("window.setTitle")) {
  await JadeWindow.setTitle("JadeView Editor");
}
```

### minimize

最小化窗口。

```typescript
JadeWindow.minimize(): Promise<boolean>
```

调用示例：

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.minimize();
```

### toggleMaximize

切换最大化和还原。

```typescript
JadeWindow.toggleMaximize(): Promise<boolean>
```

调用示例：

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.toggleMaximize();
```

### maximize

将当前窗口最大化。已最大化时重复调用不会还原；窗口禁止最大化时返回 `false`。

```typescript
JadeWindow.maximize(): Promise<boolean>
```

调用示例：

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.maximize();
```

### unmaximize

将当前窗口从最大化还原。已经不是最大化状态时不会改变窗口。

```typescript
JadeWindow.unmaximize(): Promise<boolean>
```

调用示例：

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.unmaximize();
```

### setProgressBar

更新当前窗口在 Windows 任务栏上的进度，不支持的平台不会公布此能力。`null` 清除；`normal`（默认）、`paused`、`error` 需要 `0–100` 的整数 `value`；`indeterminate` 不要求 `value`。

```typescript
JadeWindow.setProgressBar(progress: TaskbarProgress | null): Promise<boolean>
```

调用示例：

```javascript
import { JadeWindow, jade } from "jadeview";

if (jade.supports("window.setProgressBar")) {
  await JadeWindow.setProgressBar({ value: 42 });
  // Clear the taskbar indicator when the job finishes:
  // await JadeWindow.setProgressBar(null);
}
```

### close

请求关闭；被宿主拦截时返回 `false`。允许关闭后，当前文档可能随窗口销毁。

```typescript
JadeWindow.close(): Promise<boolean>
```

调用示例：

```javascript
import { JadeWindow } from "jadeview";

await JadeWindow.close();
```

窗口操作方法返回 `Promise<boolean>`，`getState()` 返回 `Promise<WindowState>`。自绘标题栏的拖动区和交互区见[窗口交互控制](/docs/v3api/frontend/window-styling)。
