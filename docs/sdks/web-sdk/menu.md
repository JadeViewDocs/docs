---
title: 菜单 API
order: 0
group:
  title: Menu
  order: 4
---

# 菜单 API

需要 JadeView 3.3 和 Web SDK 1.1.0 或更新版本。同一套模板可用于弹出菜单、窗口菜单栏和网页右键菜单。

```ts
import { jade, Menu, JadeWindow, WebContentsView } from "jadeview";

const template = [
  { id: "reload", label: "刷新", click: () => WebContentsView.reload() },
];
```

## 弹出菜单

```ts
if (jade.supports("menu.popup")) {
  const popup = Menu.buildFromTemplate(template);
  const result = await popup.popup();
  if (result.type === "selected") console.log(result.item.id);
  await popup.dispose();
}
```

## 窗口菜单栏

```ts
if (jade.supports("window.setMenu")) {
  const menuBar = Menu.buildFromTemplate([{ label: "操作", submenu: template }]);
  await JadeWindow.setMenu(menuBar);
}
```

## 网页右键菜单

```ts
if (jade.supports("webview.setContextMenu")) {
  const contextMenu = Menu.buildFromTemplate([
    ...template,
    { type: "separator" },
    { role: "copy" },
  ]);
  await WebContentsView.setContextMenu(contextMenu);
}
```

## 选项和生命周期

| 接口 | 用法 |
| --- | --- |
| `menu.popup({ x, y, signal })` | 在当前 WebView 弹出菜单。坐标使用页面视口的 CSS 像素，两项一起省略时使用鼠标位置。Promise 在关闭后返回选中的菜单项或取消原因。 |
| `JadeWindow.setMenu(menu)` | 主 WebView 设置所属窗口的菜单栏，顶层菜单项使用 `submenu`。传 `null` 恢复宿主菜单。 |
| `WebContentsView.setContextMenu(menu)` | 设置当前 WebView 的右键菜单。传 `null` 恢复原菜单。 |
| `menu.prepare()` / `menu.update(template)` | 提前准备图标，或替换已安装的菜单。 |
| `menu.closePopup()` / `menu.dispose()` | 关闭本菜单的弹窗，或释放整个菜单。文档导航或销毁时自动释放。 |

`icon` 接受应用内的 PNG、ICO、SVG URL、`SVGSVGElement` 或 `{ type: 'glyph', codePoint, fontSrc?, fallback? }`。SDK 会把 SVG 转成 PNG 并缓存。SVG DOM 或其样式变化后，可用 `menu.update(template)` 重新取样。内置 `role` 交给 JadeView 执行，自定义操作使用 `click(item)`。用 `jade.supports('menu.popup')`、`'window.setMenu'` 或 `'webview.setContextMenu'` 判断运行库支持情况。

同时使用多个菜单入口时，各自创建 Menu 实例。不再使用时调用 `dispose()`。调用 `update(template)` 更新模板时，即使复用同一个 SVG 节点，也要显式传入模板。可用 `closePopup()` 或 `AbortSignal` 结束弹出菜单。若菜单项已在 `click` 里执行动作，不要在读取弹窗结果时再执行一遍。
