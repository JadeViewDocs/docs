---
title: Custom Title Bar
order: 2
group:
  title: "Tutorial"
  order: 1
---

# Custom Title Bar

JadeView 3.0 offers three ways to customize the title bar:

1. **`BarOverlay`**: The page extends to the top of the window and draws the title bar while JadeView renders native caption buttons in the top-right corner (`46 × H` each, `138 × H` total; supported on Windows and Linux)
2. **`default` + style & component customization (New in 3.0)**: Keep the native default title bar and customize its height (`20–100 DIP`), colors (`set_titlebar_style`), and Back / Refresh / Icon / Minimize / Maximize visibility (`set_titlebar_components`)
3. **`hidden` / `noframe = 1` (Frameless)**: Hide the title bar and fully custom-draw both the bar and the window control buttons

---

## Option 1: Using `BarOverlay` (Recommended)

`BarOverlay` hides the system title text area and keeps native window control buttons (minimize/maximize/close) in the top-right corner as an overlay. **Supported on both Windows and Linux**.

### C Code Example

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "Custom Title Bar Example";
        options.width = 800;
        options.height = 600;
        options.resizable = 1;
        options.noframe = 0;
        options.title_bar_style = "BarOverlay";  // Enable title bar button overlay
        options.theme = "System";

        uint32_t new_window_id = create_webview_window(
            "https://your-app.local",
            0,
            &options,
            NULL,
            NULL
        );

        // Optional: customize title bar overlay height and colors
        if (new_window_id != 0) {
            set_titlebar_style(
                new_window_id,
                40,                      // Title bar height (logical px)
                NULL,                    // Background color (NULL = follow window)
                "#ffffff",               // Icon color
                "rgba(0,0,0,0)",         // Default button background
                "rgba(255,255,255,0.1)", // Hover button background
                "#ffffff"                // Hover icon color
            );
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);
    JadeView_init(1, NULL, NULL, "My App", "com.example.myapp", 0);
    return 0;
}
```

### Front-End HTML/CSS Adaptation

With `BarOverlay`, prefer **`jade-region-drag`** for draggable areas and **`jade-region-no-drag`** to exclude buttons/inputs, reserving ~`138px` on the top-right for the native caption buttons:

```html
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      margin: 0;
      padding: 0;
    }
    .titlebar {
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 138px 0 16px; /* Reserve space for native caption buttons */
      background: #2d2d2d;
      color: #fff;
      user-select: none;
    }
  </style>
</head>
<body>
  <div class="titlebar" jade-region-drag>
    <span>My App</span>
    <button jade-region-no-drag onclick="alert('Clicked')">Action</button>
  </div>

  <div class="content">
    Page content...
  </div>
</body>
</html>
```

---

## Option 2: Full Customization with `noframe = 1`

With `options.noframe = 1` (optionally paired with `options.title_bar_style = "hidden"`), you implement the entire title bar and window control buttons yourself.

### C Code Example

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

static uint32_t g_window_id = 0;

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "Frameless Title Bar";
        options.width = 900;
        options.height = 640;
        options.noframe = 1;
        options.title_bar_style = "hidden";

        g_window_id = create_webview_window(
            "https://your-app.local",
            0,
            &options,
            NULL,
            NULL
        );
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);
    JadeView_init(1, NULL, NULL, "My App", "com.example.myapp", 0);
    return 0;
}
```

### Front-End Fully Custom Title Bar

```html
<!DOCTYPE html>
<html>
<head>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      overflow: hidden;
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    /* Title bar */
    .titlebar {
      height: 36px;
      background: #2d2d2d;
      display: flex;
      align-items: center;
      justify-content: space-between;
      user-select: none;
    }

    .titlebar-title {
      padding: 0 16px;
      color: #fff;
      font-size: 14px;
    }

    /* Window control buttons */
    .titlebar-controls {
      display: flex;
      height: 100%;
    }

    .titlebar-btn {
      width: 46px;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      cursor: pointer;
      transition: background 0.2s;
    }

    .titlebar-btn:hover {
      background: #404040;
    }

    .titlebar-btn.close:hover {
      background: #e81123;
    }

    /* Content area */
    .content {
      flex: 1;
      overflow: auto;
      background: #fff;
    }
  </style>
</head>
<body>
  <!-- Custom title bar: draggable bar with jade-region-no-drag on buttons -->
  <div class="titlebar" jade-region-drag>
    <div class="titlebar-title">My App</div>
    <div class="titlebar-controls" jade-region-no-drag>
      <div class="titlebar-btn" id="minBtn">
        <svg width="12" height="12" viewBox="0 0 12 12">
          <rect x="0" y="5" width="12" height="2" fill="currentColor"/>
        </svg>
      </div>
      <div class="titlebar-btn" id="maxBtn">
        <svg width="12" height="12" viewBox="0 0 12 12">
          <rect x="1" y="1" width="10" height="10" stroke="currentColor" stroke-width="1.5" fill="none"/>
        </svg>
      </div>
      <div class="titlebar-btn close" id="closeBtn">
        <svg width="12" height="12" viewBox="0 0 12 12">
          <line x1="2" y1="2" x2="10" y2="10" stroke="currentColor" stroke-width="1.5"/>
          <line x1="2" y1="10" x2="10" y2="2" stroke="currentColor" stroke-width="1.5"/>
        </svg>
      </div>
    </div>
  </div>

  <div class="content">
    Page content...
  </div>

  <script>
    // Window controls - send commands to the main process via jade.invoke
    document.getElementById('minBtn').onclick = () => {
      jade.invoke('minimize-window');
    };

    document.getElementById('maxBtn').onclick = () => {
      jade.invoke('toggle-maximize');
    };

    document.getElementById('closeBtn').onclick = () => {
      jade.invoke('close-window');
    };
  </script>
</body>
</html>
```

### Main Process Side: Registering Window Control Commands

In JadeView 3.0, the first parameter of a `register_ipc_handler` callback is the **`webview_id`**, whereas `minimize_window` / `toggle_maximize_window` / `close_window` take a **`window_id`**:

```c
static uint32_t g_window_id = 0;

const char* minimize_callback(uint32_t webview_id, const char* event_data) {
    (void)webview_id;
    (void)event_data;
    if (g_window_id) minimize_window(g_window_id);
    return jade_text_create("{\"ok\":true}");
}

const char* toggle_maximize_callback(uint32_t webview_id, const char* event_data) {
    (void)webview_id;
    (void)event_data;
    if (g_window_id) toggle_maximize_window(g_window_id);
    return jade_text_create("{\"ok\":true}");
}

const char* close_callback(uint32_t webview_id, const char* event_data) {
    (void)webview_id;
    (void)event_data;
    if (g_window_id) close_window(g_window_id);
    return jade_text_create("{\"ok\":true}");
}

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        register_ipc_handler("minimize-window", minimize_callback);
        register_ipc_handler("toggle-maximize", toggle_maximize_callback);
        register_ipc_handler("close-window", close_callback);

        // ... create the window and store its ID in g_window_id ...
    }
    return NULL;
}
```

---

## Option 3: Customizing the Default Title Bar (New in 3.0)

If you don't want to draw a title bar in HTML, JadeView 3.0 lets you customize the **`default`** title bar directly: adjust its height (`20–100` logical px), background/foreground/hover colors via `set_titlebar_style`, and toggle the **Back, Refresh, Window Icon, Minimize, and Maximize** buttons via `set_titlebar_components`:

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "Custom Default Title Bar";
        options.width = 960;
        options.height = 640;
        options.title_bar_style = "default";
        options.titlebar_back = 1;     // Auto-show Back when history is available
        options.titlebar_refresh = 1;  // Show Refresh button
        options.titlebar_icon = 1;     // Show window icon

        uint32_t window_id = create_webview_window(
            "https://your-app.local", 0, &options, NULL, NULL
        );

        if (window_id != 0) {
            // Customize height and colors (pass NULL to keep theme defaults)
            set_titlebar_style(
                window_id,
                40,          // Height: 20–100 DIP
                "#202124",   // Title bar background (default mode only)
                "#F5F5F5",   // Title text & icon foreground
                "#00000000", // Default button background
                "#3367D6",   // Hover button background
                "#FFFFFF"    // Hover icon color
            );

            // Toggle components at runtime: back, refresh, icon, minimize, maximize
            set_titlebar_components(window_id, 1, 1, 1, 1, 1);

            // Switch title bar style at runtime ("default" / "BarOverlay" / "hidden"):
            // set_window_frame(window_id, "BarOverlay");
        }
    }
    return NULL;
}
```

> When `titlebar_back` or `titlebar_refresh` is enabled in `BarOverlay` mode, JadeView also renders native navigation buttons in the top-left corner (`min(H, 42) × H` each), so reserve matching space on the left of your page header.

---

## Comparison of the Three Approaches

| Feature | `BarOverlay` | `default` + Style/Components (New in 3.0) | `hidden` / `noframe = 1` |
|------|--------------|-------------------------------------------|--------------------------|
| **Supported platforms** | Windows and Linux | Windows (style/components); `default` everywhere | All platforms |
| **Title bar buttons** | Built-in (system overlay) | Built-in (with Back/Refresh/Icon) | Implement yourself |
| **Development difficulty** | Easy | Easiest (no frontend code) | Medium |
| **Style customization** | Page-drawn + `set_titlebar_style` | `set_titlebar_style` + `set_titlebar_components` | Fully customizable |
| **Drag region** | Prefer `jade-region-drag` / `jade-region-no-drag` | Native title bar handles dragging | Prefer `jade-region-drag` / `jade-region-no-drag` |
| **Native Windows features** | ✅ Fully preserves Snap Layout, etc. | ✅ Fully preserves | ⚠️ Implement yourself |

### Recommendations

- Want a web-drawn header (search box, tabs, etc.) while keeping native caption buttons and Windows snapping → use `BarOverlay`
- Don't want to draw a header in HTML, just customize height, colors, or Back/Refresh buttons → use `default` + `set_titlebar_style` / `set_titlebar_components`
- Want to custom-draw the minimize/maximize/close buttons as well → use `noframe = 1` + `hidden`

---

## Drag Region Attributes

Both approaches work best with `jade-region-drag` (avoids resize stalls when combined with CSS layout animations; see [Window Styling](/en-US/docs/v3api/frontend/window-styling)):

| Attribute | Description |
|------|------|
| `jade-region-drag` | Marks this element and its descendants as draggable; double-clicking toggles maximize/restore |
| `jade-region-no-drag` | Excludes interactive elements (buttons, links, inputs) inside a drag region |

## Notes

1. **Interactive elements**: Buttons, links, and input fields within the title bar must have `jade-region-no-drag`, otherwise they cannot be clicked
2. **Double-click behavior**: Double-clicking a draggable region triggers maximize/restore (system behavior)
3. **`BarOverlay`**: Supported on both Windows and Linux; reserve width on the right for the native caption buttons
4. **More APIs**: See [Title Bar API](/en-US/docs/v3api/window/titlebar-api) and [Window Styling](/en-US/docs/v3api/frontend/window-styling)
