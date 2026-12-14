---
title: 第三方许可证与署名
order: 2
group:
  title: "发行行为"
  order: 3
---

# 第三方许可证与署名

本文记录 JadeView 采用的第三方源码、构建依赖与系统运行时。移植或修改第三方源码不改变其原有许可；文中第三方许可证只适用于对应组件，不代表 JadeView 整体按该许可证发布。

## 第三方开源项目

「二次开发」标记曾修改过上游源码的项目，不表示当前版本一定使用该修改版。

| 上游项目 | 许可证与署名 | 二次开发 |
| --- | --- | :---: |
| [Wry](https://github.com/tauri-apps/wry) | Apache-2.0 OR MIT。保留 Ngo Iok Ui、Tauri Programme within The Commons Conservancy 及文件中原有贡献者署名。见 [MIT](https://github.com/tauri-apps/wry/blob/dev/LICENSE-MIT) 和 [Apache-2.0](https://github.com/tauri-apps/wry/blob/dev/LICENSE-APACHE)。 | ✓ |
| [Tao](https://github.com/tauri-apps/tao) | [Apache-2.0](https://github.com/tauri-apps/tao/blob/1a6ec5fe71df07ecf24603b2de0cb84c5915cb98/LICENSE)。JadeView 曾修改 Tao 源码，见 [PR #1202](https://github.com/tauri-apps/tao/pull/1202)；当前构建使用 crates.io 发布的版本，不使用该修改分支。 | ✓ |
| [insd47 / tauri-plugin-window-controls](https://github.com/insd47/tauri-plugin-window-controls) | [MIT](https://github.com/insd47/tauri-plugin-window-controls/blob/4cd13462787906ce0b7a381da689475773ebf629/LICENSE)，© 2026 insd47。原始版权与许可声明保留在实现文件中。 | ✓ |
| [Dear ImGui](https://github.com/ocornut/imgui)（经 Rust 绑定编译） | 上游 C++ 源码为 [MIT](https://github.com/ocornut/imgui/blob/v1.89.2/LICENSE.txt)，© 2014–2023 Omar Cornut；所用 Rust 包以相应版本清单及许可文件为准。 | |
| [Microsoft WinUI 3](https://github.com/microsoft/microsoft-ui-xaml) | [MIT](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/LICENSE)，© Microsoft Corporation。改写源码包括 [ElevationHelper](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/dxaml/xcp/dxaml/lib/ElevationHelper.cpp), [DropShadowRecipe](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/dxaml/xcp/components/graphics/inc/DropShadowRecipe.h) 及[主题资源](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/controls/dev/CommonStyles/Common_themeresources.xaml)，另见上游 [NOTICE](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/NOTICE.md)。 | ✓ |
| JAPK · [Electron ASAR](https://github.com/electron/asar) / [asar-rs](https://github.com/Absolucy/asar-rs) | JAPK 的内部归档兼容 ASAR。Electron 的 ASAR 工具为 [MIT](https://github.com/electron/asar/blob/main/LICENSE.md)；Cargo 清单中的 Rust `asar` 包为 [Apache-2.0 OR MIT](https://crates.io/crates/asar/0.3.0)，© 2022 Lucy。当前 JadeView 在本体中解析 ASAR，不调用 Electron 的工具。以上许可不等同于 JAPK 自身的封装和签名实现许可。 | |

Wry 源码中还保留了来自 [Capacitor](https://github.com/ionic-team/capacitor/blob/6658bca41e78239347e458175b14ca8bd5c1d6e8/android/LICENSE) 的 Android 代码（MIT）、[WebKit 的 WKWebView](https://github.com/WebKit/WebKit/blob/784f93cb80a386c29186c510bba910b67ce3adc1/Source/WebKit/UIProcess/API/Cocoa/WKWebView.mm) 的实现片段（BSD-2-Clause），以及由 [objc2-web-kit](https://crates.io/crates/objc2-web-kit) 改写的 iOS 绑定（Zlib OR Apache-2.0 OR MIT）。这是随 Wry 保留的上游源码，不是 JadeView 单独移植，也未编入当前 Windows 或 Linux 发行包。

## 完整依赖清单

清单从当前版本的 `Cargo.lock` 和发行目标依赖图生成，覆盖 Windows x86、x64、ARM64 和 Linux x64、ARM64。包含直接和传递依赖、构建依赖及过程宏，不包含仅用于测试的依赖。每行标明包名、锁定版本、上游声明的许可表达式、来源及各目标的用途。

当前版本：<a href="/licenses/jadeview-3.3.0-cargo-dependencies.csv" download="jadeview-3.3.0-cargo-dependencies.csv">440 项依赖（CSV）</a> · <a href="/licenses/jadeview-3.3.0-upstream-notices.zip" download="jadeview-3.3.0-upstream-notices.zip">下载许可证和声明（ZIP）</a>

`library` 表示库构建路径，`build` 表示构建或过程宏路径，`(direct)` 表示 JadeView 根包直接依赖。一个包可同时从两类路径引入。依赖图不等同于对最终二进制逐个符号的链接分析。ZIP 收录各依赖的原始许可与声明。对于发布包未附独立许可文件的 12 项依赖，已按包记录的上游提交补齐，并在 ZIP 内标注来源。

例如：[Tao 0.38.0](https://crates.io/crates/tao/0.38.0) 的包声明为 **Apache-2.0**；[cbindgen](https://crates.io/crates/cbindgen/0.29.4) 和 [option-ext](https://crates.io/crates/option-ext/0.2.0) 均为 **MPL-2.0**，但前者只用于构建，后者在库依赖路径上。Linux 的 [webpki-roots](https://crates.io/crates/webpki-roots/1.0.12) 使用 **CDLA-Permissive-2.0**，不是 MIT。清单保留上游的 `OR`、`AND` 和 `WITH`，不把多重许可合并成一种。

## 系统组件与独立项目

- **Windows**：Microsoft Edge WebView2 Runtime 与 WebView2 SDK Loader 按微软自己的条款提供；Rust COM 绑定的 MIT 声明不能用于微软二进制。参见 [WebView2 分发文档](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution)。
- **Linux**：WebKitGTK、JavaScriptCoreGTK、GTK 3/GDK、libsoup、libxdo 和 AppIndicator 由发行版提供。Rust 绑定与系统库使用各自的许可。若随应用再分发系统库，以所打包版本的源码包和版权文件为准。
- **JAPK 文件系统挂载**：Windows 通过公开 C ABI 加载另行安装的 [WinFsp 2.x](https://github.com/winfsp/winfsp)（WinFsp - Windows File System Proxy, Copyright (C) Bill Zissimopoulos；[GPLv3，附上游 FLOSS 例外](https://github.com/winfsp/winfsp/blob/master/License.txt)，另有[商业许可](https://winfsp.dev/com/)）。闭源分发不能默认援引 FLOSS 例外，启用 WinFsp 挂载并分发前应核对适用许可。Linux 依赖内核 FUSE 接口与 [FUSE3](https://github.com/libfuse/libfuse)，包括以 GPL 发布的 `fusermount3` 工具。这些外部组件不随 JadeView 发行包打包。
- **JadeView Web SDK**：单独发布，使用其 [MIT 许可证](https://github.com/JadeViewDocs/web_Sdk/blob/main/LICENSE)。JadePack、文档站的 npm 依赖以及调用方自己的依赖不计入上面的原生运行库清单。

## 再分发说明

分发 JadeView 二进制时，将适用的原始版权声明、许可证和 NOTICE 与相应发行包一并提供。对于实际再分发的 MPL-2.0 覆盖文件，保留许可声明并按 [MPL 2.0 第 3 节](https://www.mozilla.org/en-US/MPL/2.0/#distribution-of-executable-form)提供对应源码的取得方式，例如 [option-ext 0.2.0 源码包](https://static.crates.io/crates/option-ext/option-ext-0.2.0.crate)。如果使用了修改版，应以实际分发版本的对应源码为准。本页用于查阅，不能代替发行包随附的声明，也不表示旧发行包已补录这些文件。
