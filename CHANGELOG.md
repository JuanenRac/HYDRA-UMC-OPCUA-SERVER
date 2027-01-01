# Changelog

All notable changes to this project are documented here.

## [Unreleased]

### Changed

- `StartJob` no longer states that the cell is `operational`: it sends a cell mode only when `HYDRA_UMC_OPCUA_CELL_MODE` declares one. The manifest requires `operational`, so without it the gate refuses the call.

### Fixed

- The README (eight languages) says that `AbortJob` asks neither the emergency stop nor the gate, and that a data-change subscription is tested.
- A history read cut by `HYDRA_UMC_OPCUA_HISTORY_MAX_POINTS` is refused with `BadResponseTooLarge` instead of arriving as complete.
- The documents no longer describe writable nodes or `ns=1` identifiers.


## [0.3.4] - Read-only sessions stay read-only and safer alarms

### Fixed

- `StartJob` says when a failed or cancelled job waits again, and refuses one that already ran to the end.
- `ActiveRobotCount` is unknown before the first list of robots and uncertain while it is stale; an answer without the list no longer deletes the robots.
- The fault alarms raise an event only when something changes, with a severity of at least 1.
- An aggregate with an interval under one millisecond is refused, and the minimum and maximum of very long intervals no longer fail.
- A fleet message that clashes with an earlier one, or cannot be applied, no longer drops the connection to the broker; a refused subscription or a broker that stops answering is not reported as connected.
- `AbortJob` asks the queue without waiting for the audit trail; a server address without a credential is warned about at start.
- Node.js 22.13 or newer is what the dependencies need, and the documents now say so.
- A read-only or anonymous session can no longer disable, acknowledge or comment on the fault alarms, nor rewrite the range of a variable: a node that names no permissions is now read only, and only the administrator may call its methods.
- A disabled alarm, or an alarm that can not be updated, no longer ends the server.

### Changed

- The README files in the eight languages state the current number of automated tests, 354.

### Added

- A screenshot in the README, in the eight languages, from a real run with made-up sample data.

- READMEs: the safety note says which real machines motion commands have moved (a 3D printer and a pick and place machine, not a CNC or a laser).

## [0.3.3] - Strict whole numbers from the environment

### Fixed

- The whole numbers read from the environment (the listen and health ports, `PORT`, the live window, the history limits, the poll intervals, the method timeout, the login failure limits and the fleet stale time) are plain ASCII digits only. `0x50`, `1e3`, `80.0`, `+80` and digits of other scripts were read as numbers by `Number()` and are now refused (or fall back to the default where the setting has one). Tests in `tests/wholeNumber.test.ts`.

### Changed

- The README files in the eight languages state the current number of automated tests, 338.

### Added

- Deterministic boundary and failure tests for the robot roster walk, the strict port parsing, the health port and the metrics text (`tests/limits-edges.test.ts`).

### Changed

- The lock of the shared tools records the current text of `tools/status_lights.py` and `tools/universal_readme_check.py`.
- The name and e-mail of the author are now in the file headers.

## [0.3.2] - Current shared tools and README, no scheduled workflows

- **The shared project tool is refreshed:** `doctor` counts a CHANGELOG note written right under the version heading, and the ecosystem release check reports a clear problem when `repositories` is not a list.
- **The README is regenerated from its source:** the iOS app is listed as SwiftUI in the related repositories, in the eight languages.

- **The shared tool lock no longer names the removed workflow:** `tools/shared_tools.lock.json` drops `dashboard-dispatch.yml`, which is not part of the repository any more.

- **No workflow runs on a timer any more:** the scheduled triggers (and the notice sent to the central dashboard, where there was one) are removed, so GitHub Actions only works on the software of this repository when it changes or when a person starts it.

## [0.3.1] - Hardening and fixes

- **A web page can no longer use this service through the browser of its own machine:** with no token configured, a page opened on the same computer could point its domain at 127.0.0.1 (DNS rebinding) and reach the HTTP API. While the service listens on loopback with no token, a request whose `Host` or `Origin` header does not name this machine now gets `421`; `HYDRA_UMC_OPCUA_SERVER_ALLOWED_HOSTS` lists other names to accept (comma separated). A service with a token is not affected.

- **The README says that anonymous sessions are refused by default.**

- **Anonymous sessions are off by default:** the telemetry of the fleet could be read by anybody who reached the port. Every client now logs in as the administrator or the viewer (`OPCUA_VIEWER_USERNAME`, `OPCUA_VIEWER_PASSWORD`); `OPCUA_ALLOW_ANONYMOUS=1` lets anonymous sessions read as before.
- **`AbortJob` is never held back:** with the global stop engaged, the capability gate down or the audit trail down, a job could not be withdrawn from the queue. `AbortJob` now needs only the administrator's session; the call is recorded when the audit trail answers.

- **More tests for the version lookup, and a floor for the coverage:** the version read from `package.json` is checked for the working directory, the folder above the entry file, a file that is missing, empty, damaged or without a text version, and for being read once. The coverage job now fails under 92 % of lines, below the 93.48 % measured on main.

## [0.3.0] - The test clients trust the self-signed certificate of the test servers

- **The test clients trust the self-signed certificate of the servers the tests start (node-opcua 2.187.32):** the newer client refuses a server certificate it does not know yet (`BadCertificateUntrusted`), so the tests load `tests/setup-client-trust.ts`, which tells the default store of the test clients to accept an unknown certificate. Only the tests change: the store of the server and its `OPCUA_AUTO_ACCEPT` switch are untouched.
- **A refused StartJob or AbortJob leaves a trace, and a wrong password locks only its own name:** a call from a session that is not the administrator's (a viewer, an anonymous session, a certificate) is now written to the audit trail with who it came from (`user:<name>`, `certificate` or `anonymous`) and the phase `not_admin`; if the trail cannot be reached the answer is the same. Failed logins are counted per user name as well, and `OPCUA_LOGIN_MAX_FAILURES_GLOBAL` (default: the same number as `OPCUA_LOGIN_MAX_FAILURES`, so nothing changes until it is set higher) sets the limit for all names together, so a client with a wrong password can lock out its own name without keeping the administrator out. Tests cover both.

- **StartJob and AbortJob read the global stop instead of declaring it clear:** the calls used to send the stop gate as satisfied and the cell as READY without reading anything. They now read `GET /estop` (`HYDRA_UMC_OPCUA_ESTOP_URL`, required when the methods are on) before the gate is asked, attest the stop gate only when the stop is read as clear, and no longer state a cell state. An engaged stop, an unreachable service or an unreadable answer refuses the call (`estop_engaged`, `estop_unreadable`). 2 new tests.

- **Simulation bench of the fleet nodes and the roster:** `tests/simulation-bench-fleet.test.ts` (5 tests, fixed seed) reads the real server with a real OPC UA client while the vehicle publishes good values, garbage and a value of the wrong type for an existing node, goes silent, and loses the broker, and while the HYDRA-UMC-SERVER of the roster is off, answers 500, 503 or 401, or sends a page that is not JSON or a JSON cut in the middle. A node shows the last good value, silence turns the quality to uncertain and the next message turns it back to good, and no robot is online on the strength of old data. The workflow `simulation.yml` runs it, `docs/SIMULATION.md` lists the scenarios and the physical tests that are still pending, and the evidence of the manifest is now `simulator`.

- **node-opcua updated to 2.187:** `node-opcua` and `node-opcua-types` move to the 2.187 line (and vitest to 5.1). The library now adds the bounding values of a history read itself, so the bounding values this server takes from the data lake are stamped with the boundary they bound, as the specification asks, and the library no longer adds a second, empty one. The NodeSet file now carries the initial value of `ActiveRobotCount`, which the library started to export.

## [0.2.9]

- **The online flag of a robot with a whole-number id is read with the robot roster of the shared SDK:** `src/robotRoster.ts` is the SDK file unchanged (a test compares it with the SDK when it is at hand). A robot with a text id, which the roster does not know, keeps this server's own walk, so no robot is dropped and the names still come from the settings.
- **Comments describe what the code does, not what it used to do:** the notes in the source and the tests say the present behaviour and the reason for it. Comments only: no behaviour changes.
- **The SDK pin and the shared tools are up to date:** the SDK dependency names the newest release tag, and the shared tools are the canonical copies again.
- **A test of what a recreated container needs to stay the same server (`tests/container-identity.test.ts`):** the image keeps the certificate stores on `/data/pki`, owned by the unprivileged user, a second start on the same directory presents the same certificate, an empty directory gives a different one, and the alternate host name is in the certificate when it is set. The container is simulated by two starts on one directory.

- **The development and build scripts no longer stop on npm 10:** `dev` and `build` (`.sh` and `.bat`) called `npm install-scripts approve --all`, a command that only the newest npm has, so the run ended with "Unknown command" before it started; they now ask `npm install-scripts --help` first and go on without it. A test reads the four scripts and fails if the call comes back unguarded.
- **The nodes are in a namespace of their own (index 2), and the old `ns=1` identifiers still answer for a period you choose:** the server used to rename its local namespace (index 1) to `urn:hydra-umc:opcua-server:v1`, which clients and validators that expect index 1 to be the application URI took as an error. The nodes now live in a namespace registered under that URI, so their identifiers are `ns=2;s=...`, and index 1 keeps its default. To keep clients working, a request for `ns=1;s=NAME` is answered with the node `ns=2;s=NAME` (reads, browses, subscriptions, history and method calls; nothing is added and no write access is given) while `OPCUA_LEGACY_NS_ALIAS` is on (the default); `OPCUA_LEGACY_NS_ALIAS_UNTIL` (a date, in `.env.example`) ends it, and `OPCUA_LEGACY_NS_ALIAS=0` turns it off. **Change to plan for:** the alias covers NodeIds only; the browse names of the nodes are now in the same namespace (`2:HydraNode_1`, not `1:HydraNode_1`), so a client that finds nodes by browse path, or that fixes the index, must read the index from the namespace array (the URI is `urn:hydra-umc:opcua-server:v1`) before the alias ends. 7 new tests.

- Build version synchronized with `hydra-umc.project.json` and the repository-native version source.

## [0.2.8] - Fleet view from the MQTT broker and updated dependencies

- **README: the platform statement:** a note says that where the README speaks of the CM5 it means the pilot bench that runs today, and that the target platform of HYDRA-UMC, an NVIDIA Jetson Orin NX 16 GB, is a design that has not been built or tested.
- **node-opcua updated to 2.180.0:** `node-opcua`, `node-opcua-address-space`, `node-opcua-server` and `node-opcua-types` move to 2.180.0 (the line with the fix for the published security advisories of the first three); the package files and the lock file follow.
- **The role permissions as a real client reads them:** `tests/rolepermissions-wire.test.ts` opens real sessions (anonymous, viewer, administrator) and reads the `RolePermissions` and `UserRolePermissions` attributes of a variable, a writable-looking variable and the Robots folder: every node lists the same roles and permissions the server declares, no role carries a write, call, add or delete permission, the roles a session holds are a part of the roles of the node (and differ between the three kinds of session), and with anonymous sessions refused the Anonymous role disappears from every node. 6 more tests; simulator evidence only.
- **The server can follow the MQTT broker and show the fleet (off by default):** with `HYDRA_UMC_OPCUA_MQTT=1` it subscribes (read-only) to `hydra/bridges/+/opcua` and shows what the bridges publish there as typed, read-only nodes under `Fleet/<vehicle>/...`. A small MQTT 3.1.1 subscriber is built in (no new dependency); every message is checked whole before a node is made, a silent vehicle keeps its last values with an Uncertain quality, and the connection comes back after a drop. Tested against a broker made for the tests and a real OPC UA client; a run against a real broker and fleet is pending.

- **Dependencies updated:** the npm dependencies move to their latest compatible releases (tsx 4.23 and the Node type definitions; node-opcua stays on its current line).

## [0.2.7] - The alarms can follow the faults HYDRA-UMC-SERVER keeps (off by default): HYDRAUMCOPCUASERVERFAULTS=1 reads GET /api/faults?active=1 with the identity the server already uses for the roster (a token, or an account that logs in... (and 1 more changes)

- **The alarms can follow the faults HYDRA-UMC-SERVER keeps (off by default):** `HYDRA_UMC_OPCUA_SERVER_FAULTS=1` reads `GET /api/faults?active=1` with the identity the server already uses for the roster (a token, or an account that logs in again when the session ends) and feeds `McuAlarm` and `UrtcAlarm` from the `fault-event/1` records (`warning` is 400, `error` and `critical` are 800, `info` is left out). When the server cannot be read the alarms keep their state with an Uncertain quality.

- **The build test of the repository compiles only on CI or when allowed:** for the stacks that compile (`rust`, `go`, `android`, `flutter`, `firmware-c`), `tools/build_test.py` prints `BUILD_TEST=SKIPPED` with exit status 2 on a plain PC, never a pass; `ALLOW_LOCAL_BUILD=1` allows it and a CI runner always may. The `python` and `node` stacks are not locked.

## [0.2.6] - Start and abort job methods for admins, mobile bridges as nodes, alarm conditions from a fault feed and a manifest for the hub

- **Controlled methods `StartJob` and `AbortJob` (off by default).** With `HYDRA_UMC_OPCUA_METHODS=1` the object HydraNode_1 gets the two methods, for the session of the administrator only. A call is written to the audit trail in HYDRA-UMC-DATALAKE first (if that fails the call is refused), then asked of the capability gate of HYDRA-UMC-CONNECTOR-HUB (a denial, an error, a timeout or an unreadable answer is a refusal), and only then passed to HYDRA-UMC-JOB-DISPATCHER: `StartJob(JobId, RequiredTool, Priority)` submits the job with its id as the dedup key, so calling it twice is the same job, and `AbortJob(JobId)` withdraws a job that waits in the queue; a job that is already on a robot is not stopped, and the answer says so. The outcome is recorded too. `HYDRA_UMC_OPCUA_GATE_URL`, `_JOBS_URL` and `_AUDIT_URL` (and their `_TOKEN` or `_TOKEN_FILE`) are required with the switch; `docs/OPERATIONS.md` has the details.
- **Alarms and Conditions from the faults of the controllers (off until a feed is set).** `HYDRA_UMC_OPCUA_FAULTS_URL` (with `HYDRA_UMC_OPCUA_FAULTS_TOKEN` or `_TOKEN_FILE` and `HYDRA_UMC_OPCUA_FAULTS_POLL_MS`) builds two AlarmConditionType objects under HydraNode_1, `McuAlarm` and `UrtcAlarm`: active while a fault of their group is active, severity 800 for a fault that stops a machine and 400 for a warning, the message naming the component and the error code of the worst fault. When the feed cannot be read the alarms keep their state with an Uncertain quality.
- **The mobile bridges as nodes (off by default).** With `HYDRA_UMC_OPCUA_BRIDGES=1` (polling mode) the server reads `GET /api/bridges` of HYDRA-UMC-SERVER and shows the bridges named in `HYDRA_UMC_OPCUA_BRIDGES_NAMES` (default `amr,uav,droids`, `*` for all) as `Bridge_<name>` objects under a `Bridges` folder with `Name`, `Available`, `Health` and `LastUpdate`; an unknown value is BadWaitingForInitialData, an unreadable source gives the Uncertain quality. Nothing is writable.
- **`docs/adapter-manifest.json` describes this server for the connector hub** (the readable capabilities, `startJob` and `abortJob` with the permissions they need, and its health check).

- **Development tools brought to their current major versions:** Vitest 5, TypeScript 7 and Node.js 22 for the tests and the CI. The typecheck, the 195 tests and the bundle pass.

## [0.2.5] - Reads answer Uncertain instead of no data when the raw calculation covers replaced data and read the optional fine rollup level of the data lake

- **Uncertain instead of "no data" when the raw calculation answers over replaced data (with the windows switch on):** when an Average, Minimum, Maximum or Count falls back to the raw points and an interval reaches into a stretch that the data lake already replaced by rollups, the interval is `UncertainDataSubNormal` (it keeps the value computed from the points that remain, if any) instead of `BadNoData` or a value that looks complete; if the rollups cannot be read every interval of that read is Uncertain. Without rollups in the interval an empty one is still `BadNoData`, and with the switch off nothing changes.
- **Reads the optional fine rollup level of the data lake:** when the data lake keeps a coarse bucket and the narrower buckets inside it, they are never added together. Where the fine buckets add up to exactly the count of their coarse bucket they replace it, so an interval edge inside a coarse bucket is answered exactly; otherwise the coarse bucket is used. More than two widths, or two that do not divide each other, still fall back to the raw calculation.

## [0.2.4] - History read backwards from the windows of the data lake, rollup borders decided to the millisecond and interpolation that no longer draws a line over rolled-up data

- **Backwards processed reads can use the windows and rollups of the data lake:** with `HYDRA_UMC_OPCUA_HISTORY_USE_DATALAKE_WINDOWS=1` an Average, Minimum, Maximum or Count read that runs backwards in time (intervals `(low, high]`) asks `GET /windows?order=desc` and the rollups up to the late end, as forward reads already did; the answers are compared with the raw calculation over random data in both directions. A data lake that does not know `order=desc` is detected (its windows would not line up) and the raw calculation answers instead.
- **Rollup edges are decided one millisecond at a time:** a bucket joins an interval only when all of it lies inside (`[low, high)` forwards, `(low, high]` backwards), a bucket outside the domain marks nothing, and one that straddles an edge marks every interval it touches as Uncertain; tests pin each edge. The raw points of a rolled-up bucket no longer exist, so an interval cut inside a bucket cannot be recomposed exactly and stays Uncertain.
- **Interpolative never draws a line across data that was replaced by rollups (with the windows switch on):** when rollup buckets lie between the nearest point before and the nearest point after a stamp, the stamp has no value and is `UncertainDataSubNormal`, also where it used to say `BadNoData` although data existed. A point exactly on the stamp is used. If the rollups cannot be read the stamps off a point are Uncertain. New setting `HYDRA_UMC_OPCUA_HISTORY_ROLLUP_LOOKBACK_MS` (7 days by default).

## [0.2.3] - Processed history from the windows and rollups of the data lake and an online state that can follow the liveness report of the server, both off by default

- **Processed history can use the windows and rollups of the data lake, off by default:** with `HYDRA_UMC_OPCUA_HISTORY_USE_DATALAKE_WINDOWS=1` (it needs `HYDRA_UMC_OPCUA_HISTORY_AGGREGATES=1`) the average, minimum, maximum and count of a forward read come from `GET /windows` and `GET /rollups` (data already replaced by downsampling) instead of from the raw points, with the same answers; a rollup bucket that straddles the edge of an interval marks it `UncertainDataSubNormal`. Interpolative and backwards reads, and any case where the data lake cannot answer (`/windows` missing or failing, rollups that cannot be trusted), use the raw points as before. Without the switch nothing changes. `tests/historyWindows.test.ts` checks it against a simulated data lake and a real OPC UA client, including a differential test over random data.

- **`Online` can follow the liveness report of the server, off by default:** with `HYDRA_UMC_OPCUA_LIVENESS=1` (polling mode; with `HYDRA_UMC_OPCUA_SOURCE=stream` the service refuses to start) the robot roster is read from `GET /api/settings` as before and each robot is `Online` only when `GET /api/robots/liveness` of HYDRA-UMC-SERVER says `live`, matched by controller and robot. `stale`, `unknown`, a robot the report does not list, an old server without the route and a report that cannot be read leave the robot not online, and a report that cannot be read also makes the swarm and the roster uncertain, as an unreadable roster does. Without the switch `Online` is the `online` switch of the settings, as before. `tests/liveness.test.ts` runs the poller against a simulated server.

## [0.2.2] - Historical Access with processed values and event history, all off by default

- **Historical Access, off by default:** with `HYDRA_UMC_OPCUA_HISTORY=1`, `HYDRA_UMC_OPCUA_HISTORY_URL` (HYDRA-UMC-DATALAKE) and `HYDRA_UMC_OPCUA_HISTORY_MAP` (a JSON file from variables to series), a SCADA client can read the history of the mapped variables with HistoryRead (raw values, either order, bounding values, continuation points, at most `HYDRA_UMC_OPCUA_HISTORY_MAX_POINTS` per read). Only the mapped variables get the HistoryRead access level, anonymous sessions are refused unless `HYDRA_UMC_OPCUA_HISTORY_ANONYMOUS=1`, and nothing becomes writable. A refusal of a session without the permission now stops there instead of reading anyway. Tested with a real OPC-UA client against a stand-in data lake (13 tests). See `docs/OPERATIONS.md`.
- **Processed history, off by default:** with `HYDRA_UMC_OPCUA_HISTORY_AGGREGATES=1` (and the history switch) a client can read Average, Minimum, Maximum, Count and Interpolative per interval (`HYDRA_UMC_OPCUA_HISTORY_MAX_INTERVALS`, 1000 by default), computed from the raw points of the data lake; a partial last interval carries the Partial bit, an interval without points is `BadNoData`, and a domain with more points than the read limit is refused instead of answering over part of the data. Another aggregate answers `BadAggregateNotSupported`. Without the switch a processed read answers `BadHistoryOperationUnsupported` as before.
- **Event history, off by default:** with `HYDRA_UMC_OPCUA_HISTORY_EVENTS=1` and `HYDRA_UMC_OPCUA_HISTORY_EVENTS_MAP` (a JSON file of limit rules per object) a client can read the events of an object (a value rising above `high` or falling below `low`, derived from the stored series) with the standard fields of BaseEventType, in either order, in a window and with continuation points. A where clause in the filter answers `BadEventFilterInvalid`. Tested with a real OPC-UA client against a stand-in data lake. See `docs/OPERATIONS.md`.
- The package `node-opcua-types` is now a dependency of its own, pinned to the version already installed, because the type of the event history result is not exported by `node-opcua`.
- The test count of the READMEs is the real one (112).

## [0.2.1] - A variable of its own for the listen port and the universal README

- **The listen port has a variable of its own:** `HYDRA_UMC_OPCUA_PORT` wins over the shared `PORT`, which several services of one machine read (a shared environment file could silently move this service onto another one's port). `PORT` still works as a last resort and prints a warning; a value that is set but not a valid port still stops the start, and the container health check follows the same order.
- **README in the universal layout:** the README and its seven translations follow the layout that the four families share (22 sections in a fixed order), with an architecture picture and a repository-structure picture drawn from `docs/architecture.json` and `docs/structure.json`; the CI validator checks both pictures and the file tree.

- **The layout of the README is checked in the CI:** the validator runs `tools/universal_readme_check.py` and lists, as a warning, what differs from the universal layout of the README.

## [0.2.0] - A typed information model, roles and a live signal and every variable is read-only, for every session

### Firmware and protocol

- `OPCUA_HEALTH_PORT` (optional) starts a separate listener with `GET /health` and `GET /metrics`: open sessions and subscriptions, rejected sessions, failed logins, robots, and whether the robot roster can be read. It binds to loopback unless `OPCUA_HEALTH_HOST` says otherwise.

### Programs and windows

- **A typed information model, roles and a live signal.** The cell is a `HydraCellType` and each robot a `HydraRobotType` hanging from a `Robots` folder under `Objects` (NodeIds unchanged; the browse path of a robot gains the folder), described by `nodeset/HydraUmc.NodeSet2.xml` (`npm run nodeset`; a test keeps it equal to the code). Robots get `Live` and `LastUpdate`, set when a robot sends a patch to HYDRA-UMC-SERVER; they need the new `HYDRA_UMC_OPCUA_SOURCE=stream`, which follows the server on a WebSocket (token as the `hydra.bearer` subprotocol, reconnection with a growing pause, robots shown offline and stale while it is down) instead of polling, and are `BadWaitingForInitialData` otherwise; `Online` is documented as the switch of the operator interface it is. Sessions hold OPC UA roles (anonymous `Anonymous`, viewer `Observer`, administrator `ConfigureAdmin`) and every node grants them Browse and Read only. `HYDRA_UMC_OPCUA_LIVE_WINDOW_MS` sets how long a robot stays `Live`; `/metrics` gains `hydra_opcua_robots_live`.

### Tests, builds and checks

- A test creates a real subscription and checks that a data-change notification arrives. The READMEs no longer say that subscriptions are untested and count 73 tests.
- Building no longer changes the version; raising it is the explicit `bump` command (`python tools/hydra_project_tool.py bump`). The build scripts only report the version they built, and CI fails if a build script runs a bump.
- **The test count of the READMEs is the real one** (53 instead of 37 in the table of the eight languages and in the English honesty check).
- Added `tools/hydra_project_tool.py`: the same `validate`, `test`, `version`, `status` and `bump` commands in every repository. The checks run with `HYDRA_UMC_CI=1` and fail if the version changes; only `bump` changes it.

### Documentation

- **The READMEs say that the subscription support is not tested yet** (only reads and writes are tested end to end), in the eight languages.
- **The roadmap in the eight READMEs says what already exists:** the MQTT broker and the MTConnect adapter are repositories of their own (linked); only the broker cluster and the wider multi-vendor integration remain planned.

### Other changes

- **Every variable is read-only, for every session.** `SwarmOnline` and `MaintenanceMode` no longer accept a write, not even from the administrator: nothing a client wrote ever reached the rest of the system. The access level is `CurrentRead` on all variables.
- **`SwarmOnline` is no longer an invented `true`.** It is served as `BadWaitingForInitialData` until the roster poller has read once (and always when no source is configured), then follows the last read.
- While the robot roster cannot be read, `Robot_<id>.Online` is served as `false` with an Uncertain quality (and the time of the last good read as source timestamp) instead of a plain `false`.
- `OPCUA_VIEWER_USERNAME` / `OPCUA_VIEWER_PASSWORD` add a read-only account, and `OPCUA_ALLOW_ANONYMOUS=0` refuses anonymous sessions; both are off by default.
- The roster settings are also read as `HYDRA_UMC_SERVER_*`, the names HYDRA-UMC-MTCONNECT-ADAPTER uses; the original `HYDRA_SERVER_*` names keep working.
- The banner follows the animated style of the ecosystem banners, with the name, the kind and the technologies of the project.

## [0.1.9]

- Maturity is functional: nothing here has been verified on real hardware yet.
- The READMEs say, in the eight languages, what is planned and what has only been tested against fakes, emulators or fixtures, and carry a short safety and security status note.

## [0.1.8]

- Build version synchronized with `hydra-umc.project.json` and the repository-native version source.
- The licence is written as GPL-3.0-or-later in every header and in the package metadata.

## [0.1.7] - Only the administrator can write; the server no longer trusts every client

- **A certificate can no longer write.** Write access was granted to any session whose user name was not "anonymous", and for a session that identifies itself with a certificate the user name is the certificate's common name, so any client with a self-signed certificate could change `MaintenanceMode` and `SwarmOnline` even with no administrator configured. Only a session that logged in with the administrator's user name and password may write now, and the store of user certificates never accepts an unknown certificate. Regression tests present a certificate as the user identity, trusted and untrusted, and confirm nothing is written.
- **The secure channel no longer trusts every client.** Unknown client certificates were accepted automatically, so signing and encryption did not authenticate anybody. They now wait in `PKI/rejected/` until an operator moves them to `PKI/trusted/certs/`; `OPCUA_AUTO_ACCEPT=1` restores the old behaviour for a lab. `OPCUA_PKI_DIR` puts the stores on a persistent volume, so a recreated container keeps its certificate, and `OPCUA_ALTERNATE_HOSTNAME` sets the host name clients should use.
- **No invented data.** `SpindleTemp` used to be served as 22 degrees with Good quality although nothing measures it; it is `BadWaitingForInitialData` until a real source reports a value. With `HYDRA_SERVER_URL` set, `SwarmOnline` is true only while the last read of HYDRA-UMC-SERVER worked.
- **Logins are bounded:** the password is compared in constant time and, after `OPCUA_LOGIN_MAX_FAILURES` (default 10) failures in a minute, logins are refused until the minute passes.
- **Robot nodes:** ids that differ only in characters that are not valid in a node name (`a.b` and `a_b`) no longer share a node; the roster poller keeps a path prefix in `HYDRA_SERVER_URL`, never runs two polls at once, and stops reading a response at 4 MiB counting bytes instead of characters.
- The server closes its sessions on `SIGTERM`/`SIGINT`; an invalid `PORT` no longer breaks importing the module; the version is read once and also found when the process starts from another directory; the tests are type-checked.
- **Container:** the image runs as an unprivileged user, keeps the certificate stores in a volume, checks its own port, installs from the lockfile and builds on Node 24.
- Documentation: the README no longer promises joint or effector control or a build that bumps the version, the operations guide describes the real security model and the certificate trust step, and the example environment file documents the new settings. 53 tests.

## [0.1.6] - Roster poller can log in, bounded responses

- **The roster poller can log in:** the robot-roster poller only accepted a pasted bearer token, which expires with its session (30 days by default), after which every robot showed offline until someone pasted a new one. It now also takes `HYDRA_SERVER_USER` and `HYDRA_SERVER_PASSWORD`: it logs in with `POST /api/login`, and logs in again, once, when the Server refuses the session (401/403). When a token and an account are both set the token is used first and the account renews it. Checked end to end against a real HYDRA-UMC-SERVER process: with an account the roster was read, without a credential the robots stayed offline.
- **Bounded responses:** a response from the Server larger than 4 MiB is refused instead of being read whole into memory.
- **Tests:** new tests cover the login, the second login after a refused session, a refused login (no retry loop), the size cap and the environment configuration, 37 in total.
- **Docs:** `.env.example` and `docs/OPERATIONS.md` document the roster variables, the README no longer says the per-robot tree needs a restart to follow the roster, the test count is corrected, and a README in Portuguese (`README_por.md`) joins the other translations.

## [0.1.5] - Roster end-to-end test

- Added an end-to-end test: a real HTTP server plays HYDRA-UMC-SERVER, the poller reads it, and a real OPC-UA client reads the robot objects, including their removal when the source stops listing them.

## [0.1.4] - Robot roster source

- When HYDRA_SERVER_URL and HYDRA_SERVER_TOKEN are set, the robot roster is read from HYDRA-UMC-SERVER (controllers[].robots in GET /api/settings) at a configurable interval and kept in the address space. If the source cannot be read, known robots stay listed but are shown offline; polling is off by default.

## [0.1.3] - Per-robot tree

- buildAddressSpaceServer() now also returns setRobots(), which builds one Robot_<id> object per robot (Name, Online), keeps the same path for as long as the robot exists, removes robots that leave the list, and sets ActiveRobotCount to the number of robots online.

## [0.1.2] - SpindleTemp reports degraded quality after its real source disconnects

SpindleTemp's own `sourceTimestamp` was already real (reflecting the last
genuine observation, never "now"), but its `statusCode` was hardcoded to
`StatusCodes.Good` unconditionally - a client reading a frozen value
after the real source stopped updating it still saw a fresh, trustworthy
"Good" quality with no way to tell the value was stale.

New `HydraNodeState.spindleTempConnected` (defaults `true`, matching
existing behavior for a source that was never wired to report
disconnection at all): when `false`, `SpindleTemp`'s own
`timestamped_get()` now reports `StatusCodes.UncertainLastUsableValue` -
node-opcua's own real, standard OPC-UA status code for exactly this
situation ("Whatever was updating this value has stopped doing so.").
The last real value and its real sourceTimestamp are still served
honestly, never withheld or reset - only the quality degrades. A correct
certificate and write-authorized session (see `MaintenanceMode`'s own
per-session `isUserWritable`) never overrides this: those authenticate
the CLIENT, never the freshness of the DATA.

2 new tests (`security.test.ts`): a real encrypted, authenticated
session reading a frozen value after disconnection gets
`UncertainLastUsableValue`, never `Good`; reconnecting is reflected in a
fresh `Good` read again.

Verified: 22/22 tests, `tsc --noEmit` clean, `tools/ci_validate.py` PASS.

## [0.1.1] - Honesty check section in every README

Added a "Honesty check" paragraph right after the badges in `README.md`
and all 6 translated READMEs, naming the real, tested `src/server.ts`
and the real test count (20 passing across 3 files, including real
protocol-level tests against a real `OPCUAClient` and a proof that
`SecurityPolicy.None` is genuinely refused by default). States plainly
which gaps are deliberately deferred, not accidental: the static
(not per-robot-dynamic) address-space tree, untested OPC-UA
subscriptions, and the unimplemented Pub/Sub roadmap item - pointing at
`mejoras_futuras.txt` for the complete list. Documents the real,
current state of what's implemented vs. planned; no behavior changed.

## [0.1.0] - real test-timing regression found in a second review pass

A second review pass reproduced a real intermittent failure
in `tests/security-policy.test.ts` (19/20 pass, 1 times out; 20/20 on an
immediate retry, no code change):

- every test in that file does a real
  `buildAddressSpaceServer()` call - a genuine `OPCUAServer.initialize()`
  (including this host's own real, one-time self-signed certificate/key
  generation) and a real TLS security-policy handshake for the encrypted
  cases. Vitest's own generic default timeout (5000ms) intermittently
  wasn't enough real budget under CPU contention from this repo's other
  test files' own real servers starting around the same time. Fixed: a
  real, explicit, generous timeout (20s) for these specific real-server
  tests - the security assertions themselves are unchanged, still
  exactly as strict.
  **Honest limit, stated explicitly:** the deeper root cause (real
  readiness synchronization, profiling exactly which phase is slow under
  contention) is real, separate future work, not attempted here.

## [0.0.9] - follow-up: keep mejoras_futuras.txt discoverable and correct

- **Correction to the [0.0.8] entry below:** `mejoras_futuras.txt` is a
  real, tracked, public file in this repo, not a stray reference to a
  private one - the earlier description of it as "an internal planning
  file with no public equivalent" was inaccurate. The underlying fix
  still stands (every cross-reference required jumping elsewhere for a
  short reason that fits inline, so each site now states its own reason
  directly), but removing all of them left the file itself undiscoverable
  and its own header claiming references that no longer exist. Fixed:
  the header now describes the real, current state, and the file is
  listed in the README's own directory structure (all 7 languages).

## [0.0.8] - removed private-document references

- 
  removed the 18 remaining references to `mejoras_futuras.txt` across
  `CHANGELOG.md`, `src/server.ts`, `tests/security.test.ts`, and README
  in all 7 languages. Where the reference pointed at a real, useful list
  (the README's own "deliberately deferred" note), that list is now
  stated in place instead of pointing at a document outside the section
  the reader is already in. `npm run typecheck` clean; `npm test` (20
  tests) all passing.

## [0.0.7] - SecurityPolicy.None was a real, exposed default - now it's genuinely refused

- Found on code review: `buildAddressSpaceServer()`
  left `securityPolicies`/`securityModes` unset, so node-opcua fell back
  to its own defaults - which include `MessageSecurityMode.None`, and
  node-opcua always adds a real, unencrypted `SecurityPolicy.None`
  endpoint whenever `None` is present in `securityModes` at all,
  regardless of `securityPolicies`. Any client could connect fully
  unauthenticated and unencrypted despite this project's own "Encryption:
  Basic256Sha256" README claim - that claim was real but optional, never
  enforced.
- **`src/server.ts`** - now passes explicit `securityModes: [Sign,
  SignAndEncrypt]` (`None` excluded) and `securityPolicies:
  [Basic256Sha256, Aes128_Sha256_RsaOaep, Aes256_Sha256_RsaPss]`, still
  using node-opcua's own auto-generated self-signed certificate (no new
  cert-management burden). New `OPCUA_ALLOW_INSECURE=1` env var: a real,
  explicit, off-by-default escape hatch for local development against a
  client that cannot yet manage a certificate exchange - logs a loud
  warning whenever it's active, never silently enabled.
- **`tests/security-policy.test.ts`** (new) - proves, against a real
  `OPCUAServer`/`OPCUAClient` pair, that a `SecurityPolicy.None`
  connection is genuinely refused by default, genuinely accepted only
  with `OPCUA_ALLOW_INSECURE=1` (and only that exact value), and that a
  real `Basic256Sha256`/`SignAndEncrypt` session still connects
  correctly on the same hardened server.
- **`tests/server.test.ts`**/**`tests/security.test.ts`** - every
  existing test converted from `SecurityPolicy.None` to a real
  `Basic256Sha256`/`SignAndEncrypt` session, so at least one real test
  actually opens a genuine Signed or SignAndEncrypt session rather than
  only asserting on the encryption gate itself - no `serverCertificate`
  needed on the client side; `OPCUAClient.connect()` discovers and
  trusts the server's own certificate automatically, the standard
  OPC-UA connection flow.
- `.env.example`, README (all 7 languages) updated to describe the
  real, now-enforced behavior instead of the library-default one.
  `npm run typecheck` and the full `npm test` (20
  tests across 3 files) both pass.

## [0.0.6] - Fixed the Docker image: MODULE_NOT_FOUND on every real run

- **`src/server.ts`** - `PORT` is now parsed as a required valid TCP port
  when provided: only integer values in `1..65535` are accepted. Invalid,
  fractional or negative configuration fails at startup rather than passing
  an ambiguous value to the OPC-UA listener. Added a regression test for
  default, valid and invalid port settings. Landed just ahead of this
  build, so it ships as part of 0.0.6 rather than its own version bump.
- **`Dockerfile`'s runtime stage never installed dependencies** - real bug
  found live building and running this image for the first time (as part
  of HYDRA-UMC-GATEWAY-INDUSTRIAL's own `docker-compose.yml`): the build
  stage bundles with esbuild's own `--packages=external` (deliberate -
  keeps real npm dependencies as real `require()` calls rather than
  inlining them), so the runtime stage needed them installed separately -
  it never was, so the container crashed immediately with
  `MODULE_NOT_FOUND` on every real start. Now copies `package-lock.json`
  too and runs `npm ci --omit=dev` in the runtime stage, the same pattern
  HYDRA-UMC-OS's own `install_server.sh` already uses for
  HYDRA-UMC-SERVER (also esbuild + `--packages=external`). Verified live:
  the container now starts and stays up, and
  `HYDRA-UMC-GATEWAY-INDUSTRIAL`'s own `GET /status` reports this service
  reachable with a real measured latency.

## [0.0.5] - Real ecosystem live-status opt-in

- **`hydra-umc.project.json`** declares its real `service.port` (4840,
  the standard OPC-UA listen port) - HYDRA-UMC-SERVER's ecosystem status
  endpoint now does a real TCP-connect probe against it instead of only
  reporting static manifest metadata. No `health_path` (OPC-UA is a
  binary protocol, not HTTP), so the probe is a bare connect.

## [0.0.4] - Real read/write authorization on SwarmOnline

- **`SwarmOnline`** (`src/server.ts`) - fixed a real gap found on code review: this variable was still writable by ANY anonymous
  client, unlike `MaintenanceMode` (added in 0.0.3), which already had a
  real per-session `isUserWritable` check. Closed the same way - an
  anonymous session can read `SwarmOnline` but no longer write it; an
  authenticated session (existing `OPCUA_ADMIN_USERNAME`/
  `OPCUA_ADMIN_PASSWORD` credentials) can.
- `tests/server.test.ts`'s existing `SwarmOnline` write test inverted to
  assert the anonymous write is now correctly rejected and state stays
  unchanged (it previously asserted the opposite). Two new tests added to
  `tests/security.test.ts` mirroring `MaintenanceMode`'s own coverage:
  anonymous write denied with state unchanged, authenticated write
  succeeds and is reflected in state. 15 total tests, all passing.

## [0.0.3] - Real namespace versioning, stable NodeIds, quality/units/UTC, and read/write authorization

- **Real, explicit, versioned namespace URI** (`urn:hydra-umc:opcua-server:v1`, `src/server.ts`) - replaces node-opcua's implicit hostname-derived default, verified against the real `Server_NamespaceArray` a client actually reads. Same namespace index (1) as before, so nothing about existing browse-by-name paths changed.
- **Real, explicit string NodeIds** (`s=HydraNode_1`, `s=HydraNode_1.SwarmOnline`, etc.) instead of node-opcua's auto-assigned numeric ones - an explicit concern: adding a future DataItem can never silently renumber an existing one and change the path an industrial client depends on.
- **`SpindleTemp`** (new, real `AnalogItemType` DataItem) - a real, standard OPC-UA `EngineeringUnits` (`°C`) and `EURange`, plus a real `timestamped_get` returning an explicit `statusCode` and a `sourceTimestamp` that reflects when the value actually last changed (not when it was read) - real historian semantics, an explicit "asociar unidad, calidad y timestamp a cada variable".
- **`MaintenanceMode`** (new) - a real, dynamic per-session write authorization via node-opcua's own `isUserWritable(context)` override: an anonymous session (the default, same as `SwarmOnline`'s existing unauthenticated write) can read but not write it; an authenticated session (new `userManager.isValidUser`, credentials from the new `OPCUA_ADMIN_USERNAME`/`OPCUA_ADMIN_PASSWORD` env vars - unset means no login is possible at all) can write it for real.
- 9 new tests (`tests/security.test.ts`) - a real `OPCUAClient` (anonymous and authenticated) against a real `OPCUAServer`: the real namespace URI, real stable NodeIds, real GOOD quality with a real UTC `sourceTimestamp` and a real `EngineeringUnits` child on `SpindleTemp`, an anonymous read/denied-write and an authenticated successful write on `MaintenanceMode`, and a wrong-password session rejected outright. 13 total, all passing.
- Real verification beyond the test suite: built `dist/server.cjs`, ran it for real with real env-var credentials, and connected a real client - confirmed the real denied-write status code (`BadWriteNotSupported`, discovered by running it, not assumed) versus the authenticated write's real `Good`.

## [0.0.2] - Real, protocol-level test coverage

- **`tests/server.test.ts`** - 4 real tests connecting a real `OPCUAClient` (node-opcua's own client, the same library UAExpert/Ignition would use) against a real `OPCUAServer` over the real OPC-UA binary protocol on a real TCP port: a session actually opens, `SwarmOnline`/`ActiveRobotCount` are browsed by path and read back with real values, a mutation made directly on server-side state is observed through a real read, and a real client-issued write is confirmed both in the read-back value and in server-side state.
- **`src/server.ts`** refactored: address space construction now lives in an exported `buildAddressSpaceServer(port)` so tests (and any future embedder) can start a real server on a test port without going through `main()`'s `process.env.PORT` default.
- **`src/version.ts`** - the OPC-UA server's `buildInfo.buildNumber` now reads `package.json`'s real, current version at runtime instead of the hardcoded `"1"` placeholder.
- **`build.sh`/`build.bat`** - now run the real test suite (`npm test`, vitest) as a required step before compiling; a failing test fails the build.

## [0.0.1] - Automatic version bump on build

- Added `scripts/bump-version.mjs` (copied/adapted from HYDRA-UMC-SERVER's
  own) and wired it into `package.json`'s `build` script - this project
  no longer relies on a manual version edit before each real build, like
  every other Node project in the ecosystem.

## [0.0.0] - Initial scaffolding

- **`src/server.ts`** - minimal real entry point. No OPC-UA server logic yet - exposing this cell's own robot/controller state as a real OPC-UA address space lands in a later pass.
- **`package.json`** - project metadata, no runtime dependencies yet.
- **`build.sh` / `build.bat`** - `npm install && npm run build`.
- **`dev.sh` / `dev.bat`** - run against source directly (no build step) for local development.
