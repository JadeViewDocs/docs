---
title: Menu API
order: 0
group:
  title: Menu
  order: 4
---

# Menu API

Requires JadeView 3.3 and Web SDK 1.1.0 or later. The same template API serves popups, window menu bars, and WebView context menus.

```ts
import { jade, Menu, JadeWindow, WebContentsView } from "jadeview";

const template = [
  { id: "reload", label: "Reload", click: () => WebContentsView.reload() },
];
```

## Popup menu

```ts
if (jade.supports("menu.popup")) {
  const popup = Menu.buildFromTemplate(template);
  const result = await popup.popup();
  if (result.type === "selected") console.log(result.item.id);
  await popup.dispose();
}
```

## Window menu bar

```ts
if (jade.supports("window.setMenu")) {
  const menuBar = Menu.buildFromTemplate([{ label: "Actions", submenu: template }]);
  await JadeWindow.setMenu(menuBar);
}
```

## WebView context menu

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

## Options and lifecycle

| API | Behavior |
| --- | --- |
| `menu.popup({ x, y, signal })` | Opens a popup at the current WebView's viewport coordinates in CSS pixels. Omit both coordinates to use the pointer. The promise resolves when the menu closes with a selection or dismissal result. |
| `JadeWindow.setMenu(menu)` | Sets the current window's menu bar from its main WebView. Top-level items are submenus. Pass `null` to restore the host menu. |
| `WebContentsView.setContextMenu(menu)` | Sets the current WebView's context menu. Pass `null` to restore its original menu. |
| `menu.prepare()` / `menu.update(template)` | Preloads icons or replaces an installed menu template. |
| `menu.closePopup()` / `menu.dispose()` | Closes this menu's popup or releases the menu. Document navigation and destruction also release menus. |

`icon` accepts an app-local PNG, ICO, or SVG URL, an `SVGSVGElement`, or `{ type: 'glyph', codePoint, fontSrc?, fallback? }`. The SDK rasterizes and caches SVGs. Call `menu.update(template)` to capture changes to an SVG element or its styling. JadeView handles built-in roles and calls `click(item)` for custom actions. Test runtime support with `jade.supports('menu.popup')`, `'window.setMenu'`, or `'webview.setContextMenu'`.

Use separate Menu instances if more than one surface is active. Call `dispose()` when a component or page no longer owns the menu. `update(template)` replaces the template; pass it explicitly even when reusing the same SVG nodes. A popup can be closed with `closePopup()` or aborted with an `AbortSignal`. If a menu item already has a `click` callback, do not repeat the same action when reading the popup result.
