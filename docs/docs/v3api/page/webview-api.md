---
title: 创建页面
order: 1
group:
  title: 页面
  order: 1.5
---

# 创建页面

<span id="webview-api页面控制"></span>

在 JadeView 中，一个**页面**对应一个 WebView 实例。页面 API 使用 **WebView ID**，不是 Window ID。

窗口与网页视图是两类独立对象：**窗口操作使用 Window ID，页面操作使用 WebView ID**。两类 ID 共用不复用的编号空间，错类型调用会被拒绝。

`create_webview_window` 返回 **Window ID**，用 `get_default_webview(window_id)` 取得该窗口的默认 WebView ID，不需要等待创建事件；`create_webview` / `add_webview` 直接返回 **WebView ID**。销毁默认 WebView 会清空默认关联，不会自动选择另一个实例；销毁 Window 会先销毁其所有 WebView。

非零创建 ID 只表示**请求已受理**，不代表原生实例已就绪。Ready 表示原生实例可操作，页面加载完成由独立的加载事件报告。

---

配置以 `struct_size` / `abi_version` 开头。默认初始化函数使用两个参数（`out, sizeof(*out)`），成功返回 `JADE_OK`；创建时传 NULL 使用默认值。详见 [V3 ABI](/docs/v3api/overview/abi)。

## 快速上手：打开页面并取得页面 ID

1. 收到成功的 `app-ready` 后，传入本地测试页地址或 `https://example.com`，调用下面的函数。
2. 保存两个 ID。在事件回调外调用 `get_webview_state`，确认页面达到 Ready；再用 `webview-did-finish-load` 确认网址加载成功。
3. **预期结果：** 打开一个窗口，窗口中显示一个页面。操作窗体用 Window ID，[导航和刷新](/docs/v3api/page/page-navigation)用 WebView ID。

```c
#include "JadeView.h"

uint32_t open_page(const char *url, uint32_t *window_id) {
    *window_id = create_webview_window(url, 0, NULL, NULL, NULL);
    return *window_id ? get_default_webview(*window_id) : 0;
}
```

![打开宿主窗口后取得 Window ID，再从默认页面取得 WebView ID](/screenshot/v3-page-create.svg)

## 按功能查找

- [页面生命周期](/docs/v3api/page/page-lifecycle)
- [页面布局](/docs/v3api/page/page-layout)
- [导航与历史](/docs/v3api/page/page-navigation)
- [脚本、调试与打印](/docs/v3api/page/page-tools)
- [页面权限](/docs/v3api/page/permission-api)

## 创建与挂载 WebView

### 视图配置（`WebViewSettings`）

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

| 字段 | C 类型 | 说明 |
| --- | --- | --- |
| `autoplay` | `int32_t` | 是否允许媒体自动播放（`0` 否、`1` 是） |
| `background_throttling` | `int32_t` | `0` / `2` 使用引擎默认行为，`1` 通过 WebView2 启动参数禁用后台定时器节流；Linux 的 `1` 和 `2` 均返回未实现错误。同一浏览器环境中的 WebView 必须使用相同策略，冲突时创建失败，可用不同 Profile 隔离 |
| `allow_right_click` | `int32_t` | 是否允许页面右键菜单（`0` 禁用、`1` 允许） |
| `user_agent` | `const char*` | 自定义 User-Agent，`NULL` 使用默认 UA |
| `preload_js` | `const char*` | 注入的 JavaScript **代码字符串**（不是文件路径，也不提供 Electron preload 的隔离环境），`NULL` 表示不预载 |
| `allow_fullscreen` | `int32_t` | 是否允许页面全屏 API |
| `postmessage_allowed_origins` | `const char*` | 允许向主进程发送 `postMessage` 的来源，逗号或分号分隔，`*` 表示所有来源；约束页面消息，不是浏览器同源策略总开关 |
| `cors_allowed_origins` | `const char*` | 允许跨源访问自定义协议的来源，逗号或分号分隔，`*` 表示所有来源；约束自定义协议跨源访问，不是浏览器同源策略总开关。Windows 未配置或为空白时，自定义协议 IPC 路径默认放行任意 Origin（包括远程页面），需要限制时必须显式设置；Linux 本地 HTTPS 不读取该字段，按每 View 凭据与同源校验 |
| `password_autofill` | `int32_t` | 账号 / 密码自动填充（`0` 禁用、`1` 启用），系统引擎支持范围不同 |
| `form_autofill` | `int32_t` | 通用表单自动填充（`0` 禁用、`1` 启用），系统引擎支持范围不同 |
| `incognito` | `int32_t` | 无痕 / 隐私浏览模式（`0` 正常、`1` 无痕） |
| `disable_clipboard` | `int32_t` | 禁用剪贴板读写权限（`0` 允许、`1` 禁用） |
| `proxy_url` | `const char*` | 代理 URL，如 `"http://127.0.0.1:7890"` 或 `"socks5://127.0.0.1:1080"`；`NULL` 不使用代理 |
| `focused` | `int32_t` | WebView 初始是否自动获取焦点（`0` 否、`1` 是） |
| `profile_name` | `const char*` | 命名 Profile。Linux 命名环境独占 WebView 并保持固定 HTTPS 来源，包括 incognito 和仅加载远程页面的视图；第二个同名视图创建失败。未命名视图临时隔离。Windows 沿用现有名称校验。Linux 接入尚待编译及原生播放验证。 |
| `devtools` | `int32_t` | `0` 跟随初始化时的全局 `devmod`、`1` 单独开启、`2` 单独关闭；只影响此 WebView，`devmod` 的其它行为不变 |
| `zoom_factor` | `double` | 页面初始缩放倍数，`0` 使用引擎默认 `1.0`，正数为缩放倍数。Windows 在首次导航前应用；Linux 由 Wry 创建后应用，不保证首帧前生效 |
| `background_color` | `const char*` | WebView 背景色，支持 `#RRGGBB`、`#RRGGBBAA`、`rgb(r,g,b)`、`rgba(r,g,b,a)`（`a` 为 `0–1`），`NULL` 继承窗口背景；页面不透明背景仍会遮挡它，窗口设置 `transparent=1` 时 Wry 会忽略背景色。Windows 仅支持完全透明或完全不透明，中间透明度会变为不透明 |

:::warning
使用非空配置前必须先调用 `webview_settings_default`（`NULL` 表示使用默认值）。宿主绑定的完整字段布局必须与 `include/JadeView.h` 一致。
:::

---

### 创建逻辑 WebView（`create_webview`）

创建 WebView 逻辑对象，原生引擎在挂载到窗口时才分配。

```c
uint32_t create_webview(const char* url, const struct WebViewSettings* settings);
```

- `url` `string` - 初始地址
- `settings` `const struct WebViewSettings*` - `NULL` 使用默认值
- **返回值**：`uint32_t`，非零为已受理的 WebView ID

---

### 一步创建并挂载（`add_webview`）

新建 WebView 并挂到指定窗口，是常用的组合入口。

```c
uint32_t add_webview(uint32_t window_id, const char* url, const struct WebViewSettings* settings, const struct WebViewBounds* bounds);
```

- `window_id` `uint32_t` - 目标 Window ID；**允许父窗口尚在创建中**
- `url` `string` - 初始地址
- `settings` / `bounds` - 传 `NULL` 使用默认值，布局结构见[布局](#布局)
- **返回值**：`uint32_t`，非零为 WebView ID

各创建入口复用同一个原生构建核心。Windows 子 WebView 创建时先计算并应用初始 CSS 布局，原生处理器及边界就绪后才开始初始导航；默认创建、增加和重建复用这一流程。

---

### 挂载已有 WebView（`add_webview_to_window`）

把 `create_webview` 得到的逻辑对象挂到窗口上。

```c
uint64_t add_webview_to_window(uint32_t window_id, uint32_t webview_id, const struct WebViewBounds* bounds);
```

- `window_id` `uint32_t` - 目标 Window ID
- `webview_id` `uint32_t` - 待挂载的 WebView ID
- `bounds` `const struct WebViewBounds*` - 布局，`NULL` 使用默认值
- **返回值**：`uint64_t` 请求 ID，结果见[核心 API](/docs/v3api)

---

### 典型调用顺序

```c
/* 创建窗口：返回 Window ID */
uint32_t window_id = create_webview_window(url, 0, NULL, NULL, NULL);
uint32_t view_id   = get_default_webview(window_id);

/* 追加一个独立视图，使用自定义设置与布局 */
struct WebViewSettings settings;
webview_settings_default(&settings, sizeof settings);
settings.user_agent = "MyApp/1.0";
uint32_t second = add_webview(window_id, "https://example.com", &settings, NULL);

/* 页面操作一律用 WebView ID */
send_ipc_message(view_id, "message", "hello");

/* 销毁第二个视图不影响窗口和默认视图 */
destroy_webview(second);
```

## 原 WebView 参考链接

- <span id="快速上手一个窗口放左右两个网页"></span>[快速上手：一个窗口放左右两个网页](/docs/v3api/page/page-layout#快速上手一个窗口放左右两个网页)
- <span id="视图生命周期"></span>[视图生命周期](/docs/v3api/page/page-lifecycle#视图生命周期)
- <span id="销毁视图destroy_webview"></span>[销毁视图（`destroy_webview`）](/docs/v3api/page/page-lifecycle#销毁视图destroy_webview)
- <span id="重建视图recreate_webview"></span>[重建视图（`recreate_webview`）](/docs/v3api/page/page-lifecycle#重建视图recreate_webview)
- <span id="显示--隐藏set_webview_visible"></span>[显示 / 隐藏（`set_webview_visible`）](/docs/v3api/page/page-lifecycle#显示--隐藏set_webview_visible)
- <span id="聚焦focus_webview"></span>[聚焦（`focus_webview`）](/docs/v3api/page/page-lifecycle#聚焦focus_webview)
- <span id="导航与历史"></span>[导航与历史](/docs/v3api/page/page-navigation#导航与历史)
- <span id="导航到-urlnavigate_to_url"></span>[导航到 URL（`navigate_to_url`）](/docs/v3api/page/page-navigation#导航到-urlnavigate_to_url)
- <span id="后退webview_go_back"></span>[后退（`webview_go_back`）](/docs/v3api/page/page-navigation#后退webview_go_back)
- <span id="前进webview_go_forward"></span>[前进（`webview_go_forward`）](/docs/v3api/page/page-navigation#前进webview_go_forward)
- <span id="查询是否可后退webview_can_go_back"></span>[查询是否可后退（`webview_can_go_back`）](/docs/v3api/page/page-navigation#查询是否可后退webview_can_go_back)
- <span id="查询是否可前进webview_can_go_forward"></span>[查询是否可前进（`webview_can_go_forward`）](/docs/v3api/page/page-navigation#查询是否可前进webview_can_go_forward)
- <span id="使用说明"></span>[使用说明](/docs/v3api/page/page-navigation#使用说明)
- <span id="刷新页面reload_webview_window"></span>[刷新页面（`reload_webview_window`）](/docs/v3api/page/page-navigation#刷新页面reload_webview_window)
- <span id="异步导航与刷新navigate_webview--reload_webview"></span>[异步导航与刷新（`navigate_webview` / `reload_webview`）](/docs/v3api/page/page-navigation#异步导航与刷新navigate_webview--reload_webview)
- <span id="设置网页缩放set_webview_zoom"></span>[设置网页缩放（`set_webview_zoom`）](/docs/v3api/page/page-navigation#设置网页缩放set_webview_zoom)
- <span id="清除浏览数据clear_browsing_data"></span>[清除浏览数据（`clear_browsing_data`）](/docs/v3api/page/page-navigation#清除浏览数据clear_browsing_data)
- <span id="查询页面-urlget_webview_url"></span>[查询页面 URL（`get_webview_url`）](/docs/v3api/page/page-navigation#查询页面-urlget_webview_url)
- <span id="执行脚本"></span>[执行脚本](/docs/v3api/page/page-tools#执行脚本)
- <span id="execute_webview_script"></span>[`execute_webview_script`](/docs/v3api/page/page-tools#execute_webview_script)
- <span id="devtools"></span>[DevTools](/docs/v3api/page/page-tools#devtools)
- <span id="打开-devtoolsopen_devtools"></span>[打开 DevTools（`open_devtools`）](/docs/v3api/page/page-tools#打开-devtoolsopen_devtools)
- <span id="关闭-devtoolsclose_devtools"></span>[关闭 DevTools（`close_devtools`）](/docs/v3api/page/page-tools#关闭-devtoolsclose_devtools)
- <span id="查询-devtools-是否打开is_devtools_open"></span>[查询 DevTools 是否打开（`is_devtools_open`）](/docs/v3api/page/page-tools#查询-devtools-是否打开is_devtools_open)
- <span id="打印"></span>[打印](/docs/v3api/page/page-tools#打印)
- <span id="打印-webview-内容jade_print"></span>[打印 WebView 内容（`jade_print`）](/docs/v3api/page/page-tools#打印-webview-内容jade_print)
- <span id="运行时信息"></span>[运行时信息](/docs/v3api/page/page-tools#运行时信息)
- <span id="获取-webview-版本get_webview_version"></span>[获取 WebView 版本（`get_webview_version`）](/docs/v3api/page/page-tools#获取-webview-版本get_webview_version)
- <span id="布局"></span>[布局](/docs/v3api/page/page-layout#布局)
- <span id="布局结构webviewbounds"></span>[布局结构（`WebViewBounds`）](/docs/v3api/page/page-layout#布局结构webviewbounds)
- <span id="设置布局set_webview_bounds"></span>[设置布局（`set_webview_bounds`）](/docs/v3api/page/page-layout#设置布局set_webview_bounds)
- <span id="查询布局get_webview_bounds--free_webview_bounds_result"></span>[查询布局（`get_webview_bounds` / `free_webview_bounds_result`）](/docs/v3api/page/page-layout#查询布局get_webview_bounds--free_webview_bounds_result)
