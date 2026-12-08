---
title: Load from Memory
order: 3
group:
  title: Resources & Local Services
  order: 6
---

# Load from Memory

Loading JAPK packages directly from memory is supported, without a local file system. This is suitable for scenarios where JAPK data is embedded in an executable or used directly after being downloaded from the network.

This page describes the memory-loading APIs. To load from a local file, see [Load from Local](/en-US/docs/v3api/resources/japk).
To build a platform-signed JAPK package, use the [JadePack](/en-US/docs/v3api/resources/jadepack) desktop client.

---

## Overview

`JadeView_load_from_bytes` loads a JAPK package from memory, detecting the package format via the magic number:

- Only **JAPK v2 signed packages** are accepted, decrypted and loaded after verification against the JadeTweak platform root public key embedded in JadeView
- The verification public key is compiled into the DLL; hosts do not need to (and cannot) inject one at runtime

> 💡 **Tip**: Both signed and obfuscated packages are built by [JadePack](/en-US/docs/v3api/resources/jadepack). Memory loading only accepts signed packages; load obfuscated packages from a local file instead.

| Format | Magic number | Description | Build tool |
|------|------|------|----------|
| **JAPK v2 signed package** | `JAPKV002` | Ed25519 signature + AES-256-GCM encryption | [JadePack](/en-US/docs/v3api/resources/jadepack) |
| **Obfuscated package v2** | `JPKBIN02` | SHA256 dynamic key derivation + 3-layer reversible transform | [JadePack](/en-US/docs/v3api/resources/jadepack) |

**Key security constraint**: Memory loading only accepts JAPK v2 signed packages; a failed signature verification **will never fall back** to the obfuscated-package logic.

---

## Quick start: Open a page from bundled bytes

1. Build a platform-signed package in JadePack. The application name, application ID, and actual host process filename must match the signed package. Include a root `index.html`, for example one that displays “Memory package opened.”
2. After successful initialization and an `app-ready` body with `ok: true`, call `JadeView_load_from_bytes` with the package bytes and their length. Continue only if it returns `0`.
3. Use `set_protocol_service_path("", ...)` to register the package you just loaded. Create the window with the returned URL instead of assembling the URL yourself.

**Expected result:** `JadeView_is_loaded()` returns `1` and the loaded page displays “Memory package opened.” If verification fails, stop and check the error code. Use [disk loading](/en-US/docs/v3api/resources/japk) for obfuscated packages.

![Signed package bytes are verified and decrypted, then registered with the local protocol for the WebView](/screenshot/v3-resource-japk-memory.en.svg)

## Core API

### JadeView_load_from_bytes

Loads a JAPK package from memory.

```c
int32_t JadeView_load_from_bytes(const uint8_t* japk_data, size_t data_size);
```

**Parameters:**

- `japk_data` `uint8_t*` - Pointer to the JAPK file data
- `data_size` `size_t` - Data size (in bytes)

**Return value:**

- `0` - Loaded successfully
- Negative number - Error code; see the error code table below

**Call order**:

1. `JadeView_init` — Initialize the runtime and confirm `ok: true` in the `app-ready` body
2. `JadeView_load_from_bytes` — Load the JAPK data

---

### JadeView_is_loaded

Checks whether a JAPK package has been loaded successfully.

```c
int32_t JadeView_is_loaded(void);
```

**Return value:**

- `1` - Loaded
- `0` - Not loaded

---

### JadeView_get_app_signature

Returns the `app_signature` set during `JadeView_init` (regardless of whether a package is loaded or its package type).

```c
char* JadeView_get_app_signature(void);
```

**Return value:**

- Non-NULL - The application identifier string; the caller must free it with `jade_text_free`

---

### JadeView_get_signature_info

Returns the signature information JSON. Has a value only after a signed package has been loaded successfully.

```c
char* JadeView_get_signature_info(void);
```

**Return value:**

- Non-NULL - The signature information JSON string; the caller must free it with `jade_text_free`

---

### JadeView_unload

Clears the loaded state and releases the in-memory JAPK data.

```c
int32_t JadeView_unload(void);
```

---

## Error Codes

| Value | Constant | Description |
|----|------|------|
| `0` | `JADEVIEW_JAPK_OK` | Success |
| `-1` | `JADEVIEW_JAPK_ERROR_INVALID_PARAM` | Invalid parameter (null pointer / size 0) |
| `-2` | `JADEVIEW_JAPK_ERROR_NOT_INITIALIZED` | `JadeView_init` was not called |
| `-3` | `JADEVIEW_JAPK_ERROR_LOAD_FAILED` | Load failed |
| `-4` | `JADEVIEW_JAPK_ERROR_INVALID_FORMAT` | Invalid / unsupported format |
| `-5` | `JADEVIEW_JAPK_ERROR_INVALID_SIGNATURE` | Signature verification failed |
| `-6` | `JADEVIEW_JAPK_ERROR_APP_MISMATCH` | app_signature/app_name mismatch |
| `-7` | `JADEVIEW_JAPK_ERROR_DECRYPT_FAILED` | Decryption / deobfuscation failed |
| `-8` | `JADEVIEW_JAPK_ERROR_UNSIGNED_NOT_ALLOWED` | Signed package is missing a signature |
| `-9` | `JADEVIEW_JAPK_ERROR_MISSING_PUBLIC_KEY` | Public key not set |
| `-10` | `JADEVIEW_JAPK_ERROR_INVALID_PUBLIC_KEY` | Invalid public key format |
| `-11` | `JADEVIEW_JAPK_ERROR_POLICY_DENIED` | Denied by security policy |
| `-12` | `JADEVIEW_JAPK_ERROR_NOT_LOADED` | Not loaded |

---

## Events

The loading process is notified asynchronously via callbacks registered with `jade_on`:

### japk-load-success

Triggered when loading succeeds; the callback receives JSON data:

```json
{
  "app_signature": "com.example.app",
  "app_name": "MyApp",
  "asar_size": 1048576,
  "type": "signed"
}
```

| Field | Platform-signed package |
|---|---|
| `app_signature` | Application ID |
| `app_name` | Application name |
| `asar_size` | Size in bytes of the decrypted assets |
| `type` | `"signed"` |

### japk-load-failed

Triggered when loading fails; the callback receives a plain-text error message, such as `"Signature verification failed"`.

---

## Usage Examples

### C

```c
#include "JadeView.h"

/* Call after app-ready succeeds; data/size come from the host. */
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

# Use the DLL handle already initialized by the host and wait for app-ready.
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

Pass the returned bytes to your window binding. If you run the example directly in Python, the signing policy must match the actual Python process executable, not the .py script name.

---

## Full Call Sequence

```text
Caller                          JadeView DLL
  │                                 │
  ├─ JadeView_init ────────────────►│ Initialize
  │                                 │
  ├─ jade_on("japk-load-success")──►│ Register success callback
  ├─ jade_on("japk-load-failed") ──►│ Register failure callback
  │                                 │
  ├─ JadeView_load_from_bytes ─────►│ Magic detection → signature verification/decryption → ASAR
  │                                 │
  │  ◄── japk-load-success ────────┤ Asynchronous event
  │                                 │
  ├─ set_protocol_service_path("")─►│ Get protocol URL
  │  ◄── url_buffer ───────────────┤ JADE://<app-signature>.v
  │                                 │
  ├─ create_webview_window(url) ───►│ Create window
  │                                 │
  ├─ run_message_loop ─────────────►│ Enter the event loop
```
