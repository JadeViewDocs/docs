---
title: dialog
order: 3
---

# 原生对话框

用 `dialog` 打开系统文件选择、保存和消息对话框。可先用 `jade.supports("dialog")` 检查运行时支持。

## 方法

### showOpenDialog

返回 `{ canceled, filePaths }`。`properties` 用于选择文件、目录或多选。

```typescript
dialog.showOpenDialog(options?: OpenDialogOptions): Promise<OpenDialogResult>
```

调用示例：

```javascript
import { dialog } from "jadeview";

const result = await dialog.showOpenDialog({
  properties: ["openFile"],
  filters: [{ name: "Text files", extensions: ["txt"] }],
});
if (!result.canceled) console.log(result.filePaths[0]);
```

### showSaveDialog

返回 `{ canceled, filePath? }`，不会写入文件。

```typescript
dialog.showSaveDialog(options?: SaveDialogOptions): Promise<SaveDialogResult>
```

调用示例：

```javascript
import { dialog } from "jadeview";

const { canceled, filePath } = await dialog.showSaveDialog({
  defaultPath: "notes.txt",
});
if (!canceled) console.log(filePath);
```

### showMessageBox

返回 `{ response }`，是所选按钮的零起始索引。可设置 `type`、`detail`、`buttons`、`defaultId` 和 `cancelId`。

```typescript
dialog.showMessageBox(options?: MessageBoxOptions): Promise<MessageBoxResult>
```

调用示例：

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

返回 `Promise<void>`。

```typescript
dialog.showErrorBox(title: string, content: string): Promise<void>
```

调用示例：

```javascript
import { dialog } from "jadeview";

await dialog.showErrorBox("Could not save", "Choose another location.");
```

打开和保存对话框均可设置 `title`、`defaultPath`、`buttonLabel` 与 `filters`。详细参数类型随 npm 包提供。
