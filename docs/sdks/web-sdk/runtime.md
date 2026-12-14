---
title: runtime
order: 4
group:
  title: JADE
  order: 1
---

# runtime · 运行环境

`jade.runtime` 对象提供 JadeView 引擎版本、WebView 版本和当前平台。

## 方法

### getInfo

返回引擎版本、WebView 版本和平台（`windows` 或 `linux`）。WebView 版本无法获取时为 `null`。

```typescript
jade.runtime.getInfo(): Promise<RuntimeInfo>
```

调用示例：

```javascript
import { jade } from "jadeview";

if (jade.isAvailable() && jade.supports("runtime.getInfo")) {
  const { jadeviewVersion, webviewVersion, platform } = await jade.runtime.getInfo();
  console.log(jadeviewVersion, webviewVersion, platform);
}
```

`jade.isAvailable()` 和 `jade.supports()` 见[环境与能力检测](/sdks/web-sdk/capabilities)。
