---
title: 自定义标题栏
order: 2
group:
  title: "教程"
  order: 1
---

# 自定义标题栏

JadeView 3.0 提供三种自定义标题栏的方案：

1. **`BarOverlay`**：页面内容延伸到窗口顶部，由页面绘制标题栏，JadeView 在右上角提供原生按钮覆盖层（Windows 与 Linux 均支持；按钮宽 `46 × H`，三枚合计 `138 × H`）
2. **`default` + 标题栏组件与样式自定义（3.0 新增）**：保留系统默认标题栏，通过 `set_titlebar_style` 自定义高度（`20–100 DIP`）与配色，并通过 `set_titlebar_components` 控制返回 / 刷新 / 图标 / 最小化 / 最大化按钮显隐
3. **`hidden` / `noframe = 1`（无边框）**：隐藏标题栏，完全自定义绘制标题栏和最小化/最大化/关闭按钮

---

## 方法一：使用 `BarOverlay`（推荐）

`BarOverlay` 会隐藏系统标题栏文字区域，并在右上角保留原生窗口控制按钮覆盖层（最小化/最大化/关闭），无需自己实现。**Windows 与 Linux 均支持**。

### C 代码示例

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "自定义标题栏示例";
        options.width = 800;
        options.height = 600;
        options.resizable = 1;
        options.noframe = 0;
        options.title_bar_style = "BarOverlay";  // 启用标题栏按钮覆盖层
        options.theme = "System";

        uint32_t new_window_id = create_webview_window(
            "https://your-app.local",
            0,
            &options,
            NULL,
            NULL
        );

        // 可选：自定义标题栏覆盖层高度与按钮配色
        if (new_window_id != 0) {
            set_titlebar_style(
                new_window_id,
                40,          // 标题栏高度（逻辑像素）
                NULL,        // 背景色（NULL 表示跟随系统/窗口底色）
                "#ffffff",   // 按钮图标颜色
                "rgba(0,0,0,0)",        // 按钮默认底色
                "rgba(255,255,255,0.1)",// 按钮悬浮底色
                "#ffffff"    // 按钮悬浮图标色
            );
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);
    JadeView_init(1, NULL, NULL, "我的应用", "com.example.myapp", 0);
    return 0;
}
```

### 前端 HTML/CSS 适配

使用 `BarOverlay` 时，推荐用 **`jade-region-drag`** 标记可拖拽区域，用 **`jade-region-no-drag`** 排除按钮与输入框，并在右上角预留约 `138px` 宽度给原生按钮覆盖层：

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
      padding: 0 138px 0 16px; /* 右侧预留原生按钮区 */
      background: #2d2d2d;
      color: #fff;
      user-select: none;
    }
  </style>
</head>
<body>
  <div class="titlebar" jade-region-drag>
    <span>我的应用</span>
    <button jade-region-no-drag onclick="alert('点击')">操作</button>
  </div>

  <div class="content">
    页面内容...
  </div>
</body>
</html>
```

---

## 方法二：使用无边框模式（`noframe = 1`）完全自定义

设置 `options.noframe = 1`（可配合 `options.title_bar_style = "hidden"`）后，需要自己实现完整的标题栏和窗口控制按钮。

### C 代码示例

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
        options.title = "无边框标题栏";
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
    JadeView_init(1, NULL, NULL, "我的应用", "com.example.myapp", 0);
    return 0;
}
```

### 前端完整自定义标题栏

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

    /* 标题栏 */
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

    /* 窗口控制按钮 */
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

    /* 内容区域 */
    .content {
      flex: 1;
      overflow: auto;
      background: #fff;
    }
  </style>
</head>
<body>
  <!-- 自定义标题栏：整条可拖拽，按钮区域用 jade-region-no-drag 排除 -->
  <div class="titlebar" jade-region-drag>
    <div class="titlebar-title">我的应用</div>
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
    页面内容...
  </div>

  <script>
    // 窗口控制 - 通过 jade.invoke 发送命令到主进程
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

### 主进程侧：注册窗口控制命令

在 JadeView 3.0 中，`register_ipc_handler` 回调的第一个参数是发起请求的 **`webview_id`**，而 `minimize_window` / `toggle_maximize_window` / `close_window` 接收的是 **`window_id`**：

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

        // ... 创建窗口并将返回值保存至 g_window_id ...
    }
    return NULL;
}
```

---

## 方法三：自定义默认标题栏（3.0 新增）

如果你不想自己写 HTML 标题栏，JadeView 3.0 允许直接对 **`default` 默认标题栏** 自定义高度（`20–100` 逻辑像素）、背景色、前景色与按钮悬浮色，并可控制左上角**返回、刷新、窗口图标**以及右侧最小化/最大化按钮的显示：

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "自定义默认标题栏";
        options.width = 960;
        options.height = 640;
        options.title_bar_style = "default";
        options.titlebar_back = 1;     // 有可回退历史时自动显示返回按钮
        options.titlebar_refresh = 1;  // 显示刷新按钮
        options.titlebar_icon = 1;     // 显示窗口图标

        uint32_t window_id = create_webview_window(
            "https://your-app.local", 0, &options, NULL, NULL
        );

        if (window_id != 0) {
            // 运行时自定义高度与配色（传 NULL 表示沿用当前主题默认色）
            set_titlebar_style(
                window_id,
                40,          // 高度：20–100 DIP
                "#202124",   // 标题栏背景色（仅 default 模式使用）
                "#F5F5F5",   // 标题文字与图标前景色
                "#00000000", // 按钮常态背景色
                "#3367D6",   // 按钮悬浮背景色
                "#FFFFFF"    // 按钮悬浮图标色
            );

            // 运行时动态开关标题栏组件：back, refresh, icon, minimize, maximize
            set_titlebar_components(window_id, 1, 1, 1, 1, 1);

            // 如需在运行时切换标题栏样式（"default" / "BarOverlay" / "hidden"）：
            // set_window_frame(window_id, "BarOverlay");
        }
    }
    return NULL;
}
```

> `BarOverlay` 模式下如果启用了 `titlebar_back` 或 `titlebar_refresh`，JadeView 也会在左上角绘制原生导航按钮，每个按钮占 `min(H, 42) × H`，页面左侧需同步留出避让宽度。

---

## 三种方案对比

| 特性 | `BarOverlay` | `default` + 样式/组件自定义（3.0 新增） | `hidden` / `noframe = 1` |
|------|--------------|----------------------------------------|--------------------------|
| **适用平台** | Windows 与 Linux | Windows（高度/配色/组件）；全平台可用 `default` | 全平台 |
| **标题栏按钮** | 内置（系统样式覆盖层） | 内置（含返回/刷新/图标） | 需自己实现 |
| **开发难度** | 简单 | 最简单（零前端代码） | 中等 |
| **样式自定义** | 页面自绘 + `set_titlebar_style` | `set_titlebar_style` + `set_titlebar_components` | 完全自定义 |
| **拖拽区域** | 推荐 `jade-region-drag` / `jade-region-no-drag` | 原生标题栏自动支持 | 推荐 `jade-region-drag` / `jade-region-no-drag` |
| **原生 Windows 特性** | ✅ 完整保留 Snap Layout 等 | ✅ 完整保留 | ⚠️ 需自行实现 |

### 选择建议

- 想用网页自绘标题栏（放搜索框、标签页等），同时保留系统控制按钮与 Windows 贴靠 → 用 `BarOverlay`
- 不想在网页里画标题栏，只需调整高度、颜色或开启返回/刷新按钮 → 用 `default` + `set_titlebar_style` / `set_titlebar_components`
- 需要连最小化/最大化/关闭按钮也完全自定义绘制 → 用 `noframe = 1` + `hidden`

---

## 拖拽区属性说明

两种方式都推荐优先使用 `jade-region-drag`（避免 `-webkit-app-region: drag` 叠加动画时阻塞缩放，详情见 [窗口交互控制](/docs/v3api/frontend/window-styling)）：

| 属性 | 说明 |
|------|------|
| `jade-region-drag` | 标记该区域及其后代可拖拽移动窗口，双击可最大化/还原 |
| `jade-region-no-drag` | 在拖拽区内排除交互元素（按钮、链接、输入框等） |

## 注意事项

1. **交互元素**：标题栏内的按钮、链接、输入框必须标注 `jade-region-no-drag`，否则无法点击
2. **双击行为**：双击可拖拽区域会触发最大化/还原（系统行为）
3. **`BarOverlay`**：Windows 与 Linux 均支持，右侧按钮区需页面自行预留宽度
4. **更多接口**：详见 [标题栏 API](/docs/v3api/window/titlebar-api) 与 [窗口交互控制](/docs/v3api/frontend/window-styling)
