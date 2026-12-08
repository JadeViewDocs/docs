---
title: 从内存载入
order: 3
group:
  title: 资源与本地服务
  order: 6
---

# 从内存载入

支持从内存直接加载 JAPK 包，无需本地文件系统。适用于将 JAPK 数据嵌入可执行文件或从网络下载后直接使用的场景。

本页介绍内存载入相关 API。如需从本地文件加载，请参阅 [从本地载入](/docs/v3api/resources/japk)。
构建平台签名的 JAPK 包请使用 [JadePack](/docs/v3api/resources/jadepack) 桌面客户端。

---

## 概述

`JadeView_load_from_bytes` 从内存加载 JAPK 包，通过魔数检测包格式：

- 仅接受 **JAPK v2 签名包**，使用 JadeView 内置的 JadeTweak 平台根公钥验证签名后解密加载
- 验证公钥已编译进 DLL，宿主无需也无法在运行时注入公钥

> 💡 **提示**：签名包和混淆包均由 [JadePack](/docs/v3api/resources/jadepack) 构建。内存加载仅接受签名包；混淆包请通过本地文件方式加载。

| 格式 | 魔数 | 说明 | 构建工具 |
|------|------|------|----------|
| **JAPK v2 签名包** | `JAPKV002` | Ed25519 签名 + AES-256-GCM 加密 | [JadePack](/docs/v3api/resources/jadepack) |
| **混淆包 v2** | `JPKBIN02` | SHA256 动态密钥派生 + 3 层可逆变换 | [JadePack](/docs/v3api/resources/jadepack) |

**关键安全约束**：内存加载仅接受 JAPK v2 签名包，签名验证失败 **绝不会回退** 到混淆包逻辑。

---

## 快速上手：从宿主内置字节打开首页

1. 用 JadePack 生成平台签名包，确保应用名称、应用标识和实际宿主进程文件名与签名包一致。包内放一个根目录 `index.html`，例如显示「内存包已打开」。
2. 宿主初始化成功并收到 `app-ready` 的 `ok: true` 后，将已有的包字节和长度传给 `JadeView_load_from_bytes`。只有返回 `0` 才继续。
3. 用 `set_protocol_service_path("", ...)` 注册刚载入的内存包。使用该函数返回的 URL 创建窗口，不手动拼接地址。

**预期结果：** `JadeView_is_loaded()` 返回 `1`，页面加载完成后显示「内存包已打开」。若验签失败，停止建窗并检查错误码；混淆包请改用[本地文件加载](/docs/v3api/resources/japk)。

![签名包字节经验签和解密，再注册到本地协议供 WebView 打开](/screenshot/v3-resource-japk-memory.svg)

## 核心 API

### JadeView_load_from_bytes

从内存加载 JAPK 包。

```c
int32_t JadeView_load_from_bytes(const uint8_t* japk_data, size_t data_size);
```

**参数：**

- `japk_data` `uint8_t*` - JAPK 文件数据指针
- `data_size` `size_t` - 数据大小（字节）

**返回值：**

- `0` - 加载成功
- 负数 - 错误码，详见下方错误码表

**调用顺序**：

1. `JadeView_init` — 初始化运行时，确认 `app-ready` 正文中 `ok: true`
2. `JadeView_load_from_bytes` — 加载 JAPK 数据

---

### JadeView_is_loaded

检查 JAPK 包是否已成功加载。

```c
int32_t JadeView_is_loaded(void);
```

**返回值：**

- `1` - 已加载
- `0` - 未加载

---

### JadeView_get_app_signature

返回 `JadeView_init` 时设置的 `app_signature`（与是否已加载、包类型无关）。

```c
char* JadeView_get_app_signature(void);
```

**返回值：**

- 非 NULL - 应用标识字符串，调用方需用 `jade_text_free` 释放

---

### JadeView_get_signature_info

返回签名信息 JSON。仅签名包加载成功后有值。

```c
char* JadeView_get_signature_info(void);
```

**返回值：**

- 非 NULL - 签名信息 JSON 字符串，调用方需用 `jade_text_free` 释放

---

### JadeView_unload

清除加载状态，释放内存中的 JAPK 数据。

```c
int32_t JadeView_unload(void);
```

---

## 错误码

| 值 | 常量 | 说明 |
|----|------|------|
| `0` | `JADEVIEW_JAPK_OK` | 成功 |
| `-1` | `JADEVIEW_JAPK_ERROR_INVALID_PARAM` | 无效参数（空指针/大小为0） |
| `-2` | `JADEVIEW_JAPK_ERROR_NOT_INITIALIZED` | 未调用 `JadeView_init` |
| `-3` | `JADEVIEW_JAPK_ERROR_LOAD_FAILED` | 加载失败 |
| `-4` | `JADEVIEW_JAPK_ERROR_INVALID_FORMAT` | 无效/不支持的格式 |
| `-5` | `JADEVIEW_JAPK_ERROR_INVALID_SIGNATURE` | 签名验证失败 |
| `-6` | `JADEVIEW_JAPK_ERROR_APP_MISMATCH` | app_signature/app_name 不匹配 |
| `-7` | `JADEVIEW_JAPK_ERROR_DECRYPT_FAILED` | 解密/解混淆失败 |
| `-8` | `JADEVIEW_JAPK_ERROR_UNSIGNED_NOT_ALLOWED` | 签名包缺少签名 |
| `-9` | `JADEVIEW_JAPK_ERROR_MISSING_PUBLIC_KEY` | 未设置公钥 |
| `-10` | `JADEVIEW_JAPK_ERROR_INVALID_PUBLIC_KEY` | 公钥格式无效 |
| `-11` | `JADEVIEW_JAPK_ERROR_POLICY_DENIED` | 安全策略拒绝 |
| `-12` | `JADEVIEW_JAPK_ERROR_NOT_LOADED` | 未加载 |

---

## 事件

加载过程通过 `jade_on` 注册的回调异步通知：

### japk-load-success

加载成功时触发，回调收到 JSON 数据：

```json
{
  "app_signature": "com.example.app",
  "app_name": "MyApp",
  "asar_size": 1048576,
  "type": "signed"
}
```

| 字段 | 平台签名包 |
|---|---|
| `app_signature` | 应用标识 |
| `app_name` | 应用名称 |
| `asar_size` | 解密后资源数据的字节数 |
| `type` | `"signed"` |

### japk-load-failed

加载失败时触发，回调收到纯文本错误消息，如 `"Signature verification failed"`。

---

## 使用示例

### C 语言

```c
#include "JadeView.h"

/* 收到成功的 app-ready 后调用；data 和 size 由宿主提供。 */
uint32_t open_signed_memory_package(const uint8_t *data, size_t size) {
    if (JadeView_load_from_bytes(data, size) != 0) {
        return 0;
    }

    char url[1024] = {0};
    if (!set_protocol_service_path("", url, sizeof url, 0)) {
        return 0;
    }

    return create_webview_window(url, 0, NULL, NULL, NULL);
}
```

### Python (ctypes)

```python
import ctypes as c
from pathlib import Path

# 使用宿主已经初始化的 DLL 句柄，并先等待 app-ready。
def register_signed_memory_package(dll, filename):
    dll.JadeView_load_from_bytes.argtypes = [c.POINTER(c.c_uint8), c.c_size_t]
    dll.JadeView_load_from_bytes.restype = c.c_int32
    dll.set_protocol_service_path.argtypes = [
        c.c_char_p, c.POINTER(c.c_char), c.c_size_t, c.c_int32
    ]
    dll.set_protocol_service_path.restype = c.c_int32

    payload = Path(filename).read_bytes()
    data = (c.c_uint8 * len(payload)).from_buffer_copy(payload)
    result = dll.JadeView_load_from_bytes(data, len(payload))
    if result != 0:
        raise RuntimeError(f"JadeView_load_from_bytes: {result}")

    url = c.create_string_buffer(1024)
    if dll.set_protocol_service_path(b"", url, len(url), 0) != 1:
        raise RuntimeError("set_protocol_service_path failed")
    return url.value
```

把返回的 UTF-8 字节传给窗口绑定。若直接在 Python 中运行，签名策略必须匹配实际的 Python 进程可执行文件，而不是 `.py` 脚本名。

---

## 完整调用时序

```text
调用方                          JadeView DLL
  │                                 │
  ├─ JadeView_init ────────────────►│ 初始化
  │                                 │
  ├─ jade_on("japk-load-success")──►│ 注册成功回调
  ├─ jade_on("japk-load-failed") ──►│ 注册失败回调
  │                                 │
  ├─ JadeView_load_from_bytes ─────►│ 魔数检测 → 签名验证/解密 → ASAR
  │                                 │
  │  ◄── japk-load-success ────────┤ 异步事件
  │                                 │
  ├─ set_protocol_service_path("")─►│ 获取协议 URL
  │  ◄── url_buffer ───────────────┤ JADE://<app-signature>.v
  │                                 │
  ├─ create_webview_window(url) ───►│ 创建窗口
  │                                 │
  ├─ run_message_loop ─────────────►│ 进入事件循环
```
