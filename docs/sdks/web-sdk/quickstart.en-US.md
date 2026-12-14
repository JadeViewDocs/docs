---
order: 0
---

# Quick start

The Web SDK supports JadeView 3.3 and later. Vue, React, and plain JavaScript use the same ES module, with TypeScript declarations included.

[GitHub repository](https://github.com/JadeViewDocs/web_Sdk) · [Latest release](https://github.com/JadeViewDocs/web_Sdk/releases/latest) · [MIT License](https://github.com/JadeViewDocs/web_Sdk/blob/main/LICENSE)

For menus, use Web SDK 1.1.0 or later. The [verified 1.1.0 npm tarball](https://github.com/JadeViewDocs/web_Sdk/releases/download/v1.1.0/jadeview-1.1.0.tgz) can also be installed directly with `npm install <tarball URL>`. See the [Menu API](/en-US/sdks/web-sdk/menu).

## Vue and React

Install the SDK in your frontend project. To install an unpublished build, run `npm pack` in the SDK package directory and install the local `.tgz`.

```sh
npm install jadeview
```

Import the functions in a component or JavaScript module. Register the example's `get-status` command in the host with `register_ipc_handler`.

```js
import { jade } from "jadeview";

const status = await jade.invoke("get-status");
console.log(status);

const unsubscribe = jade.on("status-changed", console.log);
// Call unsubscribe in a React effect cleanup or Vue's onUnmounted hook.
```

## Plain HTML

Import the ES module from jsDelivr in a `<script type="module">`. The `@latest` URL follows npm’s latest release. For production, replace `@latest` with the exact version you tested.

```html
<button id="query">Get status</button>
<output id="result"></output>
<script type="module">
  import { jade } from "https://cdn.jsdelivr.net/npm/jadeview@latest/index.js";

  document.querySelector("#query").addEventListener("click", async () => {
    const status = await jade.invoke("get-status");
    document.querySelector("#result").textContent = JSON.stringify(status);
  });
</script>
```

In mainland China, you can use the [npmmirror](https://npmmirror.com/) URL after it syncs: `https://registry.npmmirror.com/jadeview/latest/files/index.js`. For offline use, copy `index.js`, `menu.js`, and `menu-icons.js` into the same `vendor` directory and import `./vendor/index.js`.

Open the built page in JadeView, or load the Vite development URL from JadeView. Use `jade.isAvailable()` to check the runtime and `jade.supports("dialog")` to check dialog availability. See the [IPC Calls](/en-US/sdks/web-sdk/methods), [Host Push Messages](/en-US/sdks/web-sdk/events), and [Native Dialogs](/en-US/sdks/web-sdk/dialogs) for other methods.

JadeView 3.2 and earlier use the legacy global API. Existing TypeScript projects targeting those versions can continue using `jadeview-ipc-types`.

Built-in JadeView events are subscribed to on their own objects: [`JadeWindow.onStateChanged()`](/en-US/sdks/web-sdk/window#onstatechanged) or [`WebContentsView.onNavigationChanged()`](/en-US/sdks/web-sdk/webview#onnavigationchanged).

Import `jade` from the new SDK to keep the `jade.invoke()` and `jade.on()` call syntax. The SDK does not install `window.jade`; scripts that rely on the old global must import it instead.

## Complete example

[JadeView Playground](https://github.com/tuyangJs/jadeview-playground) is a runnable React example with a Python host. It demonstrates window controls, IPC between the frontend and host, and local debugging. See the repository README for setup instructions.
