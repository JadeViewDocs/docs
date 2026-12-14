---
title: Dialog API
order: 0
group:
  title: Native UI
  order: 4
---

# Dialog API

The Dialog API provides native file pickers, save dialogs, and message boxes on Windows and Linux.



---

## Tutorial: Choose an image asynchronously from the host

1. Wait until the owner window is ready, then use its actual Window ID.
2. Set a JSON filter and `openFile`, then open the asynchronous dialog from a toolbar button callback.
3. Choose an image or cancel. Inspect the returned JSON in the host log. Do not free the asynchronous callback's string.

![Native dialog diagram: pass the Window ID, open the file picker, and get JSON in the callback](/screenshot/v3-dialog-native.en.svg)

```cpp
#include "JadeView.h"
#include <cstdio>

static void JADEVIEW_CALL on_image_chosen(const char* json) {
    if (json) std::puts(json); // Copy it here if you need it after this callback.
}

int32_t choose_image(uint32_t window_id) {
    FileDialogParams params = {};
    params.window_id = window_id;
    params.title = "Choose an image";
    params.filters = R"([{"name":"Images","extensions":["png","jpg","jpeg"]}])";
    params.properties = "openFile";
    return jade_dialog_show_open_dialog_async(&params, on_image_chosen);
}
```

**Expected result:** This example only prints the result. Success returns `canceled: false` and `filePaths`; canceling returns `canceled: true`. A return value of `1` means the request started, not that the user selected a file.

## Common Conventions

Before using the Dialog API, get familiar with some common parameters and conventions:

- `window_id` - ID of the ready parent window. Pass `0` to open a dialog without an owner.
- `filters` - File type filtering for file dialogs, a JSON array string such as `[{"name":"Image Files","extensions":["jpg","png"]}]`; `"*"` can be used in `extensions` to mean all files
- `properties` - Behavior options for opening the dialog, a comma-separated list of feature names, such as `openFile,openDirectory,multiSelections,showHiddenFiles`
- Synchronous return value - `char*` (UTF-8 JSON). Release it with `jade_text_free()` after use. On Linux, call synchronous dialogs with a parent from outside the UI thread. Use the asynchronous API from the UI thread.
- Asynchronous callback - `void (JADEVIEW_CALL *callback)(const char* json_result)`; the pointer is managed by the library and becomes invalid after the callback returns

:::error{title="Important Reminder"}
The synchronous return values of `jade_dialog_show_open_dialog`, `jade_dialog_show_save_dialog`, and `jade_dialog_show_message_box` are all strings allocated on the heap by JadeView.

As long as you obtain a `char*` — whether it represents success, cancellation, or an error — you should call `jade_text_free(ptr)` once after you are done using it.

If you do not release it, long-running processes will continuously leak memory; if you release it more than once or release a pointer not allocated by JadeView, it may cause a crash.
:::

---

## Simple C++ Example (Synchronous API)

```cpp
#include "JadeView.h"
#include <cstdio>

void example_sync_dialog() {
  FileDialogParams params = {};
  params.window_id = 1;
  params.title = "Select file";
  params.default_path = "D:/";
  params.filters = R"([{"name":"Images","extensions":["jpg","png"]}])";
  params.properties = "openFile";

  char* json = jade_dialog_show_open_dialog(&params);
  if (json) {
    std::printf("open dialog result: %s\n", json);
    jade_text_free(json);  // Synchronous return strings must be released
  }
}
```

---

## Simple C++ Example (Asynchronous API)

```cpp
#include "JadeView.h"
#include <cstdio>

void JADEVIEW_CALL OnMessageBoxDone(const char* json_result) {
  std::printf("message box result: %s\n", json_result ? json_result : "{}");
}

void example_async_dialog() {
  MessageBoxParams params = {};
  params.window_id = 1;
  params.title = "Confirm";
  params.message = "Continue?";
  params.buttons = "OK|Cancel";
  params.default_id = 0;
  params.cancel_id = 1;
  params.type_ = "question";

  int32_t ok = jade_dialog_show_message_box_async(&params, OnMessageBoxDone);
  std::printf("launch async dialog: %d\n", ok);
}
```

---

## File Dialog Parameter Structure

File dialogs use the unified `FileDialogParams` struct to configure their options.

```c
typedef struct FileDialogParams {
  uint32_t window_id;
  const char *title;
  const char *default_path;
  const char *button_label;
  const char *filters;
  const char *properties;
} FileDialogParams;
```

**Detailed parameter descriptions:**

- `window_id` `uint32_t` - Parent window ID; the dialog pops up as a modal dialog of that window. Pass `0` to indicate no specific parent window
- `title` `string` (optional) - Text for the dialog title bar; pass `NULL` or an empty string to use the default title
- `default_path` `string` (optional) - The path opened by default; the dialog will navigate to this directory when opened. Pass `NULL` or an empty string to use the system default location
- `button_label` `string` (optional) - Custom text for the confirmation button. Pass `NULL` to use the system default.
- `filters` `string` - File type filtering rules, a JSON array string defining which types of files can be selected
- `properties` `string` (optional) - Dialog behavior options, a comma-separated string of feature names that control the dialog's functionality

### filters Parameter Example

```json
[
  {
    "name": "Image Files",
    "extensions": ["jpg", "jpeg", "png", "gif"]
  },
  {
    "name": "All Files",
    "extensions": ["*"]
  }
]
```

### properties Parameter Options

- `openFile` - Allow selecting files
- `openDirectory` - Allow selecting folders
- `multiSelections` - Allow selecting multiple files/folders
- `showHiddenFiles` - Show hidden files **(not implemented yet, ignored)**
- `createDirectory` - Allow creating new folders **(not implemented yet, ignored)**
- `treatPackageAsDirectory` - Treat packages as directories (macOS) **(not implemented yet, ignored)**

:::warning{title="Actually effective range"}
The properties that are actually parsed today: **Windows** only `openFile` / `openDirectory` / `multiSelections`; **Linux** only `openDirectory` / `multiSelections`. Any other property is ignored.
:::

### properties Parameter Example

```text
openFile,multiSelections,showHiddenFiles
```

---

## Open File Dialog (Synchronous)

Pops up an "Open File" dialog to select one or more files. This function is a synchronous, blocking interface that returns a JSON string directly.

```c
char* jade_dialog_show_open_dialog(const FileDialogParams* params);
```

**Parameters:**

- `params` `FileDialogParams*` - Pointer to a `FileDialogParams` struct that configures the dialog options

**Return value:**

Returns a UTF-8 encoded JSON string, which must be released by calling `jade_text_free()` after use.

**Returned JSON examples:**

**Successfully selecting a single file:**

```json
{
  "canceled": false,
  "filePaths": ["D:/Documents/image.jpg"]
}
```

**Successfully selecting multiple files (requires multiSelections enabled):**

```json
{
  "canceled": false,
  "filePaths": ["D:/a.jpg", "D:/b.png"]
}
```

**User cancels the selection:**

```json
{
  "canceled": true,
  "filePaths": []
}
```

---

## Save File Dialog (Synchronous)

Pops up a "Save As" dialog to choose the file save location. This function is a synchronous, blocking interface that returns a JSON string directly.

```c
char* jade_dialog_show_save_dialog(const FileDialogParams* params);
```

**Parameters:**

- `params` `FileDialogParams*` - Pointer to a `FileDialogParams` struct that configures the dialog options

**Return value:**

Returns a UTF-8 encoded JSON string, which must be released by calling `jade_text_free()` after use.

**Returned JSON examples:**

**Successfully choosing a save location:**

```json
{
  "canceled": false,
  "filePath": "D:/Documents/output.txt"
}
```

**User cancels the save:**

```json
{
  "canceled": true,
  "filePath": null
}
```

---

## Message Box (Synchronous)

Pops up a message box with an icon (info, warning, error, etc.) and customizable buttons. This function is a synchronous, blocking interface that returns a JSON string directly.

```c
typedef struct MessageBoxParams {
  uint32_t window_id;
  const char *title;
  const char *message;
  const char *detail;
  const char *buttons;
  int32_t default_id;
  int32_t cancel_id;
  const char *type_;
} MessageBoxParams;

char* jade_dialog_show_message_box(const MessageBoxParams* params);
```

**Message box parameter descriptions (`MessageBoxParams`):**

- `window_id` `uint32_t` - Parent window ID; pass `0` to indicate no specific parent window
- `title` `string` - Text for the dialog title bar
- `message` `string` - The main message text, displayed at the top of the dialog
- `detail` `string` (optional) - Supplementary description text, displayed below the main message; can span multiple lines
- `buttons` `string` - Button labels in display order, separated by `\|`. Pass `NULL` or an empty string to use the system's default confirmation button.
- `default_id` `int32_t` - Zero-based index of the initially focused button. Pass `-1` or an invalid index to select the first button.
- `cancel_id` `int32_t` - Zero-based button index returned when the user presses Esc or closes the dialog. Pass `-1` or an invalid index to use the first button labeled `Cancel` (case-insensitive) or `取消`.
- `type_` `string` - Dialog type, which controls the icon style

### type_ Options

- `none` - No icon
- `info` - Information notice ℹ️
- `warning` - Warning notice ⚠️
- `error` - Error notice ❌
- `question` - Question notice ❓

**Return value:**

Returns a UTF-8 encoded JSON string, which must be released by calling `jade_text_free()` after use.

**Returned JSON example:**

```json
{
  "response": 0
}
```

`response` is the zero-based index of the clicked button. Closing returns the cancel button index. The value is `-1` when there is no cancel button or an error occurs.

---

## Quick Error Box

Quickly pops up an error notice with only a title and content, generally used for serious errors that do not require the user to choose among multiple buttons.

```c
int32_t jade_dialog_show_error_box(uint32_t window_id, const char* title, const char* content);
```

**Parameters:**

- `window_id` `uint32_t` - Parent window ID; pass `0` to indicate no specific parent window
- `title` `string` - Error notice title
- `content` `string` - Error notice content

**Return value:**

- `1` - Successfully popped up the message box
- `0` - Failed

---

## Asynchronous Dialog API

If you do not want to block the main thread, you can use the asynchronous versions of the Dialog API.

```c

int32_t jade_dialog_show_open_dialog_async(const struct FileDialogParams* params, void (*callback)(const char*));

int32_t jade_dialog_show_save_dialog_async(const struct FileDialogParams* params, void (*callback)(const char*));

int32_t jade_dialog_show_message_box_async(const struct MessageBoxParams* params, void (*callback)(const char*));
```

**Parameters:**

- `params` - Pointer to the dialog parameter struct
- `callback` `DialogAsyncCallback` - Asynchronous callback, with the function signature `void (JADEVIEW_CALL *)(const char* json_result)`; the parameter is the UTF-8 JSON result

**Return value:**

- `1` - Successfully launched the dialog
- `0` - Failed

**Notes:**

- A return of `1/0` indicates whether the dialog was successfully launched
- After the user completes their action, the UTF-8 JSON result is returned via `callback`
- The callback parameter is managed by the library; if you need to keep it long-term, copy the string yourself
- After the callback returns, the `json_result` pointer is no longer valid

## Print Dialog

### Print a Local File (`jade_print_dialog`)

Prints the specified file using the system's associated program, popping up the system print dialog.

```c
int32_t jade_print_dialog(const char* file_path);
```

- **Parameter**: `file_path` `string` - The absolute path of the file to print
- **Return value**: `1` = success, `0` = failure

Difference from `jade_print(window_id)`:

| API | Purpose |
|-----|------|
| `jade_print(window_id)` | Print web page content (WebView built-in print dialog) |
| `jade_print_dialog(file_path)` | Print a local file |

:::info{title="Platform Support"}
Available on both Windows and Linux:
- **Windows**: `ShellExecuteW("print", file_path)`; the system invokes the associated program by file extension to perform printing.
- **Linux**: CUPS `lp <file>` submits the job to the default printer; a return of `1` means the job was **submitted successfully** (consistent with Windows' "printing started" semantics, not "already printed"). The CUPS client (`cups-client`) must be installed.
:::

---

## About Dialog

### Show the About Dialog (`show_about_dialog`)

Pops up the system's standard "About" dialog.

```c
int32_t show_about_dialog(uint32_t window_id);
```

- The application name is automatically read from the `app_name` set during `JadeView_init`
- The icon automatically uses the window's current icon
- The About content includes the website `https://jade.run` and the release repository `https://github.com/JadeViewDocs/JadeView`

Windows uses the system `ShellAbout` dialog; Linux uses a GTK About dialog. File selection, save, message boxes, and other dialogs are supported on both Windows and Linux.

---



## Calling from Web Pages

Starting with JadeView 3.3, import `dialog` from `jadeview`. See [Web SDK dialogs](/en-US/sdks/web-sdk/dialogs). JadeView 3.2 and earlier use the legacy `window.jade.dialog` interface.
