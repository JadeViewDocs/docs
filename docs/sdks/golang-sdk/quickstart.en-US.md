---
order: 1
---

# Quick Start

Use Go 1.23+. Windows targets require WebView2 Runtime. Linux targets need the matching shared library and runtime dependencies such as GTK 3 and WebKitGTK 4.1. The default build does not need a C compiler.

## Create a project

In a new project directory, run:

```sh
go mod init example.com/myapp
go get github.com/luoxueyousheng/JadeViewGo/v3@v3.3.2
```

## Minimal example

Save this as `main.go`:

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

Subscribe to `app-ready` before calling `Init`. Read the `ok` field from the event JSON to check initialization. The event source ID is `0`, not a Window ID. A successful `Init` return or a nonzero ID from `CreateWindow` means the request was accepted, not that the page is ready. Use `GetDefaultWebView(windowID)` to get the WebView ID. Before executing scripts on the page, wait for the page to load.

## Build and run

The first block is for native Windows builds, and the second is for native Linux builds. Omit `-H=windowsgui` to keep the Windows console. When cross-compiling, set `GOOS` and `GOARCH` explicitly and use the SO for the target architecture.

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

Linux also accepts `JADEVIEW_LIBRARY` to override the SO location. On Windows, an older DLL next to the executable overrides the embedded copy; if loading reports an ABI mismatch, check that the override is the matching JadeView 3.3.2 runtime (ABI `0x00030004`).

For local HTML, call `SetProtocolServicePath("./web", false)` after a successful `app-ready` event and pass the returned URL to `CreateWindow`. Keep the website and application data directories separate. See [Advanced Usage](/en-US/sdks/golang-sdk/advanced) for frontend IPC.
