# 内容缺口审计 · AngloAmericanHistoryAtlas v0.1.0

> 审计日期：2026-12-26（Asia/Shanghai）  
> 代码基线：`21dd712`（`v0.1.0`，`release/win-unpacked` 即此版本构建）  
> 审计范围：内置数据、时间轴/搜索/详情/地点/事件流/历史地图；**仅报告与最小修复计划，未改 UI、业务代码或数据**。

> **实施后记（2026-12-26）**：本报告是修复前的基线；原 §1–§8 的 343 条统计保留作对照。其后已按用户指示在不重写 UI 的前提下实施 B/C 补强（数据 373 条 / 137 地点，所有关键地点 ≥5 条，事件流筛选、通称检索、稀疏年份跳转、三视角切换、About 背景阅读等）。最新实测与哈希见 `docs/ACCEPTANCE.md` §10，实施清单见文末 §9。

## 结论摘要

- **A 级（阻断稳定或验收）：0 项。** v0.1.0 可运行、可构建，既有验收和阅读均未发现稳定性阻断。
- **B 级（影响核心体验）：4 项。** 最严重的是默认 1700 首屏唯一事件点被 Cambridge 关键地点按钮遮住：在当前 2.470 缩放下，事件点圆心无法点击，Playwright 点击 1.5 秒超时；放大到 4.470 后才成功。另有无事件流筛选、稀疏时间轴空跳/空状态循环、通称/总览主题搜不到的问题。
- **C 级（内容深度）：8 项。** 343 条事件覆盖矩阵只有 **122/320** 个非空格；`OTHER` 全为 0，`BOTH` 仅 16 条；《大宪章》背景、英国 1807 年废除奴隶贸易法、工业革命总览等缺失；343 条全部为 `seed`、`verified=0`；现代事件总体占比不高（12.8%），但 2020–2025 明显偏密。
- **D 级（可选增强）：4 项。** 无历史疆域（已在 C 级单列）、无英国/美国/跨大西洋视角切换、初始低缩放隐藏 5 个英国关键地点标签、地点级代表点精度与重复英文标题等精度/整理问题。
- 建议修复顺序：**B-01 → B-03 → B-04 → B-02 → C-03/C-04/C-05 → 再补矩阵零格与来源核验**。B-01 只需改样式层级并补回归测试；B-03 是一个年份跳转回调的小改；其余内容补齐不需要重写 UI。

### 审计方法与证据

- 直接解析 `data/events.json`（343）、`places.json`（129）、`key_places.json`（16）、`countries.geojson`（177 个要素）与 `territories.geojson`（0 个要素），统计使用只读临时脚本，未写入项目数据。
- 只读运行 `release/win-unpacked/AngloAmericanHistoryAtlas.exe`（v0.1.0 构建，Playwright `_electron` + 隔离临时 profile）核对初始窗口、16 个地点标记位置/标签、全量中英文搜索、英国 7 个地点面板与“全部时间/当前窗口”切换、13 个预设、月/日粒度、事件详情字段及实际点击命中测试。未改动用户正在使用的已安装程序或其数据。
- 代码核对：`src/components/AtlasMap.tsx`、`EventStream.tsx`、`DetailPanel.tsx`、`SearchBox.tsx`、`Timeline.tsx`、`src/App.tsx`、`src/lib/filtering.ts`、`time.ts`、`src/styles.css`；既有测试见 `tests/e2e/atlas.spec.ts`、`tests/unit/`。
- 没有逐条访问 343 个来源页；“合理/无编造”仅指结构校验、重复检测与 20 条抽样的人工常识核对，不等同于来源核验。

### 口径

- 全部计数以事件的 `date_start` 分桶。时代区间按**左闭右开**处理：`1600–1700` 即 `[1600-01-01, 1700-01-01)`，依此类推，最后一段包含到 `2025-12-31`；实际数据中没有任何事件的 `date_start` 恰为 1700/1776/1815/1861/1914/1945/1991-01-01，所以边界取法不影响结果。
- 类别代码：`politics/war/treaty/economy/society/science/culture/disaster/rights/exploration`（10 类）。国家代码：`UK/US/BOTH/OTHER`。
- 所有数字对应 `v0.1.0` 提交的 `data/events.json`；与 `docs/ACCEPTANCE.md` 的 343/129/16/177 数据总量一致。

## 1. 事件覆盖矩阵

### 1.1 总量与各时代汇总

**343 条事件**；国家：**UK 144、US 183、BOTH 16、OTHER 0**。类别：politics 89、war 47、treaty 12、economy 23、society 26、science 33、culture 27、disaster 19、rights 60、exploration 7。

| 时代 | UK | US | BOTH | OTHER | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1600–1700 | 33 | 8 | 0 | 0 | **41** |
| 1700–1776 | 13 | 16 | 1 | 0 | **30** |
| 1776–1815 | 7 | 21 | 2 | 0 | **30** |
| 1815–1861 | 15 | 17 | 1 | 0 | **33** |
| 1861–1914 | 18 | 37 | 1 | 0 | **56** |
| 1914–1945 | 15 | 18 | 5 | 0 | **38** |
| 1945–1991 | 25 | 41 | 5 | 0 | **71** |
| 1991–2025 | 18 | 25 | 1 | 0 | **44** |
| **合计** | **144** | **183** | **16** | **0** | **343** |

### 1.2 各时代 × 国家 × 类别明细

#### 1600–1700（41 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 14 | 5 | 0 | 2 | 0 | 3 | 3 | 1 | 3 | 2 | 33 |
| US | 3 | 0 | 0 | 0 | 2 | 1 | 0 | 0 | 1 | 1 | 8 |
| BOTH | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 17 | 5 | 0 | 2 | 2 | 4 | 3 | 1 | 4 | 3 | **41** |

#### 1700–1776（30 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 3 | 3 | 0 | 1 | 2 | 2 | 2 | 0 | 0 | 0 | 13 |
| US | 8 | 3 | 0 | 0 | 0 | 3 | 1 | 0 | 1 | 0 | 16 |
| BOTH | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 12 | 6 | 0 | 1 | 2 | 5 | 3 | 0 | 1 | 0 | **30** |

#### 1776–1815（30 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 1 | 2 | 0 | 1 | 0 | 1 | 2 | 0 | 0 | 0 | 7 |
| US | 8 | 6 | 2 | 0 | 0 | 1 | 1 | 0 | 2 | 1 | 21 |
| BOTH | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 9 | 8 | 4 | 1 | 0 | 2 | 3 | 0 | 2 | 1 | **30** |

#### 1815–1861（33 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 1 | 1 | 0 | 3 | 2 | 2 | 1 | 1 | 4 | 0 | 15 |
| US | 6 | 1 | 0 | 2 | 0 | 1 | 1 | 0 | 6 | 0 | 17 |
| BOTH | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 7 | 2 | 1 | 5 | 2 | 3 | 2 | 1 | 10 | 0 | **33** |

#### 1861–1914（56 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 3 | 0 | 0 | 2 | 5 | 1 | 1 | 0 | 6 | 0 | 18 |
| US | 3 | 10 | 0 | 4 | 4 | 3 | 2 | 3 | 8 | 0 | 37 |
| BOTH | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 1 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 6 | 10 | 0 | 6 | 9 | 4 | 3 | 4 | 14 | 0 | **56** |

#### 1914–1945（38 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 3 | 6 | 1 | 0 | 1 | 1 | 1 | 0 | 2 | 0 | 15 |
| US | 2 | 3 | 0 | 1 | 2 | 3 | 2 | 0 | 3 | 2 | 18 |
| BOTH | 0 | 2 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 5 | 11 | 4 | 1 | 3 | 4 | 3 | 0 | 5 | 2 | **38** |

#### 1945–1991（71 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 6 | 1 | 0 | 1 | 4 | 3 | 3 | 2 | 4 | 1 | 25 |
| US | 9 | 2 | 1 | 2 | 0 | 5 | 3 | 3 | 16 | 0 | 41 |
| BOTH | 1 | 1 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 5 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 16 | 4 | 2 | 3 | 5 | 8 | 7 | 5 | 20 | 1 | **71** |

#### 1991–2025（44 条）

| 国家 | politics | war | treaty | economy | society | science | culture | disaster | rights | exploration | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UK | 8 | 0 | 1 | 1 | 2 | 1 | 3 | 1 | 1 | 0 | 18 |
| US | 9 | 0 | 0 | 3 | 1 | 2 | 0 | 7 | 3 | 0 | 25 |
| BOTH | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| OTHER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **时代合计** | 17 | 1 | 1 | 4 | 3 | 3 | 3 | 8 | 4 | 0 | **44** |

### 1.3 矩阵读数（C-01）

- 8×4×10 = **320 格，仅 122 格非零（38.1%）**；`OTHER` 在全部 8 个时代均为 0；`BOTH` 合计只有 16 条（各时代 0/1/2/1/1/5/5/1）。
- 明显的类别空档：**treaty** 缺 1600–1700、1700–1776、1861–1914（3 个时代为零）；**disaster** 缺 1700–1776、1776–1815、1914–1945；**exploration** 缺 1700–1776、1815–1861、1861–1914、1991–2025；**society** 在 1776–1815 为 0。
- 国家性空档：1861–1914 英国 `war=0`（美国 10）；1991–2025 的 `war` 仅剩 1 条 BOTH 的伊拉克战争（UK=0、US=0）。1600–1700 的 41 条中 UK 占 33 条，US 仅 8 条；1776–1815 反过来 US 21 / UK 7。
- 时间分布也不均：1700–1776 仅 30 条（1710 年代 0 条、最长连续空年 **1708–1720**）；1945–1991 为 71 条（20.7%）最高，1861–1914 为 56 条；1815–1861 仅 33 条且 `war=2`、`exploration=0`。

## 2. 关键事件是否缺失

“通称标题搜索”只按应用当前规则搜索 `title_zh` / `title_en`（不搜摘要）。`✅` 表示能搜到至少一个相关标题；`⚠️` 表示有具体事件但缺总览、通称搜不到或主题覆盖偏薄；`❌` 表示缺失。日期均为 `date_start`。

| 必查主题 | 实际可点击条目（节选 id / 日期） | 通称标题搜索 | 判定与说明 |
| --- | --- | --- | --- |
| 《大宪章》背景 | **无**；全部数据、摘要、标题均无 Magna Carta / 大宪章；最早事件是 1600-12-31 | `Magna Carta` 0；`大宪章` 0 | ❌ **缺失**。它属于 1600 年前背景，不能硬塞进 1600–2025 时间轴（见 C-03） |
| 光荣革命 | `glorious-revolution` 1688-11-05（William of Orange lands at Brixham）；`bill-of-rights-1689` 1689-12-16 | `光荣革命` 0；`Glorious Revolution` 0 | ⚠️ 有具体条目；中文摘要出现“光荣革命”，但标题和搜索都不命中通称 |
| 1707 联合法案 | `acts-of-union-1707` 1707-05-01（UK / politics / Edinburgh） | `联合法案` 1；`Acts of Union 1707` 1 | ✅ |
| 美国独立宣言 | `declaration-independence` 1776-07-04（US / politics） | `独立宣言` 1；`United States Declaration of Independence` 1 | ✅ |
| 美国宪法 | `constitutional-convention` 1787-05-25；`constitution-signed` 1787-09-17；另有权利法案与修正案 | `美国宪法` 1；`United States Constitution` 4（含修正案） | ✅ |
| 工业革命 | **无总览/命名条目**；实际相关：`watt-separate-condenser` 1769-01-05、`liverpool-manchester-railway` 1830-09-15、`great-exhibition` 1851-05-01 | `工业革命` 0；`Industrial Revolution` 0 | ⚠️ 部分；有零散技术和博览会条目，无“工业革命”总览（C-05） |
| 废除奴隶贸易 | **英国 1807 年《废除奴隶贸易法案》无条目**；相邻：`slave-trade-ban` 1808-01-01（美国禁止国际奴隶贸易）、`slavery-abolition-act` 1833-08-29（英国废奴法案） | `废除奴隶贸易` 0；`Slave Trade Act 1807` 0；`slave trade` 0 | ⚠️ 缺英国 1807 核心条目（C-04） |
| 美国内战 | **无总览条目**；9 条具体事件：`fort-sumter` 1861-04-12、`first-bull-run` 1861-07-21、`antietam` 1862-09-17、`emancipation-proclamation` 1863-01-01、`gettysburg-battle` 1863-07-01、`vicksburg-surrender` 1863-07-04、`shermans-march` 1864-11-16、`lee-surrenders` 1865-04-09、`lincoln-assassination` 1865-04-14 | `美国内战` 0；`American Civil War` 0；`Civil War` 只命中英国内战 1 条 | ⚠️ 具体条目充足，但无总览且通称搜索不可达 |
| 第一次世界大战 | `uk-declares-war-1914` 1914-08-04、`us-enters-wwi` 1917-04-06、`armistice-1918` 1918-11-11、`treaty-of-versailles-1919`、`representation-people-act-1918` 等共 5 条主题相关 | `第一次世界大战` 1（armistice 标题）；`World War I` 1（美国参战） | ✅ 有；但 1914–1918 核心军事/外交条数偏少，无总览 |
| 第二次世界大战 | `uk-declares-war-1939` 1939-09-03、`pearl-harbor` 1941-12-07、`us-declares-war-japan` 1941-12-08、`d-day-normandy` 1944-06-06、`hiroshima-atomic-bomb` 1945-08-06、`japanese-surrender` 1945-09-02、`ve-day` 1945-05-08 等 | `第二次世界大战` 0；`World War II` 0 | ✅ 具体条目充足；通称搜索不可达 |
| 民权运动 | `brown-v-board` 1954-05-17、`rosa-parks-bus-boycott` 1955-12-01、`march-on-washington` 1963-08-28、`civil-rights-act-1964` 1964-07-02、`voting-rights-act` 1965-08-06、`mlk-assassinated` 1968-04-04 等；含英国 `bristol-bus-boycott` 1963-04-30、`bloody-sunday-derry` 1972-01-30 | `民权运动` 0；`Civil Rights Movement` 0；`Civil Rights` 可命中 1964 法案 | ✅ 多个具体条目；无总览、运动通称搜不到 |
| 冷战 | `truman-doctrine` 1947-03-12、`marshall-plan` 1948-04-03、`berlin-airlift` 1948-06-24、`nato-founded` 1949-04-04、`cuban-missile-crisis` 1962-10-16；另有 `fall-of-saigon` 1975-04-30（未直接标冷战字样） | `冷战` 0；`Cold War` 0 | ⚠️ 偏薄：**没有朝鲜战争、越南战争、柏林墙、苏联解体**；1945–1991 `war` 总共仅 4 条（C-06） |
| 2001 后反恐 | `september-11-attacks` 2001-09-11（disaster）、`iraq-war-2003` 2003-03-20（BOTH / war）、`london-bombings-2005` 2005-07-07（disaster）、`boston-marathon-bombing` 2013-04-15（disaster） | `反恐` 0；`War on Terror` 0；`Afghanistan` 0 | ⚠️ 偏薄：没有阿富汗战争、本·拉登、ISIS 等；1991–2025 `war` 仅伊拉克一条（C-06） |
| 2025 现代事件 | `la-wildfires-2025` 2025-01-07（US / disaster / 5）、`trump-inauguration-2025` 2025-01-20（US / politics / 5）、`liverpool-premier-league-2025` 2025-04-27（UK / culture / 3）、`nyc-mayor-2025` 2025-11-04（US / politics / 4） | `2025` 标题只命中 2 条（wildfires、nyc-mayor）；另两条标题不含 2025 | ✅ 有 4 条可点击近期事件；均为 seed，结果类事件须优先复核（C-02） |

另外两项与“缺失”相关的事实：

- **通称/总览搜索是系统性缺口（B-04）**：`Industrial Revolution`、`Glorious Revolution`、`American Civil War`、`World War II`、`Civil Rights Movement`、`Cold War`、`War on Terror` 的中英文通称在事件标题中均为 0 命中。`Civil War` 反而只命中第一次英国内战，存在时代误判风险。目前搜索规则仅覆盖地点名/别名与**事件标题**（`src/lib/filtering.ts`），没有 `topics`/`keywords` 或总览条目。
- **重要修正不是“没东西可点”**：美国独立宣言、美国宪法、1707 联合法案、一战/二战的具体事件、民权运动、9·11/伊拉克战争都有可点击条目；问题是缺“总览/主题检索”以及若干标志性单独条目。

## 3. 关键地点

### 3.1 16 个关键地点与事件数

所有 16 个关键地点都是 `places.json` 中存在、`key_place=true` 的条目，在 `key_places.json` 中按固定顺序列出；每个地点的事件数均 ≥3（最少 3 条）。**16 个点的事件数合计 218，占 343 条的 63.6%**；其中 London 91（26.5%）与 Washington, D.C. 43（12.5%）合计 134 条（39.1%）。129 个地点中没有零事件地点。

**英国 7 个关键地点**

| 地点（中 / 英） | 事件数 | 坐标 (lat, lon) | 初始地图视野 | 初始低缩放标签 | 中文/英文可搜索 | 点击地点标记/搜索结果打开面板 |
| --- | ---: | --- | --- | --- | --- | --- |
| 伦敦 / London | 91 | 51.5074, -0.1278 | ✅ 在视野内 | 显示 | ✅ / ✅ | ✅ 已实际打开；全部 91 / 当前窗口 1 |
| 爱丁堡 / Edinburgh | 4 | 55.9533, -3.1883 | ✅ 在视野内 | 显示 | ✅ / ✅ | ✅ 已实际打开；全部 4 / 当前窗口 0 |
| 曼彻斯特 / Manchester | 5 | 53.4808, -2.2426 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ 已实际打开；全部 5 / 当前窗口 0 |
| 利物浦 / Liverpool | 3 | 53.4084, -2.9916 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ 已实际打开；全部 3 / 当前窗口 0 |
| 布里斯托 / Bristol | 3 | 51.4545, -2.5879 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ 已实际打开；全部 3 / 当前窗口 0 |
| 牛津 / Oxford | 3 | 51.7520, -1.2577 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ 已实际打开；全部 3 / 当前窗口 0 |
| 剑桥 / Cambridge | 3 | 52.2053, 0.1218 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ 已实际打开；全部 3 / 当前窗口 0 |

**美国 9 个关键地点**

| 地点（中 / 英） | 事件数 | 坐标 (lat, lon) | 初始地图视野 | 初始低缩放标签 | 中文/英文可搜索 | 点击打开面板 |
| --- | ---: | --- | --- | --- | --- | --- |
| 波士顿 / Boston | 13 | 42.3601, -71.0589 | ✅ 在视野内 | 显示 | ✅ / ✅ | ✅（E2E 实际点击标记） |
| 纽约 / New York City | 18 | 40.7128, -74.0060 | ✅ 在视野内 | 显示 | ✅ / ✅ | ✅（与全部地点共用同一标记/搜索回调） |
| 费城 / Philadelphia | 7 | 39.9526, -75.1652 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ |
| 华盛顿哥伦比亚特区 / Washington, D.C. | 43 | 38.9072, -77.0369 | ✅ 在视野内 | 显示（标签显示“华盛顿”） | ✅ / ✅ | ✅ |
| 芝加哥 / Chicago | 5 | 41.8781, -87.6298 | ✅ 在视野内 | 显示 | ✅ / ✅ | ✅ |
| 洛杉矶 / Los Angeles | 7 | 34.0522, -118.2437 | ✅ 在视野内 | 显示 | ✅ / ✅ | ✅ |
| 旧金山 / San Francisco | 6 | 37.7749, -122.4194 | ✅ 在视野内 | 显示 | ✅ / ✅ | ✅ |
| 詹姆斯敦 / Jamestown, Virginia | 4 | 37.2089, -76.7778 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ |
| 葛底斯堡 / Gettysburg, Pennsylvania | 3 | 39.8309, -77.2311 | ✅ 在视野内 | **隐藏**（圆点可见） | ✅ / ✅ | ✅ |

### 3.2 实测结果与问题

- **初始视野内：16/16。** 只读运行使用默认窗口（1480×940 量级）与初始地图缩放 **zoom 2.470**、中心 `-62.2500,44.7138`。16 个关键地点标记的中心点全部落在 `map-stage` 矩形内部；`tests/e2e/atlas.spec.ts` 首测也独立断言 16 个点在舞台内。
- **可搜索：16/16 中英文都命中。** 对全部 16 个地点分别用 `name_zh` 与 `name_en` 填入搜索框，`search-result-place-<id>` 全部出现；地点名/别名均纳入搜索（`filtering.ts` 的 `searchAtlas`）。例如 London/伦敦、Edinburgh/爱丁堡、Manchester/曼彻斯特、Liverpool/利物浦、Bristol/布里斯托、Oxford/牛津、Cambridge/剑桥。
- **面板：全部可开。** 7 个英国关键地点逐一从搜索结果打开 `place-detail`：标题中英文正确，`全部时间` 条目数与上表一致，切到 `当前窗口` 后 London 为 1、其余 6 个为 0 且出现“当前窗口内，这里没有事件”空状态；切回 `全部时间` 恢复原数。世界地点面板默认 `placeScope='all'`（`src/App.tsx:39`），`DetailPanel.tsx:264-285` 有两个 `aria-pressed` 切换按钮；`place-scope-all` / `place-scope-current` 状态与列表同步。既有 E2E 还实际点击了 `key-place-boston` 标记及 London/Boston 搜索结果。其余 9 个美国关键地点与英国 7 个共用同一 `onSelectPlace` 回调与同一 `place-detail` 模板。
- **但初始标签并非全部显示（D-02）**：`PRIORITY_PLACE_IDS`（`AtlasMap.tsx:48-57`）只含 London、Edinburgh、Boston、New York、Washington、Chicago、Los Angeles、San Francisco。初始 zoom 2.470 低于 `LOW_ZOOM_THRESHOLD=4.5`，CSS `.map-shell.is-low-zoom .key-place-marker[data-priority='false'] .key-place-label` 隐藏标签（`styles.css:1811-1821`）。因此 **Manchester、Liverpool、Bristol、Oxford、Cambridge 5 个英国关键地点虽有金色圆点、可悬停显示、可点击、可搜索，但初始画面看不到名称**；美国一侧还隐藏 Philadelphia、Jamestown、Gettysburg，共 8 个标签隐藏。鼠标悬停/键盘聚焦时标签会恢复。
- **地点标签与事件点层级冲突（B-01）**：默认 1700 窗口唯一事件点 `event-marker-john-dryden-death` 落在 London；它与 Cambridge 关键地点按钮在屏幕上重叠。见 §6.1 的实测。

## 4. 数据质量抽查

### 4.1 结构、来源与重复

| 检查项 | 结果 |
| --- | --- |
| 事件总数 | 343；id 唯一数 343；标题中文/英文唯一数各 342 |
| 缺 `source_url` | **0**（343 条均为非空字符串） |
| 缺 `source_title` / `summary_zh` / `title_zh` / `title_en` / `place_id` | 0 / 0 / 0 / 0 / 0 |
| `source_status` | **seed 343，verified 0** |
| 来源 URL 质量 | 343 条格式均为合法 `https://en.wikipedia.org/...`；338 个唯一 URL；无效协议/非 en.wikipedia.org = 0（可达性未逐条访问） |
| 复用来源 URL | 5 组、每组 2 条：Isaac Newton（1669 任职 / 1727 逝世）、George Washington（1732 出生 / 1799 逝世）、Queen Victoria（1837 即位 / 1901 逝世）、Alexander Graham Bell（1847 出生 / 1876 电话专利）、Montgomery bus boycott（1955 开始 / 1956 结束）。属同一人物/主题的合理复用，不是重复事件 |
| 日期合法性 | 0 条非法/越界；`date_start` 范围 1600-12-31 至 2025-11-04；`date_end` 7 条（含法国印第安战争、七年战争、敦刻尔克、不列颠空战、伦敦大轰炸、柏林空运、马岛战争），均 `date_end ≥ date_start` |
| 坐标/地点 | 0 个未知 `place_id`；343/343 的 `lat/lon` 与所属 `places.json` 地点坐标逐条相等，未发现事件坐标超出所属地点基准点；129 个地点全部至少 1 条事件 |
| 取值域 | 无未知 `category`/`country`；`importance` 仅 3/4/5（分别 15/142/186，1–2 级为空）；`active_from`/`active_to` 16 个地点全为 `null` |
| 重复事件 | 无相同 id；无相同 `date_start + title_en`；无相同 `date_start + place_id + title_en`；**343 条事件的 `date_start` 互不相同**（343 个不同日期）。同英文标题 1 组：`montgomery-boycott-ends`（1956-12-20）与 `rosa-parks-bus-boycott`（1955-12-01）都叫“Montgomery bus boycott”，中文标题分别为“蒙哥马利巴士抵制结束”和“罗莎·帕克斯拒绝让座”；同一中文标题 1 组：“英国对德国宣战”分别用于 1914、1939 两条（英文标题不同）。均为不同事件，但搜索显示略歧义（D-04） |
| 范围事件/字段缺口 | 343 条均有完整中英文标题、中文摘要、类别、重要度、来源 title/url；无可判定的结构缺失（`isHistoryEvent` 全部通过） |

### 4.2 20 条随机抽样（人工合理性检查）

抽样方法：对 `events.json` 使用固定种子 `20261226` 做 Fisher–Yates 洗牌后取前 20 条，再按日期排序（可复现；不按主题挑选）。结论只判断“日期/地点是否与通称史实相符、坐标是否为对应地点”，不替代来源页核验。20 条 sources 均为 `https://en.wikipedia.org/...`，都有非空摘要。坐标列均为事件自带的 lat, lon，且与地点表相等。

| # | 事件（id） | 日期 | 国家·类别 | 地点（lat, lon） | 抽查结论 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 弗吉尼亚议会首次开会（`house-of-burgesses`） | 1619-07-30 | US·politics | Jamestown (37.2089, -76.7778) | 合理：1619-07-30 在詹姆斯敦教堂开会 |
| 2 | 第一次英国内战爆发（`first-english-civil-war`） | 1642-08-22 | UK·war | Nottingham (52.9548, -1.1581) | 合理：查理一世在诺丁汉升王旗；城市中心点 |
| 3 | 安妮女王即位（`anne-accession`） | 1702-03-08 | UK·politics | London (51.5074, -0.1278) | 合理：威廉三世去世当日继位 |
| 4 | 《巴黎条约》签署（`treaty-of-paris-1783`） | 1783-09-03 | BOTH·treaty | Paris (48.8566, 2.3522) | 合理：结束美国独立战争的和约 |
| 5 | 詹纳实施牛痘接种（`jenner-vaccination`） | 1796-05-14 | UK·science | Berkeley (51.6839, -2.4536) | 合理：1796-05-14 为詹姆斯·菲普斯接种牛痘 |
| 6 | 英军焚烧华盛顿（`burning-of-washington`） | 1814-08-24 | UK·war | Washington, D.C. (38.9072, -77.0369) | 日期合理；城市中心点，非白宫/国会精确建筑坐标 |
| 7 | 《堪萨斯—内布拉斯加法案》签署（`kansas-nebraska-act`） | 1854-05-30 | US·politics | Washington, D.C. (38.9072, -77.0369) | 合理 |
| 8 | 《解放宣言》生效（`emancipation-proclamation`） | 1863-01-01 | US·rights | Washington, D.C. (38.9072, -77.0369) | 合理：生效日（签署在 1862-09-22） |
| 9 | 宪法第十四修正案生效（`fourteenth-amendment`） | 1868-07-09 | US·rights | Washington, D.C. (38.9072, -77.0369) | 合理：批准生效日 |
| 10 | 标准石油公司成立（`standard-oil-founded`） | 1870-01-10 | US·economy | Cleveland (41.4993, -81.6944) | 合理 |
| 11 | 贝尔获得电话专利（`telephone-patent`） | 1876-03-07 | US·science | Boston (42.3601, -71.0589) | 合理：专利日；地点为波士顿城市点 |
| 12 | 自由女神像落成（`statue-liberty-dedicated`） | 1886-10-28 | US·culture | New York (40.7128, -74.0060) | 日期合理；坐标是纽约市中心，**不是自由岛**（城市级代表点） |
| 13 | 第9066号行政命令签署（`executive-order-9066`） | 1942-02-19 | US·rights | Washington, D.C. (38.9072, -77.0369) | 合理 |
| 14 | 英国国民保健署成立（`nhs-founded`） | 1948-07-05 | UK·society | Manchester (53.4808, -2.2426) | 合理：当天在曼彻斯特 Park Hospital 启动；城市中心点 |
| 15 | 蒙哥马利巴士抵制结束（`montgomery-boycott-ends`） | 1956-12-20 | US·rights | Montgomery (32.3668, -86.3000) | 合理：最高法院判决后公交取消隔离、抵制结束 |
| 16 | 格林斯伯勒静坐抗议开始（`greensboro-sit-ins`） | 1960-02-01 | US·rights | Greensboro (36.0726, -79.7920) | 合理 |
| 17 | 弗利克斯伯勒化工厂爆炸（`flixborough-disaster`） | 1974-06-01 | UK·disaster | Flixborough (53.5990, -0.6810) | 合理：1974-06-01 事故 |
| 18 | “拯救生命”慈善演唱会（`live-aid`） | 1985-07-13 | BOTH·culture | London (51.5074, -0.1278) | 日期合理；实为伦敦 Wembley + 费城 JFK 两场，**只有伦敦一个落点**（多点事件仅一个坐标） |
| 19 | 《贝尔法斯特协议》签署（`good-friday-agreement`） | 1998-04-10 | UK·treaty | Belfast (54.5973, -5.9301) | 合理：1998-04-10 贝尔法斯特协议 |
| 20 | 乔治·弗洛伊德遭警察杀害（`george-floyd-murder`） | 2020-05-25 | US·rights | Minneapolis (44.9778, -93.2650) | 日期/城市合理；实际地点在市中心以南，坐标为城市中心点 |

**抽查小结**：20/20 的日期、国家、地点与类别未发现明显不合理；其中 5 条（#6、#12、#14、#18、#20）是城市中心代表点而不是精确事发建筑/场馆坐标，#18 还显示多地点事件只落一个点的数据模型限制。未发现“明显编造”的抽样条目；但 343 条全部 `seed`，这个结论不能推广成逐条核实。4 条 2025 年事件（`la-wildfires-2025`、`trump-inauguration-2025`、`liverpool-premier-league-2025`、`nyc-mayor-2025`）是数据截止边界附近的事实，尤其 2025-11-04 的纽约市选举结果，应先对外部来源复核再转为 verified。

### 4.3 现代事件是否占比过高

- **总体不高**：1991–2025 共 **44 条，占 12.8%**，对应 35/426 年（8.2% 的时间）；密度约为全期的 1.56 倍。2001 年以后 33 条（9.6%），2010 年以后 25 条（7.3%）。1991–2025 内部是 politics 17、disaster 8、war 1、exploration 0，仍不平衡。
- **但最近六年明显偏密**：2020–2025 共 **18 条（5.25% 的全部事件）**，只占 1.4% 的时间跨度；年均 3.0 条，是全期平均 0.81 条的约 **3.7 倍**。分十年：1990s 12、2000s 9、2010s 7、2020s 18。2020（5 条）、2022（4 条）、2024（3 条）、2025（4 条）集中，而 1601–1699 的 201 个空年提示早期与近期的资料密度严重不对称（同时也受近现代史料更丰富影响）。
- 结论：**不能简单说“现代事件总体过高”**；应记为“**2020–2025 近期簇过密、较早时代大面积空白**”的平衡问题（C-07）。不建议删除已有真实事件来压低比例；优先补早期缺口，并冻结 2020s 新增直到早期矩阵修复。

### 4.4 其他内容深度观察

- **时间覆盖密度**：426 个日历年中有事件的年份 225（52.8%），空年 201（47.2%）；147 年只有 1 条，57 年 2 条，仅 21 年有 3 条以上；最长连续空年 **1708–1720**；1710 年代是唯一 0 条的十年。事件日期共 343 个不同日、325 个不同月（仅占 5,112 个日历月的 6.36%）；全期平均 **0.81 条/年**。这对日/月粒度的使用体验有直接影响（§5）。
- **事件类型**：没有 OTHER 视角的条目，BOTH 只 16 条；例如 London 91 条中多数是英国事件，但包含少量 BOTH；Washington, D.C. 43 条中混合 US/UK/BOTH。地点字段只表示一个经纬度，跨地点事件（Live Aid、两次世界大战部分条目等）无法显示多个落点。
- **史料来源全部是 en.wikipedia.org 条目页**，无其他一手档案/博物馆链接；对 `verified` 状态而言不足以单独作为“已核验”的证据，但作为 `seed` 来源提示符合当前界面声明。

## 5. 时间轴体验缺口

### 5.1 首次启动与粒度

- **首次启动为 1700：是。** 只读运行：`current-window` 为“当前窗口：1700-01-01 至 1700-12-31”，`current-year=1700`，事件流/地图/标记均 1 条（`john-dryden-death`，1700-05-12，London）。与 `time.ts` 的 `DEFAULT_DATE='1700-01-01'` 一致。
- **粒度切换控件技术上一直可用，但数据非常稀疏。** 在默认 1700 年状态切换到 `月`：窗口 `1700-01-01 至 1700-01-30`，事件流 0 条，显示空状态；切到 `日`：`1700-01-01 至 1700-01-01`，事件流 0 条，仍为空状态。把 `日` 粒度保持并搜索“常识”跳到 `1776-01-10` 后，窗口 `1776-01-10 至 1776-01-10`，事件流 1 条 —— 说明稀疏粒度可用，但需要搜索/精确拖动到事件日才有内容。
- 以全部 155,594 个可停留日为锚点，365 天窗口能相交到事件的比例约 **53.52%**；30 天窗口约 **8.63%**；1 天窗口约 **2.71%**。即月粒度绝大多数位置、日粒度几乎全部位置没有事件。
- **空状态“试试跳转到”是死循环（B-03）**：`EMPTY_STATE_YEARS=[1600,1776,1863,1940,2001,2025]`，按钮复用 `handleJumpToYear`，该回调仅 `jumpToDate(presetDateForYear(year))`，**不会把粒度重置为年**（`App.tsx:189-194`，`EventStream.tsx:86-101`）。实测在 `日` 粒度 1700-01-01 空状态点击“1776”：窗口变成 `1776-01-01 至 1776-01-01`，事件流仍 0，空状态仍在，`granularity-day` 仍按下。用户在日/月粒度下按建议跳转大概率反复落空。
- **1600 预设为空（B-03）**：`preset-1600` 以 1600-01-01 为起点；1600 是闰年，365 天窗口在 1600-12-30 结束，而当年唯一事件 `east-india-company-charter` 在 **1600-12-31**，因此年份窗口 0 条。日历年内计 1 条。它同时存在于空状态建议年份中，年粒度下点击仍空。

### 5.2 预设年份事件数（年粒度、实际窗口）

实测窗口与数据计算一致；`窗口事件` 是按 `[presetYear-01-01, +365天)` 截断后的窗口相交数；`日历年` 是 `date_start` 在该年的全部事件数。默认 1700（非预设）为 1 条。

| 预设年份 | 实际预设窗口 | 窗口事件 | 日历年事件 | 备注 |
| ---: | --- | ---: | ---: | --- |
| 1600 | 1600-01-01 至 1600-12-30 | **0** | 1 | 漏掉 1600-12-31 East India Company（闰年 365 天窗口） |
| 1707 | 1707-01-01 至 1707-12-31 | 1 | 1 | `acts-of-union-1707` |
| 1776 | 1776-01-01 至 1776-12-30 | 5 | 5 | Common Sense、Wealth of Nations、Declaration、Long Island、Trenton |
| 1801 | 1801-01-01 至 1801-12-31 | 1 | 1 | `union-with-ireland`（1801-01-01） |
| 1815 | 1815-01-01 至 1815-12-31 | 2 | 2 | New Orleans、Waterloo |
| 1861 | 1861-01-01 至 1861-12-31 | 3 | 3 | Fort Sumter、First Bull Run、Prince Albert death |
| 1865 | 1865-01-01 至 1865-12-31 | 4 | 4 | Lee surrenders、Lincoln assassination、Alice in Wonderland、13th Amendment |
| 1914 | 1914-01-01 至 1914-12-31 | 1 | 1 | `uk-declares-war-1914` |
| 1939 | 1939-01-01 至 1939-12-31 | 1 | 1 | `uk-declares-war-1939` |
| 1945 | 1945-01-01 至 1945-12-31 | 6 | 6 | FDR death、UN San Francisco、VE Day、Labour election、Hiroshima、Japanese surrender |
| 1963 | 1963-01-01 至 1963-12-31 | 5 | 5 | Bristol bus boycott、She Loves You、March on Washington、Birmingham bombing、JFK assassination |
| 2001 | 2001-01-01 至 2001-12-31 | 1 | 1 | `september-11-attacks` |
| 2025 | 2025-01-01 至 2025-12-31 | 4 | 4 | LA wildfires、Trump inauguration、Liverpool Premier League、NYC mayor |

**读法**：13 个预设中 **6 个只有 0–1 条**（1600→0；1707、1801、1914、1939、2001 各 1），5 个有 2–4 条，3 个有 5–6 条（1776、1945、1963）；合计 34 条、平均 2.62 条/预设。1914 与 1939 各只有“英国对德宣战”一条，作为大战入口的预设偏薄；2001 只有 9·11。预设默认只跳 `YYYY-01-01`（`presetDateForYear`），不含“当年首条事件”或“粒度回退”逻辑。

## 6. 交互缺口

### 6.1 点击事件标记与详情字段（B-01）

**实测流程**：v0.1.0 打包版初始 1700 窗口，`event-marker-john-dryden-death` 存在且是唯一事件点（15×15 px，圆心 1392, 310）。对该圆心调用 `elementsFromPoint`：最上层是 **`key-place-cambridge` 的 28×28 key-place 按钮**，事件按钮在其下；`.key-place-marker` 的 `z-index:5`，`.event-marker` 的 `z-index:4`（`styles.css:1695,1824`）。圆内采样 234 个点，只有 **21 个点（9%）** 的事件点自己可被命中，其余被 Cambridge 按钮覆盖。

- Playwright 实际点击在 zoom **2.470**（初始）超时，未打开事件；点一次放大（zoom 3.470）仍超时；**点两次放大到 zoom 4.470** 后，同一事件标记才实际点击成功并打开事件详情。
- **放大后的事件详情字段完整**：`detail-title-en` = “Death of John Dryden”，`detail-title-zh` = “约翰·德莱顿逝世”，摘要 46 字，日期事实显示 1700-05-12 / 1700年5月12日 / 单日事件，地点“伦敦 London · 51.51°N · 0.13°W”，类别“文化 culture”，重要度 `aria-label="重要度 3 / 5：重要"`，来源标题 John Dryden 且 `source-link href=https://en.wikipedia.org/wiki/John_Dryden`，状态“演示数据 · 来源待核”。所需 7 类字段全部存在（标题、日期、地点、摘要、类别、重要度、来源链接）。
- **结论**：详情面板本身满足字段要求；问题在**初始视野的事件标记可点击性**。事件流行、搜索结果和放大后仍可打开同一详情；因此是 B 级核心交互问题而非数据缺失。极小修复：提高事件标记层级（见 §9 B-01）并补默认首屏真实点击回归测试。

### 6.2 地点面板、事件流与搜索

| 检查项 | 结果 | 证据与缺口 |
| --- | --- | --- |
| 关键地点显示该地点全部事件 | ✅ | 7 个英国地点逐一从搜索打开：London 91、Edinburgh 4、Manchester 5、Liverpool 3、Bristol 3、Oxford 3、Cambridge 3（与数据一致）；默认 `placeScope='all'`，列表按日期升序；既有 E2E 覆盖 Boston 13 / London 91。 |
| “当前窗口 / 全部时间”切换 | ✅ | 面板有两个真实 `button`（`place-scope-all` / `place-scope-current`，带 `aria-pressed`）；默认窗口 1700 下 London 当前窗口 1 条，其余 6 个英国地点 0 条并显示空状态；切回全部恢复。 |
| 事件流按国家筛选 | ❌ | `.stream-panel` 里只有事件卡与图例按钮；没有 select/筛选按钮/过滤状态。英国、美国、英美共有计数只用于显示，不能点击过滤；`selectStreamEvents()` 仅排除 OTHER 后排序（`filtering.ts:24-28`）。 |
| 事件流按类别筛选 | ❌ | 没有类别过滤控件；类别只在每张卡上显示；10 类数据存在但无筛选入口。 |
| 事件流按重要度筛选 | ❌ | 只有固定“按重要度排序”；无最低重要度/范围筛选。数据重要度仅 3/4/5（1–2 级为空），若要加筛选，3 个级别足够。 |
| 搜索中文地点名 | ✅ | 16 个关键地点 `name_zh` 全部命中；单元测试 `伦敦`、E2E 搜索 London/Boston；别名数组也纳入。 |
| 搜索英文地点名 | ✅ | 16 个关键地点 `name_en` 全部命中；`normalizeSearchText` 处理大小写、重音、空白；`London`、`Boston` E2E 已验证。 |
| 搜索中文事件标题 | ✅ | 单元测试“波士顿倾茶”；E2E 搜索“常识”命中 `common-sense` 并跳转 1776-01-10、打开详情。 |
| 搜索英文事件标题 | ✅ | E2E `Boston Tea Party` 命中并跳转；`searchAtlas` 标题匹配。 |
| 搜索范围 | ⚠️ | 仅地点名/别名 + 事件标题，不搜摘要、类别、国家；这符合原需求字面，但导致通称/总览不可达（B-04）。搜索结果上限：地点 6、事件 8（显示 total）。 |
| 事件流筛选与地图联动 | 未实现 | 过滤后不会改变地图/总数；当前也没有过滤入口。最小方案只做“事件流列表本地筛选”，不改地图、地点面板。 |

## 7. 历史地图缺口

| 检查项 | 现状 | 证据/影响 |
| --- | --- | --- |
| 现代国家边界 | 有，177 个 Natural Earth 1:110m `countries.geojson` 要素；按美高亮、经纬网、缩放/平移/重置、当前窗口事件点与 16 个关键地点 | `AtlasMap.tsx:124-125, 158-212, 297-417`；只读运行确认地图加载成功、无网络请求 |
| 历史疆域 / 领土变化 | **没有**。`territories.geojson` 是 `{"type":"FeatureCollection","name":"atlas_historical_territories_seed","features":[]}`（0 要素）；虽已建 `territories-fill`/`territories-outline` 图层与数据加载路径，全部为空；没有 `valid_from`/`valid_to` 过滤，也不会随时间轴变化 | *C-08*：地图上的国界是今天的，不能用来判断 1776、1815、1914 等时期的政治疆域；事件点/高亮是现代国家几何 |
| 英国 / 美国 / 跨大西洋视角切换 | **没有专用切换**。地图控件只有 `放大地图`、`缩小地图`、`重置为英美及大西洋视图`（初始 fixed `HOME_BOUNDS=[-129,24]..[4.5,60]`，重置 `map-reset-view`）；只有单一跨大西洋默认视野 | 只读运行 `map-controls` 恰好 3 个按钮，无 UK/US/Atlantic 三选一；`AtlasMap.tsx:41-46, 580-600, 633-646`。初始 16 个点全在视野内，但无法一键聚焦英国或美国；*D-01* |
| 底图细节/历史注记 | 仅现代国家轮廓与自绘 `UNITED STATES/CANADA/UNITED KINGDOM/NORTH ATLANTIC OCEAN` 文本；无道路、河流、地形、城市名瓦片、历史地名或边界年代说明 | `GEO_LABELS`（`AtlasMap.tsx:76-85`）；属于既有轻量化取舍，同时强化了 C-08 的局限 |

## 8. 缺口分级与最小修复计划

### A 级 · 阻断稳定或验收

**未发现。** 本轮仅做只读审计，未重跑完整 `npm test`（基线 `v0.1.0` 验收见 `ACCEPTANCE.md`）；只读运行未出现崩溃、数据加载失败或错误屏，343 条结构与运行数据一致。以下问题均不阻断启动/构建，故不列 A。

### B 级 · 影响核心体验

| ID | 缺口与证据 | 最小修复方案（不改 UI 架构） | 涉及文件 | 最小验证 |
| --- | --- | --- | --- | --- |
| **B-01** | 初始 1700 唯一事件点被 Cambridge 关键地点按钮遮住，圆心不可点；放大到 4.470 才可点（§6.1） | 将 `.event-marker` 的 `z-index` 从 4 提到 6（高于 `.key-place-marker` 的 5）；若仍拥挤，再把关键地点按钮的透明命中区缩到圆点大小（不改视觉）。不调整数据或 MapLibre 标记坐标 | `src/styles.css`；`tests/e2e/atlas.spec.ts` | 在默认 1700/zoom 2.470 直接点击 `event-marker-john-dryden-death` 打开详情；保留 Boston 事件点、关键地点标记点击测试；验证放大后关键地点仍可点 |
| **B-02** | 事件流完全不能按国家/类别/重要度筛选，只有固定重要度排序与计数；1945–1991 时代合计 71 条，密集年份预设窗口有 6 条（§6.2） | 在 `EventStream.tsx` 内加一行紧凑筛选条（国家：全部/UK/US/BOTH；类别 10 选 1；重要度 3+/4+/5），用本地 `useState` 只过滤传入的 `events`，不改 App 状态、地图筛选或详情；空结果显示“筛选后无事件”与清除按钮；计数改为基于过滤后列表 | `src/components/EventStream.tsx`、`src/styles.css`、`tests/e2e/atlas.spec.ts`（可选用 `filtering.ts` 纯函数和单测） | 在 1776 窗口分别按 US、politics、重要度 5 过滤，断言卡片数量与空状态；确认点击卡片仍可打开详情 |
| **B-03** | 1600 预设窗口 0 条（当年唯一事件在 12-31，被闰年 365 天窗口截掉）；日/月粒度稀疏，空状态建议复用不重置粒度的年份跳转，实测日粒度点 1776 仍是 0 条的 1 天窗口（§5.1） | ① `handleJumpToYear` 点击前将粒度重置为 `year`；② 若该年默认 Jan-1 年度窗口无事件而日历年有事件，则跳到该年首个事件日期（1600→1600-12-31），仍在同一年内；③ 空状态建议按钮复用同一回调，无需改 UI | `src/App.tsx`（主修复）；`src/lib/time.ts`（如抽出 `presetDateForYear` 辅助）；`tests/e2e/atlas.spec.ts`、`tests/unit/time.test.ts` | 日粒度下点空状态 1776 应显示年窗口 5 条；点 1600 预设应至少显示 East India Company 1 条；13 个预设计数回归更新 |
| **B-04** | 通称/主题词搜不到：光荣革命、工业革命、美国内战、第二次世界大战、民权运动、冷战、反恐等 0 命中；`Civil War` 误向英国内战；搜索只搜标题（§2、§6.2） | 新增一个只读的**通称别名映射**（如 `src/lib/topicAliases.ts`：`光荣革命 → [glorious-revolution, bill-of-rights-1689]`、`第二次世界大战 → [...]`、`冷战 → [...]` 等约 10–15 组），在 `searchAtlas` 中先匹配映射再将事件去重合并到现有标题结果（保留分组、上限与排序）；不改地图/UI。若要长期方案，后续再把 `topics` 建到种子数据 | `src/lib/filtering.ts`、新增 `src/lib/topicAliases.ts`、`tests/unit/filtering.test.ts`、`tests/e2e/atlas.spec.ts` | 逐一搜索 8 个通称（中英各一）应返回对应事件并打开详情；不存在的词仍无结果；“Civil War”展示结果顺序按重要度且不再只返回英国内战 |

### C 级 · 内容深度不足

| ID | 缺口与证据 | 最小修复方案 | 涉及文件 | 最小验证 |
| --- | --- | --- | --- | --- |
| **C-01** | 8×4×10 仅 122/320 格非零；OTHER 全 0；BOTH 16；treaty/disaster/exploration 多个时代为 0；1861–1914 UK war=0；1991–2025 war=1（§1） | 不扩 UI；先按零格清单补 **12–20 条**有明确来源的 seed 事件，优先 UK war 1861–1914、treaty 零时代、1914–1945 disaster、1991–2025 exploration/war、BOTH；每条同步 source_url/source_title 后 `npm run data:build`/`verify:data`；OTHER 是否加入先由产品决定，不默认新增 | `scripts/sources/events-uk.mjs`、`events-us-early.mjs`、`events-us-modern.mjs`、`events-shared.mjs`、`data/events.json`（生成）、`scripts/lib/validateData.mjs`、`tests/unit/data.test.ts` | `verify:data` 输出新矩阵；全 320 格重新统计；每个新增事件来源状态保持 seed，不跳级 verified |
| **C-02** | `seed=343, verified=0`，无任何已核验条目；所有来源仅 en.wikipedia.org（§4.1） | 先选 20 条 importance=5、最具代表性的条目（如 Declaration、Constitution、1707 Union、Civil Rights Act、9/11、WWII 等），逐条打开 source_url 核对日期/地点/标题/摘要；全部相符才把该条改为 verified，并记录核对日期/差异；不要批量翻转。此后每批 20 条扩展 | `scripts/sources/events-*.mjs`、`data/events.json`、`docs/DATA_PROVENANCE.md`、`docs/ACCEPTANCE.md`；可给 `HistoryEvent` 加 `verified_at`/`verification_note`（可选） | 首 20 条 verified 后，`verify:data` provenance 统计、详情来源标识与“含演示数据”角标自动更新；不得把未访问来源的条目标为 verified |
| **C-03** | 《大宪章》背景缺失（全数据/摘要零命中；最早事件 1600-12-31）（§2） | 不伪造 1215 年时间轴事件；在 About 对话框“数据与来源”加一段可点击“背景阅读：Magna Carta（1215）”静态卡片/链接到 Wikipedia `Magna_Carta`，明确标注 1600 年前背景、非时间轴事件；若以后要可点击背景条目，再加只读 `context` 数据，不改时间轴范围 | `src/components/AboutDialog.tsx`、`src/styles.css`、测试 `tests/e2e/atlas.spec.ts`/单测；可选新增 `src/content/background.ts` | About 出现可点击背景条目与范围说明；关闭 About 后详情/搜索行为不变 |
| **C-04** | 英国 1807 年废除奴隶贸易法案缺失；现有只有美国 1808 禁止国际奴隶贸易和英国 1833 废奴法案；通称标题 0 命中（§2） | 新增 1 条 seed 事件：`uk-slave-trade-act-1807`，`date_start=1807-03-25`（御准日，加来源前复核），UK / rights（或 economy-法制），London/Westminster，`source_url=https://en.wikipedia.org/wiki/Slave_Trade_Act_1807`，标题包含“废除奴隶贸易”/“Slave Trade Act 1807”，补 summary；重建数据并检验 source_url | `scripts/sources/events-uk.mjs`（或共享文件）、`data/events.json` 生成、`scripts/lib/validateData.mjs`、`tests/unit/data.test.ts` | `verify:data` 通过；搜索“废除奴隶贸易”与“Slave Trade Act 1807”命中新条目；矩阵 1815–1861 UK rights +1（或所选类别） |
| **C-05** | “工业革命”无命名/总览条目，标题 0 命中；只有瓦特、利物浦—曼彻斯特铁路、万国博览会等 3 个相关事件（§2） | 最小内容：新增 2 条具体 seed 事件（建议 1771 Cromford Mill/Arkwright 水力纺纱工厂，1825 Stockton and Darlington Railway 通车），并在标题/摘要中点出工业革命；或与 B-04 同时加“工业革命”通称映射。不要用虚构日期 | `scripts/sources/events-uk.mjs`、`data/events.json`、`tests/unit/data.test.ts`、`docs/CONTENT_AUDIT.md` 更新 | `verify:data`；搜索“工业革命”/Industrial Revolution 返回相关具体事件；近 1776 与 1815–1861 时代 `economy/science` 计数更新 |
| **C-06** | 冷战偏薄：相关 5 条 + 西贡陷落；无朝鲜战争、越南战争、柏林墙、苏联解体。2001 后反恐偏薄：9/11、伊拉克战争、7/7、波士顿爆炸案；无阿富汗战争、本·拉登、ISIS；1991–2025 war=1（§1、§2） | 补 4 条事件（均先作为 seed 并验证日期/地点/来源）：`korean-war-begins` 1950-06-25（BOTH / war）、`berlin-wall-built` 1961-08-13（BOTH / politics 或 treaty）、`dissolution-soviet-union` 1991-12-26（OTHER / politics；顺带给 OTHER 开第一条）、`war-in-afghanistan-begins` 2001-10-07（BOTH / war）；再给已有越南相关条目标题/主题别名，检查 `verify:data` | `scripts/sources/events-shared.mjs`、`events-us-modern.mjs`、`events-us-early.mjs`、`data/events.json`、`tests/unit/data.test.ts`、`docs/CONTENT_AUDIT.md` | 矩阵 1945–1991 BOTH/OTHER、1991–2025 war/BOTH/OTHER 变化；搜索“朝鲜战争”“冷战”“反恐”“阿富汗”有对应条目（可同时依赖 B-04 主题别名） |
| **C-07** | 2020–2025 有 18 条（5.25%）占仅 1.4% 时间，年均 3.0 条为全期 3.7 倍；1991–2025 总体 12.8% 不算过高，但 2020s 偏密且早期 201 个空年（§4.3） | 不删除已有事件；先暂停 2020–2025 新增，按 C-01 补早期与 19 世纪缺口；确立内容预算（例如新增事件中 ≥70% 落在 1914 年前，直到早期密度改善）；每季度重新核算矩阵 | `scripts/sources/events-*.mjs`、`data/events.json`、`docs/CONTENT_AUDIT.md`、可加 `scripts/verify-data.mjs` 的时代上限报告（只警告，不硬失败） | 审计重算：各时代占比、2020–2025 条数、201 个空年减少；不删除真实事件 |
| **C-08** | 历史地图只有现代国界；`territories.geojson` 0 features，无 `valid_from/to`，疆域不随时间变化（§7） | 先做**2 个示意性历史快照**（建议 1776 与 1815，或 1914）：用简化多边形表示英国北美/美国本土、英属印度的示意范围等，标注 `valid_from`/`valid_to`、`source_status=seed`、免责声明“示意非完整历史边界”；读取并在时间窗口内显示在 `territories-fill/outline`。不改 UI 架构，不把它称作完整历史地理数据库 | `data/territories.geojson`、`scripts/build-data.mjs`、新源 `scripts/sources/territories.mjs`、`src/types/historyAtlas.ts`、`src/components/AtlasMap.tsx`、`scripts/lib/validateData.mjs`、`tests/unit/data.test.ts` | 在 1776/1815/1914 窗口切换时 territories 要素数量/可见性改变；地图显示明显标注“历史疆域示意·seed”；无网络资源；未引入现代边界以外的假精确 |

### D 级 · 可选增强

| ID | 缺口 | 最小修复方案 | 涉及文件 |
| --- | --- | --- | --- |
| **D-01** | 无英国/美国/跨大西洋视角切换；仅缩放/缩小/重置（§7） | 不改模式系统：在现有 `map-controls` 增加 3 个按钮（英国、美国、跨大西洋），分别 `fitBounds(UK_BOUNDS)`、`fitBounds(US_BOUNDS)`、现有 `HOME_BOUNDS`；样式复用现有控制按钮 | `src/components/AtlasMap.tsx`、`src/styles.css`、`tests/e2e/atlas.spec.ts` |
| **D-02** | 初始低缩放隐藏 8 个标签（5 个英国：Manchester、Liverpool、Bristol、Oxford、Cambridge），只看得到圆点（§3.2） | 将至少 Liverpool/Manchester/Bristol 加入 `PRIORITY_PLACE_IDS`，在 1180×740 与 1480×940 做标签重叠检查；若拥挤，改为低缩放显示“英国/美国地点”小列表或碰撞检测，而不是硬显示全部 | `src/components/AtlasMap.tsx`、`src/styles.css`、`tests/e2e/atlas.spec.ts` |
| **D-03** | 所有 343 条使用 `places.json` 的地点级代表点（多数为城市中心）；多点事件（Live Aid）只有一个落点；自由女神像、医院等在市中心而非场馆（§4.2） | 只对抽样中暴露的少数重要条目加可选 `location_note`/`secondary_places` 字段（先 3–5 条），不迁移全部 343 条；多点事件加第二 marker 也列为后续，不影响当前地点/搜索 | `src/types/historyAtlas.ts`、`scripts/build-data.mjs`、`scripts/sources/events-*.mjs`、`data/events.json`、`src/components/DetailPanel.tsx` |
| **D-04** | 同一英文标题 “Montgomery bus boycott” 用于开始/结束两条；搜索显示两个同名结果；`active_from/active_to` 全 null 无时间感知（§4.1、§3） | 在种子源把英文标题补成 “Montgomery bus boycott begins” / “… ends”（中文已区分）；若要时间感知地点，再填 `key_places` 的 active 区间并在地图 effect 按窗口过滤（目前为保留字段） | `scripts/sources/events-us-modern.mjs`、`data/events.json`、`tests/unit/data.test.ts`；`scripts/build-data.mjs`、`src/components/AtlasMap.tsx`（active 日期，可选） |

> 说明：以上 C/D 修复涉及事件新增时，日期与 `source_url` 都是待复核候选，**不应在未打开来源页核对前改为 verified**；本轮不执行这些修复。B-01 应是下一迭代第一项，因为它在默认首屏直接阻断“点击事件标记”的核心路径，且最小修复只涉及样式层级与一个回归测试。

## 9. 修复后记（2026-12-26 实施）

按用户“只补 B/C 级内容缺口，不重写 UI”的要求，本轮做了最小实现；以下为修复后状态（基线数字只保留在 §1–§8 作对照）。

| 项目 | 基线（`21dd712`） | 实施后 |
| --- | ---: | ---: |
| 事件 / 地点 | 343 / 129 | **373 / 137** |
| 国家 UK / US / BOTH / OTHER | 144 / 183 / 16 / 0 | **162 / 191 / 19 / 1** |
| 关键地点最少事件数 | 3 | **5**（每处均 ≥5） |
| 8 时代 × 10 类别（80 格）非零 | 有多个整格空档 | **80/80 全部非零** |
| 8 时代 × 4 国家 × 10 类别（320 格）非零 | 122 | **136** |
| 空年数（426 年） | 201 | **186** |
| seed / verified | 343 / 0 | **373 / 0**（Wikipedia 页面仍不可达，未虚标 verified） |
| 2020–2025 事件占比 | 18 / 343 = 5.25% | **18 / 373 = 4.8%**（未删除近期事件；靠补早期条目稀释） |

### 已实施的修复

- **B-01 事件点遮挡**：`.event-marker` 的 `z-index` 提升到 6（高于关键地点 5）；默认 1700 首屏直接点击 `john-dryden-death` 的真实 E2E 已通过。新增视角按钮最初放在右上会覆盖该点，已移到地图左下，未遮挡默认首屏点。
- **B-02 事件流筛选**：`filtering.ts` 新增 `filterStreamEvents`（国家 / 类别 / 重要度）；`EventStream.tsx` 新增一行三个原生 `select` 与清除按钮、筛选后空态；只过滤事件流，不改地图/地点/详情。E2E 覆盖 1776 窗口（UK→1、US→4、US+war→2、再 importance 5→0 并清除）。单元测试新增 1 个筛选用例。
- **B-03 稀疏时间轴**：`App.tsx` 的 `handleJumpToYear` 先恢复 `year` 粒度；若该年默认 365 天窗口为空，则落到当年第一条有日期事件（1600→1600-12-31，窗口 1600-12-31 至 1601-12-30）。日粒度空状态点 1776 → 1776 年窗口 5 条；全部 13 个预设从日粒度逐个点击都至少有一条事件可打开详情（E2E 新增）。
- **B-04 通称搜索**：新增 `src/lib/topicAliases.ts` 只读映射，并在 `searchAtlas` 中与标题命中合并。已支持光荣革命、工业革命、美国内战（南北战争）、一战、二战、民权运动、冷战、反恐、废除奴隶贸易、美国独立战争的中英文通称；E2E 验证光荣革命→相关事件、美国内战、冷战、反恐、废除奴隶贸易、工业革命。新增别名完整性单测。
- **C-01 / C-04 / C-05 / C-06 关键事件与矩阵补缺**：新增 30 条 seed 事件：
  - 1807 年英国《废除奴隶贸易法案》（1807-03-25）与工业革命相关（斯托克顿—达灵顿铁路 1825-09-27 等）；
  - 冷战/反恐：朝鲜战争爆发（1950-06-25）、柏林墙（1961-08-13）、苏联解体（1991-12-26，OTHER）、阿富汗战争爆发（2001-10-07）；
  - 矩阵零格：布雷达条约、乌得勒支和约、库克首航、波士顿大火 1760、纽约释奴会、里士满剧院大火、小猎犬号启程、第二次布尔战争、挚诚协定、特拉诺瓦号启程、椰子林夜总会火灾、好奇号着陆火星。
- **C-01 英国关键地点**：Edinburgh（Maxwell 出生）、Liverpool（首届 Grand National、利物浦足球俱乐部成立）、Bristol（大不列颠号下水、Bristol Old Vic 开幕）、Oxford（阿什莫林博物馆开放、OED 首分册）、Cambridge（卡文迪许实验室启用、EDSAC 首程序）、Jamestown（Pocahontas 与 Rolfe 结婚）、Gettysburg（国家公墓落成、国家军事公园设立）。16 个关键地点现全部 ≥5 条；`validateData.mjs` 的最低要求同步提升为 5，并新增“每个预设年份至少有 1 条有日期事件”的校验。
- **C-03 《大宪章》背景**：未伪造 1215 年时间轴事件；在 About 新增“背景阅读 · 时间轴之外”卡片，链接到 Wikipedia Magna Carta，经既有 `openExternal` IPC 打开。E2E 已验证 URL 与主进程桥。
- **视角切换（用户允许的 C-08 替代 / D-01）**：地图左下新增“英国 / 美国 / 跨大西洋”三个 `fitBounds` 按钮；E2E 验证英国/美国中心范围及跨大西洋复位。**未实现历史疆域多边形**：`territories.geojson` 仍为空，C-08 的多边形部分仍为已知限制。
- **C-07 年代平衡**：不删真实事件；新增 30 条中绝大多数在 1914 年前，2020–2025 占比由 5.25% 降至 4.8%，空年由 201 降至 186；1991–2025 47 条（12.6%）。

### 仍未完成 / 保留限制

- **C-02 逐条来源核验仍未完成**：本次尝试打开 Wikipedia 页面仍超时，新增 30 条与既有条目都保持 `seed`；`verified=0`。通用网络搜索只用于核对日期线索，未据此升级来源状态。所有新增事件都带非空 `source_url`/`source_title`/`source_status`，来源 URL 由生成器统一生成。
- **C-08 历史疆域**：仍只有 Natural Earth 现代国界；本轮采用用户给出的备选“至少增加视角切换”，没有伪造历史边界 GeoJSON。
- **D-02 低缩放标签**：8 个次要标签（含 5 个英国地点）仍会在低缩放隐藏，点、悬停标签、搜索与面板可用；本轮未改此策略。
- **D-03 坐标精度 / D-04 标题歧义**：地点级代表点、Live Aid 单落点、Montgomery bus boycott 同名英文标题仍保持原样；这些是 D 级，不在本轮实施范围。
