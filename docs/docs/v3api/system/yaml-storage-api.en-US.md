---
title: YAML Storage API
order: 2
group:
  title: System & Tools
  order: 5
---

# YAML Storage API

JadeView provides C FFI interfaces for reading and writing YAML-formatted persistent data (theme, last opened path, toggles, etc.) under `data_directory`. All file operations pass a safe path check (preventing path traversal) and support file locks and atomic writes.

This set of interfaces does **not** need to go through the web page, making it suitable for the main process to persist a small amount of key-value structures itself. For other tool capabilities, see [Tools API](/en-US/docs/v3api/system/tools-api).

## Quick start: save and reload a theme preference

Initialize `data_directory` with `JadeView_init`. This example only updates `ui.theme` in `preferences.yaml`; other keys are not overwritten.

1. Save the theme name with `yaml_set_str` to make it a string regardless of its contents.
2. Call `yaml_get` once for the required size, then again with a big enough buffer.
3. The result is the JSON string `"dark"`, including quotes. The host owns the buffer and frees it when finished.

```c
#include "JadeView.h"
#include <stdio.h>
#include <stdlib.h>

int save_theme_and_print(void) {
    if (yaml_set_str("preferences", "ui.theme", "dark") != 1) return 0;
    int32_t n = yaml_get("preferences", "ui.theme", NULL, 0);
    if (n < 2) return 0;

    char *json = malloc((size_t)n);
    if (!json) return 0;
    int32_t rc = yaml_get("preferences", "ui.theme", json, (size_t)n);
    if (rc == 1) puts(json);
    free(json);
    return rc == 1;
}
```

![Write YAML from the host, then read JSON back：Write a string, Update a single file key, Read it back as JSON](/screenshot/v3-system-yaml.en.svg)

## Prerequisites

Before calling any YAML API, you must first initialize via [`JadeView_init`](/en-US/docs/v3api) and set `data_directory`. The YAML files will be stored under that directory.

---

## Interface Overview

| Interface | Description |
|------|------|
| `yaml_set` | Set a path value (with automatic type parsing) |
| `yaml_get` | Get a path value (JSON format, two-phase query) |
| `yaml_set_str` | Force string storage |
| `yaml_get_str` | Get a path value (allocated with `CoTaskMemAlloc`, caller must free) |
| `yaml_get_all` | Read the entire file |
| `yaml_has` | Check whether a path exists |
| `yaml_delete` | Delete a specified path |
| `yaml_clear` | Clear the file to `{}` |
| `yaml_delete_file` | Delete the file |
| `yaml_keys` | List all keys under a path |
| `yaml_len` | Return array length / object key count |

---

## Path Syntax

Paths use the dot `.` to separate levels, and square brackets `[N]` to access array indices:

```text
user.name          → mapping key
items[0]           → the 0th element of an array
users[0].name      → mapping nested in an array
matrix[0][1]       → multi-dimensional array
```

- When a path does not exist, `yaml_set` automatically creates intermediate nodes (mapping or array).
- When an array index is out of bounds, it is automatically padded with `null` up to the target position.

---

## Return Value Semantics

:::warning
Negative error code semantics: read interfaces such as `yaml_get` add two-phase query return values.
:::

| Return value | Meaning |
|--------|
| `1` | Success |
| `≥ 2` | getter two-phase query: the number of bytes needed (including NUL) |
| `0` | Path does not exist / file does not exist / no-op |
| `-1` | IO error |
| `-2` | Type mismatch (e.g. an intermediate node is not a mapping/array) |
| `-4` | Format parsing failed |

---

## Interface Details

### Set a Value (`yaml_set`)

```c
int32_t yaml_set(const char* file_name, const char* key_path, const char* value);
```

Sets the value at the specified path. `value` is parsed with the following priority (`yaml_set` automatically parses numbers and booleans):

1. **JSON parsing** — `"123"` → the number 123, `"true"` → the boolean true, `"[1,2]"` → an array
2. **YAML fragment parsing** — complex YAML structures
3. **Plain text storage** — stored as a string when all of the above fail

```c
// number
yaml_set("config", "server.port", "8080");    // stored as the number 8080

// boolean
yaml_set("config", "debug.enabled", "true");  // stored as the boolean true

// string
yaml_set("config", "app.title", "My App");    // stored as the string "My App"

// array index
yaml_set("config", "tags[0]", "rust");        // tags: [rust]
yaml_set("config", "tags[1]", "webview");     // tags: [rust, webview]

// nested
yaml_set("config", "db.primary.host", "localhost");
```

:::info
When an intermediate node already exists and is not a mapping or is non-empty, it returns `-2` and **does not overwrite** existing data.
:::

---

### Get a Value (`yaml_get`)

```c
int32_t yaml_get(const char* file_name, const char* key_path, char* buffer, size_t buffer_size);
```

Gets the value at the specified path and writes it as a JSON string into `buffer`.

**Two-phase query**: when `buffer` is null or `buffer_size` is insufficient, it returns the number of bytes needed (including NUL) without writing data. The caller can use this to allocate enough space and then call again.

```c
// Phase one: query the number of bytes needed
int needed = yaml_get("config", "server.port", NULL, 0);
// needed >= 2

// Phase two: allocate buffer and read
char* buf = malloc(needed);
int rc = yaml_get("config", "server.port", buf, needed);
// rc == 1, buf == "8080"
free(buf);
```

---

### Force String Storage (`yaml_set_str`)

```c
int32_t yaml_set_str(const char* file_name, const char* key_path, const char* value);
```

Similar to `yaml_set`, but **forces value to be stored as a string** without attempting JSON/YAML parsing.

```c
yaml_set_str("config", "user.id", "12345");
// stored as the string "12345" rather than the number 12345
```

---

### Get a Value (Pointer Version, `yaml_get_str`)

```c
char* yaml_get_str(const char* file_name, const char* key_path);
```

Gets the value at the specified path and returns a pointer to a JSON string. Internally it allocates memory using `CoTaskMemAlloc`, and **the caller must free it with `CoTaskMemFree`**.

```c
char* ptr = yaml_get_str("config", "app.title");
if (ptr) {
    printf("title: %s\n", ptr);
    CoTaskMemFree(ptr);  // must be freed
}
```

Returns `NULL` when the path does not exist.

---

### Read the Entire File (`yaml_get_all`)

```c
int32_t yaml_get_all(const char* file_name, char* buffer, size_t buffer_size);
```

Reads the entire YAML file and writes it as a JSON string into `buffer`. Supports two-phase query (returns the number of bytes needed when the buffer is insufficient).

:::info
**When the file does not exist, it returns `{}` with rc = `1` (there is no `0` return path)**, so the "`0` = file does not exist" entry in the "Return Value Semantics" table does not apply to this function.
:::

---

### Check Whether a Path Exists (`yaml_has`)

```c
int32_t yaml_has(const char* file_name, const char* key_path);
```

Checks whether a path exists. Returns `1` if it exists, `0` if it does not; it may also return `-1` (IO/parameter error) or `-4` (format parsing failed).

---

### Delete a Path (`yaml_delete`)

```c
int32_t yaml_delete(const char* file_name, const char* key_path);
```

Deletes the key or array element at the specified path.

> Note: in the current implementation, after deleting an array element, the subsequent elements **shift forward** (`Vec::remove` semantics); later versions may change this to leaving a gap, so do not rely on this behavior.

---

### Clear the File (`yaml_clear`)

```c
int32_t yaml_clear(const char* file_name);
```

Clears the file content to `{}`.

---

### Delete the File (`yaml_delete_file`)

```c
int32_t yaml_delete_file(const char* file_name);
```

Deletes the data file, and also cleans up the associated lock file and temporary file.

---

### List Keys (`yaml_keys`)

```c
int32_t yaml_keys(const char* file_name, const char* key_path, char* buffer, size_t buffer_size);
```

Lists all keys under the specified path and writes them as a JSON array into `buffer`.

- Mapping type: returns an array of key strings, e.g. `["name", "age", "active"]`
- Array type: returns an array of indices, e.g. `[0, 1, 2]`
- When `key_path` is an empty string, the root node is queried

Supports two-phase query.

---

### Return Length (`yaml_len`)

```c
int32_t yaml_len(const char* file_name, const char* key_path);
```

Returns the number of keys in a mapping or the length of an array. When `key_path` is an empty string, the root node is queried.

- Returns `≥ 0`: the length
- Returns `-1`: IO/parameter error
- Returns `-2`: the target is not a mapping/array
- Returns `-4`: format parsing failed

> Note: **when the path does not exist it returns `0`**, so `0` is ambiguous (an empty mapping/array, or a non-existent path); use `yaml_has` to distinguish.

---

## File Safety

:::warning
Write safety: atomic writes, file locks, and no disk write on serialization failure.
:::

- **Path traversal protection**: `file_name` is not allowed to contain `\`, `/`, `..`, or `:`.
- **Atomic writes**: write to a temporary file first, then rename, with retries on Windows, to avoid corrupting the file if the write is interrupted.
- **File locks**: use `CreateFileW` + `LockFileEx`, with an exclusive lock for write operations and a shared lock for read operations.
- **Serialization safety**: when serialization fails, it returns `-1` and **does not write to disk**, avoiding clearing an existing file.

> The internal implementation uses `serde_yml`.

---

## Python Calling Example

```python
import ctypes
import json
from ctypes import c_char_p, c_int, c_void_p, c_size_t

dll = ctypes.WinDLL("JadeView.dll")

# bindings
dll.yaml_set.argtypes = [c_char_p, c_char_p, c_char_p]
dll.yaml_set.restype = c_int
dll.yaml_get.argtypes = [c_char_p, c_char_p, c_char_p, c_size_t]
dll.yaml_get.restype = c_int
dll.yaml_get_str.argtypes = [c_char_p, c_char_p]
dll.yaml_get_str.restype = c_void_p  # must use c_void_p, not c_char_p
dll.yaml_has.argtypes = [c_char_p, c_char_p]
dll.yaml_has.restype = c_int

# write
dll.yaml_set(b"config", b"app.name", b"MyApp")
dll.yaml_set(b"config", b"app.version", b"1.0")

# read
buf = ctypes.create_string_buffer(1024)
rc = dll.yaml_get(b"config", b"app.name", buf, ctypes.sizeof(buf))
if rc == 1:
    name = json.loads(buf.value.decode("utf-8"))
    print(f"app.name = {name}")

# yaml_get_str (note the free)
ptr = dll.yaml_get_str(b"config", b"app.name")
if ptr:
    val = json.loads(ctypes.string_at(ptr).decode("utf-8"))
    ctypes.windll.ole32.CoTaskMemFree(ctypes.c_void_p(ptr))
    print(f"app.name = {val}")

# check existence
if dll.yaml_has(b"config", b"app.name") == 1:
    print("app.name exists")
```
