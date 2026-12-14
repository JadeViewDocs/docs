---
title: invoke / invokeBatch
order: 1
group:
  title: JADE
  order: 1
---

# IPC 调用

用 `jade.invoke()` 从页面调用宿主注册的命令。需要同时查询多项独立数据时，用 `jade.invokeBatch()`。

## 方法

菜单接口请见[菜单 API](/sdks/web-sdk/menu)。

### invoke

返回单条命令的结果。`options.timeout` 的单位是毫秒。

```typescript
jade.invoke<T = unknown>(command: string, payload?: unknown, options?: InvokeOptions): Promise<T>
```

调用示例：

```javascript
import { jade } from "jadeview";

const status = await jade.invoke("get-status", { verbose: true }, { timeout: 5000 });
console.log(status);
```

### invokeBatch

每项含 `command`、可选的 `payload` 和 `options`。最多并行 8 项；任一失败会拒绝整个 Promise，但不会撤回已发出的请求。

```typescript
jade.invokeBatch(commands: readonly InvokeBatchItem[]): Promise<unknown[]>
```

调用示例：

```javascript
import { jade } from "jadeview";

const [status, version] = await jade.invokeBatch([
  { command: "get-status" },
  { command: "get-version" },
]);
console.log(status, version);
```

宿主端如何注册命令和返回结果，见[宿主 IPC 示例](/docs/v3api/messaging/ipc-api)。内置命令前缀 `jade_api.` 由运行时保留。
