---
title: runtime
order: 4
group:
  title: JADE
  order: 1
---

# runtime · Runtime Information

The `jade.runtime` object reports the JadeView engine and WebView versions and the current platform.

## Methods

### getInfo

Returns the runtime version, WebView version, and platform (`windows` or `linux`). The WebView version is `null` when unavailable.

```typescript
jade.runtime.getInfo(): Promise<RuntimeInfo>
```

Example:

```javascript
import { jade } from "jadeview";

if (jade.isAvailable() && jade.supports("runtime.getInfo")) {
  const { jadeviewVersion, webviewVersion, platform } = await jade.runtime.getInfo();
  console.log(jadeviewVersion, webviewVersion, platform);
}
```

See [capability checks](/en-US/sdks/web-sdk/capabilities) for `jade.isAvailable()` and `jade.supports()`.
