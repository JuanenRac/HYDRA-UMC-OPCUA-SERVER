<!-- =============================================================================
HYDRA-UMC-OPCUA-SERVER - OPC-UA address space of the robot roster
Copyright (C) JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
GPL-3.0-or-later - see LICENSE
============================================================================= -->

<p align="center">
  <img src="images/HYDRA_UMC_BANNER.svg" alt="HYDRA-UMC-OPCUA-SERVER banner" width="100%">
</p>

# 🏭 HYDRA-UMC-OPCUA-SERVER

<p align="center"><a href="README.md">🇺🇸 English</a> | <a href="README_spa.md">🇪🇸 Español</a> | <a href="README_fra.md">🇫🇷 Français</a> | <a href="README_ita.md">🇮🇹 Italiano</a> | <a href="README_deu.md">🇩🇪 Deutsch</a> | 🇨🇳 <b>简体中文</b> | <a href="README_jpn.md">🇯🇵 日本語</a> | <a href="README_por.md">🇵🇹 Português</a></p>

### 🛠️ 将 HydraState 对象映射到标准化 OPC-UA 地址空间

<p align="center">
  <img src="https://img.shields.io/badge/License-GPL%203.0--or--later-blue.svg" alt="GPL 3.0 or later">
  <img src="https://img.shields.io/badge/Standard-OPC--UA-orange.svg" alt="Standard">
  <img src="https://img.shields.io/badge/Feature-Address%20Space%20Modeling-blue.svg" alt="Feature">
  <img src="https://img.shields.io/badge/Tests-354%20passing-2ea44f.svg" alt="Tests">
  <img src="https://img.shields.io/badge/Version-0.3.4-0f6cbd.svg" alt="Version">
  <img src="https://img.shields.io/badge/Maturity-functional-0F6CBD.svg" alt="Maturity">
</p>

---

**诚实核查 - 今天真正能运行的部分：** OPC-UA 服务器与地址空间映射(`src/server.ts`)都是真实的并经过测试(`tests/server.test.ts`、`tests/security.test.ts`、`tests/security-policy.test.ts`, `tests/robotSource.test.ts`, `tests/robotSource.integration.test.ts` 共 354 个测试通过)——而且这些都是真正的协议级测试：`tests/server.test.ts` 使用一个真实的 `OPCUAClient`(node-opcua 自身的客户端，也是 UAExpert/Ignition 会使用的同一个库)通过真实的二进制协议、在一个真实的 TCP 端口上进行连接；`tests/security-policy.test.ts` 证明了未加密的 `SecurityPolicy.None` 会话默认确实会被拒绝(只有通过明确的 `OPCUA_ALLOW_INSECURE=1` 逃生开关才会被接受)。以下是有意推迟的部分，而非意外发现的缺口：按机器人划分的树（`Robot_<id>`）会跟随 HYDRA-UMC-SERVER 报告的名单（使用令牌或账户轮询，参见 `.env.example`），但地址空间的其余部分仅在启动时构建一次；目前只有读写操作经过了端到端测试，OPC-UA 订阅功能尚未测试；而 Pub/Sub(路线图第 1 阶段)仍未实现，因为目前还没有客户端依赖它。具体推迟了哪些内容以及原因，请见 `mejoras_futuras.txt` 的完整清单；具体已交付的内容请见 `CHANGELOG.md`。

---

> **安全与安防现状:**本生态系统不是经认证的安全系统。目前尚无硬件 E-STOP 通路,没有由固件强制执行的限位或联锁;运动指令仅在一台 3D 打印机和一台贴片机上驱动过真实机器(未在 CNC 或激光机上),这里的任何停止都不是安全功能;固件映像使用 CRC-32 和 Ed25519 签名校验,发布构建会拒绝已公开的开发密钥(中继之后的 URTC 引导程序不再使用共享密钥:主板用公钥表校验 Ed25519 记录,扩展板只有在主板确认了该确切映像之后才会安装它);TLS 与双向 TLS 均为可选项,默认关闭;自制电路板尚未组装或测试。在依赖此处任何说法来保障人身安全之前,请先阅读[安全基线](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/SECURITY_BASELINE.md)和[威胁模型](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/THREAT_MODEL.md)。

---

## 📋 速览

| | |
|---|---|
| 版本 | `0.3.4` |
| 成熟度 | 可用 |
| 测试 | 354 (`npm test`) |
| 技术栈 | Node.js / node-opcua / OPC-UA address space |
| 目标 | HYDRA-UMC 工作单元的 Raspberry Pi CM5 |
| 真实硬件 | 不适用：这里的内容不在硬件上运行 |

**跳转：** [概述](#-概述) · [架构](#-架构) · [配置](#-配置) · [快速开始](#-快速开始) · [测试](#-测试) · [仓库结构](#-仓库结构) · [相关项目](#-相关项目)

## 🚦 项目状态

每一行是本仓库的一个部分，灯号表示它今天做到了哪一步。内容依据仓库能够展示的证据（测试、构建、运行），而不是计划。

🟢 已完成并验证 · 🟡 可用，有已知限制 · 🟠 部分完成或尚未验证 · 🔴 未完成或不可用 · ⚪ 不适用

| 领域 | 状态 | 在这里的含义 |
|---|---|---|
| 软件 | 🟡 | 主要用途可用；本 README 中的诚实性检查列出了仍然缺少的内容 |
| 测试 | 🟢 | 354 项自动测试，每次变更都会运行 |
| 真实硬件 | ⚪ | 不适用：这里的内容不在硬件上运行 |
| 接口与协议 | 🟡 | 提供的路由或消息已有文档，并用客户端测试过；尚未被所有客户端使用 |
| 集成 | 🟡 | 其消息和路由已对照 SDK 的共享契约检查；尚未与真实设备一起运行 |
| 安全性 | 🟡 | 访问控制、输入限制或签名已实现并在计算机上测试；项目之外无人审查过 |
| 部署 | 🟠 | 已作为发布版本公开；在干净机器上安装有文档，但没有记录 |
| 运维 | 🟡 | 以 Prometheus 文本格式提供 /metrics 和健康摘要；尚未接入监控面板 |
| 设备协议 | 🟠 | 使用其设备的协议；仅用仿真和模拟器检查过，从未对真实机器检查 |
| 文档 | 🟢 | 八种语言的 README，每次变更都会与清单核对 |

## 🎯 概述

**HYDRA-UMC-OPCUA-SERVER** 是网关的核心工业建模模块。它将内部的动态
HydraState（JSON）转换为一个结构化的、可发现的 OPC-UA 地址空间。

它使工业自动化软件（如 Ignition、Siemens TIA Portal 或 Rockwell
FactoryTalk）能够浏览、读取和写入机器人变量，就像它们是标准的 PLC
标签一样。

### 关键特性：
* 🛠️ **动态信息建模：** 根据活跃的机器人和工具自动生成 OPC-UA 树。
* 🔄 **机器人列表与两个标志：** 机器人列表（带有 `Name` 和 `Online` 的 `Robot_<id>` 对象）是只读的；`SwarmOnline` 和 `MaintenanceMode` 也是只读的（写入对系统其余部分没有效果，因此被拒绝）；在列表轮询第一次读取成功之前，`SwarmOnline` 为 `BadWaitingForInitialData`。没有任何节点控制关节或执行器。
* 🧭 **带类型的模型、角色和实时信号:** 单元是 `HydraCellType`,每个机器人是 `Objects/Robots` 文件夹下的 `HydraRobotType`(命名空间 1 中的 NodeId 不变;模型就是文件 `nodeset/HydraUmc.NodeSet2.xml`,由测试保证与代码一致)。`Online` 只是操作员界面的开关;`Live` 表示机器人是否在 `HYDRA_UMC_OPCUA_LIVE_WINDOW_MS` 内向 HYDRA-UMC-SERVER 发送过补丁,`LastUpdate` 表示时间,这需要 `HYDRA_UMC_OPCUA_SOURCE=stream`(用 WebSocket 代替轮询),否则为 `BadWaitingForInitialData`。会话带有 OPC UA 角色:匿名是 `Anonymous`,查看者是 `Observer`,管理员还有 `ConfigureAdmin`;没有任何角色可以写入。*(已用 node-opcua 客户端试过,从未在 SCADA 上验证)*
* 🫀 **按存活报告判定在线（默认关闭）：** 设置 `HYDRA_UMC_OPCUA_LIVENESS=1`（轮询模式）后，`Online` 只有在服务器的 `GET /api/robots/liveness` 报告 `live` 时才为真，设置里的 `online` 开关打开并不算数；`stale`、`unknown`、未列出的机器人以及无法读取的报告都不算在线。*（已实现，已对模拟服务器测试）*
* 🔖 **版本化命名空间与稳定的 NodeId：** 真实、明确的命名空间 URI，以及明确的字符串 NodeId——地址空间的更新不会悄悄改变客户端所依赖的路径。*(已实现)*
* 🔐 **按会话的写入授权：** 真实、动态的检查，区分匿名会话与已认证会话——并非每个客户端默认都能获得写入权限。*(已实现)*
* 📡 **订阅支持：** 使用 OPC-UA 发布-订阅机制实现高效的数据更新。*（已端到端测试：真实订阅会送达数据变更通知）*
* 🩺 **运维（均为可选）：** `OPCUA_HEALTH_PORT` 启动一个独立的监听器（除非 `OPCUA_HEALTH_HOST` 另有指定，否则仅回环），提供 `GET /health` 与 `GET /metrics`（会话、订阅、登录失败、机器人、能否读取名册）；在无法读取名册期间，机器人的 `Online` 变量为 `false` 且质量为 Uncertain，而不是单纯的 `false`；`OPCUA_VIEWER_USERNAME`/`OPCUA_VIEWER_PASSWORD` 增加只读账户，匿名会话默认被拒绝，除非设置 `OPCUA_ALLOW_ANONYMOUS=1`；名册设置也接受整个生态系统通用的 `HYDRA_UMC_SERVER_*` 名称。全部默认关闭或保持不变。 *(已实现)*
* 🛡️ **加密：** 每个真实会话都要求 Signed 或 Signed+Encrypted（Basic256Sha256、Aes128_Sha256_RsaOaep 或 Aes256_Sha256_RsaPss）——未加密的 `SecurityPolicy.None` 连接会被真正拒绝,而不仅仅是不建议使用。

## 🧩 在 HYDRA-UMC 中的角色

**HYDRA-UMC-OPCUA-SERVER** 把 `HYDRA-UMC-SERVER` 的机器人列表发布为 OPC-UA 地址空间，供 SCADA 和自动化软件浏览。会话带有 OPC UA 角色，任何角色都不能写入：没有任何节点控制关节或末端执行器。

> **平台：** 本 README 中的 CM5 指的是目前正在运行的试验台；HYDRA-UMC 的目标平台是 NVIDIA Jetson Orin NX 16 GB，这是尚未制造或测试的设计。

## 🏛️ 架构

<p align="center">
  <img src="images/architecture.svg" alt="HYDRA-UMC-OPCUA-SERVER architecture" width="100%">
</p>

<details>
<summary>图表的文本版本（Mermaid）</summary>

```mermaid
flowchart LR
    API["Hydra Internal API"] --> MAP["OPC-UA Mapper"]
    MAP --> SPACE["Address Space Tree"]
    SPACE --> TAGS["Standardized PLC Tags"]
    TAGS --> CLIENT["External PLC / SCADA"]
```

</details>

### 架构与设计决策

* **为何这是 HYDRA-UMC-GATEWAY-INDUSTRIAL 的兄弟项目，而非子模块。** 每个协议适配器都是可独立部署/重启的进程——一次 OPC-UA 客户端库问题永远不会导致与其并行运行的 MQTT 或 MTConnect 适配器宕机。
* **为何是一个 OPC-UA 地址空间，而非一个扁平的 REST 透传。** OPC-UA 客户端（SCADA/历史数据库）期望的是一个真正的、可浏览的、带类型节点的地址空间——一个扁平的 REST 透传技术上可以暴露数据，但完全违背了使用 OPC-UA 协议的初衷。
* **为何入口点今天只打印身份/版本，在健康检查监听器启动后才退出。** 处于脚手架（scaffolding）阶段，与父项目自身 README 中的理由相同——一个真正的网关本质上是长期运行的，因此证明该进程能够保持运行是真正的第一个里程碑。
* **这如何融入生态系统的其余部分。** 作为 HYDRA-UMC-GATEWAY-INDUSTRIAL 下的同级服务——将 HYDRA-UMC-SERVER 自身的状态转换为一个真实的 OPC-UA 地址空间。
* **真实的协议级测试，而不仅仅是编译检查。** `tests/server.test.ts` 使用真实的 `OPCUAClient`（node-opcua 自带的客户端，与 UAExpert/Ignition 使用的是同一个库）通过真实的二进制协议、在真实的 TCP 端口上连接真实的 `OPCUAServer`——打开会话、按路径浏览/读取 `SwarmOnline`/`ActiveRobotCount`，并确认客户端发出的写入操作既反映在回读的值中，也反映在服务器端状态中。
* **为何使用明确的字符串 NodeId，而非 node-opcua 自动分配的数字 NodeId。** 数字 NodeId 按创建顺序分配——在代码中把新的 DataItem 插入到已有 DataItem 之前，会悄悄将其重新编号，导致任何硬编码了旧编号的工业客户端出现故障。像 `s=HydraNode_1.SwarmOnline` 这样的显式 NodeId，不会仅仅因为地址空间代码的结构发生变化，就在客户端下方发生偏移。
* **为何 `SpindleTemp` 使用 `timestamped_get`，而不是其他变量所用的更简单的 `get()`。** `get()` 会自动为每次读取盖上当前时间戳——这对实时变化的值没有问题，但对于变化缓慢的值来说却并不诚实（主轴不会在两次轮询之间重新升温）。`timestamped_get` 返回一个真正的 `DataValue`，带有明确的 `sourceTimestamp`，追踪该值实际最后一次变化的时间，这正是 OPC-UA 历史数据库所依赖的真实语义。
* **`SpindleTemp` 的真实数据源断开连接后会发生什么。** 最后一个真实值仍会继续提供——绝不隐藏，也绝不重置——但其 `statusCode` 会从 `Good` 降级为 node-opcua 自身真实的标准状态码 `UncertainLastUsableValue`("Whatever was updating this value has stopped doing so"，意为"原本更新该值的机制已经停止运作")，`sourceTimestamp` 也会继续指向真实的最后观测时刻，而不是"现在"。一次通过正确认证、加密的会话绝不会改变这一点——它认证的是客户端本身，而不是数据的新鲜度。
* **为何写入授权按会话进行（`isUserWritable`），而非使用静态的访问级别标志。** 静态的 `userAccessLevel` 无法区分一个客户端的会话与另一个客户端的会话——它对每个连接都是相同的。在变量节点上重写 `isUserWritable(context)` 是 node-opcua 自身文档化的机制，用于实现一个真正按会话变化的检查，真实到足以用两个不同的真实客户端身份进行测试。

有意推迟的内容及原因：按机器人划分的动态地址空间树（目前是静态的，仅在启动时构建一次——之后新增的机器人需要重启才会出现）；以及路线图中的 Pub/Sub 事项（尚未实现——目前没有客户端依赖它）。

## 🖼️ 屏幕截图

在测试台上使用虚构的示例数据截取，背后没有真实的安装。

<p align="center">
  <img src="images/screenshots/browse.png" alt="OPC UA 地址空间" width="100%">
</p>

<p align="center"><em>同一台计算机上的测试客户端浏览服务器的地址空间。</em></p>

## ⚙️ 配置

监听端口首先从 `HYDRA_UMC_OPCUA_PORT` 读取（默认 4840）。共享的 `PORT` 仍可作为最后手段并会打印警告，这样多个服务共用的环境文件就不会意外把服务器移到另一个服务的端口上；已设置但不是有效端口的值会终止启动，容器健康检查遵循相同的顺序。 历史访问默认关闭。`HYDRA_UMC_OPCUA_HISTORY=1` 将其打开，`HYDRA_UMC_OPCUA_HISTORY_URL` 指向 HYDRA-UMC-DATALAKE（若它有读取令牌，再设置 `HYDRA_UMC_OPCUA_HISTORY_TOKEN`），`HYDRA_UMC_OPCUA_HISTORY_MAP` 是把变量映射到序列的 JSON 文件；只有被映射的变量才响应 HistoryRead，匿名会话会被拒绝，除非设置 `HYDRA_UMC_OPCUA_HISTORY_ANONYMOUS=1`，一次读取最多取 `HYDRA_UMC_OPCUA_HISTORY_MAX_POINTS` 个点（默认 10000）。没有任何内容变为可写。 处理后的历史同样默认关闭：`HYDRA_UMC_OPCUA_HISTORY_AGGREGATES=1` 使其响应 Average、Minimum、Maximum、Count 和 Interpolative（每次读取最多 `HYDRA_UMC_OPCUA_HISTORY_MAX_INTERVALS` 个区间，默认 1000；加上 `HYDRA_UMC_OPCUA_HISTORY_USE_DATALAKE_WINDOWS=1` 后，读取（正向或反向）的平均值、最小值、最大值和计数取自 data lake 的窗口和汇总，无法回答时使用原始点；此时点已被汇总替换的区间显示为不确定（Uncertain），而不是空），`HYDRA_UMC_OPCUA_HISTORY_EVENTS=1` 加上 `HYDRA_UMC_OPCUA_HISTORY_EVENTS_MAP`（按对象列出限值规则的 JSON 文件）使其响应由已存序列推导出的事件历史。 设置 `HYDRA_UMC_OPCUA_LIVENESS=1`（默认关闭，仅轮询模式）后，`Online` 跟随 HYDRA-UMC-SERVER 的 `GET /api/robots/liveness`，而不是设置里的 `online` 开关：只有服务器报告 `live` 时机器人才在线；`stale`、`unknown`、报告中未列出的机器人以及无法读取的报告都按不在线处理。

新增三项功能，默认全部关闭。`HYDRA_UMC_OPCUA_METHODS=1` 仅为管理员会话增加方法 `StartJob` 和 `AbortJob`：每次调用先写入 HYDRA-UMC-DATALAKE 的审计记录，再询问 HYDRA-UMC-CONNECTOR-HUB 的能力门，最后才交给 HYDRA-UMC-JOB-DISPATCHER；任何一步被拒绝，调用即告结束（`HYDRA_UMC_OPCUA_GATE_URL`、`_JOBS_URL`、`_AUDIT_URL` 及其令牌；`HYDRA_UMC_OPCUA_METHODS=1` 时，若未将 `HYDRA_UMC_OPCUA_ESTOP_URL` 指向 HYDRA-UMC-ORCHESTRATOR 的急停状态，服务器将拒绝启动；该状态在每次调用前读取，急停未解除则拒绝调用）。`HYDRA_UMC_OPCUA_FAULTS_URL` 根据控制器的活动故障构建报警 `McuAlarm` 和 `UrtcAlarm`（Alarms and Conditions）。`HYDRA_UMC_OPCUA_BRIDGES=1` 把移动桥接（amr、uav、droids）显示为 `Bridge_<名称>` 对象。`docs/adapter-manifest.json` 为连接器中心描述该服务器。

## 🚀 快速开始

需要 Node.js 22.13 或更高版本及 npm。

```bash
npm install
npm test
npm run build
npm start
```

## 🧪 测试

运行 `npm test` 会执行 354 个自动测试。 不需要硬件，也不需要这台机器以外的任何东西。

CI 运行 `HYDRA_UMC_CI=1 python tools/ci_validate.py`，检查清单、文档、八个 README 和图片。

## 🏗️ 构建与发布

### 前提条件
- [Node.js](https://nodejs.org/)（建议 v22.13 或更高版本）
- npm

### 安装
```bash
npm install
```

### 开发模式
使用 `tsx` 直接运行 OPC-UA 服务器（无需打包器）：
- **Windows：** 双击 `dev.bat` 或运行 `npm run dev`
- **Linux/Mac：** 运行 `./dev.sh` 或 `npm run dev`

### 生产构建
使用 esbuild 将服务器打包为单个可部署文件：
- **Windows：** 双击 `build.bat` 或运行 `npm run build`
- **Linux/Mac：** 运行 `./build.sh` 或 `npm run build`

然后启动它：
```bash
npm start
```

服务器监听 `0.0.0.0:4840`（IANA 注册的默认 OPC-UA 端口），端点为
`opc.tcp://<host>:4840/HYDRA-UMC-OPCUA-SERVER`——将任何 OPC-UA 客户端
（UAExpert、Ignition、Siemens TIA Portal……）指向该端点即可浏览地址
空间。

### 版本管理
`npm run build` 只负责打包服务器。版本只由 `python tools/hydra_project_tool.py bump`（通过 `bump_manifest_version.py`）提升。

## 📂 仓库结构

<p align="center">
  <img src="images/repository-structure.svg" alt="Repository structure of HYDRA-UMC-OPCUA-SERVER" width="100%">
</p>

<details>
<summary>目录树的文本版本</summary>

```text
HYDRA-UMC-OPCUA-SERVER/
├── src/                       源代码（Node/TypeScript —— 模型、服务器、映射器）
├── tests/                     Vitest 测试套件——服务器与安全行为
├── docs/                      OPERATIONS.md: 集成人员运行、连接并安全暴露此服务器所需的内容
├── nodeset/                   HydraUmc.NodeSet2.xml: 以 NodeSet2 文件表示的命名空间信息模型 (由 scripts/export_nodeset.ts 写出并校验)
├── images/                    README 横幅和截图
├── scripts/                   实用脚本 (bump-version.mjs、export_nodeset.ts)
├── tools/                     build_test.py (不改版本的构建检查)、ci_validate.py (CI 使用的清单/CHANGELOG/文档校验)、hydra_project_tool.py,以及共享的 _doc_policy.py 和 _readme_parity.py
├── .github/                   CI 工作流和 Issue 模板
├── mejoras_futuras.txt        完整、诚实地列出哪些内容被有意推迟及原因
├── CHANGELOG.md               每个版本的变更
├── Dockerfile                 容器镜像
├── build-test.sh              不修改内容的构建检查
├── build.sh                   构建并检查；从不改变版本
├── bump_manifest_version.py   同步清单版本
├── dev.sh                     开发模式
├── hydra-umc.project.json     清单：版本、成熟度、系列
├── package.json               包的元数据和脚本
└── test.sh                    运行测试
```

</details>

## 🗺️ 路线图与已知限制

**当前已知限制**

* **第一阶段：** OPC-UA 发布/订阅实现，用于高速数据交换和传统协议桥接。
* **第二阶段：** MQTT Broker 已作为独立仓库存在（[HYDRA-UMC-MQTT-BROKER](https://github.com/JuanenRac/HYDRA-UMC-MQTT-BROKER)）；面向海量 IoT 设备管理和高并发的集群仍在计划中。
* **第三阶段：** MTConnect 适配器已作为独立仓库存在（[HYDRA-UMC-MTCONNECT-ADAPTER](https://github.com/JuanenRac/HYDRA-UMC-MTCONNECT-ADAPTER)）；在此之外对多厂商 CNC 和 PLC 设备的集成仍在计划中。
* **第四阶段：** 完全符合 OPC UA Robotics 配套规范，并实现工业网关同步。

## 🌍 语言

本 README 和仓库文档提供八种语言：英语、西班牙语、德语、法语、意大利语、日语、中文和葡萄牙语（葡萄牙）。它们同时编写，并由 CI 检查八个文件拥有相同的章节和相同的链接。 本仓库没有自己的界面或消息目录，因此没有需要翻译的界面文字。

## 🔗 相关项目

本项目是同一作者(JuanenRac / Electro Hobby 3D)打造的 HYDRA-UMC 机器人生态系统的一部分。值得了解,因为某个请求实际上可能是关于这些项目之一,而非本仓库本身。

**父项目**
- **[HYDRA-UMC-GATEWAY-INDUSTRIAL](https://github.com/JuanenRac/HYDRA-UMC-GATEWAY-INDUSTRIAL)** — 具备真实指令白名单/背压控制层的、中继至工业协议的集成中枢;本仓库是其自身工业网关中一个具体协议适配器所属的父项目。

**兄弟项目** —— HYDRA-UMC-GATEWAY-INDUSTRIAL 自身工业网关中的其他协议适配器
- **[HYDRA-UMC-MQTT-BROKER](https://github.com/JuanenRac/HYDRA-UMC-MQTT-BROKER)** — 具备可选按客户端认证与主题 ACL 的真实 MQTT 代理。
- **[HYDRA-UMC-MTCONNECT-ADAPTER](https://github.com/JuanenRac/HYDRA-UMC-MTCONNECT-ADAPTER)** — 具备降级模式输出的真实 MTConnect `/probe` 与 `/current` XML 端点。

**直接相关**
- **[HYDRA-UMC-SERVER](https://github.com/JuanenRac/HYDRA-UMC-SERVER)** — 每个控制客户端真正通信的真实无头后端(REST/WebSocket) —— 本适配器所暴露状态的来源。

**生态系统中的其他项目**

*核心硬件与平台*
- **[HYDRA-UMC](https://github.com/JuanenRac/HYDRA-UMC)** — 机器人手臂主板设计——NVIDIA Jetson Orin NX 主机 + 双核 STM32H757(CM5 保留为试验台),目标是通过 CAN-OTA/SPI-OTA 协调最多 8 条工具臂(固件处于早期阶段,尚无已组装的电路板)。
- **[HYDRA-UMC-OS](https://github.com/JuanenRac/HYDRA-UMC-OS)** — 面向 CM5 的可复现 Raspberry Pi OS 产品层——只读代理、经过验证的配置/配置文件、WiFi 首次配网。
- **[HYDRA-UMC-SDK](https://github.com/JuanenRac/HYDRA-UMC-SDK)** — 每个桥接都据此校验自身指令的共享 JSON-Schema 契约与软件作业门限边界(并非经认证的安全功能)。
- **[HYDRA-UMC-CONNECTOR-HUB](https://github.com/JuanenRac/HYDRA-UMC-CONNECTOR-HUB)** — 面向外部机器连接器的声明式适配器清单注册与校验工具；把 SDK 自身的契约理念扩展到外部机器，而不取代工业网关类项目。

*核心后端与客户端*
- **[HYDRA-UMC-STUDIO](https://github.com/JuanenRac/HYDRA-UMC-STUDIO)** — 具有实时多机器人 3D 可视化的网页控制面板。
- **[HYDRA-UMC-SUITE](https://github.com/JuanenRac/HYDRA-UMC-SUITE)** — 面向多台服务器的桌面(PySide6)集群指挥中心，打包为独立可执行文件。
- **[HYDRA-UMC-ANDROID-CONTROL](https://github.com/JuanenRac/HYDRA-UMC-ANDROID-CONTROL)** — 具有生物识别登录和配对 Wear OS 伴侣应用的原生 Android 控制应用。
- **[HYDRA-UMC-IOS-CONTROL](https://github.com/JuanenRac/HYDRA-UMC-IOS-CONTROL)** — 具有实时 WebSocket 同步的 iOS/iPadOS 控制应用(SwiftUI)。
- **[HYDRA-UMC-DSI](https://github.com/JuanenRac/HYDRA-UMC-DSI)** — 面向机载 7 英寸 DSI 触摸屏的原生触控界面，直接嵌入 CM5 本体。
- **[HYDRA-UMC-EDITOR-URDF](https://github.com/JuanenRac/HYDRA-UMC-EDITOR-URDF)** — 将完成的模型推送到 STUDIO 自身目录的桌面版图形化 URDF 创建/编辑工具。
- **[HYDRA-UMC-EDITOR-STL](https://github.com/JuanenRac/HYDRA-UMC-EDITOR-STL)** — 桌面 STL 模型编辑器，在 HYDRA-UMC-EDITOR-URDF 编辑的同一模型目录中变换/替换/移除/添加真实部件。
- **[HYDRA-UMC-BRIDGE-AMR](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-AMR)** — 通过 VDA 5050 MQTT 发布者为 AGV/AMR 车队提供的协调边界(仅针对仿真车队测试)。
- **[HYDRA-UMC-BRIDGE-CNC](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-CNC)** — 具备 GRBL 状态/控制字节访问能力的高层 CNC 单元协调器(仅针对模拟器测试)。
- **[HYDRA-UMC-BRIDGE-DROIDS](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-DROIDS)** — 面向足式/人形机器人的协调边界,带有 Boston Dynamics Spot 指令发送器(仅针对模拟器测试)。
- **[HYDRA-UMC-BRIDGE-LASER](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-LASER)** — 读取 3 路钥匙/外壳/联锁 GPIO 信号的激光单元协调器(仅针对模拟芯片测试;无法使激光器上膛或发射)。
- **[HYDRA-UMC-BRIDGE-OPENPNP](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-OPENPNP)** — 面向 OpenPnP 贴片机板级流程的安全高层协调器。
- **[HYDRA-UMC-BRIDGE-PRINTER3D](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-PRINTER3D)** — 面向 Moonraker/Klipper 3D 打印机的安全协调边界，具备真实的受控作业指令。
- **[HYDRA-UMC-BRIDGE-ROS2](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-ROS2)** — 带有惰性导入 rclpy ROS 2 传输层的协调器(尚未在 ROS 2 环境中运行)。
- **[HYDRA-UMC-BRIDGE-UAV](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-UAV)** — 面向搭载摄像头的无人机的协调边界,带有 MAVLink 指令发送器(仅针对模拟器测试)。

*URTC 工具平台*
- **[URTC](https://github.com/JuanenRac/URTC)** — 面向实体 Universal Robot Tool Controller 板卡的固件，通过 CAN 总线支持 25 种以上工具配置。
- **[URTC-FLASHER](https://github.com/JuanenRac/URTC-FLASHER)** — 面向 URTC 板卡的桌面图形烧录工具，支持 CAN-OTA 以及全芯片 SWD/JTAG。
- **[URTC-TESTER](https://github.com/JuanenRac/URTC-TESTER)** — 面向 URTC 板卡的桌面实时 CAN 总线诊断工具，每种工具配置对应一个面板。
- **[URTC-WEB-STUDIO](https://github.com/JuanenRac/URTC-WEB-STUDIO)** — 通过 Web Serial API 实现的浏览器版 URTC-TESTER 替代方案，无需本地安装。
- **[URTC-GATEWAY](https://github.com/JuanenRac/URTC-GATEWAY)** — URTC CAN 总线前的网关：允许的标识符列表、速率限制和会话密钥；软件已在计算机上测试，尚未在真实总线上测试。

*视觉 AI 节点(Hailo-8)*
- **[HYDRA-UMC-VISION-NODE](https://github.com/JuanenRac/HYDRA-UMC-VISION-NODE)** — 面向 Hailo-8 视觉流水线的集成中枢，具备逐阶段的真实硬件就绪检测。
- **[HYDRA-UMC-DETECTION-HEF](https://github.com/JuanenRac/HYDRA-UMC-DETECTION-HEF)** — 具备 Hailo 架构/校验和安全加载验证的真实编译模型注册表。
- **[HYDRA-UMC-VISION-STREAMER](https://github.com/JuanenRac/HYDRA-UMC-VISION-STREAMER)** — 具备真实 HailoRT 集成边界的真实 GStreamer 流水线 + MediaMTX 配置生成器。
- **[HYDRA-UMC-VISUAL-SERVOING-API](https://github.com/JuanenRac/HYDRA-UMC-VISUAL-SERVOING-API)** — 以区域状态为授权条件的 Position-Based Visual Servoing 修正律;尚无摄像头位姿估计。
- **[HYDRA-UMC-SAFETY-ZONES](https://github.com/JuanenRac/HYDRA-UMC-SAFETY-ZONES)** — 从文件读取物体位置的 v0 区域入侵、校准新鲜度与 E-STOP 请求逻辑;没有检测器为其供数,也尚未连接任何物理 E-STOP。

*认知 AI 节点(Hailo-10)*
- **[HYDRA-UMC-COGNITIVE-NODE](https://github.com/JuanenRac/HYDRA-UMC-COGNITIVE-NODE)** — 面向 Hailo-10 认知流水线(LLM/VLA/语音编排)的集成中枢。
- **[HYDRA-UMC-VLA-ENGINE](https://github.com/JuanenRac/HYDRA-UMC-VLA-ENGINE)** — 面向 Vision-Language-Action 模型的真实动作 token 编解码与轨迹生成。
- **[HYDRA-UMC-VOICE-UI](https://github.com/JuanenRac/HYDRA-UMC-VOICE-UI)** — 具备受限、需确认的 Watch 中继的真实语音前端(VAD + 意图解析)。
- **[HYDRA-UMC-SEMANTIC-PLANNER](https://github.com/JuanenRac/HYDRA-UMC-SEMANTIC-PLANNER)** — 基于真实规则的任务分解，以及针对 MCU 错误码的语义化错误恢复。
- **[HYDRA-UMC-DOCS-QA](https://github.com/JuanenRac/HYDRA-UMC-DOCS-QA)** — 面向本生态系统自身 Markdown 文档的真实纯标准库 TF-IDF 文档检索。
- **[HYDRA-UMC-LOCAL-TECHNICIAN](https://github.com/JuanenRac/HYDRA-UMC-LOCAL-TECHNICIAN)** — 面向生态系统自身的本地、按策略门控的 AI 维护技师——观察、诊断并提出修复建议;两个最高风险等级目前特意尚未实现。

*编排与集群*
- **[HYDRA-UMC-ORCHESTRATOR](https://github.com/JuanenRac/HYDRA-UMC-ORCHESTRATOR)** — 具备真实 gRPC/Protobuf 健康报告契约与任务状态机的集成中枢。
- **[HYDRA-UMC-JOB-DISPATCHER](https://github.com/JuanenRac/HYDRA-UMC-JOB-DISPATCHER)** — 基于真实 HTTP API 的真实优先级任务队列，支持去重。
- **[HYDRA-UMC-NODE-HEALING](https://github.com/JuanenRac/HYDRA-UMC-NODE-HEALING)** — 具备重试/退避与身份不匹配检测的真实基于 gRPC 的车队健康看门狗。
- **[HYDRA-UMC-PATH-PLANNER-3D](https://github.com/JuanenRac/HYDRA-UMC-PATH-PLANNER-3D)** — 具备真实障碍物/工作空间碰撞校验的真实基于 RRT 的三维路径规划器。
- **[HYDRA-UMC-SWARM-SYNC](https://github.com/JuanenRac/HYDRA-UMC-SWARM-SYNC)** — 经过多单元收敛属性测试的真实 CRDT LWW-Element-Map 状态同步。

*数字孪生与仿真*
- **[HYDRA-UMC-TWIN](https://github.com/JuanenRac/HYDRA-UMC-TWIN)** — 面向数字孪生引擎的集成中枢，具备真实的版本兼容性同步契约。
- **[HYDRA-UMC-HIL-BRIDGE](https://github.com/JuanenRac/HYDRA-UMC-HIL-BRIDGE)** — 在仿真与真实硬件之间带有软件碰撞联锁的硬件在环路由器(未在真实硬件上测试)。
- **[HYDRA-UMC-PHYSICS-REPLICA](https://github.com/JuanenRac/HYDRA-UMC-PHYSICS-REPLICA)** — 面向真实 URDF 子集的真实正向运动学与关节限位校验。
- **[HYDRA-UMC-SYNTHETIC-DATA-GEN](https://github.com/JuanenRac/HYDRA-UMC-SYNTHETIC-DATA-GEN)** — 具备 YOLO/COCO 标注导出功能的真实程序化 2D 场景生成器。

*数据与分析*
- **[HYDRA-UMC-DATALAKE](https://github.com/JuanenRac/HYDRA-UMC-DATALAKE)** — 具备真实数据摄入/查询 HTTP API 的真实 sqlite3 时序数据存储。
- **[HYDRA-UMC-ANOMALY-DETECTOR](https://github.com/JuanenRac/HYDRA-UMC-ANOMALY-DETECTOR)** — 具备漂移监测能力的真实 FFT + 统计基线异常检测器。
- **[HYDRA-UMC-PRODUCTION-REPORTS](https://github.com/JuanenRac/HYDRA-UMC-PRODUCTION-REPORTS)** — 基于 DATALAKE 历史数据的真实 OEE/可用率计算，支持可复现的 CSV 导出。
- **[HYDRA-UMC-TELEMETRY-COLLECTOR](https://github.com/JuanenRac/HYDRA-UMC-TELEMETRY-COLLECTOR)** — 面向 DATALAKE 的真实 CAN/WebSocket 数据摄入管道，支持序列去重。

*辅助工具与生态系统运维*
- **[HYDRA-UMC-DASHBOARD-AI](https://github.com/JuanenRac/HYDRA-UMC-DASHBOARD-AI)** — 基于 DATALAKE/ANOMALY-DETECTOR 的智能摘要与异常高亮面板，具备诚实的统计回退机制。
- **[HYDRA-UMC-TOOL-CLI](https://github.com/JuanenRac/HYDRA-UMC-TOOL-CLI)** — 具备真实、稳定退出码契约的车队 CLI，是 HYDRA-UMC-SERVER 自身 API 的真实在线客户端。
- **[HYDRA-UMC-WATCH](https://github.com/JuanenRac/HYDRA-UMC-WATCH)** — 带有触觉提醒模式与配对手机语音中继的 WearOS 伴侣应用(尚未在实体手表上运行)。
- **[URTC-SMART-RACK](https://github.com/JuanenRac/URTC-SMART-RACK)** — 面向板卡安装机架的固件，具备真实的工具 ID 解码与 Smart Idle 预热逻辑。
- **[URTC-VISION-TOOL](https://github.com/JuanenRac/URTC-VISION-TOOL)** — 面向热成像/RGB 检测工具头的固件及真实 Python 视觉伴侣程序。
- **[HYDRA-UMC-UPDATER](https://github.com/JuanenRac/HYDRA-UMC-UPDATER)** — 发现、克隆并更新本生态系统中每个仓库的管理类桌面工具。
- **[HYDRA-UMC-OS-REBUILDER](https://github.com/JuanenRac/HYDRA-UMC-OS-REBUILDER)** —— 构建即刻可烧录、预装生态系统最新版本的 CM5 镜像的 Windows/Linux 桌面工具,具备类似 Raspberry Pi Imager 风格的首次启动 Wi-Fi/用户/SSH 配置。
- **[HYDRA-UMC-OPS-AGENT](https://github.com/JuanenRac/HYDRA-UMC-OPS-AGENT)** — 维护事件协调器：一个低权限的边缘角色采集经过脱敏的库存/健康快照，一个控制面角色以只读方式渲染它，并请求某个 AI 提供方给出诊断建议——从不应用补丁，也从不部署任何内容。
- **[HYDRA-UMC-DEV-SERVER](https://github.com/JuanenRac/HYDRA-UMC-DEV-SERVER)** — 可复现的开发主机（Raspberry Pi 5 / CM5），保存整个生态系统的源代码，并在持久队列下运行有界的构建/测试任务；这是专用的开发角色，明确区别于运行中的 CM5。

## 📚 文档

更多阅读：

* [生态系统的安全基线](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/SECURITY_BASELINE.md)
* [生态系统的威胁模型](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/THREAT_MODEL.md)
* [本仓库的更新日志](CHANGELOG.md)
* [本仓库的许可证](LICENSE.md)

## 🤝 参与贡献与社区

* 提交 pull request 之前，请运行 `HYDRA_UMC_CI=1 py -3 tools/ci_validate.py`（或 `HYDRA_UMC_CI=1 python3 tools/ci_validate.py`）：它必须输出 `CI_VALIDATION=PASS`。此检查不要运行 `build.sh` 或 `build.bat`；构建不是检查。
* 八个 README 由 HYDRA-UMC-DOCS 中的同一个源生成；请勿手工编辑。修改源文件，再用 `tools/make_readmes.py` 重新生成。
* 不要在 README 中声称尚未运行过的内容：属实时请写“仅模拟”或“尚未在硬件上试过”。
* 请参阅 [CONTRIBUTING.md](CONTRIBUTING.md)、[行为准则](CODE_OF_CONDUCT.md)、[SECURITY.md](SECURITY.md) 和 [SUPPORT.md](SUPPORT.md)。

## 👤 作者

**JuanenRac (Electro Hobby 3D)** · electrohobby3d@gmail.com

## 📜 许可证

GPL-3.0-or-later - [LICENSE](LICENSE).
