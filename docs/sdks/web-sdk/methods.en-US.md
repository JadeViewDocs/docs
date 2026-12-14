---
title: invoke / invokeBatch
order: 1
group:
  title: JADE
  order: 1
---

# IPC Calls

Use `jade.invoke()` to call a command registered by the host. Use `jade.invokeBatch()` for several independent requests.

## Methods

See [Menu API](/en-US/sdks/web-sdk/menu)。

### invoke

Returns one command result. `options.timeout` is in milliseconds.

```typescript
jade.invoke<T = unknown>(command: string, payload?: unknown, options?: InvokeOptions): Promise<T>
```

Example:

```javascript
import { jade } from "jadeview";

const status = await jade.invoke("get-status", { verbose: true }, { timeout: 5000 });
console.log(status);
```

### invokeBatch

Each entry takes `command` and optional `payload` and `options`. Up to eight calls run in parallel. A failure rejects the batch promise but does not cancel calls already sent.

```typescript
jade.invokeBatch(commands: readonly InvokeBatchItem[]): Promise<unknown[]>
```

Example:

```javascript
import { jade } from "jadeview";

const [status, version] = await jade.invokeBatch([
  { command: "get-status" },
  { command: "get-version" },
]);
console.log(status, version);
```

See the [host IPC example](/en-US/docs/v3api/messaging/ipc-api) for command registration and replies. The runtime reserves the `jade_api.` command prefix.
