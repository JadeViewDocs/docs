---
title: isAvailable / supports
order: 3
group:
  title: JADE
  order: 1
---

# Capability checks

Check whether the page can use the JadeView SDK and whether a feature is supported by its runtime.

## Methods

### isAvailable

Returns whether the page has a compatible JadeView bridge.

```typescript
jade.isAvailable(): boolean
```

Example:

```javascript
import { jade } from "jadeview";

console.log(jade.isAvailable());
```

### supports

Checks whether the runtime advertises a capability such as `window.getState`, `webview.setZoom`, or `dialog`.

```typescript
jade.supports(capability: string): boolean
```

Example:

```javascript
import { jade } from "jadeview";

console.log(jade.supports("dialog"));
```
