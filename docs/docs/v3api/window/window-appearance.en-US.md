---
title: Window Appearance
order: 7
group:
  title: Windows
  order: 1
---

# Window Appearance

![Window appearance diagram: caption theme, backdrop material, and page background](/screenshot/v3-window-appearance.en.svg)

## Quick start: Make a dark Mica window

1. On **Windows 11 22H2 or later**, create the window after receiving `app-ready`.
2. Select the `Dark` theme and `mica` at creation. Add the CSS below to a page you control so its background does not cover the material.
3. Open the window and look for a dark caption and a backdrop behind the transparent page. Try `mica_keepActive` to retain the material after focus moves elsewhere.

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

**What you should see:** Mica shows through transparent areas of the page, while opaque panels remain opaque. If system transparency is off, a solid color may appear. Use `background_material = "default"` for a solid appearance across platforms.

<h2 id="window-theme">Window Light and Dark Themes</h2>

```c
int32_t set_window_theme(uint32_t window_id, const char* theme);
int32_t get_window_theme(uint32_t window_id);
```

`window_id` identifies the target window. Pass `Light`, `Dark`, or `System` as `theme` to set the theme for the window and its embedded WebView. Passing `NULL` leaves the theme unchanged and returns `0`.

`get_window_theme` returns `1` for dark and `0` for light. With `System`, it returns the current system appearance. It also returns `0` if the window does not exist or the theme is unknown.

Windows and Linux both support light and dark themes. On Linux, JadeView reads the system theme through the XDG Desktop Portal and can fall back to GSettings. A custom HTML title bar can follow the theme through page CSS.

<h2 id="window-backdrop">Window Background Materials</h2>

For help choosing a backdrop and designing for its fallback, see [Window materials](/en-US/docs/spec/window-materials).

```c
int32_t set_window_backdrop(uint32_t window_id, const char* backdrop_type);
```

`backdrop_type` is case-insensitive. Use the value in the **Keep on focus loss** column to retain the material when the window loses focus.

| Material | Default value | Keep on focus loss | Supported platforms |
| --- | --- | --- | --- |
| Solid color | `default` | — | Windows and Linux |
| Mica | `mica` | `mica_keepActive` | Windows 11 22H2 or later |
| Mica Alt | `micaAlt` | `micaAlt_keepActive` | Windows 11 22H2 or later |
| Acrylic | `acrylic` | `acrylic_keepActive` | Windows 11 22H2 or later |
| Dynamic Mica | `jademica` | `jademica_keepActive` | Windows 10 version 1803 or later, added in JadeView 3.1 |

The C constant for Dynamic Mica is `JADEVIEW_BACKDROP_JADEMICA`. Dynamic Mica supports live wallpapers from Wallpaper Engine and Lively, and its background follows the window's position. If no live wallpaper is available, Windows 11 22H2 and later show standard Mica. Other supported versions use the system wallpaper colors. Turning off system transparency switches the material to a solid theme color.

The focus-loss variants respect system transparency and contrast settings and work without Windows App Runtime. Window focus changes normally, and the system-drawn non-client area may retain its active appearance.

<h2 id="window-background-color">Window Background Color</h2>

```c
int32_t set_window_background_color(uint32_t window_id, const char* background_color_hex);
```

`background_color_hex` accepts `#RRGGBB` or `#RRGGBBAA`, for example `"#20262F"` or `"#20262FFF"`. Unlike title bar color settings, this API does not accept `rgb()` or `rgba()`. A solid page background still covers the window color.

## Set the Appearance at Creation

Set `WebViewWindowOptions.theme` and `WebViewWindowOptions.background_material` to the initial theme and background material using the values above. [Creating windows](/en-US/docs/v3api/window/window-api)

## Request a Redraw

```c
int32_t request_redraw(uint32_t window_id);
```

Asks the system to repaint the target window's client area.
