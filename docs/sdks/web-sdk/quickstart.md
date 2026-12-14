---
order: 0
---

# 快速开始

Web SDK 支持 JadeView 3.3 及以后版本。Vue、React 和纯 JavaScript 使用同一份 ES 模块，TypeScript 类型随包提供。

[GitHub 仓库](https://github.com/JadeViewDocs/web_Sdk) · [最新发行](https://github.com/JadeViewDocs/web_Sdk/releases/latest) · [MIT 开源协议](https://github.com/JadeViewDocs/web_Sdk/blob/main/LICENSE)

菜单需要 Web SDK 1.1.0 或更新版本。也可以用 `npm install <压缩包 URL>` 直接安装 [GitHub 发行的 1.1.0 npm 包](https://github.com/JadeViewDocs/web_Sdk/releases/download/v1.1.0/jadeview-1.1.0.tgz)。见[菜单 API](/sdks/web-sdk/menu)。

## Vue 和 React

在前端项目安装。未发布的版本可在 SDK 包目录执行 `npm pack`，再安装生成的本地 `.tgz`。

```sh
npm install jadeview
```

在组件或普通 JavaScript 模块里导入。宿主先用 `register_ipc_handler` 注册示例中的 `get-status` 命令。

```js
import { jade } from "jadeview";

const status = await jade.invoke("get-status");
console.log(status);

const unsubscribe = jade.on("status-changed", console.log);
// 在 React effect 的清理函数或 Vue 的 onUnmounted 中调用 unsubscribe。
```

## 纯 HTML

用 `<script type="module">` 从 jsDelivr 导入，无需打包。`@latest` 跟随 npm 最新版；生产环境建议改成你测试过的固定版本。

```html
<button id="query">查询状态</button>
<output id="result"></output>
<script type="module">
  import { jade } from "https://cdn.jsdelivr.net/npm/jadeview@latest/index.js";

  document.querySelector("#query").addEventListener("click", async () => {
    const status = await jade.invoke("get-status");
    document.querySelector("#result").textContent = JSON.stringify(status);
  });
</script>
```

国内可在 [npmmirror（原淘宝 npm 镜像）](https://npmmirror.com/) 同步后，把导入地址换成 `https://registry.npmmirror.com/jadeview/latest/files/index.js`。离线运行时，把 SDK 中的 `index.js`、`menu.js` 和 `menu-icons.js` 复制到 `vendor` 目录，导入 `./vendor/index.js`。

用 JadeView 打开构建后的页面。调试时也可以让 JadeView 加载 Vite 开发地址。使用 `jade.isAvailable()` 判断运行环境，使用 `jade.supports("dialog")` 判断对话框能力。其他调用见[IPC 调用](/sdks/web-sdk/methods)、[宿主推送订阅](/sdks/web-sdk/events)和[原生对话框](/sdks/web-sdk/dialogs)。

JadeView 3.2 及更早版本使用旧的全局 API。旧版 TypeScript 项目可继续使用 `jadeview-ipc-types`。

JadeView 内置事件按对象订阅：[`JadeWindow.onStateChanged()`](/sdks/web-sdk/window#onstatechanged)、[`WebContentsView.onNavigationChanged()`](/sdks/web-sdk/webview#onnavigationchanged)。

新版从 SDK 导入 `jade`，仍按 `jade.invoke()`、`jade.on()` 调用。SDK 不会自动注入 `window.jade`；依赖旧全局对象的脚本需要改为导入。

## 完整示例

[JadeView Playground](https://github.com/tuyangJs/jadeview-playground) 是一个可运行的 React + Python 宿主示例，可以用来了解窗口控制、前后端 IPC 和本地调试。运行步骤见仓库 README。
