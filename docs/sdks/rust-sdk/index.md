---
title: Rust SDK
order: 0
---

# Rust SDK

用 Rust 和 JadeView 构建 Windows 桌面应用。SDK 提供原生窗口、WebView2、菜单及网页与 Rust 之间的消息通信，无需随应用分发单独的 JadeView DLL。

[crates.io](https://crates.io/crates/jadeview) · [Rust API 参考](https://docs.rs/jadeview) · [GitHub 源码](https://github.com/JadeViewDocs/jadeview-rust)

## 安装

需要 Rust 1.85 或更高版本、MSVC Build Tools 和 Windows SDK。支持 Windows MSVC 的 x64、x86 和 ARM64 目标。运行应用需安装 WebView2 Runtime。

在项目的 `Cargo.toml` 添加依赖：

```toml
[dependencies]
jadeview = "0.1.0"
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
    jadeview::Window::new("My app")
        .url("https://example.com")
        .size(960, 640)
        .run()
}
```

也可以用脚手架生成带好配置的新项目：

```powershell
cargo install jadeview --locked --config 'build.rustflags = ["-C", "target-feature=+crt-static", "-C", "link-arg=/MANIFEST:EMBED"]'
cargo jadeview init my-app
cd my-app
cargo run
```

## 静态库与修订号

SDK 0.1.0 对应 JadeView 3.3.2。构建时自动下载、校验并缓存对应架构的官方静态库，后续构建会检查同一版本的新修订，不会自动切换到其他 JadeView 版本。需要固定修订可设置 `JADEVIEW_BUILD`（例如 `26L01`）。
