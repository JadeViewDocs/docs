---
title: 快速开始
order: 0
group:
  title: "教程"
  order: 1
---

# 快速开始

本指南将帮助你快速上手 **JadeView 3.0**，创建你的第一个 WebView 窗口。

> 在 JadeView 3.0 中，**Window（窗口）**与 **WebView（页面视图）**是两类独立对象，所有配置结构体均以 `struct_size` / `abi_version` 开头，使用前需调用对应的 `*_default` 初始化函数。

## 前置条件
### 下载 JadeView 库
在开始之前，请确保：

- Windows 10/11 或 Linux 操作系统
- 已下载 JadeView DLL 和头文件（`JadeView_x64.dll` 和 `JadeView.h`），可从 GitHub Releases 下载：[https://github.com/JadeViewDocs/JadeView/releases](https://github.com/JadeViewDocs/JadeView/releases)
- 对 C 语言有基本了解

### 安装 WebView2

在 Windows 系统上使用 JadeView，需要安装 Microsoft Edge WebView2 Runtime：

- 下载地址：[Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/zh-cn/microsoft-edge/webview2/#download)
- 详细安装指南：[WebView2 安装指南](/docs/spec/webview2-installation)

JadeView 是一个基于 Rust 开发的 WebView 窗口库，设计上注重性能、安全性和易用性。


## 步骤 1：初始化运行时

首先，你需要初始化 JadeView。这将启动 GUI 线程和事件循环。

```c
#include <stdio.h>
#include "JadeView.h"

int main() {
    // 初始化 JadeView
    // 参数说明：
    // 1. enable_devmod: 开发者模式（1=启用，0=禁用）
    // 2. log_path: 日志文件路径，NULL 表示不写文件
    // 3. data_directory: 数据根目录，NULL 使用默认
    // 4. app_name: 应用显示名
    // 5. app_signature: 应用唯一标识（至少 6 个字符）
    // 6. single_instance: 是否单实例（1=单实例，0=多实例）
    int result = JadeView_init(
        1,                    // enable_devmod
        NULL,                 // log_path
        NULL,                 // data_directory
        "我的应用",            // app_name
        "com.example.myapp",  // app_signature
        0                     // single_instance
    );

    if (result == 0) {
        printf("初始化失败\n");
        return 1;
    }

    printf("初始化成功，等待 app-ready 事件...\n");

    // 必须等待 app-ready 事件后才能创建窗口

    return 0;
}
```

**重要：必须在 `JadeView_init` 之前注册 `app-ready` 事件，否则可能漏掉通知！**

## 步骤 2：注册 app-ready 事件并创建窗口

在 `app-ready` 事件触发且 `event_data` 包含 `"ok":true` 后，使用 `window_options_default` / `webview_settings_default` / `window_features_default` 初始化配置并创建窗口。

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// app-ready 事件回调函数（App 事件的 source_id 恒为 0）
const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    // 判定成功必须解析正文的 "ok":true
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView 准备就绪，现在可以创建窗口了\n");

        WebViewWindowOptions options;
        if (window_options_default(&options, sizeof(options)) != JADE_OK) {
            printf("初始化窗口配置失败\n");
            return NULL;
        }
        options.title = "我的第一个窗口";
        options.width = 800;
        options.height = 600;
        options.resizable = 1;
        options.noframe = 0;
        options.title_bar_style = "default";  // default, hidden, BarOverlay
        options.theme = "System";           // Light, Dark, System
        options.x = -1;                     // -1, -1 表示居中
        options.y = -1;
        options.focus = 1;

        WebViewSettings settings;
        if (webview_settings_default(&settings, sizeof(settings)) != JADE_OK) {
            printf("初始化 WebView 配置失败\n");
            return NULL;
        }
        settings.allow_right_click = 1;
        settings.devtools = 1;

        JadeWindowFeatures features;
        if (window_features_default(&features, sizeof(features)) != JADE_OK) {
            printf("初始化扩展功能配置失败\n");
            return NULL;
        }
        features.content_protection = 0;
        features.auto_save_state = 0;

        // 创建窗口及其默认 WebView（v3 为 5 个参数）
        uint32_t new_window_id = create_webview_window(
            "https://www.example.com",
            0,
            &options,
            &settings,
            &features
        );

        if (new_window_id == 0) {
            printf("窗口创建失败\n");
        } else {
            uint32_t view_id = get_default_webview(new_window_id);
            printf("窗口创建成功，Window ID：%u，WebView ID：%u\n", new_window_id, view_id);
        }
    } else {
        printf("JadeView 初始化失败：%s\n", event_data ? event_data : "未知错误");
    }

    return NULL;
}

int main() {
    // 先注册 app-ready 事件
    jade_on("app-ready", app_ready_callback);

    // 初始化
    int result = JadeView_init(
        1,
        NULL,
        NULL,
        "我的应用",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("初始化失败\n");
        return 1;
    }

    printf("初始化成功，等待 app-ready 事件...\n");

    // 运行消息循环（在 exe 自管消息循环场景使用；DLL 嵌入场景通常不需要）
    // run_message_loop();

    return 0;
}
```

## 步骤 3：使用 JAPK 资源包

JadeView 3.0 支持只读挂载 JAPK 资源包（也兼容 `set_protocol_service_path`）。下面是使用 JAPK 的示例：

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView 准备就绪\n");

        // 设置本地协议服务路径 - 使用 JAPK 文件
        char url_buffer[512];
        const char* japk_path = "C:\\path\\to\\your\\app.japk";

        int32_t protocol_result = set_protocol_service_path(
            japk_path,
            url_buffer,
            sizeof(url_buffer),
            0  // hot_reload: 0=禁用, 1=启用
        );

        if (protocol_result == 1) {
            printf("协议 URL：%s\n", url_buffer);

            WebViewWindowOptions options;
            window_options_default(&options, sizeof(options));
            options.title = "JAPK 示例";
            options.width = 800;
            options.height = 600;
            options.resizable = 1;

            // 导航到 JAPK 中的 index.html
            uint32_t new_window_id = create_webview_window(
                url_buffer,
                0,
                &options,
                NULL,
                NULL
            );

            if (new_window_id == 0) {
                printf("窗口创建失败\n");
            } else {
                printf("窗口创建成功，ID：%u\n", new_window_id);
            }
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);

    int result = JadeView_init(
        1,
        NULL,
        NULL,
        "我的应用",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("初始化失败\n");
        return 1;
    }

    printf("初始化成功\n");

    return 0;
}
```

## 步骤 4：注册其他事件

你可以使用 `jade_on` 注册窗口与 WebView 的各种事件：

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// 窗口即将关闭事件回调（window-closing 可拦截，window-closed 为已关闭通知）
const char* window_closing_callback(uint32_t window_id, const char* event_data) {
    (void)event_data;
    printf("窗口 %u 即将关闭\n", window_id);
    return NULL;  // 返回 NULL 允许关闭，返回非空阻止关闭
}

// 页面加载完成事件回调（来源 ID 为 WebView ID）
const char* page_loaded_callback(uint32_t webview_id, const char* event_data) {
    printf("WebView %u 页面已加载：%s\n", webview_id, event_data ? event_data : "");
    return NULL;
}

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView 准备就绪\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "事件示例";
        options.width = 800;
        options.height = 600;

        uint32_t new_window_id = create_webview_window(
            "https://www.example.com",
            0,
            &options,
            NULL,
            NULL
        );

        if (new_window_id != 0) {
            jade_on("window-closing", window_closing_callback);
            jade_on("webview-did-finish-load", page_loaded_callback);
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);

    int result = JadeView_init(
        1,
        NULL,
        NULL,
        "我的应用",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("初始化失败\n");
        return 1;
    }

    printf("初始化成功\n");

    return 0;
}
```

## 步骤 5：清理资源

当所有窗口关闭时，监听 `window-all-closed` 事件，在宿主线程中调用 `jadeview_exit_wait`（或 `jadeview_exit`）清理资源。

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// 窗口全部关闭事件回调
const char* window_all_closed_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    (void)event_data;
    printf("所有窗口已关闭，准备清理资源\n");
    jadeview_exit();
    return NULL;
}

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView 准备就绪\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "清理示例";
        options.width = 800;
        options.height = 600;

        create_webview_window(
            "https://www.example.com",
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
    jade_on("window-all-closed", window_all_closed_callback);

    int result = JadeView_init(
        1,
        NULL,
        NULL,
        "我的应用",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("初始化失败\n");
        return 1;
    }

    printf("初始化成功\n");

    return 0;
}
```

## 完整示例

以下是一个完整的示例程序，展示了 JadeView 3.0 标准的窗口创建流程：

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// 窗口全部关闭事件回调
const char* window_all_closed_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    (void)event_data;
    printf("所有窗口已关闭，准备清理资源\n");
    jadeview_exit();
    return NULL;
}

// app-ready 事件回调函数
const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView 准备就绪，现在可以创建窗口了\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "我的第一个窗口";
        options.width = 800;
        options.height = 600;
        options.resizable = 1;
        options.theme = "System";
        options.x = -1;
        options.y = -1;
        options.focus = 1;

        uint32_t new_window_id = create_webview_window(
            "https://www.example.com",
            0,
            &options,
            NULL,
            NULL
        );

        if (new_window_id == 0) {
            printf("窗口创建失败\n");
            return NULL;
        }

        printf("窗口创建成功，Window ID：%u\n", new_window_id);
    } else {
        printf("JadeView 初始化失败：%s\n", event_data ? event_data : "未知错误");
    }

    return NULL;
}

int main() {
    // 注册事件
    jade_on("app-ready", app_ready_callback);
    jade_on("window-all-closed", window_all_closed_callback);

    // 初始化
    int result = JadeView_init(
        1,                    // enable_devmod
        NULL,                 // log_path
        NULL,                 // data_directory
        "我的应用",            // app_name
        "com.example.myapp",  // app_signature
        0                     // single_instance
    );

    if (result == 0) {
        printf("初始化失败\n");
        return 1;
    }

    printf("初始化成功，等待 app-ready 事件...\n");

    // 运行消息循环（DLL 嵌入场景可选）
    // run_message_loop();

    return 0;
}
```

## 更多示例

### 使用无边框窗口

在 JadeView 3.0 中，通过将 `options.noframe = 1` 即可创建无边框窗口：

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("创建无边框窗口\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "无边框窗口示例";
        options.width = 800;
        options.height = 600;
        options.noframe = 1;

        uint32_t new_window_id = create_webview_window(
            "https://www.example.com",
            0,
            &options,
            NULL,
            NULL
        );

        if (new_window_id != 0) {
            printf("无边框窗口创建成功，Window ID：%u\n", new_window_id);
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);

    JadeView_init(1, NULL, NULL, "无边框窗口示例", "com.example.borderless", 0);

    return 0;
}
```

### 使用主题设置

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("创建带主题的窗口\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "主题示例";
        options.width = 800;
        options.height = 600;
        options.theme = "Dark";  // 使用深色主题
        options.background_color = "#1e1e1e";

        uint32_t new_window_id = create_webview_window(
            "https://www.example.com",
            0,
            &options,
            NULL,
            NULL
        );

        if (new_window_id != 0) {
            // 运行时切换主题
            set_window_theme(new_window_id, "Light");
            // 设置窗口背景
            set_window_background_color(new_window_id, "#ffffff");
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);
    JadeView_init(1, NULL, NULL, "主题示例", "com.example.theme", 0);
    return 0;
}
```

## 下一步

现在你已经成功创建了第一个 WebView 窗口！接下来你可以：

- 探索更多 [窗口管理 API](/docs/v3api/window/window-api)
- 了解 [事件系统](/docs/v3api/messaging/event-types)
- 学习如何 [设置主题](/docs/v3api/window/window-appearance#window-theme)
- 查看 [JAPK 资源包](/docs/v3api/resources/japk)
- 查看 [完整 v3 API 参考](/docs/v3api)
