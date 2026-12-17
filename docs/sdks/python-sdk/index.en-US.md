---
order: 0
---

# Introduction

JadeUI is the Python SDK for JadeView. Write application logic in Python and build the interface with HTML, CSS, and JavaScript. This guide covers the published [`jadeui==3.3.0`](https://pypi.org/project/jadeui/3.3.0/). APIs that require a source checkout or are not yet released are marked separately.

## What is the JadeUI Python SDK

The JadeUI Python SDK is an object-oriented Python library that gives Python developers a complete toolchain for creating modern desktop apps. Built on JadeView's WebView technology, it lets developers use Python as the backend and Web technologies (HTML/CSS/JavaScript) as the front end to quickly build Windows desktop apps.

## Core Features

- **Application management**: The `JadeUIApp` class provides application lifecycle management
- **Window management**: `Window` manages the native window and `WebView` manages a page. A window can host multiple views.
- **IPC communication**: The `IPCManager` class enables bidirectional communication between the Python backend and the Web front end
- **Local pages**: `LocalServer` serves a directory or JAPK through JadeView’s local protocol
- **Routing system**: The `Router` class provides a backend-driven routing system that supports built-in and custom templates
- **Event system**: The `EventEmitter` class provides a flexible mechanism for subscribing to and publishing events
- **Dialogs and notifications**: `Dialog` and `Notification` wrap system file dialogs, message boxes, and desktop notifications
- **System integration**: `Tray`, `HotKey`, `Clipboard`, and `System` support tray icons, global shortcuts, clipboard access, system paths, display info, and version queries
- **YAML storage**: `Storage` provides YAML persistence
- **Native menus**: `Menu.attach_context_menu` for context menus (including WebView2 native items)
- **Window enhancements**: DevTools, zoom, taskbar progress/flash, content protection, window levels, skip taskbar, no activate, and HWND-to-window-id lookup
- **CLI toolchain**: `jadeui init` / `run` / `doctor` / `japk` / `build` / `download` / `clean`, with `pyproject.toml` project conventions

## Use Cases

The JadeUI Python SDK is suitable for the following scenarios:

1. **Desktop app development**: Build Windows desktop apps with Python
2. **Utility applications**: Create tools and utilities with a modern UI
3. **Data visualization**: Combine Web technologies to present data processed by Python
4. **Prototyping**: Quickly build app prototypes and demos

## Technical Architecture

The JadeUI Python SDK uses the following technical architecture:

```
┌─────────────────────────────────────────┐
│              Python backend              │
│  ┌─────────────┐  ┌─────────────┐       │
│  │ JadeUIApp   │  │ IPCManager  │       │
│  │ (lifecycle) │  │ (comms mgmt)│       │
│  └─────────────┘  └─────────────┘       │
│  ┌─────────────┐  ┌─────────────┐       │
│  │ Window      │  │ LocalServer │       │
│  │ (window mgmt)│ │ (asset svc) │       │
│  └─────────────┘  └─────────────┘       │
│  ┌─────────────┐  ┌─────────────┐       │
│  │ Router      │  │ EventEmitter│       │
│  │ (routing)   │  │ (events)    │       │
│  └─────────────┘  └─────────────┘       │
└─────────────────┬───────────────────────┘
                  │ FFI/ctypes
┌─────────────────┴───────────────────────┐
│           JadeView DLL (Rust)           │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────┴───────────────────────┐
│        WebView2 / system WebView        │
│  ┌───────────────────────────────────┐  │
│  │       HTML / CSS / JavaScript      │  │
│  │            (front-end UI)          │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## System Requirements

- **Python version**: Python 3.7+
- **Operating system**: Windows 10/11
- **Runtime**: WebView2 Runtime on Windows
- **Python architecture**: Windows supports x86 / x64 / arm64. The SDK downloads and loads the matching JadeView native library for the active Python interpreter architecture.
- The Python SDK currently supports Windows only. JadeView core support on other platforms does not imply Python SDK support.

## Version and DLL Update Rules

JadeUI 3.3.0 targets native JadeView `v3.3.0` (baseline build `26L01`, ABI `0x00030004`). The downloader checks for a matching build for the Python interpreter architecture under that release tag and falls back to `26L01`.

:::warning{title="Compatibility Boundary"}
Updates never change the release tag, even for a patch release. JadeView 3.3 does not inject `window.jade`; import the Web SDK in your page. See [Quick Start](./quickstart) and the [API Reference](./reference/methods).
:::

## Installation

Install the JadeUI Python SDK via pip:

```bash
pip install jadeui
```

Or use poetry:

```bash
poetry add jadeui
```

Then use the CLI:

```bash
jadeui init my-app --frontend html
cd my-app
jadeui run
```

See [CLI](./cli) and [Application packaging](./packaging).

## Quick Example

```python
from jadeui import Window

Window(title="Hello JadeUI", url="https://example.com").run()
```

## License

The JadeUI Python SDK is released under the MIT License, allowing free use, modification, and distribution.

## Community and Support

- GitHub repository: [https://github.com/HG-ha/Jadeui](https://github.com/HG-ha/Jadeui)
- Documentation site: [https://jade.run/sdks/python-sdk](https://jade.run/sdks/python-sdk)
- For questions or suggestions, feel free to submit an Issue or Pull Request
