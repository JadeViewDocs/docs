---
title: createClient
order: 3
group:
  title: Top-level functions
  order: 2
---

# Create a Client

Create an SDK client with your own transport, without relying on an injected bridge.

## Methods

### createClient

Creates an independent client around a custom transport for adapters or tests. A transport implements `request` and `subscribe`, and may supply `capabilities` and `runtimeVersion`.

A custom transport that supports built-in notifications implements `subscribeFrontend(name, callback)` separately from `subscribe(name, callback)`.

```typescript
createClient(transport: JadeTransport): JadeClient
```

Example:

```javascript
import { createClient } from "jadeview";

const client = createClient({
  async request(command) { return { command }; },
  subscribe() { return () => {}; },
});
console.log(await client.jade.invoke("ping"));
```

Built-in window and WebView operations require a top-level app document or an origin explicitly allowed by the host in `cors_allowed_origins`. Include the scheme, host, and port for development origins. An unsupported capability can raise or reject with a `JadeViewError` whose `code` is `JADEVIEW_UNSUPPORTED_FEATURE`.
