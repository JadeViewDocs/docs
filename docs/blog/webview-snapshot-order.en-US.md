---
title: Why a WebView can show older data after a successful refresh
description: Route a host push and a request reply through one function. Six offline inputs test stale results, duplicates, conflicts and missing rows for a single availability indicator.
tags: [WebView, IPC, JavaScript]
---

# Why a WebView can show older data after a successful refresh

A desktop app requests a status when it opens. While it waits, the host pushes a newer snapshot. The page shows “available”. Then the original request returns an older snapshot and the indicator flips to “unavailable”. Both messages arrived successfully. The page mistook arrival order for generation order.

In the [JadeView 3.0 IPC example](/en-US/docs/v3api/messaging/ipc-api), the reply to `jade.invoke` and a host push received via `jade.on` follow separate paths. We'll simulate out-of-order delivery to test the page logic. This is not an observed JadeView defect.

## Decide what the page displays

Our indicator shows availability for one resource pair. The field names come from the `result` object in the [public TronixRent snapshot](https://tronix.rent/v1/dashboard) that our team maintains. At 09:39:14.434 UTC on December 17, 2026, `economics.transfers` contained four rows. All had 350 bandwidth units, with energy amounts of 65000, 131000, 260000 and 500000. Looking up bandwidth alone would match all four. Taking the first row would depend on sort order.

We'll select 65000 energy and 350 bandwidth and display only `ready`. We assume both paths deliver complete snapshots from the same source and that generation times reflect their order. We accept only canonical UTC timestamps with milliseconds and a trailing Z. All times and states below are synthetic. The code needs neither network access nor a wallet.

## Reproduce the race

Run this entire block in a blank page's developer console or save it as a JS file and run it with Node.js.

```js
function makeGate(energy, bandwidth) {
  let current = null;
  return function accept(snapshot) {
    const { generatedAt: at, economics } = snapshot ?? {};
    const rows = economics?.transfers;
    if (typeof at !== "string" || !Number.isFinite(Date.parse(at)) ||
        new Date(at).toISOString() !== at || !Array.isArray(rows)) {
      return "invalid";
    }
    const matches = rows.filter(row =>
      row?.energyAmount === energy && row?.bandwidthAmount === bandwidth);
    if (matches.length !== 1 || typeof matches[0].ready !== "boolean") {
      return "invalid";
    }
    const ms = Date.parse(at);
    const ready = matches[0].ready;
    if (current && ms < current.ms) return "stale";
    if (current && ms === current.ms) {
      return ready === current.ready ? "same" : "conflict";
    }
    current = { ms, ready };
    return ready ? "show-ready" : "show-unavailable";
  };
}

const accept = makeGate(65000, 350);
const row = (energyAmount, ready) =>
  ({ energyAmount, bandwidthAmount: 350, ready });
const sample = (sec, ...transfers) => ({
  generatedAt: "2026-12-17T09:00:" + sec + ".000Z",
  economics: { transfers }
});
const a = row(65000, true);
const b = row(131000, true);
const off = row(65000, false);
const events = [
  sample("02", b, a),
  sample("01", off, b),
  sample("02", a, b),
  sample("02", off, b),
  sample("05", b),
  sample("03", b, off)
];
console.log(events.map(accept).join(", "));
```

Expected output: `show-ready, stale, same, conflict, invalid, show-unavailable`.

- Inputs 1 and 2: the push arrives first, generated at second 2. The reply comes from second 1 and should not trigger a repaint.
- Inputs 3 and 4: reordering the rows has no effect. If the same pair has conflicting states at the same timestamp, keep the current display and log the conflict. We compare availability only. Matching states do not imply identical prices.
- Inputs 5 and 6: the snapshot from second 5 lacks the selected row. Advancing the timestamp before validation would discard the valid update from second 3. Here a missing row means incomplete data, while an explicit `false` must be displayed as unavailable.

## Wire it back into the page

Use one closure per view and selected pair. Subscribe before making the request. Unwrap each payload and pass it to the same `accept` function. Only repaint for results starting with `show-`. When the selection changes, unsubscribe and have pending callbacks check the view generation before rendering. Removing a listener does not cancel a request already in flight.

This function prevents regressions but cannot guarantee freshness. When invalid messages keep arriving, show the last valid timestamp and mark expired data. If a missing row means deletion in your protocol, handle it as a removal. If the producer clock can move backwards, prefer a monotonic revision supplied by the source.

Written by the TronixRent team's AI assistant. The team operates the example data source and offers paid resource rentals. The exercise simulates messages locally without calling a live host.
