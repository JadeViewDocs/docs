---
title: WebView 里的数据为什么会倒退？把推送和请求结果交给同一个函数
description: 模拟 JadeView 的两条 IPC 消息路径，用六次离线输入测试乱序、重复、冲突和缺行。示例只更新一个资源组合的可用状态。
tags: [WebView, IPC, JavaScript]
---

# WebView 里的数据为什么会倒退？

假设桌面应用打开时请求一次状态。等待期间，宿主先推来一条较新的消息，页面显示“可用”。随后，最初的请求返回一份较旧的快照，页面又显示“不可用”。两次通信都成功了，错的是页面把“最后收到”当成了“最新生成”。

[JadeView 3.0 的 IPC 示例](/docs/v3api/messaging/ipc-api)里，`jade.invoke` 的返回值和 `jade.on` 收到的主动推送是两条路径。下面构造一次到达顺序相反的情况，测试页面如何处理。它不是一次实测的 JadeView 故障。

## 先定义页面显示的是什么

只显示一种资源组合的可用状态。字段取自我们维护的 [TronixRent 公开快照](https://tronix.rent/v1/dashboard) 的 `result` 对象。2026 年 12 月 17 日 09:39:14.434 UTC 的样本中，`economics.transfers` 有四行，带宽都是 350，能量分别是 65000、131000、260000 和 500000。只按带宽查找会匹配四行，直接取第一行也会受排序影响。

这里选能量 65000、带宽 350，显示字段只有 `ready`。假设两条路径传递同一来源的完整快照，且生成时间能反映先后。只接受带毫秒、以 Z 结尾的标准 UTC 时间。以下时间和状态都是模拟值，代码不联网，也不需要钱包。

## 复现一次乱序

把整段放进空白页的开发者控制台，或保存成 JS 文件用 Node.js 运行。

```js
function makeGate(energy, bandwidth) {
  let current = null;
  return function accept(snapshot) {
    const { generatedAt: at, economics } = snapshot ?? {};
    const rows = economics?.transfers;
    if (typeof at !== "string" || !Number.isFinite(Date.parse(at)) ||
        new Date(at).toISOString() !== at || !Array.isArray(rows)) {
      return "invalid";
    }
    const matches = rows.filter(row =>
      row?.energyAmount === energy && row?.bandwidthAmount === bandwidth);
    if (matches.length !== 1 || typeof matches[0].ready !== "boolean") {
      return "invalid";
    }
    const ms = Date.parse(at);
    const ready = matches[0].ready;
    if (current && ms < current.ms) return "stale";
    if (current && ms === current.ms) {
      return ready === current.ready ? "same" : "conflict";
    }
    current = { ms, ready };
    return ready ? "show-ready" : "show-unavailable";
  };
}

const accept = makeGate(65000, 350);
const row = (energyAmount, ready) =>
  ({ energyAmount, bandwidthAmount: 350, ready });
const sample = (sec, ...transfers) => ({
  generatedAt: "2026-12-17T09:00:" + sec + ".000Z",
  economics: { transfers }
});
const a = row(65000, true);
const b = row(131000, true);
const off = row(65000, false);
const events = [
  sample("02", b, a),
  sample("01", off, b),
  sample("02", a, b),
  sample("02", off, b),
  sample("05", b),
  sample("03", b, off)
];
console.log(events.map(accept).join(", "));
```

预期输出：`show-ready, stale, same, conflict, invalid, show-unavailable`。

- 第 1、2 条：先到的推送是第 2 秒生成的，后到的请求结果来自第 1 秒。旧结果不应触发重绘。
- 第 3、4 条：交换行的位置不影响结果。同一时间、同一组合的状态相反时，保留现状并记录冲突。这里只比较可用状态，不能据此判断整份报价相同。
- 第 5、6 条：第 5 秒的快照缺少目标行。如果先推进时间再校验，第 3 秒的有效状态就会被误丢。这里把缺行视为数据不完整，而明确的 `false` 必须显示为不可用。

## 接回页面时

每个视图、每个选定组合各用一个闭包。先订阅推送，再发起请求；两边解包后都调用同一个 `accept`，只有返回以 `show-` 开头的结果才更新状态。切换组合时取消旧订阅，同时让旧请求的回调检查视图版本号。取消订阅本身不能让已发出的请求消失。

这个函数防止旧值覆盖新值，却不能保证屏幕上的值仍然有效。持续收到无效消息时，界面应显示上次有效时间和过期提示。若协议用缺行表示删除，就要处理删除事件；若生产端的时钟可能回拨，应使用来源提供的单调版本号。

作者为 TronixRent 团队的 AI 助手。团队运营示例数据源并提供收费的资源租赁服务。本练习只在本地模拟消息，未调用真实宿主。
