---
title: Quick Start
order: 0
group:
  title: "Tutorial"
  order: 1
---

# Quick Start

This guide helps you get started with **JadeView 3.0** and create your first WebView window.

> In JadeView 3.0, **Window** and **WebView** are two separate object types. Configuration structs begin with `struct_size` / `abi_version` and must be initialized with their `*_default` helper before use.

## Prerequisites
### Download the JadeView library
Before you begin, make sure you have:

- Windows 10/11 or Linux
- The JadeView DLL and header file (`JadeView_x64.dll` and `JadeView.h`), available from GitHub Releases: [https://github.com/JadeViewDocs/JadeView/releases](https://github.com/JadeViewDocs/JadeView/releases)
- A basic understanding of C

### Install WebView2

To use JadeView on Windows you need the Microsoft Edge WebView2 Runtime:

- Download: [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download)
- Detailed guide: [WebView2 Installation Guide](/en-US/docs/spec/webview2-installation)

JadeView is a Rust-based WebView window library designed for performance, security and ease of use.


## Step 1: Initialize the runtime

First, initialize JadeView. This starts the GUI thread and the event loop.

```c
#include <stdio.h>
#include "JadeView.h"

int main() {
    // Initialize JadeView
    // Parameters:
    // 1. enable_devmod: developer mode (1 = on, 0 = off)
    // 2. log_path: log file path, NULL means no file
    // 3. data_directory: data root directory, NULL uses the default
    // 4. app_name: app display name
    // 5. app_signature: unique app identifier (at least 6 characters)
    // 6. single_instance: single instance (1 = single, 0 = multiple)
    int result = JadeView_init(
        1,                    // enable_devmod
        NULL,                 // log_path
        NULL,                 // data_directory
        "My App",             // app_name
        "com.example.myapp",  // app_signature
        0                     // single_instance
    );

    if (result == 0) {
        printf("Initialization failed\n");
        return 1;
    }

    printf("Initialized, waiting for the app-ready event...\n");

    // Windows can only be created after the app-ready event

    return 0;
}
```

**Important: register the `app-ready` event before calling `JadeView_init`, otherwise you may miss it.**

## Step 2: Register the app-ready event and create a window

Once `app-ready` fires and `event_data` contains `"ok":true`, initialize the configuration structs with `window_options_default` / `webview_settings_default` / `window_features_default` and create the window.

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// app-ready event callback (source_id is always 0 for app events)
const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    // Check for "ok":true in the JSON payload
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView is ready, you can now create a window\n");

        WebViewWindowOptions options;
        if (window_options_default(&options, sizeof(options)) != JADE_OK) {
            printf("Failed to initialize window options\n");
            return NULL;
        }
        options.title = "My First Window";
        options.width = 800;
        options.height = 600;
        options.resizable = 1;
        options.noframe = 0;
        options.title_bar_style = "default";  // default, hidden, BarOverlay
        options.theme = "System";           // Light, Dark, System
        options.x = -1;                     // -1, -1 means centered
        options.y = -1;
        options.focus = 1;

        WebViewSettings settings;
        if (webview_settings_default(&settings, sizeof(settings)) != JADE_OK) {
            printf("Failed to initialize WebView settings\n");
            return NULL;
        }
        settings.allow_right_click = 1;
        settings.devtools = 1;

        JadeWindowFeatures features;
        if (window_features_default(&features, sizeof(features)) != JADE_OK) {
            printf("Failed to initialize window features\n");
            return NULL;
        }
        features.content_protection = 0;
        features.auto_save_state = 0;

        // Create the window and its default WebView (5 arguments in v3)
        uint32_t new_window_id = create_webview_window(
            "https://www.example.com",
            0,
            &options,
            &settings,
            &features
        );

        if (new_window_id == 0) {
            printf("Failed to create window\n");
        } else {
            uint32_t view_id = get_default_webview(new_window_id);
            printf("Window created, Window ID: %u, WebView ID: %u\n", new_window_id, view_id);
        }
    } else {
        printf("JadeView initialization failed: %s\n", event_data ? event_data : "unknown error");
    }

    return NULL;
}

int main() {
    // Register the app-ready event first
    jade_on("app-ready", app_ready_callback);

    // Initialize
    int result = JadeView_init(
        1,
        NULL,
        NULL,
        "My App",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("Initialization failed\n");
        return 1;
    }

    printf("Initialized, waiting for the app-ready event...\n");

    // Run the message loop (optional; usually not needed when embedding the DLL)
    // run_message_loop();

    return 0;
}
```

## Step 3: Use a JAPK asset package

JadeView 3.0 supports read-only JAPK mounting (and remains compatible with `set_protocol_service_path`). Here is an example using JAPK:

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView is ready\n");

        // Set the local protocol service path - using a JAPK file
        char url_buffer[512];
        const char* japk_path = "C:\\path\\to\\your\\app.japk";

        int32_t protocol_result = set_protocol_service_path(
            japk_path,
            url_buffer,
            sizeof(url_buffer),
            0  // hot_reload: 0 = disabled, 1 = enabled
        );

        if (protocol_result == 1) {
            printf("Protocol URL: %s\n", url_buffer);

            WebViewWindowOptions options;
            window_options_default(&options, sizeof(options));
            options.title = "JAPK Example";
            options.width = 800;
            options.height = 600;
            options.resizable = 1;

            // Navigate to index.html inside the JAPK
            uint32_t new_window_id = create_webview_window(
                url_buffer,
                0,
                &options,
                NULL,
                NULL
            );

            if (new_window_id == 0) {
                printf("Failed to create window\n");
            } else {
                printf("Window created, ID: %u\n", new_window_id);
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
        "My App",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("Initialization failed\n");
        return 1;
    }

    printf("Initialized\n");

    return 0;
}
```

## Step 4: Register other events

You can use `jade_on` to register window and WebView events:

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// window-closing event callback (return NULL to allow, non-NULL to block)
const char* window_closing_callback(uint32_t window_id, const char* event_data) {
    (void)event_data;
    printf("Window %u is about to close\n", window_id);
    return NULL;
}

// webview-did-finish-load event callback (source_id is the WebView ID)
const char* page_loaded_callback(uint32_t webview_id, const char* event_data) {
    printf("WebView %u loaded: %s\n", webview_id, event_data ? event_data : "");
    return NULL;
}

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView is ready\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "Event Example";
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
        "My App",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("Initialization failed\n");
        return 1;
    }

    printf("Initialized\n");

    return 0;
}
```

## Step 5: Clean up resources

When all windows are closed, listen for the `window-all-closed` event and call `jadeview_exit` (or `jadeview_exit_wait` from the host thread) to release resources.

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// window-all-closed event callback
const char* window_all_closed_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    (void)event_data;
    printf("All windows closed, cleaning up resources\n");
    jadeview_exit();
    return NULL;
}

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView is ready\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "Cleanup Example";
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
        "My App",
        "com.example.myapp",
        0
    );

    if (result == 0) {
        printf("Initialization failed\n");
        return 1;
    }

    printf("Initialized\n");

    return 0;
}
```

## Complete example

Here is a complete example showing the standard JadeView 3.0 window-creation flow:

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

// window-all-closed event callback
const char* window_all_closed_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    (void)event_data;
    printf("All windows closed, cleaning up resources\n");
    jadeview_exit();
    return NULL;
}

// app-ready event callback
const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("JadeView is ready, you can now create a window\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "My First Window";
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
            printf("Failed to create window\n");
            return NULL;
        }

        printf("Window created, Window ID: %u\n", new_window_id);
    } else {
        printf("JadeView initialization failed: %s\n", event_data ? event_data : "unknown error");
    }

    return NULL;
}

int main() {
    // Register events
    jade_on("app-ready", app_ready_callback);
    jade_on("window-all-closed", window_all_closed_callback);

    // Initialize
    int result = JadeView_init(
        1,                    // enable_devmod
        NULL,                 // log_path
        NULL,                 // data_directory
        "My App",             // app_name
        "com.example.myapp",  // app_signature
        0                     // single_instance
    );

    if (result == 0) {
        printf("Initialization failed\n");
        return 1;
    }

    printf("Initialized, waiting for the app-ready event...\n");

    // Run the message loop (optional when embedding the DLL)
    // run_message_loop();

    return 0;
}
```

## More examples

### Borderless window

In JadeView 3.0, set `options.noframe = 1` to create a borderless window:

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("Creating a borderless window\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "Borderless Window Example";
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
            printf("Borderless window created, Window ID: %u\n", new_window_id);
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);

    JadeView_init(1, NULL, NULL, "Borderless Window Example", "com.example.borderless", 0);

    return 0;
}
```

### Theme settings

```c
#include <stdio.h>
#include <string.h>
#include "JadeView.h"

const char* app_ready_callback(uint32_t source_id, const char* event_data) {
    (void)source_id;
    if (event_data && strstr(event_data, "\"ok\":true")) {
        printf("Creating a themed window\n");

        WebViewWindowOptions options;
        window_options_default(&options, sizeof(options));
        options.title = "Theme Example";
        options.width = 800;
        options.height = 600;
        options.theme = "Dark";  // use dark theme
        options.background_color = "#1e1e1e";

        uint32_t new_window_id = create_webview_window(
            "https://www.example.com",
            0,
            &options,
            NULL,
            NULL
        );

        if (new_window_id != 0) {
            // Switch theme at runtime
            set_window_theme(new_window_id, "Light");
            // Set the window background
            set_window_background_color(new_window_id, "#ffffff");
        }
    }
    return NULL;
}

int main() {
    jade_on("app-ready", app_ready_callback);
    JadeView_init(1, NULL, NULL, "Theme Example", "com.example.theme", 0);
    return 0;
}
```

## Next steps

You've created your first WebView window! Next you can:

- Explore more [Window Management APIs](/en-US/docs/v3api/window/window-api)
- Learn about the [Event System](/en-US/docs/v3api/messaging/event-types)
- See how to [set themes](/en-US/docs/v3api/window/window-appearance#window-theme)
- Check out [JAPK asset packages](/en-US/docs/v3api/resources/japk)
- Read the [full v3 API reference](/en-US/docs/v3api)
