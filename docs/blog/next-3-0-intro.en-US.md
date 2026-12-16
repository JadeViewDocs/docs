---
title: "JadeView 3.0: Windows and WebViews Are Now Separate"
description: "Why JadeView 3.0 split its window and WebView APIs, what the original performance tests showed, and what changes when migrating from 2.4.8."
tags: [JadeView, 3.0, NEXT, Architecture, Performance]
---

# JadeView 3.0: Windows and WebViews Are Now Separate

JadeView 3.0, code-named **NEXT**, introduced typed events, native title bars, a read-only virtual filesystem, and a new object model. The last change is the one that explains the rest. If you already have a JadeView app, start there rather than reading the release notes from top to bottom.

> This article describes the original 3.0 release. Its API examples and compatibility notes are in that context; the performance tables compare 2.4.8 with 3.0 Alpha.2, not with a current build.

## 1. One window, more than one WebView

In v2, the ID returned by `create_webview_window()` served two jobs. You used it to rename the native window and to navigate the page, run JavaScript, or send it a message. One window had one page, so a single ID seemed sufficient.

In 3.0, a **Window** is the native frame: size, position, decoration, and title bar. A **WebView** is a page surface: navigation, scripts, DevTools, and zoom. A window can host multiple WebViews, and the two types share an ID space whose IDs are not reused.

### What changes in code?

In v2:

```c
uint32_t window_id = create_webview_window("app/index.html", 0, &options, &settings);

set_window_title(window_id, "My app");
navigate_to_url(window_id, "https://example.com", NULL);
execute_javascript(window_id, "document.title");
send_ipc_message(window_id, "message", "hello");
```

In 3.0:

```c
uint32_t window_id  = create_webview_window(url, 0, &options, NULL, NULL);
uint32_t webview_id = get_default_webview(window_id);

set_window_title(window_id, "My app");               // Window ID
navigate_to_url(webview_id, "https://example.com", NULL); // WebView ID
uint64_t req = execute_webview_script(webview_id, "document.title");
```

That extra line changes three things:

1. **You can put a second page in the same window.** A separate sidebar or tab preview no longer needs a transparent borderless window that shadows the main one. Use `add_webview(window_id, url, settings, bounds)` to attach it directly. Bounds can use expressions such as `50%-20px` and recalculate when DPI changes.
2. **The window and page have separate lifetimes.** You can remove a WebView without closing its window, or create an empty window and attach a page later. Closing the window still destroys all of its WebViews.
3. **The wrong kind of ID is an error.** 3.0 can return `JADE_WRONG_OBJECT_TYPE` rather than allowing an operation on the wrong object. This matters because some names stayed the same: `navigate_to_url()` now takes a WebView ID, and the first parameter of `register_resource()` is a WebView ID even where it is named `window_id`. Pass 0 there to share the resource globally.

## 2. Events tell you where they came from

The legacy `jade_on()` callback took a number and a JSON string. It did not carry the event name, source type, sequence, or binary data. App-level events even used 1 as a stand-in ID, despite belonging to no window.

The 3.0 `JadeEvent` carries the name, source kind and ID, related Window and WebView IDs, sequence number, request ID, flags, state, error code, and a data pointer with its length. App events use source ID 0. Binary payloads no longer have to be encoded as Base64 for the typed callback.

Subscribe with `on_app_event`, `on_window_event`, or `on_webview_event`. Existing callers can still use `jade_on()` with its original signature. When unregistering a callback, remember that `jade_off` stops future dispatch but does not wait for a callback already running. Use `jade_off_wait` and wait for its request to complete before freeing callback state.

## 3. Asynchronous work has a receipt

In v2, `execute_javascript()` returned 0 or 1 and sent the result through `javascript-result`. 3.0 gives the caller a 64-bit request ID:

```c
uint64_t request_id = execute_webview_script(webview_id, "document.title");
```

Use `get_request_result` to distinguish accepted (1), pending (2), succeeded (3), failed (4), and cancelled (5). Free any result strings with `free_request_result` and release the result record with `release_request`.

Creation, navigation, script execution, layout changes, and teardown use the shared request model. At launch, the documented limits were 4,096 objects, 8,192 request results, a 4,096-entry UI queue, and 32,768 native notifications with a 16 MiB body limit. The default timeout was 30 seconds, and terminal results were retained for 300 seconds. A timeout does not undo a side effect that has already happened.

## 4. Performance: what got faster, and what did not

These are the original measurements on one Windows 10 machine. The two DLLs were run in alternation with three runs per scenario; each result is the median of those runs. The baseline was **2.4.8.26J01** and the comparison build was **3.0 Alpha.2 Release**.

### Small messages: no HTTP detour on the main path

The v2 `jade.invoke` route went through the local protocol service. In 3.0, it prefers native IPC, with `window.ipc.postMessage` as the underlying browser-to-host transport and shared buffers for supported large messages on Windows. Cases without native IPC, such as some embedded frames, can fall back to the protocol path.

| 64-byte round trip | 2.4.8 | 3.0 Alpha.2 | Change |
| --- | ---: | ---: | ---: |
| Idle RTT P50 | 1.73 ms | 0.17 ms | −90% |
| Idle RTT P95 | 2.25 ms | 0.40 ms | −82% |

### Large messages: fewer copies and no temporary-file round trip

The old page-to-host path split and reassembled large messages and wrote temporary files. With the new shared-memory path, the same 8 MiB upload took about 0.13 seconds instead of 1.6.

| `jade.invoke` upload | 2.4.8 | 3.0 Alpha.2 | Change |
| --- | ---: | ---: | ---: |
| 1 MiB throughput | 19.4 MiB/s | 171.7 MiB/s | +786% |
| 8 MiB throughput | 19.6 MiB/s | 159.4 MiB/s | +712% |
| 8 MiB RTT P50 | 1,588 ms | 126 ms | −92% |

### Files and video: read the bytes the player needs

3.0 added support for HEAD, conditional requests, 304 responses, Range requests, and CORS preflight. Payloads up to 2 MiB can be served without chunking; larger reads use adaptive chunking. In the 1440p MP4 used here, the `moov` index was at the end of the file. Usable Range requests let the player read that index without reading the entire file first.

| Scenario | 2.4.8 | 3.0 Alpha.2 | Change |
| --- | ---: | ---: | ---: |
| 128 MiB Range reassembly, peak host memory | 1,302 MiB | 100 MiB | −92% |
| Single video: `loadeddata` | 1,500 ms | 175 ms | −88% |
| Single video: metadata ready | 1,438 ms | 82 ms | −94% |
| Three concurrent videos: `loadeddata` | 3,113 ms | 238 ms | −92% |
| Three concurrent videos: peak process-tree memory | 3,317 MiB | 1,888 MiB | −43% |

Not everything improved. With four concurrent static-file requests, throughput fell from **216 to 183 MiB/s** (−15%). JPEG receive time rose from **44.3 to 53.1 ms** (+20%). Prioritizing short requests keeps large transfers from blocking control messages, at the cost of some bulk throughput.

The page origin still used HTTP mapping in these benchmarks. HTTPS mapping was tested separately for functional regressions. Three runs are enough to see the trend here, not to establish statistical significance.

## 5. Title bars and dragging

v2 expressed window decoration in one string: `normal`, `no-titlebar`, or `borderless`. If you drew your own title bar in HTML, `-webkit-app-region: drag` could hand the pointer to the system's move loop and swallow the page's `mouseup`. It could also make resizing stutter. In the original comparison, the longest size update dropped from **453 ms to 9.6 ms** when switching to attribute-based dragging.

3.0 separates `noframe` from `title_bar_style` (`default`, `hidden`, or `BarOverlay`). Use `set_titlebar_style()` for height and colors and `set_titlebar_components()` for back, refresh, icon, minimize, and maximize controls. Native controls don't consume WebView layout height.

For dragging, mark a region with `<div jade-region-drag>`. On Windows, the native input path detects dragging without injecting a `mousedown` listener into the page. Clicks still work if you press and release without moving. The Windows behavior includes double-click to maximize and snapping at screen edges. At launch, Linux still used frontend listeners, and drag regions inside iframes or Shadow DOM were not supported.

### Windows splash screen

A window can show a logo and loading animation while the WebView loads. The splash fades once the page is ready and the minimum display time has elapsed; the title bar remains usable during startup. Configure the logo, background, animation color, and minimum duration through `JadeSplashOptions` in `JadeWindowFeatures.splash`. The logo can be a PNG or ICO path, or image bytes.

![Windows splash-screen example](/screenshot/splash-preview.png)

[See the splash-screen API and examples](/en-US/docs/v3api/window/splash-api)

## 6. Menus are declared as a tree

In v2, building a context menu meant creating item objects, saving their IDs, and attaching a list of top-level IDs to the window. Tray menus had a separate interface.

In 3.0, a `JadeMenuItemDesc` array describes the menu. Each item has a kind, and child items reference their parent via `parent_id`. Menus support up to three levels:

```c
jade_set_application_menu(items, count);        // Application menu bar
jade_window_set_menu(window_id, items, count);  // Window menu bar
jade_menu_popup(window_id, items, count, &pos); // Context or tray menu
```

All commands arrive through `menu-command`. For tray menus, call `jade_menu_popup` in the `tray-event` callback. The old item-management and tray-menu APIs and their separate command events are no longer used.

## 7. Read JAPK files without extracting the archive

In v2, `JadeView_load_from_bytes` loaded the archive for the app, but reading a specific file from native code meant unpacking it yourself. In 3.0, you can register and mount the archive as a read-only directory:

```c
uint64_t archive_id = register_japk("app.japk");
uint64_t mount_id   = mount_japk(archive_id, NULL); // Default: sibling app/ directory
FILE *f = fopen("app/index.html", "rb");
if (f) {
    /* Read the file. */
    fclose(f);
}
unmount_japk(mount_id);
unregister_japk(archive_id);
```

The archive is not unpacked into loose files. The mount uses WinFsp on Windows and FUSE3 on Linux. WinFsp is an optional driver; Windows does not ship with it, and installing it requires administrator rights. **Serving HTML, CSS, JavaScript, and images to your WebView does not require a mount or WinFsp.** Mount only if native code needs ordinary filesystem access. Check `get_japk_mount_capabilities()` first and fall back to protocol-based loading if mounting is unavailable.

## 8. Migration checklist

| v2 | 3.0 |
| --- | --- |
| `create_borderless_webview_window` | Initialize window options and set `noframe = 1`, then call [`create_webview_window`](/en-US/docs/v3api/window/window-api#create-a-frameless-window). |
| `execute_javascript(window_id, script)` | Use `execute_webview_script(webview_id, script)` and track its request ID. |
| `frame_style = "no-titlebar"` | Set `noframe` and `title_bar_style` separately. |
| `set_window_frame_style(...)` | Use `set_window_frame(window_id, noframe, title_bar_style)`. |
| `set_titlebar_overlay_style(...)` | Use `set_titlebar_style(...)`. |
| `jade_menu_item_*` and `jade_set_context_menu_items` | Use a `JadeMenuItemDesc` array and `jade_menu_popup`. |
| `tray_set_menu_items` and `tray-menu-command` | Open a menu from `tray-event`; handle selections via `menu-command`. |
| `utf8_to_gbk` and `gbk_to_utf8` | Use `smart_convert_encoding` and pass the input length in bytes. |
| `/---event--/*` event bridge | Use `window.ipc.postMessage` and host-side `jade_on` or typed events. |
| JSON POST invoke | Use `jade.invoke`, which prefers native IPC. |
| `-webkit-app-region: drag` | Prefer `jade-region-drag` for windows using the new drag handling. |

The original 3.0 ABI identifier was `0x00030002`. Build against the `JadeView.h` that comes with the runtime you actually ship. For dynamic bindings, verify the ABI and process architecture with `jade_get_abi_info`. Use `window_options_default` to initialize `WebViewWindowOptions` with the right `struct_size` and `abi_version` before overriding fields. Pass optional splash, content protection, and position persistence settings through `JadeWindowFeatures`.

Windows local pages moved from HTTP to an HTTPS origin. The host still uses `jade://`, while the page sees `https://jade.<segment>`. This is origin mapping inside the engine, not a listening HTTPS server and not a certificate installation. Old HTTP-origin storage is not migrated automatically, so use relative URLs rather than hard-coding the old origin.

[ABI contract](/en-US/docs/v3api/overview/abi) · [Window options](/en-US/docs/v3api/window/window-api)

## 9. Why NEXT?

At the 3.0 launch, macOS was not implemented, some Linux capabilities were still incomplete, and the Windows combinations of DPI, decoration, focus, and the relevant runtime dependencies still needed broader real-machine testing. For an existing app, start your migration with the **struct prefixes** and **ID semantics**. An old Window ID passed to a page API may still compile even though it will fail at runtime.

2.4.8 could have been followed by 2.5. Instead, JadeView changed what its two main objects mean. That is why NEXT was a major version, not another small update to v2.

[Read the JadeView v3 documentation](/en-US/docs/v3api)
