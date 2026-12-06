---
title: 窗口外观
order: 7
group:
  title: 窗口
  order: 1
---

# 窗口外观

<h2 id="window-theme">窗口明暗主题</h2>

```c
int32_t set_window_theme(uint32_t window_id, const char* theme);
int32_t get_window_theme(uint32_t window_id);
```

`window_id` 为目标窗口 ID。`theme` 可取 `Light`、`Dark` 或 `System`，同时应用到窗口和内嵌 WebView。传入 `NULL` 时返回 `0`，主题保持原样。

`get_window_theme` 返回 `1` 表示深色，返回 `0` 表示浅色。跟随系统时返回系统当前的明暗状态。窗口不存在或主题未知时也返回 `0`。

Windows 和 Linux 均支持明暗主题。Linux 优先通过 XDG 桌面门户读取系统主题，也可回退到 GSettings。HTML 自绘标题栏可用页面 CSS 跟随主题。

<h2 id="window-backdrop">窗口背景材质</h2>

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

`background_color_hex` 支持 `#RRGGBB`、`#RRGGBBAA`、`rgb(r,g,b)` 和 `rgba(r,g,b,a)`（`a` 为 `0–1`），例如 `#FF0000`、`rgb(255,0,0)`。参数名虽带 `hex`，也接受 `rgb()` / `rgba()` 写法。

## 创建时指定外观

通过 `WebViewWindowOptions.theme` 和 `WebViewWindowOptions.background_material` 指定初始主题和背景材质，取值见上文。[创建窗口](/docs/v3api/window/window-api)

## 请求重绘

```c
int32_t request_redraw(uint32_t window_id);
```

通知系统重绘目标窗口的客户区。
