# protocol.xml for Connector Scripts

> **Parent**: `dataminer-connector-script-solution/SKILL.md`. Generic DPML schema: `dataminer-connector-protocol-xml`; validator rules: `dataminer-connector-validator-prevention`.

Start from the template `protocol.xml`; do not rewrite the header. Keep tab indentation, ascending IDs, and no explanatory/TODO comments (copyright and justified `SuppressValidator` only).

## 1. Header (from template, keep)

```xml
<Name>…</Name> <Description>…</Description> <Version>1.0.0.1</Version>
<IntegrationID/> <Provider>Skyline Communications</Provider> <Vendor/> <VendorOID/> <DeviceOID/>
<SNMP includepages="true">auto</SNMP>
<ElementType>…</ElementType>
<Type relativeTimers="true" options=";unicode">virtual</Type>
<Display defaultPage="General" pageOrder="General"/>
<Compliancies><CassandraReady>true</CassandraReady><MinimumRequiredVersion>…</MinimumRequiredVersion></Compliancies>
```

- Update `<Description>` to describe the data source.
- `<Display>` stays self-closing; pages come from Param positions. Add extra pages to `pageOrder` only if Params use them (e.g. `General;Markets`).
- `<PortSettings name="Virtual Connection" />` and `<VersionHistory>` stay as generated (root `<Version>` = latest MinorVersion).

## 2. Element order

`Params, QActions, Groups, Triggers, Actions, Timers, PortSettings, VersionHistory, Settings, Edge` — matches the template plus the verified placement of `Settings`/`Edge` at the end (validator 3.5.2: clean).

## 3. ID allocation

| Range | Use |
|---|---|
| 2 | `AfterStartup` (template, keep) |
| 100–199 | Scalar Params, in payload order |
| 1000, 1001… | Table 1 at 1000, columns 1001…; table 2 at 1100, columns 1101… |

(Any consistent scheme is fine; the reference solution used 100–110 scalars, 200 table, 201–209 columns.) Params physically ordered by ascending ID.

## 4. Scalar Params

Name = exact JSON key. Use PascalCase keys without spaces where you control the payload (`PriceUsd`, `PercentChange24h`).

Numeric:

```xml
<Param id="103" trending="true">
	<Name>PriceUsd</Name>
	<Description>Price</Description>
	<Information>
		<Subtext>The price in USD.</Subtext>
	</Information>
	<Type>read</Type>
	<Interprete>
		<RawType>numeric text</RawType>
		<LengthType>next param</LengthType>
		<Type>double</Type>
	</Interprete>
	<Display>
		<RTDisplay>true</RTDisplay>
		<Range>
			<Low>0</Low>
		</Range>
		<Positions>
			<Position>
				<Page>General</Page>
				<Row>3</Row>
				<Column>0</Column>
			</Position>
		</Positions>
		<Units>USD</Units>
	</Display>
	<Measurement>
		<Type>number</Type>
	</Measurement>
</Param>
```

Text: `RawType other`, `Interprete/Type string`, `Measurement/Type string`, `trending="false"`, no Units/Range.

### 4a. N/A exception on every numeric Param (mandatory)

The script sends a sentinel for missing/invalid values (`python-script.md` §2a). Every numeric Param — scalar **and** table column — gets the matching exception directly after `<Interprete><Type>double</Type>`:

```xml
<Interprete>
	<RawType>numeric text</RawType>
	<LengthType>next param</LengthType>
	<Type>double</Type>
	<Exceptions>
		<Exception id="1" value="-1">
			<Display state="disabled">N/A</Display>
			<Value>-1</Value>
		</Exception>
	</Exceptions>
</Interprete>
```

- `value`/`Value` = `-1` for non-negative Params, `-2147483648` for signed Params (same set as `SIGNED_FIELDS` in the script).
- The sentinel may lie outside `<Range>`; that is intended (validator 3.5.2: clean, verified on the CoinLore solution).
- A test asserts every `double` Param has an exception whose value equals `sentinel_for(name)` (`testing.md`).

Rules:
- `Param/Type` is `read` (access type) — never `double`/`string`.
- `Measurement/Type` is `number` or `string` (never `double`). Add `<Decimals>` under `Display` when useful.
- Units under `Display/Units`. Non-standard units (`USD`) → `<!-- SuppressValidator 2.9.4 valid unit -->` wrapper.
- No unit applicable → wrap `Display` in `<!-- SuppressValidator 2.9.7 No units applicable -->`; range not applicable (signed values, ranks) → `2.11.1`.
- Pre-known values (states, booleans converted to text) → consider a discreet Param; keep the payload value equal to a discreet `Value`.
- Timestamps → send ISO-8601 UTC text (`YYYY-MM-DDTHH:MM:SSZ`) into a string Param, unless the user asks for a datetime Param.

## 5. Table Params

Payload: `"BtcMarkets": [ {"id": "...", "exchange": "...", ...}, ... ]` → table named `BtcMarkets`, columns named exactly after row keys.

```xml
<Param id="1000">
	<Name>BtcMarkets</Name>
	<Description>BTC Markets</Description>
	<Information>
		<Subtext>The markets where BTC trades.</Subtext>
	</Information>
	<Type>array</Type>
	<ArrayOptions index="0" options=";volatile">
		<NamingFormat>,1001</NamingFormat>
		<ColumnOption idx="0" pid="1001" type="retrieved" options="" />
		<ColumnOption idx="1" pid="1002" type="retrieved" options="" />
	</ArrayOptions>
	<Display>
		<RTDisplay>true</RTDisplay>
		<Positions>
			<Position>
				<Page>General</Page>
				<Row>11</Row>
				<Column>0</Column>
			</Position>
		</Positions>
	</Display>
	<Measurement>
		<Type options="tab=columns:1001|0-1002|1,width:100-100,sort:STRING-STRING,lines:25,filter:true">table</Type>
	</Measurement>
</Param>
<Param id="1001">
	<!-- SuppressValidator 2.53.2 scripted connector matches on column name. -->
	<Name>id</Name>
	<!-- /SuppressValidator 2.53.2 -->
	<Description>ID (BTC Markets)</Description>
	…read / other / string column, Display RTDisplay only (no Positions)…
</Param>
```

Rules:
- Column 0 = `id` (string recommended; the Data API treats `Id` case-insensitively as primary key — keep one spelling).
- Column Param `<Name>` = exact row key. Because those names are lowercase/snake_case or reused across tables, wrap each in `SuppressValidator 2.53.2` with the justification above (verified clean).
- Column Descriptions: `<Label> (<Table Description>)`.
- `sort:` uses `STRING` for text, `INT` for numeric columns.
- `;volatile` when rows are fully re-sent each run (no save needed).
- Large tables (many columns/pages) → own page (`<Page>Markets</Page>` + add to `pageOrder`).
- Nested arrays in rows become linked tables with `<Parent>_Foreign Key` columns (Data API). Avoid unless explicitly required; prefer flattening into separate top-level arrays.

## 6. Settings, Arguments, Schedule

Only when the API needs per-element input.

```xml
<Settings>
	<Setting id="coinId" displayName="Coin ID">
		<Text />
	</Setting>
	<Section displayName="Authentication">
		<Setting id="apiToken" displayName="API Token">
			<TokenCredential />
		</Setting>
	</Section>
</Settings>

<Edge>
	<Scripts>
		<Script id="coinloreTicker" displayName="Coinlore Ticker" guid="<manifest project.id>">
			<Arguments>
				<Argument name="coin-id">
					<SettingRef id="coinId" />
				</Argument>
				<Argument name="token">
					<SettingRef id="apiToken" />
				</Argument>
			</Arguments>
			<Schedule>
				<Default>
					<Interval period="PT5M" />
				</Default>
			</Schedule>
		</Script>
	</Scripts>
</Edge>
```

- Setting types: `<Text />`, `<Number><Range><Low/><High/></Range><Decimals/></Number>`, `<DropDown><Options><Option value="" displayName=""/></Options></DropDown>`, `<IPAddress />`, `<IPPort />`, `<TokenCredential />`, `<UsernamePasswordCredential />`. Group with `<Section displayName="…">`.
- Compound credential → one Argument per field: `<SettingRef id="credentials" field="username" />`, `field="password"`.
- `Argument@name="coin-id"` → Python `--coin-id` → `args.coin_id`.
- Without inputs: `<Script>` contains only `<Schedule>` (no `<Arguments>`, no `<Settings>`).
- `Script@id`: camelCase, connector-unique. `Script@guid`: read from `manifest.json`, never typed by hand.
- Interval: ISO-8601 duration. Respect API rate limits; the run itself must finish in < 300 s.
- **Secrets (UNVERIFIED runtime detail)**: the VS guide maps credentials to arguments; the testing guide states secrets arrive as environment variables, not arguments. Implement per the VS guide (argparse), never log the value, and list "verify secret delivery on the target Edge Node" as an open point.

## 7. Version history

New solution: keep template `1.0.0.1` / `Initial version`. Later changes: follow `dataminer-connector-agent` versioning (Minor bump + new `<MinorVersion>`). The `manifest.json` `project.version` is independent; bump it when the script changes.
