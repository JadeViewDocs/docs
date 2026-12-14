---
title: 对话框 API
order: 0
group:
  title: 原生 UI
  order: 4
---

# 对话框 API

对话框 API 提供文件选择、另存为和消息提示等原生对话框，支持 Windows 和 Linux。



---

## 教程：从宿主异步选择一张图片

1. 等父窗口进入就绪状态，取实际 Window ID。
2. 把筛选器写成 JSON，设置 `openFile`，再在工具栏按钮回调里发起异步对话框。
3. 选择图片或取消。在宿主输出中查看 JSON；异步回调的字符串不需要也不能释放。

![宿主对话框示意：传入 Window ID，打开文件选择框，再用回调取得 JSON](/screenshot/v3-dialog-native.svg)

```cpp
#include "JadeView.h"
#include <cstdio>

static void JADEVIEW_CALL on_image_chosen(const char* json) {
    if (json) std::puts(json); // Copy it here if you need it after this callback.
}

int32_t choose_image(uint32_t window_id) {
    FileDialogParams params = {};
    params.window_id = window_id;
    params.title = "选择图片";
    params.filters = R"([{"name":"Images","extensions":["png","jpg","jpeg"]}])";
    params.properties = "openFile";
    return jade_dialog_show_open_dialog_async(&params, on_image_chosen);
}
```

**预期结果：**这个示例只打印结果：成功返回 `canceled: false` 和 `filePaths`；取消返回 `canceled: true`。函数返回 `1` 意味着请求已发起，不代表文件已经选好。

## 公共约定

在使用对话框 API 之前，先了解一些通用的参数和约定：

- `window_id` - 指定已就绪的父窗口 ID。传 `0` 可打开无父窗口的对话框。
- `filters` - 文件对话框的文件类型筛选，值为 JSON 数组字符串，如 `[{"name":"图片文件","extensions":["jpg","png"]}]`；`extensions` 里可用 `"*"` 表示所有文件
- `properties` - 打开对话框的行为选项，用逗号分隔的特性名，如 `openFile,openDirectory,multiSelections,showHiddenFiles`
- 同步返回值 - `char*`（UTF-8 JSON），使用后必须调用 `jade_text_free()` 释放。Linux 上请从非 UI 线程调用带父窗口的同步对话框，从 UI 线程调用时使用异步接口。
- 异步回调 - `void (JADEVIEW_CALL *callback)(const char* json_result)`，指针由库侧管理，回调返回后失效

:::error{title="重要提醒"}
`jade_dialog_show_open_dialog`、`jade_dialog_show_save_dialog`、`jade_dialog_show_message_box` 的同步返回值都是 JadeView 在堆上分配的字符串。

你只要拿到 `char*`，无论成功、取消还是错误返回，都应在使用完成后调用一次 `jade_text_free(ptr)`。

如果不释放，长期运行会持续泄漏内存；如果重复释放或释放非 JadeView 分配的指针，可能导致崩溃。
:::

---

## C++ 简单示例（同步 API）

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
    jade_text_free(json);  // 同步返回字符串必须释放
  }
}
```

---

## C++ 简单示例（异步 API）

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

## 文件对话框参数结构

文件对话框统一使用 `FileDialogParams` 结构体配置各选项。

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

**参数详细说明：**

- `window_id` `uint32_t` - 父窗口 ID，对话框会作为该窗口的模态对话框弹出。传 `0` 表示没有特定父窗口
- `title` `string` (可选) - 对话框标题栏文字，传 `NULL` 或空字符串使用默认标题
- `default_path` `string` (可选) - 默认打开的路径，对话框打开时会定位到这个目录。传 `NULL` 或空字符串使用系统默认位置
- `button_label` `string` (可选) - 确认按钮的自定义文案。传 `NULL` 使用系统默认文案。
- `filters` `string` - 文件类型筛选规则，JSON 数组字符串，定义可以选择哪些类型的文件
- `properties` `string` (可选) - 对话框行为选项，用逗号分隔的特性名字符串，控制对话框的功能

### filters 参数示例

```json
[
  {
    "name": "图片文件",
    "extensions": ["jpg", "jpeg", "png", "gif"]
  },
  {
    "name": "所有文件",
    "extensions": ["*"]
  }
]
```

### properties 参数可选值

- `openFile` - 允许选择文件
- `openDirectory` - 允许选择文件夹
- `multiSelections` - 允许选择多个文件/文件夹
- `showHiddenFiles` - 显示隐藏文件 **（当前未实现，忽略）**
- `createDirectory` - 允许创建新文件夹 **（当前未实现，忽略）**
- `treatPackageAsDirectory` - 将包当作目录处理（macOS）**（当前未实现，忽略）**

:::warning{title="实际生效范围"}
当前真正会被解析的属性：**Windows** 仅 `openFile` / `openDirectory` / `multiSelections`；**Linux** 仅 `openDirectory` / `multiSelections`。其余属性会被忽略。
:::

### properties 参数示例

```text
openFile,multiSelections,showHiddenFiles
```

---

## 打开文件对话框（同步）

弹出"打开文件"对话框，选择一个或多个文件。该函数为同步阻塞接口，直接返回 JSON 字符串。

```c
char* jade_dialog_show_open_dialog(const FileDialogParams* params);
```

**参数：**

- `params` `FileDialogParams*` - 指向 `FileDialogParams` 结构体的指针，配置对话框选项

**返回值：**

返回 UTF-8 编码的 JSON 字符串，使用后必须调用 `jade_text_free()` 释放。

**返回 JSON 示例：**

**成功选择单个文件：**

```json
{
  "canceled": false,
  "filePaths": ["D:/Documents/image.jpg"]
}
```

**成功选择多个文件（需要开启 multiSelections）：**

```json
{
  "canceled": false,
  "filePaths": ["D:/a.jpg", "D:/b.png"]
}
```

**用户取消选择：**

```json
{
  "canceled": true,
  "filePaths": []
}
```

---

## 保存文件对话框（同步）

弹出"另存为"对话框，选择文件保存位置。该函数为同步阻塞接口，直接返回 JSON 字符串。

```c
char* jade_dialog_show_save_dialog(const FileDialogParams* params);
```

**参数：**

- `params` `FileDialogParams*` - 指向 `FileDialogParams` 结构体的指针，配置对话框选项

**返回值：**

返回 UTF-8 编码的 JSON 字符串，使用后必须调用 `jade_text_free()` 释放。

**返回 JSON 示例：**

**成功选择保存位置：**

```json
{
  "canceled": false,
  "filePath": "D:/Documents/output.txt"
}
```

**用户取消保存：**

```json
{
  "canceled": true,
  "filePath": null
}
```

---

## 消息提示框（同步）

弹出带图标的提示框（信息、警告、错误等），可以自定义按钮。该函数为同步阻塞接口，直接返回 JSON 字符串。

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

**消息框参数说明（`MessageBoxParams`）：**

- `window_id` `uint32_t` - 父窗口 ID，传 `0` 表示没有特定父窗口
- `title` `string` - 对话框标题栏文字
- `message` `string` - 主提示文字，显示在对话框上方
- `detail` `string` (可选) - 补充说明文字，显示在主提示下方，可以是多行
- `buttons` `string` - 按钮文案，使用 `\|` 分隔，按填写顺序排列。传 `NULL` 或空字符串使用系统默认的确认按钮。
- `default_id` `int32_t` - 默认聚焦按钮的索引，从 0 开始。传 `-1` 或无效索引时选择第一个按钮。
- `cancel_id` `int32_t` - 按 Esc 或关闭消息框时返回的按钮索引，从 0 开始。传 `-1` 或无效索引时，使用文案为「取消」或 `Cancel` 的第一个按钮（英文忽略大小写）。
- `type_` `string` - 对话框类型，控制图标风格

### type_ 可选值

- `none` - 无图标
- `info` - 信息提示 ℹ️
- `warning` - 警告提示 ⚠️
- `error` - 错误提示 ❌
- `question` - 询问提示 ❓

**返回值：**

返回 UTF-8 编码的 JSON 字符串，使用后必须调用 `jade_text_free()` 释放。

**返回 JSON 示例：**

```json
{
  "response": 0
}
```

`response` 是用户点击的按钮索引，从 0 开始。关闭时返回取消按钮索引。没有取消按钮或发生错误时返回 `-1`。

---

## 快速错误提示框

快速弹出一个错误提示，只有标题和内容，一般用于严重错误、不需要用户选择多个按钮的场景。

```c
int32_t jade_dialog_show_error_box(uint32_t window_id, const char* title, const char* content);
```

**参数：**

- `window_id` `uint32_t` - 父窗口 ID，传 `0` 表示没有特定父窗口
- `title` `string` - 错误提示标题
- `content` `string` - 错误提示内容

**返回值：**

- `1` - 成功弹出提示框
- `0` - 失败

---

## 异步对话框 API

如果不希望阻塞主线程，可以使用异步版本的对话框 API。

```c

int32_t jade_dialog_show_open_dialog_async(const struct FileDialogParams* params, void (*callback)(const char*));

int32_t jade_dialog_show_save_dialog_async(const struct FileDialogParams* params, void (*callback)(const char*));

int32_t jade_dialog_show_message_box_async(const struct MessageBoxParams* params, void (*callback)(const char*));
```

**参数：**

- `params` - 对话框参数结构体指针
- `callback` `DialogAsyncCallback` - 异步回调，函数签名为 `void (JADEVIEW_CALL *)(const char* json_result)`，参数是 UTF-8 JSON 结果

**返回值：**

- `1` - 成功发起对话框
- `0` - 失败

**注意事项：**

- 返回 `1/0` 表示是否成功发起对话框
- 用户操作完成后，通过 `callback` 返回 UTF-8 JSON 结果
- 回调参数由库侧管理；若需长期持有，请自行拷贝字符串
- 回调返回后，`json_result` 指针不再有效

## 打印对话框

### 打印本地文件（`jade_print_dialog`）

使用系统关联程序打印指定文件，弹出系统打印对话框。

```c
int32_t jade_print_dialog(const char* file_path);
```

- **参数**：`file_path` `string` - 要打印的文件绝对路径
- **返回值**：`1` = 成功，`0` = 失败

与 `jade_print(window_id)` 的区别：

| API | 用途 |
|-----|------|
| `jade_print(window_id)` | 打印网页内容（WebView 内置打印对话框） |
| `jade_print_dialog(file_path)` | 打印本地文件 |

:::info{title=平台支持}
Windows 与 Linux 均可用：
- **Windows**：`ShellExecuteW("print", file_path)`，由系统按扩展名调关联程序执行打印。
- **Linux**：CUPS `lp <file>` 提交到默认打印机；返回 `1` 表示作业**提交成功**（与 Windows 的"已启动打印"语义一致，非"已出纸"）。需安装 CUPS 客户端（`cups-client`）。
:::

---

## 关于对话框

### 显示关于对话框（`show_about_dialog`）

弹出系统标准的「关于」对话框。

```c
int32_t show_about_dialog(uint32_t window_id);
```

- 应用名称自动从 `JadeView_init` 时设置的 `app_name` 读取
- 图标自动使用窗口当前图标
- 关于内容包含官网 `https://jade.run` 和发行仓库 `https://github.com/JadeViewDocs/JadeView`

Windows 使用系统 `ShellAbout` 对话框，Linux 使用 GTK 关于对话框。文件选择、保存、消息框等其他对话框在 Windows 和 Linux 均受支持。

---



## 网页里调用

JadeView 3.3 起，从 `jadeview` 导入 `dialog`，见 [Web SDK 对话框](/sdks/web-sdk/dialogs)。JadeView 3.2 及更早版本使用旧版 `window.jade.dialog`。
