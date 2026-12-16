---
title: 'When a WebView button does nothing: check the page and the host separately'
description: 'Use a runnable HTML example to check click events, a missing host, and a failed reply before testing real IPC in JadeView.'
tags: [WebView, IPC, Debugging]
---

# When a WebView button does nothing: check the page and the host separately

One button can handle a click in the page and then ask the host for its status. If the interface seems stuck, reinstalling the runtime or changing the timeout gives you little information about where it stopped. Start in Chrome to check that the page handles clicks and displays each state. Then use JadeView to check the IPC channel and the host's reply. Use the same status messages in both checks so you can compare the results.

## Run three checks in Chrome

Save the example as `probe.html`. In the directory containing the file, run `python3 -m http.server 8765 --bind 127.0.0.1` and open `http://127.0.0.1:8765/probe.html`. The page is a standalone exercise. JavaScript simulates the two replies. The page neither reads local files nor calls a real host.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WebView button diagnostic example</title>
<h1>Button diagnostics</h1>
<button id="increment" type="button">Increase count</button>
<output id="count" aria-live="polite">0</output>
<button id="status" type="button">Read host status</button>
<p id="result" role="status">Waiting for input</p>
<script>
  const count = document.querySelector('#count');
  const statusButton = document.querySelector('#status');
  const result = document.querySelector('#result');
  document.querySelector('#increment').onclick = () => {
    count.textContent = String(Number(count.textContent) + 1);
  };

  // Provide simulated data for this standalone exercise.
  const demo = new URL(location.href).searchParams.get('fixture');
  const readStatus = demo === 'ok'
    ? async () => ({ state: 'ready' })
    : demo === 'error'
      ? async () => { throw new Error('Simulated reply failed'); }
      : null;

  statusButton.onclick = async () => {
    if (!readStatus) {
      result.textContent = 'This page is not connected to a host';
      return;
    }
    statusButton.disabled = true;
    result.textContent = 'Reading host status';
    try {
      const reply = await readStatus();
      result.textContent = reply.state === 'ready' ? 'Host is ready' : 'Unknown status';
    } catch {
      result.textContent = 'Could not read the status. Try again.';
    } finally {
      statusButton.disabled = false;
    }
  };
</script>
</html>
```

| End of the URL | Click **Increase count** | Click **Read host status** |
| --- | --- | --- |
| `/probe.html` | The count goes from 0 to 1 | This page is not connected to a host |
| `/probe.html?fixture=ok` | The count goes from 0 to 1 | Host is ready |
| `/probe.html?fixture=error` | The count goes from 0 to 1 | Could not read the status. Try again. The button is enabled again. |

Click the counter first. If it stays at zero, check that the script loaded, the event handler was registered, and the selector matches the button. Once the counter works, click **Read host status**. Confirm that the page shows a message when the reply fails and that the button becomes usable again. All three cases were checked in Chrome.

If you have deployed the exercise to a public test environment you control, ask a colleague to open the three URLs in a fresh browser profile or a private window. Have them record the count and the status message for each one. If the exercise runs on `127.0.0.1`, they need to start the local server on their own computer.

## Check real replies in JadeView

The exercise shows how the page handles waiting, success, and failure. When you integrate it into your application, supply a function that calls `jade.invoke` to read the actual status. Use the [JadeView 3.0 IPC documentation](/en-US/docs/v3api/messaging/ipc-api) for the following checks.

1. Compare the exact channel name used by the page with the name registered on the host using `register_ipc_handler`. Record the WebView ID received by the handler so you can confirm the request came from the current page.
2. Verify one successful reply and one failed reply in the same WebView. Compare the handler's result with the message on the page. Check that the page stops waiting and that the button can be used again.

Put both sets of results in the same issue report. For the browser check, record the exact URL and the displayed status. For the JadeView check, also include the version, channel name, and actual reply. Your colleague can then tell whether to investigate the page code or the host handler.
