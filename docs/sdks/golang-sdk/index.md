---
order: 0
---

# 介绍

JadeViewGo **v3.3.0** 是 JadeView 桌面运行库的 Go 封装。本文档固定对应 `v3.3.0` 标签：Windows 和 Linux 均配套原生 **3.3.0.26L01**，ABI 为 `0x00030004`，需要 Go 1.23+。

| 平台 | 架构 | 构建及运行 |
| --- | --- | --- |
| Windows | amd64、386、arm64 | 无需 cgo。对应架构的 DLL 内嵌到 EXE；目标机需要 WebView2 Runtime。 |
| Linux | amd64、arm64 | 默认使用 purego，无需 cgo。目标机需要外置 `libJadeView.so`、兼容的 glibc、GTK 3、WebKitGTK 4.1 和 GIO TLS 后端。 |

Windows 若在 EXE 同目录部署了 `JadeView.dll`，该 DLL 优先于内嵌版本。Linux amd64 也可显式选择 `jadeview_cgo` 后端，此时需要 C 工具链。

## 安装

在已有 `go.mod` 的项目里执行：

```sh
go get github.com/luoxueyousheng/JadeViewGo/v3@v3.3.0
```

导入路径保留 `/v3`，不带版本号。`@latest` 会选择 Go 模块的最新版本标签，不保证是本文档对应的 `v3.3.0`。

## v3.3.0 特性

- Window 和 WebView 分别管理：一个窗口可附加多个视图；耗时操作通过 `RequestID` 查询。
- 支持命名与结构化事件、自定义 IPC、三态网页权限、菜单、对话框、YAML、JAPK 和资源交付诊断。
- 前端从 [JadeView Web SDK](/sdks/web-sdk/quickstart) 导入 `jade`；3.3 不再注入 `window.jade`。
- Windows 提供启动画面、自绘窗口边框颜色、创建期圆角、圆角标题栏覆盖层和 JadeMica；菜单支持危险项标记。能力仍取决于平台和运行环境。

继续阅读[快速开始](/sdks/golang-sdk/quickstart)、[API 参考](/sdks/golang-sdk/api-reference)或下载 [v3.3.0 Go Playground](https://github.com/luoxueyousheng/JadeViewGo/releases/tag/v3.3.0)。完整 Playground 和基础示例都不是 Go SDK 模块的子包，不能通过旧的 `go run .../example@latest` 启动。
