---
title: Page Permissions
order: 6
group:
  title: Pages
  order: 1.5
---

# Page Permissions

<span id="web-permission-api"></span>

When a page requests camera, microphone, display capture, file access, clipboard read, geolocation, notifications or other permissions, the main process decides whether to allow or deny them in a single handler.

## Register Handler

```c
set_webview_permission_handler(permission_callback);
```

Clear the handler:

```c
clear_webview_permission_handler();
```

## Callback Signature

```c
int32_t JADEVIEW_CALL permission_callback(uint32_t webview_id, const char* event_data);
```

- `webview_id`: the **WebView ID** that initiated the permission request.
- `event_data`: UTF-8 JSON, for example:

```json
{
  "webview_id": 1,
  "kind": "camera",
  "requestingUrl": "https://example.com/",
  "origin": "https://example.com",
  "isUserInitiated": true,
  "mediaTypes": ["video"]
}
```

## Permission Types

| `kind` | Meaning |
| --- | --- |
| `camera` | Camera |
| `microphone` | Microphone |
| `display-capture` | Screen / window / tab capture |
| `file-system-access` | File system access, such as `showOpenFilePicker`, `showDirectoryPicker` |
| `clipboard-read` | Read the clipboard |
| `geolocation` | Geolocation |
| `notifications` | Web notifications |
| `midi` | MIDI devices |
| `sensors` | Sensors |
| `local-fonts` | Local font access |
| `window-management` | Multi-window management |
| `pointer-lock` | Pointer lock |
| `automatic-downloads` | Automatic downloads |
| `autoplay` | Media autoplay |
| `other` | Other or unrecognized permissions |

## Callback Return Value

The integer returned by the callback determines the permission result:

| Return value | Result |
| --- | --- |
| `0` | Use the browser default behavior |
| `1` | Allow the permission |
| `-1` | Deny the permission |
| Any other value | Deny the permission |

The browser default behavior is used when no handler is set.

## Example

```c
#include "JadeView.h"

static uint32_t preview_id = 0;

static int32_t JADEVIEW_CALL on_permission(uint32_t webview_id, const char *data) {
    (void)data;
    return preview_id != 0 && webview_id == preview_id ? -1 : 0;
}

/* Set this on the host before the preview can request permissions. */
void protect_preview(uint32_t webview_id) {
    preview_id = webview_id;
    set_webview_permission_handler(on_permission);
}
```

This example rejects every permission request from the preview view, not just camera access.

### Verify the behavior

1. Create a preview WebView with an HTTPS test page that supports the camera API. Call `protect_preview(view_id)` with that WebView ID before the user clicks the test button.
2. In the button's click handler, call `navigator.mediaDevices.getUserMedia({ video: true })` and catch the Promise rejection. Test with a camera present and no saved permission decision for the site.
3. **Expected result:** The preview's camera request is denied. The page receives a rejection, typically `NotAllowedError` on WebView2, and other views retain browser defaults. To allow a trusted site, parse the callback JSON and check the WebView ID, permission kind, and trusted origin rather than granting globally.

![The preview WebView requests camera access, the host denies it by WebView ID, and other views keep browser defaults](/screenshot/v3-page-permission.en.svg)

## Platform Support

- Windows: fully supports WebView2 permission types; `requestingUrl` and `origin` in event data are available.
- Linux: due to WebKitGTK limitations, `requestingUrl` and `origin` may be empty; Windows-specific types such as `file-system-access` may be reported as `other`.

## Error Handling Recommendations

- The permission callback is synchronous; do not block for a long time or perform time-consuming work inside it.
- When no handler is set, the browser default behavior is used; if you need strict unified allow/deny, call `set_webview_permission_handler` first.
- The permission handler is called inline synchronously on the GUI thread; see [Event Types](/en-US/docs/v3api/messaging/event-types#ipc-callback-returns).
