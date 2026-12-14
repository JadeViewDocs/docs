---
title: isAvailable / supports
order: 3
group:
  title: JADE
  order: 1
---

# 环境与能力检测

检测页面能否使用 JadeView SDK，以及当前运行时是否支持指定能力。

## 方法

### isAvailable

检测页面是否有兼容的 JadeView 桥接，返回布尔值。

```typescript
jade.isAvailable(): boolean
```

调用示例：

```javascript
import { jade } from "jadeview";

console.log(jade.isAvailable());
```

### supports

检测当前运行时是否公布指定能力，例如 `window.getState`、`webview.setZoom` 或 `dialog`。

```typescript
jade.supports(capability: string): boolean
```

调用示例：

```javascript
import { jade } from "jadeview";

console.log(jade.supports("dialog"));
```
