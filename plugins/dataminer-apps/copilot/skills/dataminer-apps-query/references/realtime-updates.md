# DataMiner App Real-Time Query Updates

Subscribe to a **live** GQI query so DataMiner pushes row changes over the app's WebSocket as the data changes. No repeated fetches needed.

Use this when the UI must stay in sync with the system: control surfaces, dashboards, status views, or anything driven by an ad hoc or custom GQI data source that emits updates.

For the exact message shapes of the update types, see `/API/docs/http.json` (`ObserveQuerySessionAsync` and the `DMAGenericInterface…Update` schemas). This reference covers what the docs don't say.

---

## The rule that makes or breaks real-time

Real-time updates need **all three** of these. Get one wrong and no update ever arrives, often without an error:

1. **Use `ObserveQuerySessionAsync`**, not `OpenQuerySessionAsync`. `OpenQuerySessionAsync` never sends updates, even with `EnableUpdates: true`.
2. **Set `options.EnableUpdates` to `true`.**
3. **Use the app's host-managed HTTP client.** Follow the published data access guide linked from `dataminer-apps-api`.

---

## Subscription IDs

| ID | Where | Value |
|----|-------|-------|
| Outer `ClientSubscriptionID` | Top level of each WebSocket message (`GetEvents`, `NotifySubscription`) | The app's command ID, constant for the session (e.g. `2`) |
| Inner `clientSubscriptionID` | `ObserveQuerySessionAsync` body and `NotifySubscription.Parameters` | A fixed ID per live query (e.g. `7`) |

- Pick a fixed inner ID per live query and **never increment it**. Use the same value in the `ObserveQuerySessionAsync` body and in every page request.
- It must not collide with other IDs on the socket. Use a free number of `4` or higher.
- DataMiner tags every update with it as `Data.ClientSubscriptionID`. Filter on it, not on the outer ID.

---

## Execution sequence

| Step | Direction | Action |
|------|-----------|--------|
| 1 | — | The app's WebSocket is open through the network bridge and subscribed with `GetEvents` (see the main skill) |
| 2 | client→HTTP | `ObserveQuerySessionAsync` through the bridge, with `queueID`, the inner ID and `EnableUpdates: true` → `d.ID` and `d.Columns` |
| 3 | client→server | `NotifySubscription` → `GetNextQuerySessionPage` until `IsLast: true` (initial rows) |
| 4 | server→client | Keep the socket open: DataMiner pushes an update for every change |

---

## Handling the updates

All updates arrive as `DMAEvent` messages with `Data.ClientSubscriptionID` set to the inner ID. Branch on the end of `Data.Message.__type`:

| Type ends with | What to do |
|----------------|-----------|
| `ResultPage` | Initial rows: add them, request the next page until `IsLast` |
| `AddedRowsUpdate` | Add the rows |
| `UpdatedRowsUpdate` | Update cells in place: each cell has a `ColumnIndex`; map it to a column via `d.Columns` |
| `DeletedRowsUpdate` | Remove the rows in `RemovedKeys` |
| `BulkUpdate` | Several updates batched together: handle each entry in `Events` in order |
| `SessionFetchUpdate` | Something changed, but the query can't say what. Close the session and open it again to fetch the current data |

**Keep rows by key:**

- Keep an ordered key list and a `Map` keyed by row key, so updates apply in place and the order stays stable.
- Use `row.Key` as the key, or the ID column's value when there is none.
- Send the full, updated row set to the UI after each change.

```javascript
function createLiveRows(getColumns) {
  const order = [];
  const byKey = new Map();
  const cellsToObj = cells => Object.fromEntries(
    getColumns().map((c, i) => [c.Name, cells?.[i]?.DisplayValue ?? cells?.[i]?.Value ?? ''])
  );

  const upsert = row => {
    if (!byKey.has(row.Key)) order.push(row.Key);
    byKey.set(row.Key, cellsToObj(row.Cells));
  };
  const update = row => {
    if (!byKey.has(row.Key)) { order.push(row.Key); byKey.set(row.Key, {}); }
    const obj = byKey.get(row.Key);
    for (const uc of row.Cells || []) {
      const col = getColumns()[uc.ColumnIndex];
      if (col) obj[col.Name] = uc.Cell?.DisplayValue ?? uc.Cell?.Value ?? '';
    }
  };
  const remove = key => {
    if (!byKey.delete(key)) return;
    order.splice(order.indexOf(key), 1);
  };

  function apply(message) {
    const type = message.__type || '';
    if (type.endsWith('BulkUpdate')) {
      for (const ev of message.Events || []) apply(ev);
    } else if (type.endsWith('UpdatedRowsUpdate')) {
      (message.Rows || []).forEach(update);
    } else if (type.endsWith('AddedRowsUpdate') || type.endsWith('ResultPage')) {
      (message.Rows || []).forEach(upsert);
    } else if (type.endsWith('DeletedRowsUpdate')) {
      (message.RemovedKeys || []).forEach(remove);
    }
  }

  return { apply, rows: () => order.map(k => byKey.get(k)) };
}
```

`SessionFetchUpdate` isn't handled by `apply`: when it arrives, close the session and open it again.

---

## Reliability

- **Use the app's shared WebSocket and `GetEvents` queue.** Closing a live session must not close the socket or the queue.
- **Reopen sessions after reconnecting.** If the WebSocket closes or the bridge reconnects, open the socket again through the bridge (see **dataminer-apps-api**), reopen each live session and rebuild its rows from scratch.
- **Don't refetch on a timer.** Mixing timer-based fetches with a live session wastes sessions and can hide a misconfigured live setup.
- **No manual refetch after an action.** After an Automation script changes data, the live session pushes the change. An optimistic "pending" state can bridge the short gap.

---

## Troubleshooting: "no updates arrive"

1. **Using `OpenQuerySessionAsync`.** It never pushes. Use `ObserveQuerySessionAsync`.
2. **Query session fails to open.** Check that the app's host-managed HTTP request matches the published data access guide and the target's endpoint docs.
3. **`EnableUpdates: false`.** Set it to `true`.
4. **Incrementing the inner `clientSubscriptionID`.** Keep it constant and reuse it for the page requests.
5. **Filtering on the wrong ID.** Updates carry the inner ID in `Data.ClientSubscriptionID`, not the outer command ID.
6. **Socket closed after the initial load.** Keep it open.
7. **Calling `ObserveInformationMessages`.** Not needed for GQI, and it interferes with event delivery.
8. **The data source sends no updates.** Support depends on the data sources and operators in the query: some send row changes, some only send `SessionFetchUpdate` (about every 30 seconds), some send nothing. Ask the user what to expect: use a live session when updates arrive, and fall back to refetching periodically when they don't. See [Query update support](https://aka.dataminer.services/query-updates).
