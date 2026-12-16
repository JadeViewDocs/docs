---
order: 0
---

# Overview

JadeViewGo **v3.3.0** is the Go binding for JadeView. These pages target the `v3.3.0` tag: both Windows and Linux use native runtime **3.3.0.26L01** and ABI `0x00030004`. Go 1.23+ is required.

| Platform | Architectures | Build and runtime |
| --- | --- | --- |
| Windows | amd64, 386, arm64 | No cgo. The matching DLL is embedded in the executable. The target needs WebView2 Runtime. |
| Linux | amd64, arm64 | Uses purego by default and does not need cgo. The target needs an external `libJadeView.so`, compatible glibc, GTK 3, WebKitGTK 4.1, and a GIO TLS backend. |

On Windows, a `JadeView.dll` next to the executable takes precedence over the embedded copy. Linux amd64 can opt into the `jadeview_cgo` backend, which requires a C toolchain.

## Install

In a project with a `go.mod`, run:

```sh
go get github.com/luoxueyousheng/JadeViewGo/v3@v3.3.0
```

Keep `/v3` in imports, without a version suffix. `@latest` selects the latest Go module tag, which may differ from the version documented here.

## Features in v3.3.0

- Separate Window and WebView lifecycles: multiple views can attach to one window; asynchronous operations return a `RequestID`.
- Named and structured events, custom IPC, three-state web permissions, menus, dialogs, YAML, JAPK, and resource-delivery diagnostics.
- Import `jade` from the [JadeView Web SDK](/en-US/sdks/web-sdk/quickstart). JadeView 3.3 no longer injects `window.jade`.
- Windows supports splash screens, custom window border color, creation-time corner presets, rounded title bar overlays, and JadeMica. Menus support a danger flag. Feature availability depends on the platform and runtime.

See the [Quick Start](/en-US/sdks/golang-sdk/quickstart), [API Reference](/en-US/sdks/golang-sdk/api-reference), or download the [v3.3.0 Go Playground](https://github.com/luoxueyousheng/JadeViewGo/releases/tag/v3.3.0). The full Playground and the basic example are separate from the SDK module, so the old `go run .../example@latest` command does not apply.
