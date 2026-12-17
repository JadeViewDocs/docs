---
title: Rust SDK
order: 0
---

# Rust SDK

用 Rust 和 JadeView 构建 Windows 桌面应用。SDK 提供原生窗口、WebView2、菜单及网页与 Rust 之间的消息通信，无需随应用分发单独的 JadeView DLL。

[crates.io](https://crates.io/crates/jadeview) · [docs.rs API 参考](https://docs.rs/jadeview) · [GitHub 源码](https://github.com/JadeViewDocs/jadeview-rust) · [SDK 发行记录](https://github.com/JadeViewDocs/jadeview-rust/releases)

本页提供安装说明和示例。完整 API 查 docs.rs；它显示的是最近一次成功构建的 API 文档，可能晚于 crates.io 上的新版本。

## 安装

编译需要 Rust 的 MSVC 工具链、MSVC Build Tools 和 Windows SDK，支持 Windows MSVC 的 x64、x86 与 ARM64。运行应用需要 WebView2 Runtime。最低 Rust 版本以 crates.io 上的包信息为准。

在 Cargo 项目目录运行：

```powershell
cargo add jadeview
```

在项目的 `.cargo/config.toml` 配置静态链接：

```toml
[target.'cfg(all(windows, target_env = "msvc"))']
rustflags = ["-C", "target-feature=+crt-static", "-C", "link-arg=/MANIFEST:EMBED"]
```

## 第一个窗口

将示例保存到 `src/main.rs`，运行 `cargo run`：

```rust
fn main() -> jadeview::Result<()> {
    jadeview::Window::new("我的应用")
        .url("https://example.com")
        .size(960, 640)
        .run()
}
```

也可以用可选的脚手架命令新建项目，静态链接配置会自动生成：

```powershell
cargo install jadeview --locked --config 'build.rustflags = ["-C", "target-feature=+crt-static", "-C", "link-arg=/MANIFEST:EMBED"]'
cargo jadeview init my-app
cd my-app
cargo run
```

## 在一个窗口放两个 WebView

- **一步创建并挂载：**调用 `add_webview(url, &settings, bounds)`。创建被受理后会返回新的视图句柄，涉及原生视图的操作要等视图就绪。
- **先创建，再挂载：**通过 `app.context()?` 获得当前应用的上下文，用 `Context::create_webview` 创建未挂载的视图。把原始句柄或它的克隆交给同一应用的 `Window` 或 `WindowHandle`，调用 `attach_webview(&view, bounds)`。挂载后还是同一个视图，不能用这个方法移动已有父窗口的视图。

示例先创建一个没有 WebView 的窗口，不需要准备前端目录。左侧视图一步创建并挂载，右侧视图分两步挂载。将下面代码保存为 `src/main.rs`，运行 `cargo run`：

```rust
use jadeview::{Error, JadeUIApp, Request, WebViewSettings, Window};
use std::time::Duration;

fn main() -> jadeview::Result<()> {
    let app = JadeUIApp::new("two-views").initialize()?;
    let context = app.context()?;
    let window = Window::new("双视图")
        .with_webview(false)
        .size(960, 600)
        .show()?;
    let timeout = Duration::from_secs(15);
    if !window.wait_ready(timeout)?.is_ready() {
        return Err(Error::message("窗口创建失败"));
    }

    let settings = WebViewSettings::default();

    // 一步创建并挂载左侧视图。
    let left = window.add_webview(
        "https://example.com",
        &settings,
        Some(["0", "0", "50%", "100%"]),
    )?;
    if !left.wait_ready(timeout)?.is_ready() {
        return Err(Error::message("左侧视图创建失败"));
    }
    window.set_default_webview(&left)?;

    // 先创建右侧视图，再挂载同一个句柄。
    let right = context.create_webview("https://www.rust-lang.org/", &settings)?;
    let mounted: Request<()> =
        window.attach_webview(&right, Some(["50%", "0", "50%", "100%"]))?;
    mounted.wait_timeout(timeout)?;
    println!("{:?}", right.bounds()?.physical);

    app.run()
}
```

布局表达式按 `[x, y, width, height]` 传入，`None` 使用原生默认布局。用 `right.bounds()` 读取原始布局表达式与生效的逻辑、物理坐标；用 `window.bounds()` 读取窗口的物理像素范围。

`Request<()>` 成功表示**挂载完成，不代表网页已加载完毕**。需要等网页加载时，请监听 `webview-did-finish-load`。在应用代码或后台线程等待请求，不要阻塞原生界面回调。挂载失败后，只有仍未挂载、处于已配置状态的视图才可以重试，否则应重新创建。关闭窗口时会销毁其已挂载的视图。不再使用未挂载的视图时，可调用 `view.destroy()`。

需要指定默认视图时，等视图就绪后再调用 `set_default_webview(&view)`。挂载或设为默认视图不能绕过 IPC 校验，Rust 宿主仍会检查视图是否由 SDK 创建，以及来源是否符合窗口配置。没有配置前端来源的纯窗口不接受网页发来的 IPC。

### 迁移旧的挂载调用

旧的 `attach_webview(url, &settings, bounds)` 用来创建并挂载新视图，现在请改用 `add_webview(url, &settings, bounds)`。如果原代码依赖它自动设为默认视图，改为在视图就绪后显式设置。在 `WindowHandle` 上传入布局数组时，用 `Some([...])` 包起来。已有未挂载的视图才使用 `attach_webview(&view, bounds)`。

## 静态库与修订号

Cargo 会自动下载、校验并缓存对应架构的官方静态库。后续构建只检查 SDK 所选运行时版本的新修订，不会自动切换到其他运行时版本。SDK 更新见 [SDK 发行记录](https://github.com/JadeViewDocs/jadeview-rust/releases)，运行时构建见 [JadeView 发行记录](https://github.com/JadeViewDocs/JadeView/releases)。需要锁定某个运行时构建时，可将 `JADEVIEW_BUILD` 设为发行记录中的修订号。
