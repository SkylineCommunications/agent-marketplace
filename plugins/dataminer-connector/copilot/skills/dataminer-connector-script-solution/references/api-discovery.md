# API Discovery and Intake Questions

> **Parent**: `dataminer-connector-script-solution/SKILL.md`

Goal: turn "here is an endpoint" into an exact, written **API contract** and **solution identity** before any file is created.

> **Execution ownership**: `dataminer-connector` owns §1–§4 directly on its `SCRIPTED` route (probe, questions, §4 confirmation summary, and explicit user approval before any disk writes). Before scaffolding or editing files, verify the approved §4 summary against the live probe responses; if anything required is missing or contradicts the live API, stop immediately and return `CONTRACT MISMATCH` rather than guessing.

## 1. Probe first, ask second

Before asking, gather what you can yourself:

1. Read any documentation/OpenAPI/curl/sample the user gave.
2. **If the user already supplied a sample JSON response in the prompt, or the URL uses a reserved/documentation/non-routable host (`.invalid`, `.example`, `example.com`, `localhost`), do NOT perform a live network `GET` probe** — treat the user-provided sample as the documented contract and fixture basis (and do not trigger `CONTRACT MISMATCH` because a synthetic host is unreachable). Otherwise, if the endpoint is public, routable, and unauthenticated, perform **one** `GET` (webfetch or `Invoke-RestMethod`) and keep the raw body — it becomes the first fixture. Never call endpoints that mutate state (POST/PUT/DELETE) to "see what happens".
3. If authentication is required, do not guess; ask for the auth scheme and a **sanitized** sample response.

Record for every field you plan to map whether it is **documented** or **response-verified**. Fields that are neither are not mapped.

## 2. API contract checklist

| Item | Notes |
|---|---|
| Method + URL | Base URL vs. path vs. query; which parts vary per element |
| Authentication | none / API key (header or query) / bearer token / basic / OAuth client credentials |
| Required headers | `Accept`, custom headers, versions |
| Query parameters / body | Fixed vs. user-configurable |
| Response shape | Object vs. list; nesting; arrays to become tables |
| Field types | Numbers sent as strings? Booleans? Enumerations? |
| Units & timestamps | Unit per numeric field; epoch vs. ISO; timezone |
| Row identity | Which field(s) uniquely and stably identify an array item |
| Pagination | Needed? If yes, cap pages (300 s run limit, 1 MB payload) |
| Rate limits | Pick a schedule interval that respects them |
| Error behavior | Status codes, error body shape |

## 3. Questions to ask (only the ones you could not answer yourself)

When an endpoint and sample/documented response are already available, **do NOT stop at bare intake questions** — fold proposed defaults and any missing identity/configuration inputs (such as vendor, connector name, author, or schedule) directly into **§4 item 8 (`Open points`)** of a draft Confirmation Summary so the user can confirm them and approve in a single turn. Use standalone intake questions only when the response shape or required authentication itself is unknown, and even then explicitly state that `DataMiner Connector` will implement the **Connector Script** solution via `dataminer-connector-script-solution` and run gates `G1–G10` only after your explicit **approval**.

Typical inputs / proposed defaults:

**Identity**
- Connector name (protocol `<Name>`, solution folder) — suggest `<Vendor>_<Product>_ScriptedConnector` or the name the user used.
- Vendor name, element type (e.g. `Scripted Connector`), author initials.
- Optional: IntegrationID / VendorOID / DeviceOID — default `DMS-DRV-XXXX`, `1.3.6.1.4.1.8813.2.XX`, `XX`; never block on them.
- Output directory (default: `C:\GIT\GitHub\<ConnectorName>` or current workspace).

**Data selection**
- Which fields become parameters (offer: all scalar fields / a curated list you propose).
- Which arrays become tables, and the row `id` rule (propose one, e.g. `exchange|base/quote`).
- Units per numeric field; which numeric values should be trended.

**Configuration**
- Which inputs are per-element settings (location, host, coin id, …) vs. hard-coded constants.
- Credential type: `TokenCredential` vs. `UsernamePasswordCredential` vs. none.
- Schedule: suggest an ISO-8601 period respecting rate limits (`PT1M`, `PT5M`, `PT1H`).

**Implementation**
- HTTP library: **standard library `urllib` (Recommended, no dependencies)** vs. `requests` (template default, needs wheels on Edge Node).

Do not ask about `tools/preview.py`; it is always included (see `testing.md`).

## 4. Confirmation summary (must be approved before scaffolding)

Present, in this order:

1. API contract (method, URL(s), auth, headers, query/body, timeouts).
2. Solution identity: connector name, version `1.0.0.1`, vendor, element type, author, output path, script project `ConnectorScript_1`, script `id`/`displayName`, schedule.
3. Settings → Arguments → argparse table.
4. Mapping table: `JSON path → transform → Param Name (PID) → type/unit/page → N/A sentinel` (`-1`, `-2147483648` for signed values, or `"N/A"` for text).
5. Tables: table PID, column PIDs, row `id` rule, duplicate policy, empty-array policy.
6. Dependencies (`requirements.txt` content, or "none").
7. Execution owner, files to be created/changed, and validation gates: state `DataMiner Connector` as sole writer using `dataminer-connector-script-solution` and gates `G1–G10` (plus `P1–P3` only when packaging was requested).
8. Open points (anything UNVERIFIED or omitted by the user, e.g. vendor, connector name, author, schedule, or per-element URL setting, with proposed defaults).

Ask explicitly: **"Please confirm any open points above — do you approve creating this solution?"** Do not scaffold before an unambiguous yes. Any later change to the contract = re-show the affected part and re-confirm.
