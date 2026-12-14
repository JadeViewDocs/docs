---
title: Third-party licenses and attributions
order: 2
group:
  title: "Release Behavior"
  order: 3
---

# Third-party licenses and attributions

This page records third-party source used or adapted by JadeView, build dependencies, and system runtimes. Copying or modifying upstream code does not change its license. The licenses below apply to the corresponding components, not to JadeView as a whole.

## Third-party open-source projects

A checkmark means JadeView has modified upstream source. It does not necessarily mean the current build uses the modified version.

| Upstream project | License and attribution | Modified by JadeView |
| --- | --- | :---: |
| [Wry](https://github.com/tauri-apps/wry) | Apache-2.0 OR MIT. Retains attribution to Ngo Iok Ui, the Tauri Programme within The Commons Conservancy, and the original contributors listed in the source. See [MIT](https://github.com/tauri-apps/wry/blob/dev/LICENSE-MIT) and [Apache-2.0](https://github.com/tauri-apps/wry/blob/dev/LICENSE-APACHE). | ✓ |
| [Tao](https://github.com/tauri-apps/tao) | [Apache-2.0](https://github.com/tauri-apps/tao/blob/1a6ec5fe71df07ecf24603b2de0cb84c5915cb98/LICENSE). [PR #1202](https://github.com/tauri-apps/tao/pull/1202) records JadeView's changes. The current build resolves the published crate, not that branch. | ✓ |
| [insd47 / tauri-plugin-window-controls](https://github.com/insd47/tauri-plugin-window-controls) | [MIT](https://github.com/insd47/tauri-plugin-window-controls/blob/4cd13462787906ce0b7a381da689475773ebf629/LICENSE), © 2026 insd47. The implementation retains the original copyright and license notice. | ✓ |
| [Dear ImGui](https://github.com/ocornut/imgui) (compiled through Rust bindings) | Upstream C++ source: [MIT](https://github.com/ocornut/imgui/blob/v1.89.2/LICENSE.txt), © 2014–2023 Omar Cornut. The Rust packages carry their own version-specific license declarations. | |
| [Microsoft WinUI 3](https://github.com/microsoft/microsoft-ui-xaml) | [MIT](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/LICENSE), © Microsoft Corporation. Adapted source includes [ElevationHelper](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/dxaml/xcp/dxaml/lib/ElevationHelper.cpp), [DropShadowRecipe](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/dxaml/xcp/components/graphics/inc/DropShadowRecipe.h), and [theme resources](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/controls/dev/CommonStyles/Common_themeresources.xaml). See upstream [NOTICE](https://github.com/microsoft/microsoft-ui-xaml/blob/05ebc2fcde8b436e72d07ae6a420a59c2af26d0b/NOTICE.md). | ✓ |
| JAPK · [Electron ASAR](https://github.com/electron/asar) / [asar-rs](https://github.com/Absolucy/asar-rs) | JAPK uses an ASAR-compatible inner archive. Electron’s ASAR tooling is [MIT](https://github.com/electron/asar/blob/main/LICENSE.md); the Rust `asar` crate in the Cargo manifest is [Apache-2.0 OR MIT](https://crates.io/crates/asar/0.3.0), © 2022 Lucy. JadeView currently parses ASAR internally without calling Electron’s tool. Those licenses do not apply to JAPK’s own envelope and signing implementation. | |

The vendored Wry source also retains Android code from [Capacitor](https://github.com/ionic-team/capacitor/blob/6658bca41e78239347e458175b14ca8bd5c1d6e8/android/LICENSE) (MIT), an Apple-side implementation excerpt from [WebKit’s WKWebView](https://github.com/WebKit/WebKit/blob/784f93cb80a386c29186c510bba910b67ce3adc1/Source/WebKit/UIProcess/API/Cocoa/WKWebView.mm) (BSD-2-Clause), and iOS bindings adapted from [objc2-web-kit](https://crates.io/crates/objc2-web-kit) (Zlib OR Apache-2.0 OR MIT). JadeView did not independently port these components; they are not compiled into the current Windows or Linux packages.

## Complete dependency inventories

These inventories come from the current version's `Cargo.lock` and release-target dependency graphs. They cover Windows x86, x64, and ARM64, plus Linux x64 and ARM64. They include direct, transitive, and build dependencies and procedural macros, but exclude test-only dependencies. Each row lists the package, resolved version, upstream license expression, source, and use by target.

Current version: <a href="/licenses/jadeview-3.3.0-cargo-dependencies.csv" download="jadeview-3.3.0-cargo-dependencies.csv">440 dependencies (CSV)</a> · <a href="/licenses/jadeview-3.3.0-upstream-notices.zip" download="jadeview-3.3.0-upstream-notices.zip">Download licenses and notices (ZIP)</a>

`library` is a library dependency path, `build` is a build or procedural-macro path, and `(direct)` marks an edge from the JadeView root package. A package can be reached by both paths. The graph is not a symbol-level analysis of linked binaries. The archives contain the original licenses and notices. For the 12 crates that did not ship a standalone license file, the archives include the file and source link from the upstream revision recorded by the crate.

For example, [Tao 0.38.0](https://crates.io/crates/tao/0.38.0) declares **Apache-2.0**. Both [cbindgen](https://crates.io/crates/cbindgen/0.29.4) and [option-ext](https://crates.io/crates/option-ext/0.2.0) declare **MPL-2.0**, but the former is build-only and the latter is on a library path. On Linux, [webpki-roots](https://crates.io/crates/webpki-roots/1.0.12) uses **CDLA-Permissive-2.0**. The inventories preserve upstream `OR`, `AND`, and `WITH` expressions.

## System components and separate projects

- **Windows**: Microsoft Edge WebView2 Runtime and the WebView2 SDK Loader are governed by Microsoft's terms. The Rust COM bindings' MIT declaration does not apply to Microsoft's binaries. See Microsoft's [WebView2 distribution documentation](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution).
- **Linux**: WebKitGTK, JavaScriptCoreGTK, GTK 3/GDK, libsoup, libxdo, and AppIndicator come from the distribution. Rust bindings and system libraries have separate licenses. For redistribution, consult the exact system packages' source and copyright notices.
- **JAPK filesystem mounts**: Windows loads a separately installed [WinFsp 2.x](https://github.com/winfsp/winfsp) (WinFsp - Windows File System Proxy, Copyright (C) Bill Zissimopoulos; [GPLv3 with the upstream FLOSS exception](https://github.com/winfsp/winfsp/blob/master/License.txt), with [commercial licensing available](https://winfsp.dev/com/)) via its public C ABI. Do not assume the FLOSS exception covers proprietary distribution; check the applicable license before distributing a product that uses WinFsp. Linux mounting requires the kernel FUSE interface and [FUSE3](https://github.com/libfuse/libfuse), including the GPL-licensed `fusermount3` utility. These external components are not bundled in the JadeView release archive.
- **JadeView Web SDK**: Separately distributed under its [MIT license](https://github.com/JadeViewDocs/web_Sdk/blob/main/LICENSE). JadePack, documentation-site npm dependencies, and downstream applications' own dependencies are outside the native-runtime inventory.

## Redistribution

When distributing JadeView binaries, include the applicable original copyrights, licenses, and NOTICE files with the corresponding distribution. For redistributed MPL-2.0-covered files, retain the required notices and state how recipients can obtain the corresponding source under [MPL 2.0, Section 3](https://www.mozilla.org/en-US/MPL/2.0/#distribution-of-executable-form), for example [option-ext 0.2.0 source](https://static.crates.io/crates/option-ext/option-ext-0.2.0.crate). If the component was modified, point to the source corresponding to the distributed version. This page is a reference, not a substitute for notices accompanying a distribution, and does not indicate that older release archives have been repackaged.
