---
title: dialog
order: 3
---

# Native Dialogs

Use `dialog` to open native file, save, and message dialogs. Check runtime support with `jade.supports("dialog")`.

## Methods

### showOpenDialog

Returns `{ canceled, filePaths }`. Use `properties` to choose files, folders, or multiple items.

```typescript
dialog.showOpenDialog(options?: OpenDialogOptions): Promise<OpenDialogResult>
```

Example:

```javascript
import { dialog } from "jadeview";

const result = await dialog.showOpenDialog({
  properties: ["openFile"],
  filters: [{ name: "Text files", extensions: ["txt"] }],
});
if (!result.canceled) console.log(result.filePaths[0]);
```

### showSaveDialog

Returns `{ canceled, filePath? }`. Does not write a file.

```typescript
dialog.showSaveDialog(options?: SaveDialogOptions): Promise<SaveDialogResult>
```

Example:

```javascript
import { dialog } from "jadeview";

const { canceled, filePath } = await dialog.showSaveDialog({
  defaultPath: "notes.txt",
});
if (!canceled) console.log(filePath);
```

### showMessageBox

Returns `{ response }`, the zero-based index of the selected button. Options include `type`, `detail`, `buttons`, `defaultId`, and `cancelId`.

```typescript
dialog.showMessageBox(options?: MessageBoxOptions): Promise<MessageBoxResult>
```

Example:

```javascript
import { dialog } from "jadeview";

const { response } = await dialog.showMessageBox({
  message: "Continue?",
  buttons: ["Continue", "Cancel"],
  cancelId: 1,
});
if (response === 0) console.log("Continuing");
```

### showErrorBox

Returns `Promise<void>`.

```typescript
dialog.showErrorBox(title: string, content: string): Promise<void>
```

Example:

```javascript
import { dialog } from "jadeview";

await dialog.showErrorBox("Could not save", "Choose another location.");
```

Both the open and save dialogs accept `title`, `defaultPath`, `buttonLabel`, and `filters`. Detailed option types ship with the npm package.
