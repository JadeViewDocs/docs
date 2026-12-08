---
title: Dialog Frontend API
order: 1
group:
  title: Frontend API
  order: 2
---

# Dialog Frontend API

**Purpose**: Pop up native system file dialogs, save dialogs, and message dialogs directly from **HTML/JS**, instead of drawing them yourself with divs. You call methods on **`jade.dialog`**, which return a **Promise**, and the result contains a path or which button the user clicked.

The method shape is close to the **Electron `dialog` module** (Promises, options objects); for the corresponding C-side structs, see [Dialog API](/en-US/docs/v3api/native/dialog-api).

---

## Tutorial: Open a system file picker from a page button

1. Put the snippet in HTML loaded by a JadeView WebView, not an ordinary browser page.
2. Click Choose Image and use `await` to wait for the system picker.
3. Choose an image to show its path. Open the picker again and cancel to verify that the page shows the cancel message.

![Frontend dialog diagram: a page button opens the system picker and the Promise returns a path or cancellation](/screenshot/v3-dialog-frontend.en.svg)

```html
<button id="choose">Choose Image</button>
<p id="result" role="status"></p>
<script>
  const button = document.querySelector("#choose");
  const result = document.querySelector("#result");
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const { canceled, filePaths } = await jade.dialog.showOpenDialog({
        title: "Choose an image",
        filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg"] }],
        properties: ["openFile"],
      });
      result.textContent = canceled ? "Canceled" : (filePaths[0] ?? "No file selected");
    } catch (error) {
      result.textContent = String(error);
    } finally {
      button.disabled = false;
    }
  });
</script>
```

**Expected result:** `filePaths` contains the chosen paths, not the file contents. To preview or process those files, have the host read them according to the application's file access rules.

## Common Methods at a Glance

| Method | What it does |
|------|--------|
| `jade.dialog.showOpenDialog(options)` | Let the user **select one or more files**. |
| `jade.dialog.showSaveDialog(options)` | Let the user choose a **save path and file name**. |
| `jade.dialog.showMessageBox(options)` | **Prompt / confirm** (multiple buttons, icon type, etc.). |
| `jade.dialog.showErrorBox(title, content)` | **Simple error dialog**, with only a confirm button. |

---

## showOpenDialog

Displays an open file dialog, used to select one or more files.

**Parameters** — `options` (Object):

- `title` — Dialog title
- `defaultPath` — Default path to open
- `buttonLabel` — Custom label for the confirm button
- `filters` — Array of file filters, in the format `[{ name: string, extensions: string[] }]`
- `properties` — Array of strings; see the available values below
- `blocking` — Whether to disable the parent window while the dialog is open, defaults to `true` (does not affect JS: the invoke always returns immediately and the result comes back asynchronously via the Promise)

**Return value** — `Promise<Object>`:

- `canceled` — Whether it was canceled
- `filePaths` — Array of selected file paths

**Example**:

```javascript
const result = await jade.dialog.showOpenDialog({
  title: 'Select Image',
  filters: [
    { name: 'Images', extensions: ['jpg', 'png'] },
    { name: 'All Files', extensions: ['*'] }
  ],
  properties: ['openFile', 'multiSelections']
});

if (!result.canceled) {
  console.log('Selected files:', result.filePaths);
}
```

---

## showSaveDialog

Displays a save file dialog.

**Parameters** — `options` (Object):

- `title` — Dialog title
- `defaultPath` — Default save path
- `buttonLabel` — Custom label for the confirm button
- `filters` — Array of file filters
- `blocking` — Whether to disable the parent window while the dialog is open, defaults to `true` (does not affect JS: the invoke always returns immediately and the result comes back asynchronously via the Promise)

**Return value** — `Promise<Object>`:

- `canceled` — Whether it was canceled
- `filePath` — Selected save file path

**Example**:

```javascript
const result = await jade.dialog.showSaveDialog({
  title: 'Save File',
  defaultPath: 'document.txt'
});

if (!result.canceled) {
  console.log('Save path:', result.filePath);
}
```

---

## showMessageBox

Displays a message box, used for information prompts, warnings, or user confirmation.

**Parameters** — `options` (Object):

- `title` — Message box title
- `message` — Message box content
- `detail` — Detailed information
- `buttons` — Button labels in display order. Omit the array or pass an empty array to use the system's default confirmation button.
- `defaultId` — Zero-based index of the initially focused button. An omitted or invalid index selects the first button.
- `cancelId` — Zero-based button index returned when the user presses Esc or closes the dialog. An omitted or invalid index uses the first button labeled `Cancel` (case-insensitive) or `取消`.
- `type` — Icon type; see the available values below
- `blocking` — Whether to disable the parent window while the dialog is open, defaults to `true` (does not affect JS: the invoke always returns immediately and the result comes back asynchronously via the Promise)

**Return value** — `Promise<Object>`:

- `response` — Zero-based index of the clicked button. Closing returns the cancel button index, or `-1` when no cancel button is configured or recognized.

**Example**:

```javascript
const result = await jade.dialog.showMessageBox({
  title: 'Confirm',
  message: 'Are you sure you want to delete this file?',
  detail: 'This action cannot be undone',
  buttons: ['OK', 'Cancel'],
  defaultId: 1,
  cancelId: 1,
  type: 'warning'
});

if (result.response === 0) {
  console.log('User confirmed');
}
```

---

## showErrorBox

Displays an error dialog.

**Parameters**:

- `title` — Error dialog title
- `content` — Error message content

**Return value** — `Promise<void>`

```javascript
await jade.dialog.showErrorBox('Operation Failed', 'Unable to connect to the server');
```

---

## Options Reference

### type Icon Types

| Value | Description |
|----|------|
| `'none'` | No icon |
| `'info'` | Information |
| `'error'` | Error |
| `'warning'` | Warning |
| `'question'` | Question / confirmation |

### properties Dialog Features

| Property value | Description |
|--------|------|
| `'openFile'` | Allow selecting files (default) |
| `'openDirectory'` | Allow selecting folders |
| `'multiSelections'` | Allow multiple selection |
| `'showHiddenFiles'` | Show hidden files **(not implemented yet, ignored)** |
| `'promptToCreate'` | Prompt to create the file if it does not exist **(not implemented yet, ignored)** |

---

## Complete Example

```javascript
async function openFile() {
  const result = await jade.dialog.showOpenDialog({
    title: 'Select File',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Text Files', extensions: ['txt', 'md'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (!result.canceled) {
    console.log('Selected files:', result.filePaths);
  }
}

async function saveFile() {
  const result = await jade.dialog.showSaveDialog({
    title: 'Save File',
    defaultPath: 'document.txt'
  });

  if (!result.canceled) {
    console.log('Save path:', result.filePath);
  }
}

async function showConfirm() {
  const result = await jade.dialog.showMessageBox({
    title: 'Confirm',
    message: 'Are you sure you want to delete?',
    buttons: ['OK', 'Cancel'],
    type: 'warning'
  });

  console.log('User selection:', result.response);
}

jade.dialog.showErrorBox('Error', 'Operation failed, please try again');
```

---

## Events

After a dialog operation completes, the corresponding event is fired, which you can listen for via `jade.on`:

| Event name | Trigger timing | Event data |
|--------|----------|----------|
| `dialog-open-file-completed` | Open file dialog closed | `{ canceled, filePaths }` |
| `dialog-save-file-completed` | Save file dialog closed | `{ canceled, filePath }` |
| `dialog-message-box-completed` | Message box closed | `{ response }` |
| `dialog-error-box-completed` | Error dialog closed | None |

```javascript
jade.on('dialog-open-file-completed', (result) => {
  if (!result.canceled) {
    console.log('User selected:', result.filePaths);
  }
});
```

---

## Notes

1. **Blocking option**: `blocking` only controls whether the parent window is disabled while the dialog is open; it does **not** block JS — the frontend invoke always returns immediately, and the result comes back asynchronously via the Promise (and the corresponding completed event).
2. **Filter format**: The `extensions` array does not include the dot, e.g. `png` rather than `.png`.
3. **Path format**: Windows paths use backslashes `\\` or forward slashes `/`.
4. **properties combinations**: `openFile` and `openDirectory` can be used together; `multiSelections` can be combined with any property.
5. **type selection**: Use `warning` for warnings, `question` for confirmation, `error` for errors, and `none` for no icon.

## Troubleshooting

### The dialog does not appear
Check whether you called the dialog API on a non-UI thread.

### Events do not fire
Make sure the `jade.on` listener is registered before the dialog is shown.

### Filters have no effect
Make sure the `extensions` array does not contain dots (e.g. `png` rather than `.png`).

### Returns undefined
These methods return a Promise — use `await` or `.then` to get the result, and check the console for errors.
