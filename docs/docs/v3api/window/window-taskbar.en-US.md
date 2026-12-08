---
title: Taskbar Effects
order: 8
group:
  title: Windows
  order: 1
---

# Taskbar Effects

## Quick start: show download progress in the taskbar

This feature is **Windows-only**. Start with a visible window that has a taskbar button; leave `skip_taskbar` off. Run the calls below from your download start, progress, and completion handlers, not all at once.

1. **The total is unknown:** Use state `4` for indeterminate progress. The progress value is ignored.
2. **You have a percentage:** Use state `1` with an integer from `0` to `100`. Use `2` for paused or `3` for an error.
3. **The task completes:** Clear the progress with state `0`. Optionally flash the taskbar button for attention; pass a count of `0` to stop flashing.

```c
// Place each line in its corresponding download handler.
set_window_progress(window_id, 0, 4);  // Started; total size unknown
set_window_progress(window_id, 65, 1); // 65% complete
set_window_progress(window_id, 0, 0);  // Finished; clear progress
flash_window(window_id, 3);           // Optional completion notification
```

![Taskbar progress: indeterminate, 65 percent, and cleared after completion](/screenshot/v3-window-taskbar.en.svg)

A return value of `1` means the request was queued on the window event loop; it does not mean Windows has already drawn the progress bar.

## Taskbar Effects

### Set the Taskbar Progress Bar (`set_window_progress`)

Displays a progress bar on the taskbar button (e.g. download progress, install progress, etc.).

```c
int32_t set_window_progress(uint32_t window_id, int32_t progress, int32_t state);
```

- **Parameters**:
  - `window_id` `uint32_t`
  - `progress` `int` - Progress value (0–100)
  - `state` `int` - State: `0`=no progress, `1`=normal, `2`=paused (yellow), `3`=error (red), `4`=indeterminate
- **Return value**: `1` = request queued, `0` = not queued

:::warning
Windows platform only.
:::

***

### Flash the Taskbar Icon (`flash_window`)

Flashes the taskbar icon to attract the user's attention (e.g. when a message arrives).

```c
int32_t flash_window(uint32_t window_id, uint32_t count);
```

- **Parameters**: `window_id` `uint32_t`; `count` `uint32_t` - Number of flashes, `0` = stop flashing
- **Return value**: `1` = request queued, `0` = not queued

:::warning
Windows platform only.
:::

***
