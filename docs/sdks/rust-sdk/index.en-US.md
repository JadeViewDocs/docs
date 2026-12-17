---
title: Rust SDK
order: 0
---

# Rust SDK

Build Windows desktop apps with Rust and JadeView. The SDK provides native windows, WebView2, menus, and messaging between web pages and Rust. You don't need to ship a separate JadeView DLL.

[crates.io](https://crates.io/crates/jadeview) · [Rust API reference on docs.rs](https://docs.rs/jadeview) · [GitHub source](https://github.com/JadeViewDocs/jadeview-rust) · [SDK releases](https://github.com/JadeViewDocs/jadeview-rust/releases)

Use this guide for setup and examples. Use docs.rs for the API reference; it shows the latest completed documentation build, which may lag a new release on crates.io.

## Install

To build your app, you need the Rust MSVC toolchain, MSVC Build Tools, and the Windows SDK. Supported targets are Windows MSVC on x64, x86, and ARM64. The app needs the WebView2 Runtime to run. See crates.io for the minimum Rust version.

In your Cargo project, run:

```powershell
cargo add jadeview
```

Set up static linking in the project's `.cargo/config.toml`:

```toml
[target.'cfg(all(windows, target_env = "msvc"))']
rustflags = ["-C", "target-feature=+crt-static", "-C", "link-arg=/MANIFEST:EMBED"]
```

## Open your first window

Save this as `src/main.rs` and run `cargo run`:

```rust
fn main() -> jadeview::Result<()> {
    jadeview::Window::new("My app")
        .url("https://example.com")
        .size(960, 640)
        .run()
}
```

Or use the optional scaffold command to create a new project with the configuration already in place:

```powershell
cargo install jadeview --locked --config 'build.rustflags = ["-C", "target-feature=+crt-static", "-C", "link-arg=/MANIFEST:EMBED"]'
cargo jadeview init my-app
cd my-app
cargo run
```

## Put two WebViews in one window

- **Create and mount in one step:** `add_webview(url, &settings, bounds)` returns a new WebView handle once creation is accepted. Wait for it to be ready before using operations that need the native view.
- **Create first, then mount:** get the application's context with `app.context()?` and use `Context::create_webview` to create a detached view. Pass the original handle or a clone to `attach_webview(&view, bounds)` on the `Window` or `WindowHandle` from the same app. The view keeps its identity; you can't use this method to move a view that already has a parent.

The example starts with a window that has no WebView and does not require a frontend directory. The left view is created and mounted in one step; the right view is created separately. Replace `src/main.rs` with the following and run `cargo run`:

```rust
use jadeview::{Error, JadeUIApp, Request, WebViewSettings, Window};
use std::time::Duration;

fn main() -> jadeview::Result<()> {
    let app = JadeUIApp::new("two-views").initialize()?;
    let context = app.context()?;
    let window = Window::new("Two views")
        .with_webview(false)
        .size(960, 600)
        .show()?;
    let timeout = Duration::from_secs(15);
    if !window.wait_ready(timeout)?.is_ready() {
        return Err(Error::message("The window could not be created"));
    }

    let settings = WebViewSettings::default();

    // Create and mount the left view in one call.
    let left = window.add_webview(
        "https://example.com",
        &settings,
        Some(["0", "0", "50%", "100%"]),
    )?;
    if !left.wait_ready(timeout)?.is_ready() {
        return Err(Error::message("The left view could not be created"));
    }
    window.set_default_webview(&left)?;

    // Create the right view now, then mount that same handle.
    let right = context.create_webview("https://www.rust-lang.org/", &settings)?;
    let mounted: Request<()> =
        window.attach_webview(&right, Some(["50%", "0", "50%", "100%"]))?;
    mounted.wait_timeout(timeout)?;
    println!("{:?}", right.bounds()?.physical);

    app.run()
}
```

Bounds are `[x, y, width, height]` layout expressions; pass `None` to use the native default layout. `right.bounds()` reports the original expressions and applied logical and physical bounds. `window.bounds()` reports the window's frame in physical pixels.

A successful `Request<()>` confirms mounting, **not page load completion**. Observe the `webview-did-finish-load` event if your code needs the loaded page. Wait for requests from application code or a worker thread, not inside a native UI callback. If a mount fails, retry only if the view is still detached and configured; otherwise create a new view. Closing the window destroys its attached views. To discard a view that you never mount, use `view.destroy()`.

Use `set_default_webview(&view)` after the view is ready when you need to choose the default explicitly. Mounting a view or selecting it as the default doesn't bypass IPC origin checks. Rust IPC remains restricted to SDK-owned views and the window's configured origin. A bare window without a configured frontend origin does not accept page-to-Rust IPC.

### Migrate the old mounting call

If your code calls `attach_webview(url, &settings, bounds)` to create a view, change it to `add_webview(url, &settings, bounds)`. Select the default view explicitly after it is ready if you used to rely on that side effect. On `WindowHandle`, wrap an explicit bounds array in `Some([...])`. Use `attach_webview(&view, bounds)` only when you already have a detached WebView.

## Native library and build revisions

Cargo downloads, verifies, and caches the official static library for the target architecture. It checks for newer build revisions of the runtime release selected by the SDK, without switching to another runtime release. See [SDK releases](https://github.com/JadeViewDocs/jadeview-rust/releases) for changes and [JadeView releases](https://github.com/JadeViewDocs/JadeView/releases) for runtime builds. When you need to pin a specific runtime build revision, set `JADEVIEW_BUILD` to the revision listed in the runtime release.
