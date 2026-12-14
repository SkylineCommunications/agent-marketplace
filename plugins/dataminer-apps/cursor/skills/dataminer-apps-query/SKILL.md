---
name: dataminer-apps-query
description: Execute GQI queries in an integrated DataMiner app using a known query object. Request and response formats come from the target system API docs; this skill covers how to combine the calls.
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# DataMiner App Query Skill

Use GQI for ad hoc data sources, custom queries, or reads that the target host's documented Web API doesn't cover. For straightforward reads of DOM definitions or instances, elements, alarms, views, or services, prefer the documented endpoints in `dataminer-apps-api` when they meet the need.

This skill covers executing a **known** GQI query in the app. A query object can come from two sources:
- **Discovered** via natural language using the **dataminer-apps-discovery** skill (NL2GQI)
- **Provided directly** by the user as a query object

For **real-time (push) updates** with `ObserveQuerySessionAsync`, see `references/realtime-updates.md`.

---

## Use the API docs for formats

The DataMiner system documents every call used here. Read the docs for the exact request fields, response fields and message shapes:

| What | Where |
|------|-------|
| `OpenQuerySessionAsync`, `ObserveQuerySessionAsync`, `CloseQuerySession` | `/API/docs/http.json` |
| `DMAGenericInterfaceQueryFetchOptions` (the `options` object) | `/API/docs/http.json` |
| `DMAGenericInterfaceResultPage`, `DMAGenericInterfaceCell` (`Value`, `DisplayValue`) | `/API/docs/http.json` |
| `GetEvents`, `NotifySubscription` (with `GetNextQuerySessionPage`), `DMAEvent` | `/API/docs/ws.json` |
| `queueID` and inner vs outer `ClientSubscriptionID` | descriptions of the calls above |

This skill only adds what the docs don't say.

---

## Rules the docs don't cover

1. **One WebSocket and one `GetEvents` queue for the whole app.** Generate one `queueID` per app session (a positive signed 32-bit integer) and reuse it for every query. Open the WebSocket through the network bridge, as described in the **dataminer-apps-api** skill.
2. **Send `GetEvents` before the HTTP call.** `GetEvents` creates the server-side queue. Call `OpenQuerySessionAsync` only after it has been sent, or the pages have nowhere to go.
3. **Use the documented host-managed HTTP client for query calls.** See **dataminer-apps-api** for the published data access guide.
4. **Use the target's documented query endpoints.**
5. **Page until `IsLast: true`.** Request each page with `NotifySubscription` → `GetNextQuerySessionPage`, using the query's inner `clientSubscriptionID`.
6. **Render `DisplayValue`, use `Value` in code.**

### What the `options` values mean

The docs list the fields but not what they do:

| Field | Use |
|-------|-----|
| `OptimizationType` | `0` = return the first page quickly. `1` = return all pages as fast as possible. |
| `TimeZoneID` | IANA time zone for date/time values. Use `Intl.DateTimeFormat().resolvedOptions().timeZone`. |
| `LanguageTag` | BCP 47 tag for display values. Use `navigator.language`. |
| `FetchLocal` | Always `true`: the data is fetched on the DMA itself. |
| `UseDynamicUnits` | `true` = units follow the value's magnitude (KB → MB → GB). |
| `EnableUpdates` | `false` for a one-shot fetch. `true` only with `ObserveQuerySessionAsync` (see `references/realtime-updates.md`). |
| `PageSize` | When greater than `0`, the first page is sent over the WebSocket automatically. Otherwise, request it with `GetNextQuerySessionPage`. |
| `QueryTag` | Always set a stable, non-empty identifier for the app and query, e.g. `"MyApp/Resources"`. Reuse it on refresh and reconnect. No credentials or personal data. |

---

## Execution sequence

| Step | Direction | Action |
|------|-----------|--------|
| 1 | — | The app's WebSocket is open through the network bridge, as described in **dataminer-apps-api** |
| 2 | client→server | `GetEvents` with the app's `queueID`, once per app |
| 3 | client→HTTP | `OpenQuerySessionAsync` → session ID (`d.ID`) and columns (`d.Columns`) |
| 4 | client→server | `NotifySubscription` → `GetNextQuerySessionPage` |
| 5 | server→client | `DMAEvent` with the inner `clientSubscriptionID` → add the rows; check `IsLast` |
| 6 | (repeat 4–5) | until `IsLast: true` |
| 7 | server | Closes a non-live session automatically after the last page |

---

## Production code example

This example assumes the app has set up its host-managed data client as documented in **dataminer-apps-api** and subscribed with `GetEvents` (steps 1–2). `internalPost(method, body)` is the app's HTTP helper that returns the decoded ASMX result. `socket.send(obj)` sends a Web Services frame, and `socket.onEvent(handler)` registers a `DMAEvent` handler and returns a function that removes it.

```javascript
// Hardcoded query object, discovered with the dataminer-apps-discovery skill
const QUERY = { /* discovered query object goes here */ };

function fetchQuery({ internalPost, socket, queueID, subscriptionID, query = QUERY, queryTag = 'MyApp/QueryName' }) {
  return new Promise((resolve, reject) => {
    let sessionId = null;
    let columns = [];
    const rows = [];

    const nextPage = () => socket.send({
      ClientSubscriptionID: 2,
      Method: 'NotifySubscription',
      Parameters: {
        clientSubscriptionID: subscriptionID,
        method: 'GetNextQuerySessionPage',
        data: { sessionID: sessionId, pageSize: 50 },
      },
    });

    const stop = socket.onEvent(msg => {
      if (msg.Data?.ClientSubscriptionID !== subscriptionID || !sessionId) return;
      const page = msg.Data.Message;
      if (!page?.Rows) return;
      rows.push(...page.Rows);
      if (!page.IsLast) return nextPage();
      stop();
      resolve(rows.map(row =>
        Object.fromEntries(columns.map((col, i) => [col.Name, row.Cells[i]?.DisplayValue]))
      ));
    });

    internalPost('OpenQuerySessionAsync', {
      queueID,
      clientSubscriptionID: subscriptionID,
      query,
      options: {
        OptimizationType: 1,
        TimeZoneID: Intl.DateTimeFormat().resolvedOptions().timeZone,
        LanguageTag: navigator.language,
        FetchLocal: true,
        UseDynamicUnits: true,
        EnableUpdates: false,
        QueryTag: queryTag,
      },
    }).then(info => {
      sessionId = info.ID;
      columns = info.Columns;
      nextPage();
    }).catch(err => {
      stop();
      reject(err);
    });
  });
}
```

---

## Running multiple queries in parallel

Run **independent** queries at the same time over the shared WebSocket and queue. Start every `OpenQuerySessionAsync` call without waiting for the previous one, give each query its own fixed inner `clientSubscriptionID`, and route each `DMAEvent` by `msg.Data.ClientSubscriptionID`. Give each query its own `QueryTag`.

Only run queries one after the other when one needs the other's result (e.g. B filters on IDs from A).

---

## Closing query sessions and cleanup

The function or component that opens a session is responsible for closing it. Call `CloseQuerySession` through the app's host-managed HTTP client for unfinished queries or live subscriptions as soon as they're no longer needed. Keep previously fetched rows displayed after closing.

| Situation | Required behavior |
|-----------|-------------------|
| `IsLast: true`, updates disabled | The Web API closes the session automatically. |
| `IsLast: true`, updates enabled | Keep the session open while the live updates are needed. |
| Lazy loading paused, more pages still needed | Keep the session open for the next page requests. |
| Refresh, filters change, or query replacement | Close the active unfinished or live session before opening its replacement. |
| Consumer unmounts, navigates away, or cancels | Close its unfinished or live session. |
| Error after opening, or bridge reconnect | Close any still-open session before retrying; report cleanup failures. |
| Opening completes after cancellation or replacement | Close the returned session immediately. |

Closing a session never closes the shared WebSocket or its `GetEvents` queue.

Verify: automatic close after the last page, refresh during paging, live unsubscribe, query errors, cancellation during opening, and repeated refreshes. Check that other queries keep working after one session closes.
