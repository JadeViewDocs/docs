---
title: Create a Page
order: 1
group:
  title: Pages
  order: 1.5
---

# Create a Page

<span id="webview-api-page-control"></span>

In JadeView, a **page** is a WebView instance. Page APIs use its **WebView ID**, which is distinct from the Window ID.

A window and a web view are two distinct objects: **window operations use a Window ID, page operations use a WebView ID**. Both kinds of ID share a single non-reusable number space; passing an ID of the wrong type is rejected.

`create_webview_window` returns a **Window ID**; call `get_default_webview(window_id)` for its default WebView ID (no need to wait for an event). `create_webview` / `add_webview` return a **WebView ID** directly.

Destroying the default WebView clears the default association — another instance is not selected automatically. Destroying a Window destroys all of its WebViews first.

---

Configuration starts with `struct_size` / `abi_version`. Initialize with the two-argument default function (`out, sizeof(*out)`), which returns `JADE_OK` on success; NULL creation options use defaults. See [V3 ABI](/en-US/docs/v3api/overview/abi).

## Quick start: Open a page and get its ID

1. After a successful `app-ready`, call the helper with the URL of a local test page or `https://example.com`.
2. Keep both returned IDs. Use `get_webview_state` outside event callbacks to ensure the page is Ready, and check `webview-did-finish-load` to confirm the URL has loaded.
3. **Expected result:** One window opens with one page. Use the Window ID for the window itself and the WebView ID to [navigate or reload](/en-US/docs/v3api/page/page-navigation).

```c
#include "JadeView.h"

uint32_t open_page(const char *url, uint32_t *window_id) {
    *window_id = create_webview_window(url, 0, NULL, NULL, NULL);
    return *window_id ? get_default_webview(*window_id) : 0;
}
```

![Open a host window and use its Window ID to find the default WebView ID](/screenshot/v3-page-create.en.svg)

## Page guides

- [Page Lifecycle](/en-US/docs/v3api/page/page-lifecycle)
- [Page Layout](/en-US/docs/v3api/page/page-layout)
- [Navigation and History](/en-US/docs/v3api/page/page-navigation)
- [Scripts, Debugging, and Printing](/en-US/docs/v3api/page/page-tools)
- [Page Permissions](/en-US/docs/v3api/page/permission-api)

## Creating and Attaching WebViews

Three entry points:

```c
uint32_t create_webview(const char* url, const struct WebViewSettings* settings);
uint32_t add_webview(uint32_t window_id, const char* url, const struct WebViewSettings* settings, const struct WebViewBounds* bounds);
uint64_t add_webview_to_window(uint32_t window_id, uint32_t webview_id, const struct WebViewBounds* bounds);
```

- `create_webview` — creates a logical WebView; the native engine is allocated only when it is attached to a window. Pass `NULL` for `settings` to use the defaults.
- `add_webview` — creates and attaches in one step; the target window may still be in the process of being created. Pass `NULL` for `settings` / `bounds` to use the defaults.
- `add_webview_to_window` — attaches a WebView obtained from `create_webview`. Returns a **request ID**; read the outcome through `get_request_result` (see [Core API](/en-US/docs/v3api)).

```c
uint32_t window_id = create_webview_window(url, 0, NULL, NULL, NULL);

/* Append an independent view with custom settings */
struct WebViewSettings settings;
webview_settings_default(&settings, sizeof settings);
settings.user_agent = "MyApp/1.0";
uint32_t second = add_webview(window_id, "https://example.com", &settings, NULL);

/* Page operations always use the WebView ID */
send_ipc_message(second, "message", "hello");
```

### View settings (`WebViewSettings`)

```c
typedef struct WebViewSettings {
  uint32_t struct_size;
  uint32_t abi_version;
  int32_t autoplay;
  int32_t background_throttling;
  int32_t allow_right_click;
  const char *user_agent;
  const char *preload_js;
  int32_t allow_fullscreen;
  const char *postmessage_allowed_origins;
  const char *cors_allowed_origins;
  int32_t password_autofill;
  int32_t form_autofill;
  int32_t incognito;
  int32_t disable_clipboard;
  const char *proxy_url;
  int32_t focused;
  const char *profile_name;
  int32_t devtools;
  double zoom_factor;
  const char *background_color;
} WebViewSettings;
```

| Field | C type | Description |
| --- | --- | --- |
| `autoplay` | `int32_t` | Whether media may autoplay (`0` no, `1` yes) |
| `background_throttling` | `int32_t` | `0` / `2` use the engine default; `1` disables background timer throttling through WebView2 startup switches. On Linux both `1` and `2` return a not-implemented error. WebViews in the same browser environment must use the same policy — conflicting values make creation fail; isolate them with different Profiles |
| `allow_right_click` | `int32_t` | Whether the page context menu is allowed (`0` disabled, `1` allowed) |
| `user_agent` | `const char*` | Custom User-Agent; `NULL` uses the default UA |
| `preload_js` | `const char*` | JavaScript **source string** to inject (not a file path, and it does not provide Electron preload's isolated world); `NULL` disables preloading |
| `allow_fullscreen` | `int32_t` | Whether the page Fullscreen API is allowed |
| `postmessage_allowed_origins` | `const char*` | Origins allowed to send `postMessage` to the main process, separated by commas or semicolons; `*` allows all. It constrains page messages, not the browser same-origin policy as a whole |
| `cors_allowed_origins` | `const char*` | Origins allowed to access custom protocols cross-origin, separated by commas or semicolons; `*` allows all. It constrains custom-protocol cross-origin access, not the browser same-origin policy as a whole. On Windows, when unset or blank the custom-protocol IPC path allows any Origin by default (including remote pages), so set it explicitly to restrict access; on Linux local HTTPS ignores this field and uses per-View credentials with same-origin checks |
| `password_autofill` | `int32_t` | Account / password autofill (`0` disabled, `1` enabled); how much the system engine supports varies |
| `form_autofill` | `int32_t` | Generic form autofill (`0` disabled, `1` enabled); how much the system engine supports varies |
| `incognito` | `int32_t` | Private / incognito browsing (`0` normal, `1` incognito) |
| `disable_clipboard` | `int32_t` | Disable clipboard read/write permission (`0` allowed, `1` disabled) |
| `proxy_url` | `const char*` | Proxy URL such as `"http://127.0.0.1:7890"` or `"socks5://127.0.0.1:1080"`; `NULL` means no proxy |
| `focused` | `int32_t` | Whether the WebView takes focus automatically on creation (`0` no, `1` yes) |
| `profile_name` | `const char*` | Named Profile. On Linux a named environment exclusively owns the WebView and keeps a fixed HTTPS origin, including incognito and views that only load remote pages; a second view with the same name fails to create. Unnamed views are isolated temporarily. Windows keeps the existing name validation. Linux integration still awaits build and native playback verification. |
| `devtools` | `int32_t` | `0` follows the global `devmod` captured at init, `1` forces it on, `2` forces it off; it affects this WebView only and leaves other `devmod` behavior unchanged |
| `zoom_factor` | `double` | Initial page zoom; `0` uses the engine default `1.0`, positive values are the factor. Windows applies it before the first navigation; Linux applies it after Wry creation and does not guarantee it takes effect before the first frame |
| `background_color` | `const char*` | WebView background color; accepts `#RRGGBB`, `#RRGGBBAA`, `rgb(r,g,b)` and `rgba(r,g,b,a)` (`a` in `0`–`1`); `NULL` inherits the window background. An opaque page background still covers it, and Wry ignores it when the window sets `transparent=1`. Windows only supports fully transparent or fully opaque — intermediate alpha becomes opaque |

:::warning
Call `webview_settings_default` before using a non-empty settings struct (`NULL` means defaults; see [Core API](/en-US/docs/v3api)). The host-bound full field layout must match `include/JadeView.h`.
:::

## Links from the former WebView reference

- <span id="quick-start-put-two-pages-side-by-side-in-one-window"></span>[Quick start: Put two pages side by side in one window](/en-US/docs/v3api/page/page-layout#quick-start-put-two-pages-side-by-side-in-one-window)
- <span id="navigation-and-history"></span>[Navigation and History](/en-US/docs/v3api/page/page-navigation#navigation-and-history)
- <span id="navigate-to-a-url-navigate_to_url"></span>[Navigate to a URL (`navigate_to_url`)](/en-US/docs/v3api/page/page-navigation#navigate-to-a-url-navigate_to_url)
- <span id="go-back-webview_go_back"></span>[Go Back (`webview_go_back`)](/en-US/docs/v3api/page/page-navigation#go-back-webview_go_back)
- <span id="go-forward-webview_go_forward"></span>[Go Forward (`webview_go_forward`)](/en-US/docs/v3api/page/page-navigation#go-forward-webview_go_forward)
- <span id="check-whether-back-is-possible-webview_can_go_back"></span>[Check Whether Back Is Possible (`webview_can_go_back`)](/en-US/docs/v3api/page/page-navigation#check-whether-back-is-possible-webview_can_go_back)
- <span id="check-whether-forward-is-possible-webview_can_go_forward"></span>[Check Whether Forward Is Possible (`webview_can_go_forward`)](/en-US/docs/v3api/page/page-navigation#check-whether-forward-is-possible-webview_can_go_forward)
- <span id="usage-notes"></span>[Usage Notes](/en-US/docs/v3api/page/page-navigation#usage-notes)
- <span id="reload-the-page-reload_webview_window"></span>[Reload the Page (`reload_webview_window`)](/en-US/docs/v3api/page/page-navigation#reload-the-page-reload_webview_window)
- <span id="set-page-zoom-set_webview_zoom"></span>[Set Page Zoom (`set_webview_zoom`)](/en-US/docs/v3api/page/page-navigation#set-page-zoom-set_webview_zoom)
- <span id="clear-browsing-data-clear_browsing_data"></span>[Clear Browsing Data (`clear_browsing_data`)](/en-US/docs/v3api/page/page-navigation#clear-browsing-data-clear_browsing_data)
- <span id="query-the-page-url-get_webview_url"></span>[Query the Page URL (`get_webview_url`)](/en-US/docs/v3api/page/page-navigation#query-the-page-url-get_webview_url)
- <span id="executing-scripts"></span>[Executing Scripts](/en-US/docs/v3api/page/page-tools#executing-scripts)
- <span id="execute_webview_script"></span>[`execute_webview_script`](/en-US/docs/v3api/page/page-tools#execute_webview_script)
- <span id="window-level-settings"></span>[Window-Level Settings](/en-US/docs/v3api/window/window-flags#set-content-protection-set_content_protection)
- <span id="set-content-protection-set_content_protection"></span>[Set Content Protection (`set_content_protection`)](/en-US/docs/v3api/window/window-flags#set-content-protection-set_content_protection)
- <span id="devtools"></span>[DevTools](/en-US/docs/v3api/page/page-tools#devtools)
- <span id="open-devtools-open_devtools"></span>[Open DevTools (`open_devtools`)](/en-US/docs/v3api/page/page-tools#open-devtools-open_devtools)
- <span id="close-devtools-close_devtools"></span>[Close DevTools (`close_devtools`)](/en-US/docs/v3api/page/page-tools#close-devtools-close_devtools)
- <span id="check-whether-devtools-is-open-is_devtools_open"></span>[Check Whether DevTools Is Open (`is_devtools_open`)](/en-US/docs/v3api/page/page-tools#check-whether-devtools-is-open-is_devtools_open)
- <span id="printing"></span>[Printing](/en-US/docs/v3api/page/page-tools#printing)
- <span id="print-webview-content-jade_print"></span>[Print WebView Content (`jade_print`)](/en-US/docs/v3api/page/page-tools#print-webview-content-jade_print)
- <span id="runtime-information"></span>[Runtime Information](/en-US/docs/v3api/page/page-tools#runtime-information)
- <span id="get-the-webview-version-get_webview_version"></span>[Get the WebView Version (`get_webview_version`)](/en-US/docs/v3api/page/page-tools#get-the-webview-version-get_webview_version)
- <span id="asynchronous-webview-operations-and-layout"></span>[Asynchronous WebView Operations and Layout](/en-US/docs/v3api/page/page-layout)
- <span id="set-bounds-set_webview_bounds"></span>[Set Bounds (`set_webview_bounds`)](/en-US/docs/v3api/page/page-layout#set-bounds-set_webview_bounds)
- <span id="navigate-navigate_webview"></span>[Navigate (`navigate_webview`)](/en-US/docs/v3api/page/page-navigation#navigate-navigate_webview)
- <span id="reload-reload_webview"></span>[Reload (`reload_webview`)](/en-US/docs/v3api/page/page-navigation#reload-reload_webview)
- <span id="show--hide-set_webview_visible"></span>[Show / Hide (`set_webview_visible`)](/en-US/docs/v3api/page/page-lifecycle#show--hide-set_webview_visible)
- <span id="focus-focus_webview"></span>[Focus (`focus_webview`)](/en-US/docs/v3api/page/page-lifecycle#focus-focus_webview)
- <span id="destroy--recreate-destroy_webview--recreate_webview"></span>[Destroy / Recreate (`destroy_webview` / `recreate_webview`)](/en-US/docs/v3api/page/page-lifecycle#destroy--recreate-destroy_webview--recreate_webview)
- <span id="layout-structure"></span>[Layout Structure](/en-US/docs/v3api/page/page-layout#layout-structure)
- <span id="query-bounds-get_webview_bounds--free_webview_bounds_result"></span>[Query Bounds (`get_webview_bounds` / `free_webview_bounds_result`)](/en-US/docs/v3api/page/page-layout#query-bounds-get_webview_bounds--free_webview_bounds_result)
