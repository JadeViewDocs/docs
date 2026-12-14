---
title: WebView 按钮没反应时，怎样分开验证页面和宿主
description: 用一个可运行的 HTML 练习复现网页事件、宿主未接入和回执失败，再回到 JadeView 检查真实 IPC。
tags: [WebView, IPC, 调试]
---

# WebView 按钮没反应时，怎样分开验证页面和宿主

同一个按钮可能先处理网页里的点击，再由宿主读取状态。如果只看到界面停住，重新安装运行时或改超时都很难定位问题。先用普通 Chrome 验证点击和状态渲染，再回到 JadeView 核对 IPC 的通道和回执。两次检查用同一组状态文字，便于看出差异。

## 先在普通 Chrome 跑三遍

把下面的代码存成 `probe.html`。在文件所在目录运行 `python3 -m http.server 8765 --bind 127.0.0.1`，访问 `http://127.0.0.1:8765/probe.html`。这是独立练习页，示例里的两个回执由 JavaScript 生成，页面不访问本机文件，也不调用真实宿主。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WebView 按钮诊断示例</title>
<h1>按钮诊断</h1>
<button id="increment" type="button">增加计数</button>
<output id="count" aria-live="polite">0</output>
<button id="status" type="button">读取宿主状态</button>
<p id="result" role="status">等待操作</p>
<script>
  const count = document.querySelector('#count');
  const statusButton = document.querySelector('#status');
  const result = document.querySelector('#result');
  document.querySelector('#increment').onclick = () => {
    count.textContent = String(Number(count.textContent) + 1);
  };

  // 只给这个独立练习页提供假数据。
  const demo = new URL(location.href).searchParams.get('fixture');
  const readStatus = demo === 'ok'
    ? async () => ({ state: 'ready' })
    : demo === 'error'
      ? async () => { throw new Error('演示回执失败'); }
      : null;

  statusButton.onclick = async () => {
    if (!readStatus) {
      result.textContent = '当前页面没有接入宿主';
      return;
    }
    statusButton.disabled = true;
    result.textContent = '正在读取';
    try {
      const reply = await readStatus();
      result.textContent = reply.state === 'ready' ? '宿主已就绪' : '状态未知';
    } catch {
      result.textContent = '读取失败，可再试一次';
    } finally {
      statusButton.disabled = false;
    }
  };
</script>
</html>
```

| 地址末尾 | 点击 **增加计数** | 点击 **读取宿主状态** |
| --- | --- | --- |
| `/probe.html` | 计数从 0 变成 1 | 当前页面没有接入宿主 |
| `/probe.html?fixture=ok` | 计数从 0 变成 1 | 宿主已就绪 |
| `/probe.html?fixture=error` | 计数从 0 变成 1 | 读取失败，可再试一次，按钮恢复可用 |

先点计数按钮。计数都没有变化时，可以检查脚本是否加载、事件是否绑定以及选择器是否一致。计数能动以后，再点读取按钮，确认错误时也有状态提示，按钮会重新启用。上面三种情况已在 Chrome 中逐一验证。

如果练习页已经部署到你控制的公开测试环境，可以把网页地址交给同事，让对方在新建 Chrome 配置文件或 [Cloudbrowser 的临时 Chrome 会话](https://cloudbrowser.tv/browser-sandbox)中复查三个状态。回环地址 `127.0.0.1` 只在运行服务器的那台机器上有效。我参与开发 Cloudbrowser。

## 回到 JadeView 检查真正的回执

练习页验证了页面能显示等待、成功和失败。接入应用时，给这几个状态提供真正的读取函数，由它调用 `jade.invoke`。按 [JadeView 3.0 IPC 文档](/docs/v3api/messaging/ipc-api) 检查两个地方。

1. 检查前端调用使用的通道名和宿主 `register_ipc_handler` 注册的名字是否完全一致。记录回调收到的 WebView ID，确认请求来自当前页面。
2. 在同一个 WebView 里分别验证一次正常回执和一次失败回执。对照回调结果与页面提示。页面应结束等待，按钮应恢复可用。

把这两组结果写进同一条问题报告。网页复查写明具体地址和显示的状态，JadeView 复查再补上版本、通道名和真实回执。这样同事就知道下一步该查页面代码还是宿主处理器。
