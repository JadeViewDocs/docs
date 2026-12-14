---
title: createClient
order: 3
group:
  title: 顶层函数
  order: 2
---

# 创建客户端

用自定义传输创建 SDK 客户端，不依赖页面内注入的桥接。

## 方法

### createClient

用自定义传输创建独立客户端，适合适配器或单元测试。传输包含 `request`、`subscribe`，可提供 `capabilities` 和 `runtimeVersion`。

自定义传输如需支持内置事件，应独立实现 `subscribeFrontend(name, callback)`，与宿主推送的 `subscribe(name, callback)` 分开。

```typescript
createClient(transport: JadeTransport): JadeClient
```

调用示例：

```javascript
import { createClient } from "jadeview";

const client = createClient({
  async request(command) { return { command }; },
  subscribe() { return () => {}; },
});
console.log(await client.jade.invoke("ping"));
```

内置窗口和页面能力只对应用资源源或宿主在 `cors_allowed_origins` 中明确许可的顶层页面开放。开发地址要填写完整源，包括协议、主机和端口。能力缺失时，调用可能抛出或拒绝为 `JadeViewError`，其 `code` 为 `JADEVIEW_UNSUPPORTED_FEATURE`。
