# Python Connector Script (`run/main.py`)

> **Parent**: `dataminer-connector-script-solution/SKILL.md`. Starting point: `templates/main.py.template`.

## 1. Structure (keep the template's three steps)

```python
def main():
    input_data = parse_input()        # argparse, one option per <Argument>
    data = get_data(input_data)       # collect() + transform()  -> JSON-serializable dict
    push_data_to_edge_node(data)      # POST localhost:5016/api/data with runSecret
```

Split `get_data()` into testable pieces (as the testing guide and the reference solution do):

| Function | Responsibility | Pure? |
|---|---|---|
| `parse_input(arguments=None)` | `argparse`; `arguments` param lets tests pass a list | yes |
| `get_json(url, …)` | One HTTP GET with headers + timeout + status check | no (I/O) |
| `collect…(input_data)` | Calls `get_json` per endpoint, returns raw JSON | no |
| `transform…(raw)` | Validates shape, maps raw → payload keys, converts types | **yes** |
| `get_data(input_data)` | Orchestrates collect + transform, decides table omission | no |
| `push_data_to_edge_node(data)` | Edge Node POST | no |
| `main()` | Logging setup, timing, log-and-reraise | no |

## 2. Mandatory behavior

- **Arguments**: `parser.add_argument("--coin-id", required=True)`; arrive as `--coin-id=value`. Never `input()`, stdin, or manual `sys.argv` parsing. Unknown args fail (`argparse` default) — keep that.
- **HTTP to the API**: explicit `timeout=` (≤ 30 s), `User-Agent: DataMiner-<Connector>/<version>`, `Accept: application/json`, check status, decode JSON, catch nothing you cannot handle.
- **Validation in `transform`**: structural checks are strict — container type/shape, required response objects, the table row `id` — and raise `ValueError` with the field name. Individual values are **not** strict: see §2a.
- **Type conversion**: numbers-as-strings → `float` via `safe_number`; booleans → text (`"Up"/"Down"`, `"Yes"/"No"`) matching any discreet values; epoch → ISO-8601 UTC text via `safe_utc_text`; missing/invalid text → `"N/A"` via `safe_text` (top-level `null` is skipped by the Data API).
- **Tables**: list of flat dicts; first key `id`; same key order on every row; deduplicate on `id` (log a warning and skip, or raise — decide in the plan); if the API returns an empty list, **omit** the table key and log a warning (an empty array is ignored anyway and would fail `payload_rules`).
- **Invalid values never fail the run** (see §2a).
- **Size**: keep payload ≤ 1 MB; cap rows (e.g. top N) when the API can return more, and document it.
- **Push**: read `EDGE_RUN_SECRET` (raise `ValueError` if missing), POST JSON to `http://localhost:5016/api/data`, header `runSecret`, `Content-Type: application/json`, `timeout=30`, raise on non-2xx. Never call `localhost:34567` or wrap the payload in an envelope.
- **Failure = non-zero exit**: `main()` logs with `LOGGER.exception(...)` and re-raises. A caught-and-printed error is reported as a successful run.
- **Logging**: `logging` to stdout, INFO: URL called, HTTP status, scalar values, table row counts, Edge Node status, duration. Never log the run secret, tokens, or passwords.
- **No hard-coded secrets or environment-specific hosts**; those are Settings.

### 2a. Invalid values: sentinel + protocol exception (mandatory)

APIs return junk in single fields (`"0?"`, `""`, `null`, `"nan"`, missing keys). One bad value must **never** fail the whole run. For every published value (scalars **and** table cells):

| Value | Sent | Shown in DataMiner |
|---|---|---|
| Numeric, valid | the number | the number |
| Numeric, missing / empty / `null` | sentinel | `N/A` (protocol exception) |
| Numeric, not parseable or not finite | sentinel + `LOGGER.warning` (row id, field, raw value) | `N/A` |
| Text, missing / empty / `null` / non-scalar | `"N/A"` | `N/A` |
| Timestamp, invalid | `"N/A"` + warning | `N/A` |

Sentinel per Param (decided in the plan's mapping table):
- `NOT_AVAILABLE = -1` for values that can never be negative (prices, counts, sizes, supply, ranks).
- `NOT_AVAILABLE_SIGNED = -2147483648` for values that can legitimately be negative (percent changes, deltas, temperatures, dBm, offsets), so a real `-1` stays visible. List those Param/column names in `SIGNED_FIELDS`.
- If neither fits the documented range, pick a value outside it and record it in the plan.

Every numeric Param gets the matching `<Exception>` in protocol.xml (`protocol-xml-edge.md` §4a). Discreet Params: add an `N/A` discreet with the sentinel value instead.

The run still **fails** (raise → non-zero exit) only for: API or Edge Node unreachable / non-2xx, invalid JSON, wrong response shape, missing/empty table row `id`, missing `EDGE_RUN_SECRET`. Duplicate row ids are skipped with a warning.

Helpers in `templates/main.py.template`: `sentinel_for(name)`, `safe_number(name, value, context="")`, `safe_text(source, field)`, `safe_utc_text(name, epoch)`.

## 3. HTTP library choice

| Option | When | Consequences |
|---|---|---|
| **`urllib.request` (default)** | Plain REST/JSON, API key/bearer/basic auth | `requirements.txt` empty; tests patch `run.main.urllib.request.urlopen` |
| `requests` (template default) | User asks for it, or needs sessions/complex auth/multipart | `requirements.txt`: `requests==<pinned>` only (no transitive, no `pip`); tests patch `run.main.requests.get/post`; wheels resolved at packaging for both platforms |

When switching to `urllib`, rewrite the template's `push_data_to_edge_node` and its test accordingly and empty `requirements.txt` (keep the file).

## 4. manifest.json

Generated by the template — keep `schema_version`, `id`, `runtime` untouched. Update only:
- `project.description` — one sentence describing the data source.
- `project.name` — keep `ConnectorScript_1` or a lowercase slug (`coinlore-btc`); the manifest test must assert the same value.
- `project.version` — bump when the script changes.
- `supported_platforms` — remove a platform only if a dependency has no wheel for it.

## 5. `.pyproj`

Every added file must be listed, otherwise Visual Studio hides it:
- `<Compile Include="…">` for each `.py` (`tests\payload_rules.py`, `tests\test_payload.py`, `tests\test_push.py`, `tools\preview.py`).
- `<Folder Include="tests\fixtures\" />`, `<Folder Include="tools\" />`.
- `<Content Include="tests\fixtures\*.json">` for each fixture.

Do **not** add Debug `CommandLineArguments` containing secrets. Register the project-local `.venv` (created in `solution-scaffolding.md` §6) so Visual Studio selects it automatically:

1. In the first `<PropertyGroup>`, directly after `<InterpreterVersion>3.14</InterpreterVersion>`:
   ```xml
   <InterpreterId>MSBuild|.venv|$(MSBuildProjectFullPath)</InterpreterId>
   ```
2. A new `<ItemGroup>` just before the `<Import Project="…Microsoft.PythonTools.targets" />` line:
   ```xml
   <ItemGroup>
     <Interpreter Include=".venv\">
       <Id>.venv</Id>
       <Version>3.14</Version>
       <Description>.venv (Python 3.14 (64-bit))</Description>
       <InterpreterPath>Scripts\python.exe</InterpreterPath>
       <WindowsInterpreterPath>Scripts\pythonw.exe</WindowsInterpreterPath>
       <PathEnvironmentVariable>PYTHONPATH</PathEnvironmentVariable>
       <Architecture>X64</Architecture>
     </Interpreter>
   </ItemGroup>
   ```

Paths are relative, so the entry is safe to commit (no machine-specific paths). After a fresh clone Visual Studio shows the environment as missing until `.venv` is recreated (`py -3.14 -m venv .venv` in `ConnectorScript_1`); the README must say so. Add it only once (check for an existing `<InterpreterId>`), and re-check `[xml]` parsing and `dotnet build` afterwards.

## 6. README.md

Keep the template README; adapt: what the script collects (endpoints), arguments table, payload keys/tables, how to run tests, how to run `tools/preview.py`, and "set `EDGE_RUN_SECRET` as env var; never store secrets in Debug arguments".

In **Development**, replace the template's manual environment steps 1–3 (expand Python Environments / add `.venv` / Install from requirements.txt) with: (1) the project is linked to the project-local `.venv` (Python 3.14 x64) and Visual Studio selects it automatically; `.venv` is not in Git, so after a fresh clone run `py -3.14 -m venv .venv` in the project folder and reopen the solution; (2) install dependencies with `.\.venv\Scripts\python.exe -m pip install -r requirements.txt` (skip while empty). Renumber the remaining template steps.

## 7. Local developer loop (for the report)

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt       # skip when empty
.\.venv\Scripts\python.exe -m unittest discover -s tests -t . -p "test*.py" -v
.\.venv\Scripts\python.exe tools\preview.py --fixture
```
