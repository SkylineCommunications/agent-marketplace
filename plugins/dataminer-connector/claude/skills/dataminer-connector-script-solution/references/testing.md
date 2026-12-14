# Testing the Connector Script

> **Parent**: `dataminer-connector-script-solution/SKILL.md`. Based on the official "Testing connector scripts" guide and the reference solution. Templates: `templates/payload_rules.py.template`, `templates/test_*.py.template`, `templates/preview.py.template`.

All tests use the built-in `unittest`, mock **every** network call, and run without an API or Edge Node.

## Fixtures (`tests/fixtures/`)

| File | Content |
|---|---|
| `<endpoint>_response.json` (one per endpoint) | Real captured API response (from the discovery probe). Sanitize: no tokens, personal data, or customer identifiers. Trim very large lists to a representative size, but keep edge cases (duplicates, missing optionals). |
| `expected_payload.json` | Hand-checked payload `transform()` must produce for the scalar fixture. Catches accidental key renames. |

Never fabricate a "real" response. If the API cannot be called (auth), build the fixture from the documented example and mark it as such in the README.

## Test files

| File | Must cover |
|---|---|
| `tests/payload_rules.py` | Copy from template. Validates Edge Node + Data API rules: non-empty object, ≤ 1 MB, no NaN/Inf, no booleans, no top-level null, no nested objects (unless intended), tables: rows are objects, first key `id`, identical columns, non-empty unique ids, no empty arrays. |
| `tests/test_payload.py` | `transform` == `expected_payload.json`; payload passes `find_payload_problems`; **every payload key and table column exists as a `<Param><Name>` in `../../protocol.xml`**; **every numeric (`double`) Param has an `<Exception>` whose value equals `sentinel_for(name)`**; invalid values (missing, empty, `null`, non-numeric, `nan`) → sentinel/`"N/A"` + warning, payload still valid; a real `-1` stays `-1` on signed Params; structural errors (wrong shape, missing row id) still raise; duplicate row skipped; empty table; `PayloadRulesTests` for the validator itself. |
| `tests/test_push.py` | URL, POST, `runSecret` header, JSON body, `timeout=30`; HTTPError → raises; non-2xx → raises; unreachable → raises; missing `EDGE_RUN_SECRET` → `ValueError`. |
| `tests/test_main.py` | Manifest identity (valid GUID, name, `run/main.py`); `parse_input` with valid args (`["--coin-id=90"]`), missing required arg → `SystemExit`, unknown arg → `SystemExit`; collect uses headers + timeout + right URL built from args; API unreachable/invalid JSON → raises; full run via `patch("sys.argv", ["main.py", "--x=y"])` + env → payload sent is valid; logs contain values but **not** the secret; failure logs "Run failed" and re-raises. |

Also add, when a protocol Setting exists, a test that every `parser` option has a matching `<Argument name>` in protocol.xml (regex on `<Argument name="…">`).

## Protocol ↔ payload key test (critical)

```python
import xml.etree.ElementTree as ET

PROTOCOL_XML = Path(__file__).resolve().parents[2] / "protocol.xml"
NS = {"p": "http://www.skyline.be/protocol"}

def protocol_param_names():
    root = ET.parse(PROTOCOL_XML).getroot()
    return {name.text for name in root.findall("p:Params/p:Param/p:Name", NS)}
```

Parse the XML — do **not** regex `<Param …>\s*<Name>`: the `SuppressValidator 2.53.2` comments placed before column `<Name>` elements break such a regex (this exact bug exists in the reference solution's `test_payload_keys_match_protocol_params`).

## Running

From `ConnectorScript_1`:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -t . -p "test*.py" -v
```

Always run the gate with the `.venv` created during scaffolding (`solution-scaffolding.md` §6), with requirements installed. If 64-bit Python 3.14 is unavailable so no `.venv` could be created, report the gate as **NOT RUN** — never as passed.

## Preview tool (`tools/preview.py`, always included — never ask the user)

Developer aid, not a test: `--fixture` (offline), default (live API call, push captured), `--send` (real push, needs `EDGE_RUN_SECRET`). Prints raw response, payload (tables shortened), payload problems, and the would-be request. Excluded from packaging like tests.
