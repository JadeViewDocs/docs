---
title: 窗口外观
order: 7
group:
  title: 窗口
  order: 1
---

# 窗口外观

![窗口外观示意图：标题栏主题、窗口材质和网页背景层](/screenshot/v3-window-appearance.svg)

## 快速上手：做一个深色云母窗口

1. 在 **Windows 11 22H2 或更新版本**上，收到 `app-ready` 后创建窗口。
2. 创建时选 `Dark` 主题和 `mica` 材质。把下面的 CSS 放到你控制的页面里，避免网页底色盖住云母。
3. 打开窗口，看标题栏是否是深色、透明区域里是否显示材质。需要观察失焦效果时，可把 `mica` 换成 `mica_keepActive`。

```c
#include "JadeView.h"

uint32_t open_mica_window(const char *page_url) {
    WebViewWindowOptions options;
    if (window_options_default(&options, sizeof options) != JADE_OK) return 0;
    options.title = "Mica Demo";
    options.theme = "Dark";
    options.background_material = "mica";
    return create_webview_window(page_url, 0, &options, NULL, NULL);
}
```

```css
html, body {
  background: transparent;
  color: #f5f7fb;
}
```

**看到什么：** 网页透明处露出窗口材质，有不透明背景的内容卡片仍照常显示。系统关闭透明效果时可能显示纯色；跨平台的纯色窗口用 `background_material = "default"`。

<h2 id="window-theme">窗口明暗主题</h2>

```c
int32_t set_window_theme(uint32_t window_id, const char* theme);
int32_t get_window_theme(uint32_t window_id);
```

`window_id` 为目标窗口 ID。`theme` 可取 `Light`、`Dark` 或 `System`，同时应用到窗口和内嵌 WebView。传入 `NULL` 时返回 `0`，主题保持原样。

`get_window_theme` 返回 `1` 表示深色，返回 `0` 表示浅色。跟随系统时返回系统当前的明暗状态。窗口不存在或主题未知时也返回 `0`。

Windows 和 Linux 均支持明暗主题。Linux 优先通过 XDG 桌面门户读取系统主题，也可回退到 GSettings。HTML 自绘标题栏可用页面 CSS 跟随主题。

<h2 id="window-backdrop">窗口背景材质</h2>

材质怎么选、回退时怎么保留同样的内容层次，见[窗口材质设计指南](/docs/spec/window-materials)。

```c
int32_t set_window_backdrop(uint32_t window_id, const char* backdrop_type);
```

`backdrop_type` 不区分大小写。需要在窗口失焦后继续显示材质时，使用「失焦保留」列的值。

| 背景材质 | 默认取值 | 失焦保留 | 支持平台 |
| --- | --- | --- | --- |
| 纯色 | `default` | — | Windows、Linux |
| 云母 | `mica` | `mica_keepActive` | Windows 11 22H2 及以上 |
| 云母 Alt | `micaAlt` | `micaAlt_keepActive` | Windows 11 22H2 及以上 |
| 亚克力 | `acrylic` | `acrylic_keepActive` | Windows 11 22H2 及以上 |
| 动态云母 | `jademica` | `jademica_keepActive` | Windows 10 1803 及以上，JadeView 3.1 新增 |

动态云母的 C 常量为 `JADEVIEW_BACKDROP_JADEMICA`。它支持 Wallpaper Engine 和 Lively 等动态壁纸，背景随窗口位置变化。没有可用的动态壁纸时，Windows 11 22H2 及以上显示普通云母，其余支持版本使用系统壁纸配色。关闭系统透明效果时使用主题底色。

失焦保留模式遵循系统透明效果和对比度设置，无需安装 Windows App Runtime。窗口焦点正常切换，系统绘制的非客户区可能保留激活外观。

<h2 id="window-background-color">窗口背景色</h2>

```c
int32_t set_window_background_color(uint32_t window_id, const char* background_color_hex);
```

`background_color_hex` 接受 `#RRGGBB` 或 `#RRGGBBAA`，例如 `"#20262F"` 或 `"#20262FFF"`。和标题栏配色不同，此接口不接受 `rgb()` / `rgba()`。网页自身的实色背景仍会盖住窗口底色。

<h2 id="window-border-color">窗口边框颜色 <span class="jv-version-badge">v3.3</span></h2>

```c
int32_t set_window_border_color(uint32_t window_id, const char* border_color_hex);
```

仅支持 Windows 上由 JadeView 自绘边框的窗口。颜色格式与窗口背景色相同：`#RRGGBB` 为不透明 RGB 色，`#RRGGBBAA` 为 RGBA 色，最后两位 `AA` 表示不透明度。低于 `0x1A`（约 10%）时按 `0x1A` 处理。传 `NULL` 或空字符串恢复默认边框。

返回 `1` 表示请求已入队，`0` 表示请求被拒绝。不改变边框宽度，不给无边框窗口新增边框。系统高对比度配色优先，系统关闭透明效果时使用不透明描边。

```c
set_window_border_color(window_id, "#4C8DFFA0");
set_window_border_color(window_id, NULL);
```

在 Playground 的「窗口圆角」示例中，可以选择边框颜色和不透明度，也可以恢复默认边框。

## 创建时指定外观

Windows 上，从 3.3 起，有标题栏的窗口会分别渲染标题栏材质和客户区背景。未指定材质时，支持 Mica 的系统仍在标题栏使用默认 Mica。仅开启透明时，客户区保持透明；显式指定材质且开启透明时，材质才延伸到客户区。

通过 `WebViewWindowOptions.theme` 和 `WebViewWindowOptions.background_material` 指定初始主题和背景材质，取值见上文。[创建窗口](/docs/v3api/window/window-api)

## 请求重绘

```c
int32_t request_redraw(uint32_t window_id);
```

通知系统重绘目标窗口的客户区。
