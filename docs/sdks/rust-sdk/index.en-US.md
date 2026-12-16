---
title: Rust SDK
order: 0
---

# Rust SDK

Build Windows desktop apps with Rust and JadeView. The SDK provides native windows, WebView2, menus, and messaging between web pages and Rust. You don't need to ship a separate JadeView DLL.

[crates.io](https://crates.io/crates/jadeview) · [Rust API reference](https://docs.rs/jadeview) · [GitHub source](https://github.com/JadeViewDocs/jadeview-rust)

## Install

You need Rust 1.85 or later, MSVC Build Tools, and the Windows SDK. The SDK supports the Windows MSVC targets x64, x86, and ARM64. Running your app requires the WebView2 Runtime.

Add the dependency to `Cargo.toml`:

```toml
[dependencies]
jadeview = "0.1.0"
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

Or use the scaffold command to create a project with the configuration already in place:

```powershell
cargo install jadeview --locked --config 'build.rustflags = ["-C", "target-feature=+crt-static", "-C", "link-arg=/MANIFEST:EMBED"]'
cargo jadeview init my-app
cd my-app
cargo run
```

## Native library and build revisions

SDK 0.1.0 targets JadeView 3.3.2. Builds automatically download, verify, and cache the official static library for the target architecture. Later builds check for newer build revisions of that same runtime version, without switching runtime versions. Set `JADEVIEW_BUILD` to pin a revision (for example, `26L01`).
