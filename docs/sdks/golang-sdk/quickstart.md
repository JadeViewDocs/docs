---
order: 1
---

# 快速开始

使用 Go 1.23+。Windows 目标机需要 WebView2 Runtime；Linux 目标机需要匹配架构的 SO 和 GTK 3、WebKitGTK 4.1 等运行依赖。默认构建无需 C 编译器。

## 创建项目

在新项目目录运行：

```sh
go mod init example.com/myapp
go get github.com/luoxueyousheng/JadeViewGo/v3@v3.3.2
```

## 最小示例

将下面的代码保存为 `main.go`：

```go
package main

import (
    "encoding/json"
    "log"
    "runtime"

    jadeview "github.com/luoxueyousheng/JadeViewGo/v3"
)

func main() {
    runtime.LockOSThread()
    if err := jadeview.Preload(); err != nil {
        log.Fatal(err)
    }
    sub := jadeview.OnAppEvent(jadeview.EventTypeAll, func(event jadeview.TypedEvent) {
        if event.Name != jadeview.EventAppReady {
            return
        }
        var result struct{ OK bool }
        if err := json.Unmarshal(event.Data, &result); err != nil || !result.OK {
            log.Print(string(event.Data))
            jadeview.Exit()
            return
        }
        opts := jadeview.DefaultWindowOptions()
        opts.Title = "Hello JadeView"
        if jadeview.CreateWindow("about:blank", 0, &opts, nil) == 0 {
            jadeview.Exit()
        }
    })
    if sub == 0 {
        log.Fatal("could not subscribe to app-ready")
    }
    if _, ok := jadeview.On(jadeview.EventWindowAllClosed, func(uint32, string) string {
        jadeview.Exit()
        return ""
    }); !ok {
        log.Fatal("could not subscribe to window-all-closed")
    }
    if !jadeview.Init(false, "", "", "my-app", "com.example.myapp", false) {
        log.Fatal("JadeView initialization was rejected")
    }
    jadeview.RunMessageLoop()
}
```

先注册 `app-ready` 再调用 `Init`。初始化是否成功由事件 JSON 的 `ok` 字段决定；来源 ID 是 `0`，不能拿它当 Window ID。`Init` 返回 `true`、`CreateWindow` 返回非零都仅表示请求受理。需要操作页面时，用 `GetDefaultWebView(windowID)` 获取 WebView ID；执行脚本前先等页面加载完成。

## 构建与运行

下面依次给出 Windows 和 Linux 本机命令。Windows 去掉 `-H=windowsgui` 可保留控制台；Linux 示例将与当前架构匹配的 SO 放在程序同目录。交叉编译时需明确设置 `GOOS`、`GOARCH`，并按目标架构选择 SO。

```powershell
$env:CGO_ENABLED = '0'
go build -trimpath -ldflags '-s -w -H=windowsgui' -o myapp.exe .
```

```sh
CGO_ENABLED=0 go build -trimpath -ldflags '-s -w' -o myapp .
go mod download github.com/luoxueyousheng/JadeViewGo/v3
sdk_dir="$(go list -m -f '{{.Dir}}' github.com/luoxueyousheng/JadeViewGo/v3)"
cp "$sdk_dir/lib/linux_$(go env GOARCH)/libJadeView.so" ./libJadeView.so
./myapp
```

Linux 也可用 `JADEVIEW_LIBRARY` 指向 SO。Windows 同目录的旧 DLL 会覆盖内嵌 DLL；如报 ABI 不匹配，检查覆盖库是否为 配套的 JadeView 3.3.2 运行库（ABI `0x00030004`）。

要加载本地网页，在 `app-ready` 成功后用 `SetProtocolServicePath("./web", false)`，将返回 URL 传给 `CreateWindow`；站点目录不要与数据目录重叠。前端 IPC 见[进阶用法](/sdks/golang-sdk/advanced)。
