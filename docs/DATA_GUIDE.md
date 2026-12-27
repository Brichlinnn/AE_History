# 数据指南 · Data Governance Guide

> 版本基线：2026-12-26（内容审计补强冻结后）
> 适用：`data/events.json`、`data/places.json`、`data/key_places.json`、`data/territories.geojson`、`scripts/sources/*.mjs`
> 本阶段只做数据治理、来源审查与 schema 兼容升级；不重写 UI，不批量添加事件。UI 只读取旧的基础字段，新增字段均为可选。

> **现行 UI 口径（v21，2026-12-27）**：顶栏已删除“离线运行”“演示数据 N / 已核验”徽章，地图右下角已删除“含演示数据，来源待核”浮框。软件版本、仓库/反馈/发布链接、离线说明、数据状态与免责声明、AI 辅助整理声明及日志位置统一收口到右上角“关于与来源”弹窗；事件详情内的来源状态 chip 仍保留 seed/verified 含义。下文历史章节中的旧徽章、旧图例脚注、旧现代参考线描述仅为当时记录，以本注和文末 §17 的现行口径为准。

## 1. 总则

1. **真实优先于完整**：不确定的日期、人物、动机、意义、关联关系不要填；可选字段宁愿为 `null` 或空数组。
2. **来源与状态分开**：URL 能打开、格式正确、来自知名网站，都不等于“已核验”。`source_status: "verified"` 必须经过人工逐条对照并写入 `verified_at`；默认且当前全部为 `seed`。
3. **不伪造、不脑补、不为覆盖率造事件**。不自动生成叙事、人物名单或关联关系，不把 Wikipedia 摘要改写成“背景/意义”冒充人工研究。
4. **改动可复现**：事件编辑在 `scripts/sources/*.mjs` 进行，`data/events.json` 由 `npm run data:build` 生成，不直接手改生成结果。
5. **向后兼容**：新增治理字段全部可选。旧事件缺少这些字段仍然能加载、搜索、显示；缺失的 `date_precision` 按 `day` 解释。`src/lib/data.ts`、`scripts/lib/validateData.mjs`、`tooling/validate-data.mjs` 都会接受无新字段的旧 bundle。

## 2. 数据来源优先级

下表从高到低；“可单独支撑 verified”一列是最低要求，最终仍需人工检查页面内容和事实是否一致。

| 优先级 | 来源类别 | 典型来源 | 用途 / 可单独支撑 verified？ |
| ---: | --- | --- | --- |
| **T0** | 官方档案、立法与政府原始记录 | [英国国家档案馆](https://www.nationalarchives.gov.uk/)、[英国议会档案](https://www.parliament.uk/)、[Legislation.gov.uk](https://www.legislation.gov.uk/)、[美国国家档案馆 NARA](https://www.archives.gov/)、[Congress.gov](https://www.congress.gov/)、[Library of Congress](https://www.loc.gov/)、[Smithsonian](https://www.si.edu/)、[NPS](https://www.nps.gov/)、政府公报/条约原件 | 最高优先；可直接支撑一条 verified（审阅者必须打开对应页并确认事件日期、地点、表述）。`source_publisher` 填机构名（如 `The National Archives (UK)`）。 |
| **T1** | 公共领域/学术校勘版与可信机构数字馆藏 | Founders Online（NARA）、Avalon Project（Yale）、图书馆公开手稿/报纸全文、博物馆藏品页、学术机构校勘版 | 可支撑 verified；需确认版本、编者、原文件日期与事件日期没有混淆。优先用一手文本页面而非搜索摘要。 |
| **T2** | Wikidata | wikidata.org 的实体项及 references | 适合做标识符、人物/地点对齐、跨来源交叉核对；**仅靠 Wikidata 的结构化 claim 不足以单独 verified**，必须追踪其 references 到 T0/T1 或至少再有一个独立可靠来源。 |
| **T3** | Wikipedia（当前语料为英文 Wikipedia `en.wikipedia.org`） | `https://en.wikipedia.org/wiki/<条目>` | 作为 **seed 线索**与索引入口；三级来源，不是原始证据。**Wikipedia 不能单独支撑 verified**。本轮校验器与生成器都拒绝“publisher 仅为 Wikipedia 的 verified 事件”。 |
| **T4** | OpenHistoricalMap | openhistoricalmap.org 的历史要素/变更集 | 适合历史疆域、道路、边界几何的线索与可视化草稿；众包数据仅作 seed 线索，不能直接当已核验政治边界或叙事来源。使用前核对时间范围、changeset 来源和许可证/署名要求。 |

### 2.1 来源 URL 与 publisher 规则

- 每条事件恰好一个主 `source_url`，应指向稳定、直接承载该事实的公开页面：条目页、文档页、档案记录页、条约正文页。不要用搜索结果页、短链、登录墙页面、临时缓存或本地路径。
- 必须为 `https://` 绝对 URL；不含用户名/密码、空白字符；长度不超过 2048；有实际路径（不是站点首页）。当前本地校验器不联网，不能代替人工打开页面。
- `source_title` 用页面标题/文档标题；`source_publisher` 用发布机构或站点名，如 `Wikipedia`、`The National Archives (UK)`、`Library of Congress`。不能把聚合搜索站当 publisher。
- 目前发布版本的 UI 与主进程外链白名单按 Wikipedia 条目设计；**本轮不迁移宿主**。以后引入 T0/T1 来源时，需同步调整 `scripts/lib/validateData.mjs` 的 host 限制、`electron/externalLinks.ts`、详情面板的来源显示文案（属于后续 UI 阶段，不能只改数据）。
- 同一条目/同一来源 URL 可被多个不同里程碑重复引用（如人物出生与逝世、抵制运动开始与结束）；这不算重复事件，见 §6。

### 2.2 来源冲突

- 冲突时以更高等级来源为准；无法解释的冲突不得升级为 `verified`，保持 `seed`，并在审阅记录中记下差异。
- 立法御准日、生效日、战役开始日/结束日、纪念日、人物生卒日要区分；采用来源中明确陈述的日期，并把事件标题/摘要写成同一语义。事件日期跨年/跨历法时在 `context_zh` 或摘要中说明采用的历法/现代日期换算，不默默改日期。

## 3. 事件数据模型

### 3.1 现有必填基础字段

以下字段从旧版本起就是必需的，`tooling/validate-data.mjs` 与 app loader 都会检查：

| 字段 | 类型 | 规则 |
| --- | --- | --- |
| `id` | string | 小写 kebab-case，全库唯一，稳定不复用；只含 `a-z 0-9 -`，不以 `-` 开头/结尾 |
| `title_zh` / `title_en` | string | 非空；英文保留源文献中的常用称呼；中文不是音译机器拼接 |
| `date_start` / `date_end` | ISO date / null | `YYYY-MM-DD`；`date_end` 为 `null` 表示单日/无结束日；范围含首尾；遵循 §7 |
| `place_id` | string | 必须存在于 `places.json`；事件坐标必须等于该地点坐标（当前模型为单地点） |
| `lat` / `lon` | number | 纬度 [-90, 90]，经度 [-180, 180]；事件必须与地点对应坐标一致 |
| `country` | enum | `UK` / `US` / `BOTH` / `OTHER` |
| `category` | enum | `politics` / `war` / `treaty` / `economy` / `society` / `science` / `culture` / `disaster` / `rights` / `exploration` |
| `importance` | integer | 1–5；现有数据实际只有 3–5 |
| `summary_zh` | string | 非空；事实性摘要；不要把推测写进去 |
| `source_url` / `source_title` | string | 非空、合法来源；见 §2 |
| `source_status` | enum | `seed` 或 `verified`；默认 `seed`；当前全部为 `seed` |

`places.json` 基础字段：`id`、`name_zh`、`name_en`、`lat`、`lon`、`key_place`、`aliases[]`。2026-12-26 历史地图阶段新增可选的 `founded_year`、`active_from`、`active_to`、`historical_names[]`（旧地点缺少这些字段仍合法并保持常驻可见，见 §11）。**places 没有 `source_url` 字段**，不对其做 URL 核验；地图年代标签也不属于事件来源分级。

### 3.2 新增的可选治理字段（全部向后兼容）

这些字段在旧数据中可以缺失；新生成器会为当前全部 390 条事件输出默认值。字段存在时按下表校验。

| 字段 | 类型 / 默认 | 说明与规则 |
| --- | --- | --- |
| `date_precision` | `"day"` / `"month"` / `"year"` / `"era"`；默认 `"day"` | 存储日期的精度，不是可信度；完整规则见 §7 |
| `subcategory` | string 或 `null`；默认 `null` | 可选的细分类；建议统一的小写 kebab-case 单词（如 `elections`、`legislation`、`battle`、`treaty`、`epidemic`）。未人工审定时保持 `null`，不要填占位值 |
| `context_zh` | string 或 `null`；默认 `null` | 背景说明；**只有编辑完成事实核对后才填写**，不能从摘要复制；`null` 表示尚未撰写，不是“没有背景” |
| `significance_zh` | string 或 `null`；默认 `null` | 历史意义/影响；须有来源支撑并避免后世评价冒充当时事实；`null` 表示未撰写 |
| `key_people[]` | string[]；默认 `[]` | 与事件直接相关的人物规范名（建议英文全名，按来源排列）；不能把不确定人物放进；空数组合法 |
| `tags[]` | string[]；默认 `[]` | 编辑关键词/主题标签（建议小写 kebab-case，如 `cold-war`）；不得重复；不要写 URL 或来源标题 |
| `related_event_ids[]` | string[]；默认 `[]` | 必须是真实存在的其他事件 id；不能含自己；不能重复；建议双向维护并人工确认因果关系/主题关联 |
| `source_publisher` | string 或 `null`；生成器默认 `"Wikipedia"`，verified 时必须非空 | 来源发布方/机构名称；不能与 `source_url` 的机构明显不符 |
| `verified_at` | ISO 日期 (`YYYY-MM-DD`) 或 `null`；默认 `null` | 人工完成核验的日期。`seed` 必须为 `null`；`verified` 必须非空。不能批量填当前日期来伪造核验 |

> `date_precision`、`source_publisher` 对所有当前事件已写入；其余可选字段当前为 `null` / `[]`，这是“未编辑”的合法状态，不表示事件没有背景、意义、人物或关联。

### 3.3 存储与生成

- 当前数据由 `scripts/build-data.mjs` 从 `scripts/sources/events-*.mjs` 的位置元组生成。第 12 项可选对象可填上述可选字段：

```js
// 仍兼容旧的 11 项元组；第 12 项是可选的治理元数据对象
["example-event", "1760-03-20", null, "boston", "US", "disaster", 4,
 "示例事件", "Example event", "事实性摘要", "Example source title", {
   date_precision: "day",
   subcategory: "fire",
   context_zh: "已核对来源后撰写的背景",
   significance_zh: "已核对来源后撰写的历史意义",
   key_people: ["Example Person"],
   tags: ["boston", "disaster"],
   related_event_ids: ["another-real-event-id"],
   source_status: "seed",
   source_publisher: "Wikipedia",
   verified_at: null,
 }]
```

- 省略第 12 项时生成器自动写入安全默认值：`date_precision:"day"`、`subcategory:null`、`context_zh:null`、`significance_zh:null`、`key_people:[]`、`tags:[]`、`related_event_ids:[]`、`source_publisher:"Wikipedia"`、`source_status:"seed"`、`verified_at:null`。
- `source_url` 当前仍由 `sourceTitle` 生成英文 Wikipedia URL；本轮不扩展其他来源宿主。若将来要写入 T0/T1/T2 的 URL，需先升级生成器、校验器、外链白名单与 UI 文案。
- 生成器的硬保护：`verified` 必须带 `verified_at`；`seed` 不得带 `verified_at`；`source_publisher:"Wikipedia"` 不得标 `verified`；`related_event_ids` 必须存在且不能指向自己。
- 不直接编辑 `data/events.json`；修改种子 → `npm run data:build` → `npm run verify:data` → `npm run verify:data:governance` → `npm test`。

## 4. 核验规则（verified / seed）

### 4.1 状态定义

- `seed`：可由模型/编辑整理，已有 `source_url`/`source_title`/`source_publisher`，但尚未完成逐条来源核验。事件详情来源状态仍显示“演示数据 · 来源待核 / seed 状态条目”；v21 起顶栏与地图角标不再重复显示，总体状态在“关于与来源”的“数据状态与免责声明”统一说明。
- `verified`：人工打开来源页面逐条核对以下全部项目，且来源等级满足 §2：
  1. 标题（中英文）所指事件与来源一致；
  2. `date_start`/`date_end`/`date_precision` 与来源一致，且没有把签署日/生效日/纪念日混用；
  3. 地点/坐标与来源、事件实际发生地一致（当前模型是地点级代表点，不做建筑级精确声明）；
  4. `summary_zh`、`context_zh`、`significance_zh` 的每个事实陈述有来源依据；
  5. `category`/`subcategory`/`importance` 为编辑分类，不声称是来源原文；`key_people` 只列来源中出现且直接相关的人；
  6. `source_url` 可打开且标题与 `source_title` 相符、`source_publisher` 正确。

### 4.2 晋级与回退

- 只有核验人确认上述清单后才可把 `source_status` 改为 `verified`，同时填 `verified_at`（实际完成日，ISO 日期）和正确的 `source_publisher`。
- 仅靠 Wikipedia（T3）不得晋级；需至少一条 T0/T1 证据，或两个彼此独立的可靠来源（T2 仅作交叉索引）。验证证据与差异应记录在 PR/审阅记录中；`verified_at` 本身不是证据。
- 链接失效、无法打开、只有搜索摘要、事实与来源不符、日期/地点不确定，均保持或回退为 `seed`，并清空 `verified_at`。
- 禁止脚本自动批量晋级、按域名自动晋级、或按“看起来合理”晋级。当前没有任何 `verified` 事件；`verified_at` 全为 `null`。

### 4.3 当前网络限制

在本验收环境，`en.wikipedia.org` DNS 能解析（`157.240.17.35` 等），但 HTTPS 请求超时；作为对照，`https://www.nationalarchives.gov.uk/` 返回 200。因此不能把当前网络下的“无法打开”解释为链接永久失效，也不能声称页面已逐条访问。**任何没有完成人工逐条核验的条目必须保持 `seed`。**

## 5. 禁止编造规则

1. 不编造事件、日期、地点、人物、数字、引文、动机、因果或评价；不要为了填满矩阵/时间轴生成“占位事件”。
2. 不编造 `source_url`/`source_title`/`source_publisher`；必须是有据可查的真实页面或机构名。移除/更正来源前先保存依据。
3. 不把未核对的推断写入 `summary_zh`、`context_zh`、`significance_zh`。后两者没有编辑完成就保持 `null`，不复制摘要冒充研究。
4. `key_people`、`tags`、`related_event_ids` 只能由编辑人工添加；不要批量从标题抽词、用模型自动生成人物/关系或将其当作已核验事实。
5. 日期不确定时降低 `date_precision` 并按 §7 写成明确范围；不得用“看起来像”的日期补成精确日。地点只用 `places.json` 的地点级代表点，不声称精确到场馆。
6. 不得把 `source_status` 设为 `verified`、填入 `verified_at` 或伪造 `source_publisher` 来绕过检查；本地校验器只能拦截结构性问题，不能证明事实，人为伪造仍须审核责任。
7. 不把 Wikipedia 条目本身描述成“已核验”或“原始档案”；T3 仅作 seed 线索。

## 6. 去重规则

- **身份**：`id` 是稳定主键，必须全库唯一（本阶段 `tooling/validate-data.mjs` 强制）。删除后不复用旧 id；需要重命名时同步更新所有 `related_event_ids` 与 `topicAliases`。
- **同一事件合并**：同一历史事件在不同来源、不同翻译下出现时，只保留一条规范化记录；优先采用更可靠的日期/地点/表述，在来源中保留最佳来源。不要因为多了一个来源就新增一条事件。
- **可接受的同一来源 URL**：同一人物/主题的不同里程碑可共享一个 Wikipedia 文章 URL，例子：出生与逝世、抵制开始与结束、同一战争中的不同战役（各自文章不同则无需共享）。共享 URL 不是重复；判断依据是事件语义是否不同。
- **不应拆成多条**：同一事件的开始/结束日应在一个记录中用 `date_start`/`date_end` 表示；不要把连续日期逐日拆事件，也不要为同一天的同一事件按来源语言重复建条。
- **手工复核重复**：除重复 id 外，审阅时检查“规范化英文标题 + date_start + place_id”是否重复；已存在同名不同里程碑（例如 Montgomery bus boycott 的开始/结束）是允许的，但标题应补足语义以消歧。当前校验器仅把重复 id 当硬错误；其他重复信号需人工审核，避免误合并同名不同事件。
- `related_event_ids[]` 用于语义相关而非去重；必须引用真实事件、不能自引或重复，推荐双向并说明关系类型（先以标签/摘要说明，未来再考虑单独 relation 类型）。

## 7. 事件时间跨度规则

- 日期均为 ISO `YYYY-MM-DD`；范围**含首尾**。应用用 `date_start <= windowEnd && (date_end ?? date_start) >= windowStart` 判断相交。
- `date_end`：单日事件为 `null`；多日/持续过程用真实结束日（含首尾）；开始日期不得晚于结束日期。
- 所有日期必须位于 **1600-01-01 至 2025-12-31**；1600 年前背景（如 1215 大宪章）不伪装成时间轴事件，放在 About 的背景阅读或未来 context 结构。
- `date_precision` 是所存日期的精度（granularity），与 `source_status` 的证据可信度分开：

| 值 | 意义 | `date_start` | `date_end` | 典型用法 |
| --- | --- | --- | --- | --- |
| `day` | 按日记录（缺省）；精确到日或已知起止日 | 真实起始日 | `null`（单日）或 ≥起始真实结束日 | 绝大多数事件；当前390条中387条为`day`，3条年度事件（Kamehameha统一1810、Klondike1897、Fairbanks1903）为`year`并规范为整年范围 |
| `month` | 只确定到月份（含整段月份范围） | 该月第 1 天 (`YYYY-MM-01`) | 必须是某月最后一天（结束月的最后一天），不能 null | 只知道月份时，用整月范围避免窗口漏选 |
| `year` | 只确定到年份（可跨整年） | 当年 1 月 1 日 (`YYYY-01-01`) | 必须为某年 12 月 31 日，不能 null | 只知道年份时；不要用 `jan1` 伪装精确日 |
| `era` | 仅确定到时期/时代 | 时期下界（显式给定） | 时期上界（非 null，>=起始） | 时代、战争/运动等无明确月日范围；综述性/背景性事件要标明近似边界 |

- 不知道日时不要用 `day` 猜一个日期；应降低精度并按上表归一化成完整范围。若已知准确的起止两天跨多年，仍用 `day` 并给出 `date_end`。
- 历史历法（Old Style/New Style）或时区差异：存现代公历归一化日期；在 `context_zh`/摘要中说明采用日期惯例（如已有人物生卒日/加冕日的选择），不要无说明混用。
- 当前数据日期：`date_start` 1600-12-31 至 2025-11-04；7 条有 `date_end` 的区间；全部 `date_precision: "day"`。未来若证据只支持年/月/时代，必须按上表降级并归一化范围。
- 日期校验在 `tooling/validate-data.mjs` 与 `scripts/lib/validateData.mjs` 都会检查范围/顺序；精度归一化规则也在两处检查。

## 8. 本地校验、生成与复核命令

### 8.1 命令

```powershell
# 只读本地校验；不联网
node tooling/validate-data.mjs
# 等同于通过 npm 脚本：
npm run verify:data:governance

# 从 scripts/sources 重建生成数据，再做既有产品级校验
npm run data:build
npm run verify:data

# 改动代码后
npm run lint
npm test
npm run build
```

`tooling/validate-data.mjs` 检查必填基础字段、可选字段类型、坐标范围、日期范围与精度归一化、重复 id、`source_url` 格式、来源状态/`verified_at` 一致性、related id 完整性、关键地点覆盖（每个 ≥5 条）。通过时退出码 0，任一错误退出码 1 并列出错误。它是离线校验：不验证 URL 是否可打开、事实真假、来源是否真的支持摘要；这些必须人工完成（§4）。

`npm run verify:data` 是产品原有结构校验（数据数量、国家/类别覆盖、关键地点、Wikipedia URL 等）；两者都需通过。`tooling/validate-data.mjs` 的 URL 规则检查 HTTPS 格式，不限制域名；当前产品校验仍只允许英文 Wikipedia URL（见 §2.1 的后续 UI 约束）。

### 8.2 一条数据从编辑到入库

1. 先确认它不是现有事件的重复（§6），并决定日期精度和范围（§7）。
2. 在 `scripts/sources/events-*.mjs` 加/改元组；可选的治理字段放第 12 项对象；新事件默认 `source_status:"seed"`、`verified_at:null`。
3. 运行 `npm run data:build` 生成 `data/events.json`；不要手改生成结果。
4. 运行 `node tooling/validate-data.mjs` 和 `npm run verify:data`；有错误先修复，不能绕开。
5. 修改后运行 `npm run lint`、`npm test`、`npm run build`；若本次包含 UI 或打包变更再按发布流程运行 `npm run dist:win`。
6. 只有完成 §4 的人工核验才可改 `source_status:"verified"` 并填 `verified_at`，并记录证据/差异；否则继续 `seed`。

## 9. 来源复核快照（2026-12-26，历史记录；当前 v10 见 §15）

- `events.json`：**373 条事件、368 个唯一 source_url**；全部为 `https://en.wikipedia.org/wiki/...`（`en.wikipedia.org: 373`）；空 URL 0，格式错误 0；`source_publisher: "Wikipedia"` 373 条；`source_status: seed` **373**、`verified` **0**；`verified_at` 非空 **0**。
- 来源 URL 复用：5 组同一 URL 对应相关但不同的里程碑（如人物出生/逝世、抵制开始/结束），属允许情况；无空/非法主机；所有 URL 由 `scripts/build-data.mjs` 生成，不指向短链、搜索结果或本地路径。
- **实时可达性抽检**：在本机对 368 个唯一 URL 分层抽 10 条做 HTTPS HEAD 探测（4.5s 超时）：10/10 超时；`en.wikipedia.org` DNS 能解析；对照站点 `https://www.nationalarchives.gov.uk/` 返回 HTTP 200。说明本机到 Wikipedia 的链路不可用，而不是这些 URL 全部被判为不存在的页面。**因此当前无法确认全部来源页面的实时可访问性，也未将任何条目升级为 verified。**
- 本轮之前（内容审计补强时）已通过通用搜索索引纠正两处来源标题：`Great_Boston_Fire_of_1760`、`Cocoanut_Grove_nightclub_fire`；不再使用不规范的 `Great_Fire_of_Boston_(1760)` 或 `Cocoanut_Grove_fire` 作为条目标题。`places.json` 137 条没有 `source_url` 字段，故不适用来源 URL 可达性检查。
- 结论：**来源类型为可信公共参考（英文 Wikipedia）但仅属 T3；全部保持 seed，无伪 verified。** 下一批必须在可访问 T0/T1 的网络环境先做 URL/内容核验，再逐条升级；禁止批量晋级。

## 10. 字段与流程的变更控制

- 新增/修改必填字段、枚举、URL 规则、时间精度规则时，同步更新本指南、`src/types/historyAtlas.ts`（仅可选字段）、`src/lib/data.ts`、`scripts/lib/validateData.mjs`、`tooling/validate-data.mjs`、生成器和单元测试。
- 不把可选治理字段用于未完成的叙事回填；UI 目前仍只显示旧的基础字段，新增字段不改变现有界面或交互。
- 事件内容补齐、历史疆域 polygon、来源核验分别列在下一批；不得以“填充更多内容”为由绕过本指南。

## 11. 历史疆域示意、动态标签与地点年代字段（2026-12-26，第一版）

> **已被 §12 取代的初版记录**：本节保留第一版（手工粗多边形、60 features、约 92 KB、虚线边界、低对比度标签）的设计过程和初版说明；当前交付的数量（61）、体积（约 10.17 MB）、几何来源（Natural Earth 1:50m 海岸线/州省轮廓裁剪合并）、配色/线型、标签和验证均以 §12 为准。

### 11.1 定位与来源状态

- **全部为示意 seed，不是精确边界**：`data/territories.geojson` 的 60 个 feature 由 `scripts/sources/territories.mjs` 手工简化，形状是教学用粗多边形；不应当用于边界争议、军事/法律判断或精确面积计算。全部 feature 的 `source_status` 必须是 `"seed"`，界面说明、弹窗和 `docs/ACCEPTANCE.md` §19 均标明“简化示意/非精确边界/来源待核”。不得将 `source_status` 升级为 `verified` 而不做边界级人工核验。
- **来源 URL 是线索而非核验**：每个 feature 的 `source_url` 只是对应英文 Wikipedia 条目提示（如 `Kingdom_of_England`、`New_France`、`British_Raj`），与事件来源规则相同属于 T3 线索，本机不联网验证；不声称已打开核验。现有 `source_url` 的统一 host 校验同样适用于疆域。未引入 OpenHistoricalMap/外部瓦片；所有几何随安装包离线分发。
- **范围**：年代覆盖 1600–2025（校验器逐年检查至少一个 active feature）。包含 England（1649–1659 单独示意为英格兰联邦/Commonwealth of England）、Scotland、Ireland、Great Britain、United Kingdom、France、Spain、Portugal、Dutch Republic/Batavian/Netherlands、Sweden、Denmark–Norway/Denmark、Prussia/German Empire/Germany（含冷战时 West/East Germany 示意）、Habsburg/Austrian Empire/Austria-Hungary/Austria、Russian Tsardom/Empire/USSR/Russia、Ottoman Empire/Turkey、Poland–Lithuania、British India/India/Pakistan，以及 New France、New Netherland、British Colonies、British North America、New Spain/Spanish Florida/British Florida/Mexico、Dominion of Canada/Canada、United States 各扩张阶段、Union/Confederacy、原住民区域示意。它是英美与北大西洋视角的选编，不是全世界完整政权数据库；小邦、殖民地内部边界、战争占领区和精确年代边界未覆盖。

### 11.2 `territories.geojson` schema

`Feature<Polygon | MultiPolygon>`，`properties` 至少包含：

| 字段 | 类型 / 规则 |
| --- | --- |
| `id` | 非空、全库唯一，kebab-case |
| `name_zh` / `name_en` | 非空；用于领土详情和地图标签（英文通常全大写） |
| `polity_type` | 非空英文分类，如 `kingdom`、`republic`、`empire`、`colonial`、`dominion`、`federation`、`indigenous`、`tsardom`、`union`、`confederal` 等；**源值保留英文、卡片显示一律走中文映射**（kingdom→王国、republic→共和国、empire→帝国、colonial→殖民地、province→行省、undivided→未细分区域等），新类型须同步 `scripts/lib/territoryContent.mjs` 与 `src/lib/territoryCard.ts` 并加单测 |
| `overview_zh` | **v12 必填非空字符串**：普通政区概述 35–90 字（U+00 字符计长度；trim 后不得含首尾空白）、1–2 句且必须以中文句末标点收束；`layer_role:"land"` 或 `polity_type:"undivided"` 允许且仅允许使用精确通用兜底句「该时期此区域以示意覆盖显示，暂无更细分的独立政区资料。」（27字，不适用35字下限）。卡片主视图绝不回退技术字段或空白；旧缺字段 bundle 仅由 UI helper 显示该兜底句，生成数据/verify 必须全134条通过 |
| `active_from` / `active_to` | ISO 日期；`active_to` 可为 `null` 表示延续至 2025；`active_to >= active_from`，均在 1600-01-01..2025-12-31 |
| `parent_id` | 非空字符串或 `null`；是色系/概念分组（不一定指向另一个 feature id，如 `british-isles`、`united-states`、`divided-germany`） |
| `fill_color` / `stroke_color` | 颜色字符串；图层按 feature 取色，低透明度、细虚线边界 |
| `fill_opacity` | 0..1 数字；当前 0.11 左右，低对比度 |
| `label_importance` | 数字；标签碰撞排序（大者优先） |
| `min_zoom` / `max_zoom` | 数字且 `max_zoom >= min_zoom`；同时约束该 feature 的多边形与标签在何缩放级别参与 |
| `source_url` | 合法 `https://en.wikipedia.org/wiki/...` 线索 URL |
| `source_status` | 当前必须为 `"seed"` |
| `label_lng` / `label_lat` | 可选标签锚点；为避免与关键地点/事件标记碰撞，锚点可在示意区域附近人工偏移（不是精确地理中心） |

- **年份快照解释**：显示与过滤按当前窗口起始年份（`displayStartDate` 的日历年）决定，区间边界以日历年快照近似（如美国 `1776-01-01` 起显示独立阶段；1861–1864 显示 Union/Confederacy 示意，1865 起恢复 United States）。字段虽为 ISO 日期，语义是年粒度示意边界，不是精确到日的历史结论。
- **现代参考边界（现行 v19/v21）**：`countries.geojson` 是 Natural Earth 1:50m（公有领域，242 features）现代国界，不参与 `territories.geojson` 的 seed 来源计数。默认关闭且关闭时双图层完全隐藏；开启时全时间轴/全区域生效，样式为亮冷色 `#e6f4ff` 虚线（opacity 0.90、dash `[5,4]`、zoom 线宽 1.2–2.8px），下方深色 `#06131d` 光晕（opacity 0.48、宽 3.2–4px）；顺序在历史填充/边界实线之后、DOM 事件标记/关键地点/标签之前，不随历史层开关改变。图例只保留短句“现代参考边界：亮色虚线”，不再重复旧版极淡/长脚注；不得把现代国界与历史多边形渲染为同一精确边界声明。

### 11.3 动态标签（`src/lib/historicalMap.ts`）

- 各疆域 feature 自带的 `name_zh` / `name_en` / `label_lng` / `label_lat` / `label_importance` / `min_zoom` / `max_zoom` / `active_from` / `active_to` 生成政权标签；另有 `BASE_MAP_LABELS`（北大西洋、加勒比海、墨西哥湾、北海、Plymouth、Dublin、1624–1664 的 New Amsterdam）为同一文件内的低对比度示意标签。全部为 seed、纯装饰性文字；不随安装包外发网络，也不作为事件证据。
- `selectActiveTerritories(collection, year, zoom?)` 与 `selectMapLabels(collection, year, zoom)` 是纯函数；`getHistoricalPlaceDisplayName(place, year)` 解析历史名称；`isPlaceVisibleInYear(place, year)` 应用年代过滤。Unit tests 在 `tests/unit/historicalMap.test.ts`。
- **碰撞/遮挡**：标签是 DOM marker（非 glyph PBF/symbol 图层），不请求字体或瓦片；显示由年/缩放与轻量矩形碰撞决定。候选先按 `label_importance` 降序，避开可见的关键地点/事件 marker、脉冲的 padding 与地图 UI 控件；被顶替的标签 `data-visible="false"` / `data-collision` 记录原因。标签层级 `z-index:2`、`pointer-events:none`，始终低于关键地点（z≥5）、事件 marker（z6）与脉冲（z10）。碰撞在 `moveend`/`zoomend`/`resize` 与 React 数据变更时更新；飞行/拖拽动画途中标签自身随 MapLibre Marker 移动，但碰撞结果只在结束后重算。标签为低对比度小字，必要时宁可隐藏也不压住事件。
- **已知限制**：为避让标记，个别标签锚点会偏离对应领土中心（如 1654 英国视图）；低缩放仅保留 `min_zoom` 允许的主要政权/海洋。Plymouth/Dublin 是动态聚落标签，不是第 17/18 个 key place，也无 key-place 按钮/事件列表；它们用于满足 1654 早期聚落显示，不改变 16 个关键地点数据。标签文字/锚点是人工示意，非地名学考证。

### 11.4 地点年代字段（向后兼容）

`places.json`（由 `scripts/sources/placeHistory.mjs` 合并生成）新增可选：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `founded_year` | 整数或 `null`（缺省视为 null） | 大致建城/设治/首次特许年份，仅用于地图主标记/标签的年代可见性；不是精确考古结论。当前值：London 43、Edinburgh 1124、Manchester 1301、Liverpool 1207、Bristol 1155、Oxford 912、Cambridge 1209、Boston 1630、New York 1624、Philadelphia 1682、Washington D.C. 1790、Chicago 1833、Los Angeles 1781、San Francisco 1776、Jamestown 1607、Gettysburg 1786。 |
| `active_from` / `active_to` | ISO 日期或 `null` | 地图年代可见窗口；缺省时 `founded_year` 作为下界、无上界。当前 16 个 key place 的 `active_from` 为 1600 或建城年、`active_to` 为 null；其余 121 个 place 字段为 `null`/空数组以保持兼容。 |
| `historical_names` | `{name_zh, name_en, from_year, to_year|null}[]` | 按年份匹配的历史显示名；当前只给 New York 设置 `新阿姆斯特丹 / New Amsterdam`（1624–1664），其他为空数组。搜索/地点面板仍使用规范名，事件数据不变。 |

- 旧 `places.json` 缺少这些字段时，loader 与校验器仍接受，地图上默认常驻所有旧地点（不制造年代变化）；新增字段存在时严格校验类型/范围。`key_places.json` 的旧 `active_from/active_to` 仍保持 `null`，不被新过滤替代。当前 16 个 key place 仍在数据里、地点面板/搜索/事件列表仍可打开，**只是地图主标记按年代隐藏/显示**；不修改事件 `place_id` 或计数。
- 关键地点当前数据的最早事件均不早于其地图可见年（例如 Boston 最早 1630、Washington 最早 1800），因此不会出现“事件在地图上找不到关键地点主标记”的正常数据情况；若未来新增早于 founded_year 的事件，`buildWindowMarkerModel` 的 `activeKeyPlaceIds` 会让它退化为独立事件 marker 而不会消失（`tests/unit/mapMarkers.test.ts` 覆盖）。

### 11.5 生成、校验与变更控制

- 修改 `scripts/sources/territories.mjs` / `placeHistory.mjs` 后运行 `npm run data:build`，再 `npm run verify:data`、`npm run verify:data:governance`、`npm test`。产物是 `data/territories.geojson` 与 `data/places.json`；不要只手改生成 JSON。
- `scripts/lib/validateData.mjs` 新增校验：place 可选字段的形状/日期/历史名称；territory 的必填字段、唯一 id、日期范围、颜色透明度、zoom 范围、label anchor、Wikipedia 线索 URL、`source_status:"seed"`、Polygon/MultiPolygon、1600–2025 每年至少一个 active feature；stats 新增 `territoryFeatures` / `territorySeedCount`。`tooling/validate-data.mjs` 的基础治理校验仍通过；它侧重事件和旧 key place，历史层 schema 以 `verify:data` 为准。
- 数据量：60 features、约 92 KB（JSON 2 空格格式化后）；无大库/topojson、无外部瓦片/字体，启动不会拉取额外网络资源。标签与边界全部本地内联/离线。

## 12. 历史地图 v2：真实海岸线派生的示意疆域、配色与标注（2026-12-26）

> **v6 校正（§14）**：v2/v3 的特征数、字节、顶点数与“当前66 features”的表述已被 §14 取代；v10最终为 **134 features / 25,100,099 bytes / 296,400 vertices**（122具体政权/属地 + 7全球陆地兜底 +5英国内部 outline；见§15），并新增暖色 land fallback/斜线纹理/fallback 标签、全球逐点覆盖校验与十余组按年交接。v2 的几何来源、海岸线、配色与标注设计仍保留；zoom 永不删除多边形，仅调整标签密度并显示英国内部 outline；v3 新相机与空快照提示位置见 §13/ACCEPTANCE §21，v4 统一相机见 §23/§24。

### 12.1 为什么重建、来源与许可

第一版（§11）由少量手写顶点组成，在 1756 欧洲视图中英国、爱尔兰、法国、低地、普鲁士、波兰-立陶宛、哈布斯堡等呈凸包/六边形拼块，邻国覆盖使虚线网格变成脏补丁。本轮只重建地图几何/底图/配色/标签/标记/图例与必要测试，不重写时间轴、自动聚焦、事件流等整体 UI。

- **所有海岸线均来自真实矢量**：`data/countries.geojson` 已升级为 Natural Earth `ne_50m_admin_0_countries.geojson`（v5.1.2，242 个要素，3,083,490 字节，SHA-256 `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`），同时作为暖色陆地底层/海岸线与现代点线参考层数据源。
- **美国州、加拿大省及各州界**：`scripts/sources/geodata/ne_50m_admin_1_states_provinces.geojson`（同版本，2,325,694 字节，SHA-256 `69a0e06e640b2d505858ae1cb63034e4677f3000b35a98e16312932b98c426b9`）。只使用其 USA（51 个州/特区）与 CAN 的省/地区轮廓，不引入外部在线数据。
- 两份 Natural Earth 数据均属 **Public Domain**；取自 Fastly jsDelivr 镜像 `https://fastly.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/...`。运行时完全离线，不请求 CDN/瓦片/字体/API；这些源文件只供 `npm run data:build` 离线重建。
- `scripts/sources/territoryDefinitions.json` 保存 61 个 feature 的 id、名称、年代、polity_type、父色系、重要度、min_zoom、source_url、source_status 等定义（由第一版定义迁移并保留）。`scripts/sources/territories.mjs` 现在**不再包含手写几何**，而是用 `polygon-clipping@0.15.7` 做 union/intersection/difference、用 `polylabel@2.0.1` 找最大陆块视觉中心；两者均为 `devDependencies`，仅构建数据时运行，不进入渲染进程，也不在时间轴/缩放时运行。`placeHistory.mjs` 的 16 个 key place 年代/历史名保持。

### 12.2 几何生成（全部离线）

1. `territories.mjs` 读取 50m `admin0`（来自 `data/countries.geojson`）与 `admin1`，按 `ADM0_A3` / `iso_3166_2` 建索引；对现代国家/州省 Polygon/MultiPolygon 做 union/intersection/difference；坐标四舍五入到 **1e-4 度**，丢掉极小残片并保留环。输出全部 MultiPolygon、全部 land-only（沿 50m 真实海岸线裁剪，北海/大西洋/地中海不会被涂成陆地）。
2. British Isles：从 GBR 的 50m 轮廓按真实群岛分块分出 Great Britain 与 Ulster；`ireland-1600` = IRL + Ulster 真实 IRL/GBR 海岸合并；大不列颠、联合王国 1801/1922、Irish Free State、Ireland 1937 由真实轮廓 union/difference。Scotland 与 England/Wales 由 Great Britain 轮廓与手绘的苏格兰-英格兰边界裁剪线求交/差，海岸线保持真实，只有内部边界是近似。1649–1659 另有 `england-commonwealth` 与 `british-colonies-1607`（排除 NY/NJ/DE，避免与 New Netherland 同期大面积重叠）；1664–1775 `british-colonies` 才含 NY/NJ/DE。
3. 北美：`new-france` = 现代加拿大 + 美国 WI/MI/IL/IN/OH/MN/IA/MO/AR/LA 州界；`british-colonies-1607` / `british-colonies` = 新英格兰+中大西洋+南方真实州界组合（早期排除 NY/NJ/DE）；`new-netherland` = NY/NJ/DE；`new-spain` = 墨西哥 + CA/NV/UT/AZ/NM/CO/TX；Florida 州界用于 Spanish/British Florida；`indigenous-regions` 为 US 大平原州界的低透明重叠示意。美国 1776/1783/1803/1819/1848 与 Union/Confederacy 逐阶段由真实州界并集；加拿大/英属北美/Dominion of Canada/Canada 使用 50m 加拿大轮廓。
4. 欧洲/周边：France、Spain、Portugal、Netherlands、Sweden、Denmark/Norway、DEU、AUT、HUN、CZE、SVK、SVN、HRV、BIH、POL、LTU、BLR、UKR、LVA、EST、IND、PAK、BGD、RUS、TUR、MEX 等均来自 50m 国家轮廓（按区域过滤海外属岛；不改变真实的欧洲本土海岸线）。`poland-lithuania` 合并 POL/LTU/BLR/UKR/LVA/EST；`habsburg-monarchy`/`austrian-empire`/`austria-hungary` 合并 AUT/HUN/CZE/SVK/SVN/HRV/BIH；`denmark-norway` 合并丹麦与挪威本土轮廓；`west-germany`/`east-germany` 由现代 DEU 轮廓与近似德国内部边界裁剪线求交/差；其余阶段沿用对应现代国家轮廓作骨架。
5. **规模/质量**：最终 `data/territories.geojson` 为 **61 features / 10,166,401 字节（约 10.17 MB）/ 120,624 个坐标顶点**，远未达到 25MB 上限，且是地图里唯一较大的数据增量。最小 feature 也有 186 个顶点（Portugal），`new-france` 12,296、`canada-dominion` 11,573、`united-states-1848` 2,459、`poland-lithuania` 1,092、`habsburg-monarchy` 784、`france-1600` 603、`scotland-1600` 595、`spain-1600` 444、`england-commonwealth` 312、`ireland-1600` 303。用公开的 polygon-clipping 对 1600/1654/1700/1756/1776/1801/1861/1922/1991/2025 逐年检查，除 `indigenous-regions` 的低透明重叠示意外，**任意两个 active feature 的交集面积均 <0.03 平方度（无输出）**；同一时期边界不再出现大面积重叠。
6. **不再是精确历史边界**：海岸线是现代 50m 海岸线，历史上岸线变化（围海/填海）、战争占领、朝贡/声索、小邦、殖民地内部边界、省份边界等没有复原。用现代国家/州省轮廓组合来近似历史政权的做法是示意（如 Prussia/德意志诸阶段用现代德国、Habsburg 用奥地利+匈牙利+捷克+斯洛伐克+斯洛文尼亚+克罗地亚+波黑、Poland-Lithuania 含波兰+立陶宛+白俄罗斯+乌克兰+拉脱维亚+爱沙尼亚、Russia 各阶段用现代俄罗斯轮廓、New France 用加拿大+部分美国州等）。所有 feature 仍必须 `source_status:"seed"`；`source_url` 仅是英文 Wikipedia 线索，不因几何变精细而升级为 verified。

### 12.3 schema 增量与锚点

除 §11.2 的必填字段外，当前所有 feature 还包含：

| 字段 | 类型 | 用途 / 规则 |
| --- | --- | --- |
| `stroke_opacity` | 可选 number 0..1 | 历史边界线透明度；普通政权 0.48，原住民重叠示意 0.10。MapLibre `line-opacity` 读该字段；`validateData` 若存在则校验范围。 |
| `label_candidates` | 可选 `[lng,lat][]` | 最大陆块内部 14–18 个分散备用锚点（primary 在前，含四向极值）；前端碰撞失败时按序尝试。validator 校验每个点是合法经纬度。 |
| `label_lng` / `label_lat` | 原有 | 视觉中心：一般为 `polylabel(最大 polygon)`；New France = `[-79.5,46.2]`、British North America / Canada = `[-100,55]`、New Spain = `[-102,24]` 等区域内人工锚点，避免大领土主标签跑到高纬北缘/外围。所有锚点都在其多边形内（生成时 point-in-polygon 校验）。 |

`label_candidates` 让标签可在本政权真实陆地内避让城市/事件药丸与其它标签，不再把整张英国标签放到西南海面；其余属性、配色 key（仅生成器内部）不进入输出。`data/territories.geojson` 与 `data/countries.geojson` 均在打包白名单中，启动时**只读取/解析一次**；年份切换只调用 `selectActiveTerritories` 按年份与 min/max zoom 过滤已解析的 features 并 `setFilter` id 列表，**不会每帧重新解析 GeoJSON**。GeoJSON 体积 10.17 MB 是允许的高质量海岸线成本，标签锚点和聚类哈希都是 JS 常量/预计算。

### 12.4 渲染、配色与层级（`AtlasMap.tsx` / `styles.css` / `Legend.tsx`）

- **海陆**：MapLibre background `#091826`（深海军蓝）+ CSS `.map-vignette` 中心微亮/边缘压暗的极淡径向层次；`countries-fill` 是常驻暖石板陆底色 `#2b3837`、`fill-opacity:1`（任何年份、任何历史图层开关都可见）；本地经纬网 line-opacity 0.065。现代参考边界 `countries-outline` 为可选细点线，默认 **不可见**、`line-opacity:0.055`、`line-dasharray:[1.1,3.4]`，不再随历史层开关改变透明度，不抢历史边界。
- **历史图层**：`territories-fill` paint 使用 feature `fill_color` + `fill_opacity`；`territories-outline` 使用 feature `stroke_color` + `stroke_opacity`，**细实线**（无 `line-dasharray`），line-width 随 zoom `0.5→0.9→1.4`（zoom1.5/4/8）。色调：英国/UK `#b8584e/#ee9d8a`（陶土红），法国 `#42649d`（靛蓝），西班牙 `#ae873e`（赭金），Habsburg `#c09a48`（琥珀），普鲁士/德国 `#58798c`（钢灰蓝），荷兰 `#c98748`（暖沙橙），波兰-立陶宛 `#946c9c`（玫瑰紫），瑞典 `#4b8b9a`（钢青），丹麦-挪威 `#789eab`（冰蓝灰），奥斯曼 `#4f9278`（青绿），早期英属殖民地/加拿大 `#7e9784`，Indigenous `#8e8262` 仅 0.03 填充/0.10 描边。填充透明度 0.20–0.27（原住民例外）。相邻主要政权无大面积重叠；低透明原住民为大平原重叠示意，不作为精确边界。
- **图例/开关（现行 v17/v18/v19/v21）**：三开关默认 `territories:true, labels:true, modernBoundaries:false`；国家图例与筛选统一短名“英国 / 英属、美国 / 英属北美、英美共有、其他”；保留“圆点大小 · 重要度 1–5”“当年代关键地点 / 当前窗口有事件”、单行短图例“斜线：未细分/属地兜底示意”“现代参考边界：亮色虚线”；图层行用明确开关+开/关文字，底部摘要“图例与图层 2 / 3”。底图 Public Domain、事件来源 Wikipedia/来源待核、seed/非精确边界长脚注不再在图例重复，统一归入“关于与来源”弹窗。localStorage key 仍 `uk-us-history-atlas.map-layers.v1`，旧用户保存值仍恢复。
- **城市/事件**：普通 city dot 7px 深色核心、小号象牙边；priority 9px；当前窗口有事件 `is-active` 11px 暖金；选中更亮。计数徽章由旧青底金圈改为 14px 深珊瑚红底+浅象牙描边+白字，贴主 marker 右上。关键地点事件仍合并为一个主 marker，不再额外 event dot；London 在 1756 截图是单一金色点+一个红色 `1` 徽章+右侧“伦敦”标签。非优先级城市在 `is-low-zoom`（<4.5）且非 active/selected 时 CSS 隐藏（DOM/ARIA/计数仍在，放大到 4.5+、聚焦 zoom7、active 或 selected 恢复）；标签无事件缓存问题。
- **标签**：`.map-label-en` 为亮象牙/浅金衬线大写 12px（overview 9px）600 字重、字距、2px 深色描边/光晕；`.map-label-zh` 暖象牙 10px（overview 7.5px）；海洋淡蓝灰斜体、较低 contrast；聚落为深色半透明药丸、有细边与圆角，和政权标签区分；`NEW NETHERLAND` overview 使用 8px 英文单行（中文不显示）避免被纽约/Boston 标记挡住，PLYMOUTH/DUBLIN overview 只显示英文药丸。长政权名 overview `max-width:78px` 自动折行（NEW / NETHERLAND 等），regional 12px 不折行。运行时 `selectMapLabels` 按 `label_importance` 降序；collision 矩形现在只针对 key marker 的**可见 dot / 可见 label 药丸**、event marker、focus pulse、UI overlay、其他已接受标签，并要求完整在 viewport 内；不再用 28px 透明点击热区挡住标签。每 label 先尝试 primary 再尝试 `label_candidates`（按距中心近到远），全部失败才隐藏并在 `data-collision` / `data-collision-attempts` 留原因；`data-anchor-index` 记录最终锚点序号。标签 `z-index:2`、`pointer-events:none`，低于 key marker dot≥5/event6/脉冲10；高 zoom max_zoom=6.5 自动隐藏政权标签；海洋/聚落 base label 也 max_zoom≈6.2。旧的重复 `BASE_MAP_LABELS.new-amsterdam` 已移除，改由合并后的关键地点标签“新阿姆斯特丹”负责；Dublin 药丸 `active_to` 为 1921-12-31，让 1922+ Irish Free State/Ireland 标签不被它挤掉。

### 12.5 验证与已知限制

- `scripts/lib/validateData.mjs` 在 §11 的全部 schema 校验上加：`stroke_opacity` 范围、`label_candidates` 点合法性、每个 territory feature 至少 80 顶点、全库至少 50,000 顶点（当前 `stats.territoryVertexCount=120624`，`territoryFeatures=61`、`territorySeedCount=61`；`countryFeatures=242`）。`npm run verify:data` / `verify:data:governance` 必须为 0；`npm run data:build` 重建输出 61 features 与这些 stats；packaged `verify` 读 countries=242。
- 单元测试新增“dense Natural Earth 50m coastlines instead of coarse hand-drawn blocks”：总顶点 >100,000，England/Scotland/Ireland/France/Spain/Dutch/Habsburg/Poland 各 >200，New France >5,000，British Colonies >500，England 多部件且候选锚点 >5。历史地图/图层偏好/数据测试相应更新到 61 / 242 / default modern off / 移除 base new-amsterdam。E2E 1654 检查 14 个可见标签、New Netherland 可见、`british-colonies-1607` active、New Amsterdam 仍由关键地点标签呈现、现代边界默认关、无 visible 重叠；1756 由 probe 截图/全目标标签清单实测（见 `docs/ACCEPTANCE.md` §20）。
- 仍为示意 seed；现代 50m 海岸线不能充当 1600s 精确岸线；历史内部边界主要用现代国家/州省边界裁并，部分政权为现代继承国轮廓近似；原住民大平原为低透明重叠；选编略去许多小邦/战争占领/殖民地内部边界；标签字位和 DOM 碰撞是近似，低 zoom 会隐藏部分次要标签，动画途中仅靠 z-index。运行时仅读入一次 10.17MB GeoJSON，启动/滑动性能实测见 ACCEPTANCE §20；不需要在线 glyph/字体。

## 13. 历史地图 v3：取消多边形 zoom 隐藏、补齐英国内部区域与提示降噪（2026-12-26）

### 13.1 问题与数据更新

- **问题 1**：v2 的 `selectActiveTerritories(collection, year, zoom)` 同时按 feature 的 `min_zoom/max_zoom` 过滤；默认总览仅保留少数英美标签，法国/西班牙/荷兰/普鲁士/哈布斯堡/北欧/奥斯曼/波兰等多边形在低 zoom 根本不进入 `setFilter`（1753 跨大西洋仅英美颜色），拉远到 zoom1.47 时只剩2个标签。**修复**：polygon 一律只按年份激活，zoom 不再删除任何 active 主权；标签用独立 zoom 密度窗口。总览相机也扩大为 `HOME_BOUNDS=[-123,24]→[28,61]`（默认 `center=-47.5,45.4309, zoom=2.292`，`HOME_CENTER/HOME_ZOOM` 初值仅作 fallback），使右侧真正纳入法国、伊比利亚、低地与中欧/北欧/波兰。`UK_BOUNDS`/`US_BOUNDS` 不变；`US` 视角仍全美，`英国` 仍聚焦不列颠群岛；`跨大西洋`/重置/窗口 resize 回新的 HOME_BOUNDS。`map-view-atlantic` 行为不变。
- **问题 2**：v2 将所有 feature 的 `max_zoom` 设为6.5；用户放大到 >6.5（或自动聚焦 zoom7）时 `setFilter` 把全部多边形/标签清零，导致英国成暗灰陆地底 + 顶部黑框“该年份暂无疆域快照，仅显示现代参考底图”。**修复**：主 feature 的 `min_zoom/max_zoom` 现在仅作为**标签密度窗口**（主标签1.2–5.0）；`selectActiveTerritories` 保留可选参数但不使用，所有 active 多边形在任何 zoom 都在 `territories-fill/outline` filter 中。`selectMapLabels` 独立检查 `isZoomInRange(zoom,label.min_zoom,label.max_zoom)`，高 zoom 仅减少主标签、不删除填充/边界/内部区域。**1845 不是空洞**：`united-kingdom-1801`（1801–1921）与 `united-states-1819`、`british-north-america`、法国/西班牙/葡萄牙/荷兰-1813/瑞典/丹麦-1814/普鲁士-1701/奥地利帝国/俄罗斯帝国/奥斯曼/英属印度/墨西哥/原住民等 16 个主权 active；1600–2025 每年 validator 仍有连续覆盖（新增内部区域只叠加，不填空洞）。
- **5 个内部 UK 区域**（`layer_role:"internal"`，`fill_opacity:0`、`stroke_opacity:0.34`、`stroke_color`英国同系）：

| id | 名称 | active | geometry | 顶点 |
| --- | --- | --- | --- | ---: |
| `england-in-union` | 英格兰 / ENGLAND | 1707– | `englandWales − walesClip`（50m GB 海岸） | 251 |
| `scotland-in-union` | 苏格兰 / SCOTLAND | 1707– | 既有50m GB 北界裁出 | 595 |
| `wales-in-union` | 威尔士 / WALES | 1707– | `englandWales ∩ walesClip`（50m GB 海岸） | 89 |
| `ireland-in-uk` | 爱尔兰 / IRELAND | 1801–1921 | 全爱尔兰岛（IRL+Ulster） | 303 |
| `northern-ireland-in-uk` | 北爱尔兰 / NORTHERN IRELAND | 1922– | GBR 的 Ulster 50m 分块 | 99 |

  `walesClip` 是近似 **Dee–Severn** 内部边界裁线（真实海岸仍来自 50m GBR），并非行政界考证。新增后 `territories.geojson` 为 **66 features / 10,288,534 字节（约10.29MB）/ 121,961 顶点**：61 个主权 + 5 个内部区域。主特征最小仍 Portugal 186 顶点，内部 Wales 89、North Ireland 99（validator 80 顶点下限通过）；独立/内部重叠检查排除 `layer_role:"internal"` 与低透明 indigenous 后，10 个检查年（1600/1654/1700/1756/1776/1801/1861/1922/1991/2025）主要主权间 >0.03 平方度交集仍为 **0 对**。全部 source_status seed；Wales 与爱尔兰内部边界为示意，不能当精确省界/边界主张。
- **schema 增量**：可选 `layer_role: "territory" | "internal"`（当前每个 feature 都显式输出）；`min_zoom/max_zoom`语义改为 **label-only**（不再参与 polygon 可见性）：主 feature 输出 `1.2 / 5.0`，内部 `5.05 / 10.5`；基础 ocean/settlement 的各自 zoom 范围不变。`validateData` 增加 `layer_role` 枚举校验；stats 当前 `territoryFeatures=66, territorySeedCount=66, territoryVertexCount=121961, countryFeatures=242`。`layer_role` / `fill_opacity` / `stroke_opacity` / `label_candidates` 等字段仍全部随数据离线分发。

### 13.2 渲染与标签 LOD 策略

1. **数据只解析一次**：启动仍读取/解析一次 `territories.geojson`；`selectActiveTerritories` 按年份返回全部 active（含 internal），`AtlasMap` 分成 `mainIds`（`layer_role !== internal`）和 `detailIds`。`territories-fill` / `territories-outline` initial filter `layer_role='territory'`，effect 用 `mainIds` setFilter；`territories-internal-outline` initial filter `internal`、`minzoom:3.8`、细实线 `0.35→0.55→0.95`（zoom3.8/5/8，颜色同 stroke、opacity get stroke_opacity）、effect 用 `detailIds` setFilter；三者 visibility 同 `mapLayers.territories`。**无 maxzoom 过滤 main polygon**，所以任意 zoom（≥min1.2）都能看到当前历史填充/实线；内部边界在 zoom≥3.8 自动叠加，不依赖现代参考开关。
2. **统计/调试属性**：`data-active-territory-ids/count` 仍统计**主权**（例如 1753=19、1654=20、1845=16），新增 `data-active-internal-region-ids/count` 统计内部层（1753=3: England/Scotland/Wales；1845=4 加 Ireland；1922+=4: England/Scotland/Wales/Northern Ireland）。1830 等 internal 只在 active 年；1845 全部4个出现。
3. **标签层级**：`selectMapLabels` 先按年取全部 label，再按 `min_zoom<=zoom<=max_zoom` 筛选。主标签下限1.2，所以 **1753 默认20+ 标签**（实测21）包含法国/西班牙/葡萄牙/荷兰/瑞典/丹麦-挪威/普鲁士/哈布斯堡/奥斯曼/波兰/英国/爱尔兰/北美殖民地/新法兰西/新西班牙/佛罗里达/原住民等；**1654 默认22**；**1700 21、1776 21、1801 18、1861 18、1922/1991/2025 18**。zoom4.389 UK view 仍主标签（如1845 UNITED KINGDOM）；**zoom≥5.05 主标签退出，内部 ENGLAND/SCOTLAND/WALES/IRELAND（1922+ NORTHERN IRELAND）标签进入**；1845 zoom5.389 实测6标签（四个内部+北海+Dublin），zoom7.389 仍1个内部标签且16个主权 active；London 焦点（place search，zoom6）显示 ENGLAND/WALES 与城市/事件 marker。主权标签的高 zoom “隐藏”是层级让位，不是无标签/无边界；关闭 labels 开关时才全无标签。
4. **极宽总览**：`mapZoomValue<2.05` 加 `is-far-overview` CSS：隐藏所有 city marker dot 和 key label（DOM/窗口事件计数/点击语义仍在，恢复于≥2.05），使有限像素给国家/大区标签。1753 zoom1.292（默认基础上按一次缩小）实测17标签：仍有法国/西班牙/瑞典/丹麦-挪威/普鲁士/哈布斯堡/俄罗斯/奥斯曼/波兰/英属印度/新法兰西/英属殖民地/原住民/新西班牙等所有区域，只是荷兰/葡萄牙等挤压标签按碰撞让位；**多边形19个仍全部渲染**。不能将“某些极宽标签让位”理解为只显示英美；默认 zoom2.292 1753 完整显示21个含荷兰、伊比利亚、北欧。
5. **空提示降噪**：删除 `AtlasMap` 顶部绝对定位 `territory-empty-notice` 与其 z-index/UI collision 条目；`App` 用 `selectActiveTerritories(...,getSnapshotYear(startDate)).length` 派生 `hasTerritorySnapshot` 经 `EventStream` 传 `Legend`；仅当 `mapLayers.territories && !hasTerritorySnapshot` 时在左栏图例显示 `<p class="legend-territory-empty" data-testid="territory-empty-note" role="status">当前年份暂无历史疆域快照；底图仍显示陆地与可选现代参考边界。</p>`。正常1600–2025数据任何时候都不会触发；空 territories 夹具验证只出现图例备注、无任何地图遮挡浮层。
6. **相机**：HOME_BOUNDS 扩为上述；1453? 不涉及，实际 1753 默认 center=-47.50,45.4309 zoom2.292，1753 默认截图同屏含北美东部/北部与完整法国、西班牙、低地、中欧、北欧（波兰/奥斯曼/俄罗斯部分）；`map-view-atlantic` / reset / resize 回同一 HOME；`map-view-uk`/`map-view-us`/自动聚焦 fitBounds/flyTo/同城合并的 view 代码未改。颜色/线宽/50m 基础数据/countries 242/现代参考默认关闭等 §12 内容继续有效。

### 13.3 本轮验证

- 最终日志目录 `_tooling/historymap-v3-release-logs`：`npm run lint` 0；`npm test` 0 — Vitest **12 文件 / 95 用例**（新增 zoom-independent polygon / 1845 internal coverage / label-only zoom / high-zoom UK labels 等；数据数量66），Playwright **26 用例（22 atlas +4 resilience）全过，2.4m**；`npm run build` 0（Vite3.63s；JS1,056.93 kB/gzip300.51；CSS133.48 kB/gzip23.76；HTML0.78）；`npm run dist:win` 0。`npm run data:build` 0；`npm run verify:data` 0（countryFeatures242, territoryFeatures66, territorySeedCount66, territoryVertexCount121961）；`verify:data:governance` 0；typecheck 0。最终 `npm test` 完整通过（此前单独 atlas 22/22、empty retry 通过记录保留）。
- 新增/更新 E2E：`1753 keeps the European gallery and 1845 UK zoom keeps polygons, internal regions and labels`（1753默认 19主权 `activeTerritoryIds` + 21 labels目标 id含法/西/葡/荷/北欧/普/哈/奥/波/奥斯曼等；1845 UK view active=16、内部身份证含 England/Scotland/Wales/Ireland、zoom5.389 显示4内部标签且主UK标签不再、zoom7.389 active ids不变且仍有标签、top空提示count0、label/marker重叠0；label-label重叠0）；1654 E2E 更新为22标签并检查欧洲 gallery；快照6年 E2E 全部含“labels不重叠”；空 territories E2E改测图例低干扰备注且 `territory-empty-notice` count0。旧自动聚焦/暂停锁定/同日fitBounds/合并/事件流/搜索/详情全部回归通过。
- 探针/截图：最终 `probe-v3-final.log` 1753-default zoom2.292 labels21 active19 overlaps0；1753-wide zoom1.292 labels17 active19；1845-uk-view zoom4.389 labels9 active16；1845-uk-zoom-plus-1 zoom5.389 labels6 active16；plus2 zoom6.389 labels3；plus3 zoom7.389 labels1 active16；London place focus zoom6 labels2 active16，empty notice none。最终 `probe-classic-final.log` 1654默认22 labels、1700默认21、1756欧洲居中15、1776/1801/1861/1922/1991/2025各对应 labels（21/18/18/18/18/18），overlaps0、console errors none。截图新增 `docs/screenshots/16-history-1753-atlantic.png`、`17-history-1753-wide.png`、`18-history-1845-uk.png`、`19-history-1845-uk-internal.png`、`20-history-1845-london-focus.png`，并刷新01/10–15。
- 性能：dev Electron fresh-profile 冷启动 **2,012 ms**；24次跨年时间轴跳转 **median2.4ms/p95 3.1ms/max4.2ms**；zoom-in到新zoom **265.7ms**（含260ms动画）；DOM 603 nodes（比v2 588+15）。打包冒烟：已安装exe启动 **2,121ms**（含400ms settle），portable **4,588ms**（自解压开销）；全部多边形/更多标签下拖动缩放无明显卡顿，无每帧解析。最终安装 Setup/portable 断网CDP结果：1700 initial21标签、1654 early22标签、earlyOverlaps0/ukOverlaps0、modern off→on→off、reload全off且0 labels、errors/nonlocal/network-guard0、packaged:true、child exited；pause/focus smoke最终安装+portable均通过。具体产物哈希/大小/时间见 ACCEPTANCE §21。

### 13.4 已知限制（v3）

- 内部 UK 区域仍是示意：Wales–England 用近似 Dee–Severn 裁线；England/Scotland/Wales 是现代 constituent 区域骨架；Ireland 1801–1921 全岛、Northern Ireland 1922+ 来自身份/边界示意，不声称是精确历史省界。它们 `fill_opacity:0` 仅边界/标签，不计入 `activeTerritoryIds` 主权统计；主要主权重叠检查排除 internal/indigenous。
- 极宽 zoom1.292 只显示17个较重要标签（部分如荷兰/葡萄牙让位，但所有19主权填充仍渲染；默认zoom2.292完整显示含荷兰等21 labels）。关闭“周边标注”会隐藏全部标签（用户选择）；高zoom时主权标签让位给英国内部标签/城市，不表示历史政权消失；碰撞为矩形近似，动画中仅靠 z-index。1753默认相机更偏大西洋两岸但最西到-123°，美国西海岸边缘城市在美国视图仍全；DOM/ARIA/事件/焦点等不受影响。
- 未改 events/places/key_places 数据、合并/自动聚焦/暂停/筛选/搜索/详情代码语义；未引入在线瓦片/字体/glyph/API，未新增运行时依赖；`polygon-clipping`/`polylabel`仍是 dev-only。未推送、未重打 Tag/Release；未签名exe等限制沿用。

## 14. 历史地图 v4：全球陆地兜底与系统性政权/属地覆盖（2026-12-26）

> **v7 标注校正（2026-12-27）**：本节及更早描述的 `max_zoom`（具体政权 5.0、land fallback 4.7）与每国 14–18 个候选锚点已被 v7 取代：现在所有 `layer_role:"territory"` 与 `layer_role:"land"` 的 **`max_zoom:12.0`**（内部 UK 标签仍 5.05–10.5），高缩放持续返回政权/兜底标签；每国预计算候选至少 **26 个**（普通国家约26–33、平均30；美国州级合并阶段因聚落/子区域锚点较多可达45–74）：33×33 内部网格最远点采样 + `data/places.json` 中落在该国几何内的真实聚落/首都/子区域锚点 + 四向极值，算法从质心/聚落锚点出发，用最远点补齐至候选总数至少26（再加极值）。18 个政权新增可选 `detail_name_en/detail_name_zh/detail_min_zoom:5.3`（见 `territoryDefinitions.json`），运行时 zoom≥5.3 显示正式历史全名，低/中缩放保留短名。`AtlasMap.tsx` 另有 **当前视口动态可见内部锚点**（9×7→17×11 屏幕网格，unproject 后 point-in-polygon，保证只落在真实境内；优先中央、避让硬 dot/主城市/事件/UI/已接受标签），以及分级城市优先级：zoom<5 政治标签优先、普通城市可让位，zoom≥5 的 London/Oxford/Cambridge/Edinburgh 与事件相关/选中城市为硬避让，其余次要城市最后放置，冲突则 `data-label-collapsed`（CSS 隐藏但保留 DOM/可点击/hover/选中恢复）。当前 `data/territories.geojson` **23,683,187 bytes（约22.59 MiB）/ 280,390 vertices / 124 features**（几何顶点未变，增加的是标签候选与正式名元数据）；其余 §14 覆盖/时间线/land fallback/渲染层仍有效。高缩放与动态锚点验收见 `docs/ACCEPTANCE.md` §25。

### 14.1 数据模型与数量

- **`data/territories.geojson`**：**134 features / 25,100,099 bytes（约23.94 MiB）/ 296,400 vertices**。其中 **122** 个 `layer_role:"territory"` 具体历史政权/属地/复合示意、**7** 个 `layer_role:"land"` 全球陆地兜底（按洲分组：Africa / Asia / Europe / North America / South America / Oceania / Antarctica）、**5** 个 `layer_role:"internal"` 英国内部 outline/label；全部 `source_status:"seed"`，不声称精确历史边界。数据体积在规格 10–30MB 内；仍只在启动时解析一次，时间轴/平移/缩放只按年份/相机筛选和更新已解析源。
- **新源文件 `scripts/sources/territoryCoverageDefinitions.json`（58 条）**：与既有 `territoryDefinitions.json` 一起由 `scripts/sources/territories.mjs` 合并生成；`build-data` 仍是一条命令，生成时一次性计算并写回 `data/territories.geojson`（不手工改生成文件）。新增 `color_key`（italian/belgian/norwegian/centralEuropean/baltic/balkan/caribbean）及 land fallback 的显式 `fill_color/fill_opacity/stroke_opacity/no_label` 字段。
- **land fallback 构建**：读取同一 `data/countries.geojson`（Natural Earth 1:50m admin-0，242 国）；按 `CONTINENT` 分组（Seven seas open-ocean 岛按邻近大洲归类）；每个洲保留 **全部国家原始多边形（不简化、不抽稀、不丢弃小岛）** 合并为 MultiPolygon，因此与历史几何共用完全相同的 NE50m 海岸线数据。`cleanGeometry` 对 land 分支使用 `keepTiny:true`，避免旧最小面积门槛删掉小岛。feature 属性：`polity_type:"undivided"`、`active_from:"1600-01-01"`、`active_to:null`、`fill_opacity:0.92`、`fill_color` 为暖灰褐/橄榄（如 #5a4e3b；`stroke_opacity:0`）；Europe/North America 因具体覆盖已很密，不生成误导性 fallback label（`no_label:true`），Africa/Asia/South America/Oceania/Antarctica 生成低对比度 fallback 标签（`label_importance:1.25`、`min_zoom:1.2`、`max_zoom:4.7`、kind `fallback`）。
- **已有数据时间线修订**（避免交接缺年）：`sweden-1600` 止于1813；`netherlands-1813` 止于1814（保留1813–1814 主权公国）；`russian-empire` 止于1794（1721–1794 段）；`soviet-union` 止于1939（1922–1939 段，不含波罗的海）；`austria-hungary` 止于1917；`austria-1919` 从1918开始。新 feature IDs与交接在 §14.2。
- **共享几何/后续复用**：`geometries` 映射新增 ID 到同一中间 geometry 对象（如 `swedenNorway`、`lowCountriesSouth`、`unitedNetherlands`、`sovietCore`、`sovietUnionFull`、`russianEmpireWestern/Imperial`、`yugoslavia`、`swedenNorway` 等），`cleanGeometry` 负责统一量化到4位小数（保留原精度）；land fallback 原样保留小岛。所有多边形仍由真实海岸线（union/clip）而来，不是凸包/手绘块。

### 14.2 交接表（全部 seed / 示意；括号内为 feature id）

| 区域 | 连续交接 |
| --- | --- |
| 低地/瑞士 | Spanish Netherlands(1600–1713) → Austrian Netherlands(1714–1794) → French Low Countries(1795–1814) → United Netherlands(1815–1830) → Belgium(1831–1838 BEL+LUX) → Belgium(1839+ BEL)/Luxembourg(1839+ LUX)/Netherlands(1831+ NLD)；荷兰本体 Dutch Republic(1600–1794)→Batavian(1795–1805)→Kingdom Holland(1806–1810)→French Netherlands(1811–1812)→Netherlands-1813(1813–1814)→United Netherlands(1815–1830)→Netherlands-1831(1831+)。Switzerland(1600–2025)。 |
| 北欧 | Denmark–Norway(1600–1813)→Denmark(1814+); Sweden-1600(1600–1813)→Sweden–Norway(1814–1904)→Sweden(1905+)/Norway(1905+); Finland Sweden(1600–1808)→Russian Grand Duchy(1809–1916)→Finland(1918+); Iceland Denmark(1600–1943)→Iceland(1944+); Greenland–Denmark(1600–2025)。 |
| 德意志/意大利 | Holy Roman Empire(1600–1700) → Prussia(1701–1870，含 RUS Kaliningrad 飞地/莱茵兰现代 DEU 全境) → 既有 German Empire/Germany/West+East/Germany-1991；German Confederation(1815–1866，低透明复合，与 Prussia/Austria 叠置); Italian States(1600–1796)→French Italy & Republics(1797–1814)→Italian States(1815–1860)→Kingdom of Italy(1861–1945)→Italian Republic(1946–2025)。 |
| 俄罗斯/波兰/波罗的海 | Russian Tsardom(1600–1720)→Russian Empire(1721–1794 RUS)→Russian Empire Western(1795–1808 含 POL/BLR/UKR/MDA/Baltics/Caucasus/Central Asia)→Russian Empire Imperial(1809–1917 加 FIN)→Soviet Russia(1918–1921)→Soviet Union(1922–1939 不含 Baltic)→Baltic States(1918–1939)/Poland(1918–1938)→Poland Occupied(1939–1944)/Soviet Union 1940(1940–1990，含 Baltic)→Poland(1945+)/Post-Soviet States(1991+，不含 RUS)；RUSSIA(1991+)。Finland(1918+)。 |
| 巴尔干/奥斯曼 | Ottoman Balkans(1600–1829)→Greece(1830+)+Ottoman Balkans(1830–1877)→Bulgaria(1878+)/Romania(1878+)/Serbia(1878–1911)/Montenegro(1878–1917)/Ottoman Balkans late(1878–1911 ALB+MKD)→Albania(1912+)/Serbia & Macedonia(1912–1917)→Yugoslavia(1918–1991)→Western Balkans(1992+)。Ottoman Empire(1600–1922)→Turkey(1923+)。Austria-Hungary→Austria(1918+)。 |
| 北美 | 既有 New France→British North America→Canada/Dominion→Canada；New Spain→Mexico；Florida 三段；US 各阶段；新增 Mexican Northern Frontier(1821–1847，前 New Spain 北疆)、Pacific Northwest Peoples(1600–1847)、Caribbean Colonies & Islands(1600–2025)、Central America(1600–2025)；Greenland(1600–2025) 归丹麦。 |

### 14.3 渲染层顺序与视觉提示

- `buildOfflineStyle` 图层顺序（自下而上）：`ocean`(background #091826) → `graticule` → `countries-fill`（改为暖和深灰褐 #4b4436，始终不透明 land base）→ **`territories-land-fill`**（role land；get fill_color/fill_opacity）→ **`territories-land-hatch`**（role land；Canvas 本地生成 12×12 RGBA 斜线 pattern，map.addImage 于 load 时；透明底，暖白线 alpha 0.17；无网络图片）→ `territories-fill`(role territory) → `territories-outline`(role territory) → `territories-internal-outline`(role internal, minzoom3.8) → `countries-outline`(现代参考，极淡、默认 off、已移到历史边界之上) → DOM event/key markers → pulse → labels。
- `AtlasMap` 的组件数据派生修改：activity filter 显式区分 `layer_role:"territory"`（进入 `data-active-territory-ids/count`；不再把 land 当主权）与 `layer_role:"land"`（`data-active-land-fallback-ids/count`，实测正常年份7/7）；`territories-land-fill`/`hatch` 用 active land ids 过滤，始终可见（不随“历史疆域”开关隐藏；关闭开关仅隐藏具体政权填充/边界，暖色 land base/hatch 仍在）。
- `historicalMap` types：`layer_role` 增加 `'land'`；`MapLabelKind` 增加 `'fallback'`；`polity_type==='undivided'` 的 label kind 为 fallback。CSS `.map-label-fallback` 使用暖灰色低对比度（opacity .62、英文9.5px/中文8.5px），排序最低（importance1.25）只填空白，不挤占法兰西/俄罗斯/奥斯曼等主权标签；标签碰撞仍由原矩形避让处理。
- Legend 文案更新：`历史疆域为简化示意（seed，来源待核），非精确边界；斜线纹理为未细分陆地/属地兜底（示意）；现代参考默认关闭。`（`legend-territory-note` 保留）；不增加顶部浮层，`territory-empty-notice` 仍不存在。
- 纯样式/数据改动，不改统一相机/WASD/缩放/自动聚焦/事件 marker 逻辑；所有 state 仍一次加载，无每帧 GeoJSON parse，无新运行时网络/字体依赖。

### 14.4 强制校验与测试

- **新增 `tooling/validate-territories.mjs`**（`npm run verify:territories`；并纳入 `npm run verify:data = verify-data.mjs && validate-territories.mjs`）：
  1. 从 NE50m `countries.geojson` 生成 **4,971 个全球陆地网格采样点**（2° offset grid，lat −84.8..84.8），先对 7 个 land fallback feature 单独做 point-in-polygon：fallbackMisses=0。
  2. 按 **59 个年份**（1600–2025 每10年 + 强制 1654/1707/1762/1776/1801/1815/1845/1848/1861/1914/1922/1939/1945/1963/1991）检查每个 land sample 至少被一个 active `territory`（非 internal）或 active `land` 覆盖：uncoveredLandSamples=0。
  3. 26 个关键点（挪威、芬兰、比利时、荷兰、卢森堡、莱茵兰、波兰、波罗的海、保加利亚/塞尔维亚/希腊、爱尔兰、德意志中部、意大利、瑞士、西班牙、葡萄牙、法国、土耳其、加拿大、美国西部、美国西北、墨西哥、格陵兰、古巴、中美洲）**逐年 1600–2025（426年）**必须有非 fallback 的 active `territory` 覆盖：11,076 个关键区域年全部通过；漏掉任何交接年直接 exit1。
  4. 元数据：land fallback 至少7个、全区间active、`polity_type=undivided`、`fill_opacity≥.75`、fill luminance 比 ocean 高≥0.14（暖色明显）、id唯一/多边形几何/年份合法。
  5. 验证输出 JSON summary（landSamplePoints、sampledYears、keyRegionsEveryYear等）；当前通过：features124 / territory112 / landFallback7 / sampledYears59 / keyRegions26 / uncovered0 / fallbackMisses0。
- **`scripts/lib/validateData.mjs` 同步**：允许 `layer_role:'land'`；land source_url 允许 naturalearthdata.com；微小型真实国家轮廓（如 Luxembourg NE 46 vertex）允许 `vertices>=40`（原80下限保留用于绝大部分/大几何断言，整体仍≥50,000顶点；当前280,390）。stats 更新为124/124/280390；`npm run verify:data:governance` 仍通过。
- **单测**：新增 `tests/unit/territoryCoverage.test.ts` 3例：①7个 land fallback 全区间active、opaque/warm/自然地球来源、fallback label kind/低importance；②关键点特定历史覆盖（每点逐年426）；③交接年ID断言（1713/1714/1794/1795/1815/1831/1839、1808/1809/1813/1814/1905、1700/1701、1794/1795/1809/1917/1918/1939/1940/1991/1992、1815/1861/1946、1847/1848等）。更新 data/historicalMap counts 66→124、1845 netherlands ID→netherlands-1831；当前 **15文件/107用例**。
- **E2E**：更新 boot bridgeInfo territory count124；在历史切换场景逐检查年断言 `data-active-land-fallback-count="7"`；新增 `1848 Europe fills the systematic coverage handoffs while global land fallback stays active`：1848 default active ids 包含 SWEDEN–NORWAY / DENMARK / NETHERLANDS / BELGIUM / LUXEMBOURG / SWITZERLAND / PRUSSIA / AUSTRIAN EMPIRE / GERMAN CONFEDERATION / ITALIAN STATES / GREECE / OTTOMAN BALKANS / RUSSIAN EMPIRE / UK / US；可见标签包含这些关键名与 `UNDIVIDED LAND · AFRICA`；UK view 显示 NETHERLANDS/BELGIUM/LUXEMBOURG/SWEDEN–NORWAY/GERMAN CONFEDERATION，active ids 不变、overlaps0；原有 1753/1845/1654/1776/1801/1861/1922/1991/2025 检查、自动聚焦/暂停/搜索/筛选/图层/相机/WASD 全部通过。
- 视觉截图：`docs/screenshots/21-history-1848-atlantic.png`、`22-history-1848-europe.png`；并刷新 01/10/16–20。手工检查：1848 挪威/瑞典联合、低地三国、莱茵兰、意大利、德意志、巴尔干、希腊、俄帝国全境、加拿大/美国/墨西哥/加勒比、格陵兰、非洲 fallback 均为连续暖色填充+低干扰斜线；无大片海洋色空洞；标签/标记矩形overlap 0。
- 性能预期：v6当时数据22.59MB；v10最终约23.94MiB（25,100,099 bytes）仍在10–30MB内，唯一解析仍启动一次；相机统一 rAF 与数据筛选逻辑未改。实测与最终打包/断网哈希见 ACCEPTANCE §24 / STATUS。

### 14.5 已知限制（v6）

- 所有新增 macro-polity 是示意性复合覆盖（例如 Russian Empire 含现代 FIN/POL/Balts/Caucasus/Central Asia；Yugoslavia/Post-Soviet/Balkans 等为近似合并），不是精确历史边界或主权承认声明；`source_status:"seed"` 沿用。具体边界年份仅做年粒度交接，不保证年内日期精度。
- land fallback 是 7 个按洲分组的 NE50m 全陆地多边形集合（未作进一步政治细分；保留全部海岸/岛屿），对非洲/亚洲/南美/大洋洲大部分地区仍为“未细分陆地/属地（示意）”，靠暖色填充+斜线纹理+fallback标签表达，不代表没有历史政权，只是本数据集未逐一建模；Europe/North America fallback不显示标签以免覆盖具体政权。
- fallback 标签 low-contrast、importance1.25，拥挤时由原碰撞规则让位；关闭“周边标注”或“历史疆域”时仅隐藏对应层，land base/hatch仍始终在底。fallback 区域不响应 click 展示政权说明（`territories-fill`只查询 territory；land 不冒充具体政权）；内部 UK 边界近似限制沿用 §13.4。
- 数据增大到22.59MB可能增加首次启动解析/内存；仍无在线依赖/每帧解析。新增真实小国轮廓46顶点造成 validator 最小顶点阈值从80调到40（总280k顶点/大型宏观几何仍密集）；不代表回退为凸包。`countries-fill`/land fallback颜色与hatch已调暖、低对比，若用户显卡不支持 Canvas ImageData pattern则退化为更浅暖色叠层（仍不会露海洋色）。
- 未改 events/places/key_places/相机/自动聚焦/暂停/筛选/合并逻辑；未新增运行时依赖；未 push、未建新 Tag/Release；未签名exe等既有条件沿用。



## 15. 阿拉斯加、夏威夷与早期原住民叠加（v10，2026-12-27）

### 15.1 源文件与生成原则

- 所有数据修改只在源文件：`scripts/sources/territoryDefinitions.json`（`indigenous-regions.active_to='1847-12-31'`、说明早期示意）、`territoryCoverageDefinitions.json`（原58→68条：Alaska/Hawaii各5阶段）、`territories.mjs`（几何/颜色/保留岛屿/offset/island markers）、`places.mjs`+`placeHistory.mjs`、`events-*.mjs`；随后只运行 `npm run data:build` 生成 data/。生成物没有手改。
- `territories.mjs` 直接读取 `places.mjs` 作标签锚点（不再依赖上一次的 data/places.json，避免新增地点要二次生成）；导入 `US-AK`/`US-HI` Natural Earth 1:50m admin-1 几何；新增属性 `keep_tiny`（所有五阶段 true，保留全部62/8个多边形）、`island_markers`（Hawaii五阶段各8个，涵盖Big Island/Maui/Oahu/Kauai/Molokai/Lanai/Niihau/Midway，均验证在对应岛内）、`label_offset`（Hawaii五阶段[0,-38]像素，仅标签框避让，锚点仍在陆内）。输出 `island_markers`/`label_offset`；MapLabel offset照用，动态锚点也应用offset；Hawaii低zoom标签不会被 Honolulu/Pearl Harbor 事件 marker挤掉。
- 最终 `data/territories.geojson`：**134 features / 25,100,099 bytes（约23.94 MiB）/ 296,400 vertices**；`layer_role` =122 territory +7 land +5 internal；全部 `source_status:"seed"`、年粒度示意，不是精确条约边界。US view从 `[-125.5,24]..[-66.5,49.5]` 扩为 `[-180,18]..[-65,72]`，同一相机显示 Alaska（含Aleutians）、Hawaii与lower48。

### 15.2 领土时间线与1997修复

| 地区 | 阶段（active_from..active_to） | id / 显示名（英） | 填色 |
| --- | --- | --- | --- |
| Alaska | 1600-01-01..1740-12-31 | alaska-indigenous / ALASKA · INDIGENOUS PEOPLES | pacificIndigenous 低饱和橄榄 |
| Alaska | 1741-01-01..1866-12-31 | russian-america / RUSSIAN AMERICA（中：俄属美洲（示意）） | russian plum #8d6273（不共享US青绿） |
| Alaska | 1867-01-01..1911-12-31 | alaska-us-district / ALASKA · U.S. DISTRICT（美国阿拉斯加属地/军区） | american #3e8184 |
| Alaska | 1912-01-01..1958-12-31 | alaska-territory / TERRITORY OF ALASKA（阿拉斯加领地） | american |
| Alaska | 1959-01-01..2025-12-31 | alaska-state / ALASKA · UNITED STATES（阿拉斯加·美国） | american |
| Hawaii | 1600-01-01..1794-12-31 | hawaii-indigenous / HAWAII · INDIGENOUS CHIEFDOMS（夏威夷原住民/酋邦示意） | pacificIndigenous |
| Hawaii | 1795-01-01..1892-12-31 | hawaii-kingdom / HAWAIIAN KINGDOM（夏威夷王国） | hawaiian 暖珊瑚褐 #b17f68 |
| Hawaii | 1893-01-01..1897-12-31 | hawaii-republic / REPUBLIC OF HAWAII（过渡示意） | hawaiianRepublic 金褐 #c09a58 |
| Hawaii | 1898-01-01..1958-12-31 | hawaii-territory / HAWAII · U.S. TERRITORY（美国夏威夷领地） | american #3e8184 |
| Hawaii | 1959-01-01..2025-12-31 | hawaii-state / HAWAII · UNITED STATES（夏威夷·美国） | american #3e8184 |

- 年快照只能按日历年切换（`selectActiveTerritories`基于年份），时点事件按真实日期：Alaska Purchase/Sitka transfer发生在1867年，地图1867起显示US district；Hawaii annexation1898、statehood1959-08-21、Alaska statehood1959-01-03分别在对应年份起状态链中显示state。实际日期在事件源中保留，领土年粒度交接为示意。
- **1997**：`united-states-1865`（lower48）+ `alaska-state` + `hawaii-state` active；三者fill_color均为#3e8184；`indigenous-regions` inactive且任何标签/覆盖不会出现在1997现代美国上。**原住民层修复**：原跨州 `indigenous-regions` 不只改着色，而是将active_to明确为 **1847-12-31**（1848美国lower48 geometry起不再示意覆盖）；同时将其从 `territories-fill`/`territories-outline` 分离为独立 `territories-indigenous-fill` 底层，放在所有主权填充之下（仍随历史疆域开关），点击主权不把它算入。运行时诊断 `data-active-indigenous-overlay-ids/count`、`data-island-marker-count=8`。land fallback的暖色+低对比hatch仍是始终可见底纹（不是原住民层；v7既有），不因此关闭兜底。
- 阿拉斯加与加拿大育空/BC采用Natural Earth US-AK与CAN各自边界；validator在Dawson/Whitehorse/PrinceGeorge/Vancouver等点断言Alaska不在Canada内、Canada active覆盖这些点；Fairbanks及经NE50m多边形验证的panhandle/Kodiak/Unalaska interior点均在Alaska内（城市点可能落在简化海岸外，不拿城市坐标作多边形包含断言）。Hawaii全8岛 polygons/8 markers仍在。

### 15.3 事件/地点的去重与新增审计（STATUS要求数字）

- **已有匹配清单**：在 `events-uk.mjs`（0）、`events-us-early.mjs`（0）、`events-us-modern.mjs`（1）、`events-shared.mjs`（0）及生成 data 中检索 Alaska/Sitka/Juneau/Anchorage/Aleutian/Dutch Harbor/Kodiak/Prudhoe/Valdez/Hawaii/Honolulu/Pearl Harbor/Kamehameha/Liliuokalani/Alaska Purchase/Alaska Statehood/Hawaii Statehood 及中文“阿拉斯加/夏威夷/珍珠港/俄属美洲/檀香山”等：唯一已有 `pearl-harbor | 1941-12-07 | 日本袭击珍珠港 / Attack on Pearl Harbor | 21.367,-157.95 | pearl-harbor | US | seed | events-us-modern.mjs`。无第二珍珠港/偷袭/Attack on Pearl Harbor，无需合并。
- **修复1**：原位补 `pearl-harbor` 元数据 `historical_affiliation:"hawaii-us-territory"`、tags `hawaii/pearl-harbor/world-war-ii`；保留日期、坐标、place、country=US、source标题/status seed，未新增重复。**合并0**。**新增17**：early9 + modern8（见 §15.4）。最终**390事件 / 149地点 / 16关键地点**；country UK163、US203、BOTH19、OTHER5；全部seed；唯一来源URL384条；390个source_url全Wikipedia；**Alaska相关12条、Hawaii相关6条**（按regional tags/historical_affiliation，含Pearl Harbor）。
- 新事件源约定：保持11项基础元组+第12项对象；新增可选治理字段 **`historical_affiliation`**（string|null，区域时代代码见下）；`tags` 标区域/主题。三个年度事件使用`date_precision:'year'`（Kamehameha1810、Klondike1897、Fairbanks1903），其余日精度。新事件全部 seed、未直接核验Wikipedia；摘要为事实性简述。
- **Alaska新增12**：`bering-expedition-alaska`1741-07-15(OTHER,russian-america,Kayak Island)；`shelikhov-kodiak-settlement`1784-08-03(OTHER,russian-america,Kodiak)；`alaska-purchase-treaty`1867-03-30(US,alaska-us-district,Washington DC)；`alaska-transfer-sitka`1867-10-18(US,alaska-us-district,Sitka)；`klondike-gold-rush-skagway`1897年(US,alaska-us-district,Skagway)；`fairbanks-established`1903年(US,alaska-us-district,Fairbanks)；`alaska-territory-established`1912-08-24(US,alaska-territory,Juneau)；`battle-dutch-harbor`1942-06-03..04(US,alaska-territory,Dutch Harbor)；`alaska-statehood`1959-01-03(US,alaska-state,Juneau)；`great-alaska-earthquake-1964`1964-03-27(US,alaska-state,Anchorage)；`trans-alaska-pipeline-completed`1977-05-31(US,alaska-state,Prudhoe Bay)；`exxon-valdez-oil-spill`1989-03-24(US,alaska-state,Valdez)。
- **Hawaii新增5+已有1**：`cook-arrives-hawaiian-islands`1778-01-18(UK,hawaii-indigenous,Waimea Kauai)；`kamehameha-unifies-hawaii`1810年(OTHER,hawaii-kingdom,Waimea)；`overthrow-hawaiian-kingdom`1893-01-17(OTHER,hawaii-republic,Honolulu)；`hawaii-annexation`1898-08-12(US,hawaii-us-territory,Honolulu)；`hawaii-statehood`1959-08-21(US,hawaii-us-state,Honolulu)+已有`pearl-harbor`1941-12-07。Alaska Purchase treaty与Sitka transfer是不同里程碑（条约/移交），不因使用同一Wikipedia来源标题判重；Gettysburg演说/公墓落成等既有同日同place异事件也不误报。
- **地点新增12**：kayak-island、kodiak、sitka、juneau、skagway、anchorage、fairbanks、dutch-harbor、prudhoe-bay、valdez、waimea-kauai、honolulu；已有pearl-harbor。`placeHistory`：Sitka founded1799 active_from1799-01-01 historical name New Archangel1799–1867；Kodiak1784；Waimea1778；Honolulu1804（historical 火奴鲁鲁）；Juneau1880；Skagway1897；Valdez1898；Fairbanks1903；Pearl Harbor1908；Anchorage1914；Dutch Harbor1941；Prudhoe Bay1968；Kayak Island1741。现代城市在1867/1778/1898年前错误地标为美国城市由founded_year/active_from与事件显式历史口径共同防止；非key places仅按事件/搜索出现，未改为常驻地图marker。

### 15.4 强制校验器扩展（继续沿用原两个）

- `scripts/lib/eventQuality.mjs` 为共享纯函数，由 `scripts/lib/validateData.mjs` 与 `tooling/validate-data.mjs` 同时调用（不是新validator CLI）。
  - **重复**：保留并列出 duplicate ids；新增 `findDuplicateEventPairs`：同日英文/中文标题等价或高相似（英文词袋Jaccard≥0.72/中文bigram Dice≥0.78/摘要≥0.86等）；同日≤15km或same-source同主题高相似；数天内（≤3）≤15km且主题/标题/source摘要高相似→输出 `Duplicate event candidates idA / idB: ...`。同源不同里程碑、同日同地不同主题（Gettysburg演说 vs 公墓落成）不误报。当前390 pairs=0；单测构造“Attack on Pearl Harbor”vs“Pearl Harbor attack/偷袭珍珠港”必须失败并列出IDs，修改其中一个id重复的治理Validator失败路径也有测试。
  - **Alaska/Hawaii口径**：`validateRegionalAffiliations` 根据tags/显式code/经纬度识别区域（Alaska Purchase在DC由tags/id识别）；要求每个区域事件有合法 `historical_affiliation`，且与日期应得代码一致；禁止1867前Alaska标US/BOTH、禁止1898前Hawaii标US/BOTH；要求关键ID（pearl-harbor/alaska-purchase-treaty/alaska-statehood/hawaii-annexation/hawaii-statehood）存在。错误逐条带event id。当前390事件通过：alaskaEvents12、hawaiiEvents6。
- `tooling/validate-territories.mjs` 扩展：REQUIRED_YEARS加入 **1741/1867/1898/1959/1997**（以及既有1654/1776/2025）；KEY_POINTS加入 Alaska interior [-152,64] 和 Hawaii Big Island [-155.5,19.6]，所以 **28关键区域×426年=11,928区域年**；采样年份 **64**。所有1600–2025每年对Alaska/Hawaii断言expected stage ID active且包含对应点、无同链重叠；1654/1741/1776/1867/1898/1959/1997/2025样本断言；Alaska≥60多边形/Hawaii8多边形+8 markers；1959+ Alaska/Hawaii fill与US #3e8184一致，Russian America/Hawaiian Kingdom不共享US色；1848/1861/1922/1959/1997/2025断言indigenous-regions不active；1997全美本土10个采样点由united-states-1865覆盖且indigenous active=0；Alaska/Canada育空BC边界点不越界；Alaska interior点属于Alaska。输出新增alaskaHawaiiSampleYears/alaskaHawaiiYearsChecked426/indigenousOverlayActiveTo1847-12-31/indigenousOverlayInModern false/alaskaHawaiiUsColorMatches1997 true。当前 `verify:data` exit0：134/122/7、uncovered0/fallbackMisses0、4971点×64年、28关键区×426=11928。`verify:data:governance` exit0（390事件/149地点；重复候选0；Alaska12/Hawaii6）。
- 测试：新增unit `alaskaHawaiiCoverage.test.ts`（6例）、`eventQuality.test.ts`（4例）；historicalAffiliation加Alaska/Hawaii三阶段/显式metadata测试；data/dataLoader/governance数量更新为390/149/134（tests保留legacy兼容：非区域legacy事件可省略optional，区域事件必须带新口径field）。总Vitest **18文件/132用例**。E2E新增Alaska/Hawaii时间线+1997底层/搜索同义消歧两例（US view要显示 Alaska/Hawaii label/cards；搜索“阿拉斯加购买/阿拉斯加建州/珍珠港/偷袭珍珠港/Alaska Statehood/Hawaii Statehood”各只返回对应唯一事件；Bering详情俄属美洲、Kamehameha详情夏威夷王国、Pearl Harbor详情美国夏威夷领地）。最终测试数/截图/哈希见ACCEPTANCE §27与STATUS v10。
\n

## 16. 时间轴底栏焦点与疆域卡片 v12（2026-12-27）

### 16.1 overview_zh 源定义与生成

- v12 在 **所有** 疆域源定义上新增 `overview_zh`：`scripts/sources/territoryDefinitions.json` 60条、`scripts/sources/territoryCoverageDefinitions.json` 68条、`scripts/sources/territories.mjs` 内联5条内部区域（England/Scotland/Wales/Ireland/Northern Ireland in UK，另有 earlyBritish 自动复制其 overview）；生成器在写 properties 前强制检查非空并输出 `overview_zh`，派生 `british-colonies-1607` 继承英属北美殖民地概述。**只改源，由 `npm run data:build` 重生成 `data/territories.geojson`**。
- 历史概述为中文大白话历史背景（不是技术免责），每条 35–70 字（通用兜底27字例外），1–2句；优先覆盖 Great Britain/United Kingdom、England/Scotland/Ireland、France/Spain/Portugal、Dutch Republic/Austrian Netherlands、Prussia/German Empire/Austria/Austria-Hungary、Russia/USSR、Poland-Lithuania、Sweden/Denmark-Norway、Ottoman、USA/British North America/New France/New Spain/Canada、Alaska/Hawaii等常见可点击政区。其余小邦、复合与组合示意沿用具体政区/地区短述；7 个 land fallback 精确使用同一句「该时期此区域以示意覆盖显示，暂无更细分的独立政区资料。」。
- **共享规则模块**：`scripts/lib/territoryContent.mjs` 提供 `POLITY_TYPE_ZH`（29类当前数据全覆盖）、`TERRITORY_FALLBACK_OVERVIEW`、`TERRITORY_OVERVIEW_MIN=35`、`MAX=90`、`validateTerritoryOverview`、`countOverviewSentences`；`scripts/lib/validateData.mjs` 在 territory loop 中 require `overview_zh`、trim/长度/句数、land/undivided 兜底例外与`polity_type` 必须有中文映射（未知英文分类报错），统计 `territoryOverviewCount`（当前134）。`scripts/lib/data.ts` 类型 `TerritoryProperties.overview_zh?` 向后兼容；`src/lib/territoryCard.ts` 独立纯展示 helper（`buildTerritoryCardModel/getPolityTypeZh/getTerritoryKicker/getTerritoryOverview/getTerritorySourceUrl/formatTerritoryYears`），未知/缺失值只回退中文“政区”/通用概述，绝不显示英文 taxonomy/技术字段。
- **图数据体积**：134 features / **25,100,099 bytes（约23.94 MiB）/ 296,400 vertices**；122 territory +7 land +5 internal；390事件/149地点/16关键地点不变。overview_zh 只增文本约22.9KB，不改变几何/active年份/轨迹。

### 16.2 卡片 UI、来源抽屉与验收

- `AtlasMap` 的疆域卡（`territory-note`）重做：顶部只显示 `历史政区`（一般政区）或 `历史疆域`（undivided/indigenous/复合示意），**无 / SEED**；中文主标题21px、英文副标12.5px、年代/类型12.5px、概述14.5px/line-height1.6、更多链接13.5px、顶部标签11.5px；年代类型显示如 **1707–1800 · 王国**（中文类型来自映射，非英文polity_type）。主卡片移除“简化 GeoJSON… source_status=seed…”技术句，只保留概述；7个land fallback通用概述经单元测试验证。
- **了解更多** 按钮（`territory-source-link`，13.5px）点击在卡片内展开 `territory-source-panel` 离线来源抽屉，展示 Natural Earth 1:50m 简化 GeoJSON 示意、非精确边界、source_status=seed、真实 `source_url`（数据字段，不伪造）与“在浏览器打开来源/收起”按钮；仅当 `getTerritorySourceUrl(source_url)` 为合法 http(s) 时显示链接。Esc 先收起来源抽屉、再次 Esc 关闭卡片；×按钮与抽屉收起按钮分别关闭卡片/抽屉；打开详情事件/地点或切年份/图层仍按既有逻辑关闭。
- **兜底可点击修复**：地图 click 的 `queryRenderedFeatures` 现含 `territories-fill`/`territories-indigenous-fill`/`territories-land-fill`，因此 land fallback（以及未被主权覆盖的早期原住民示意）也能打开卡片；此前仅主权层可点。未改时间轴/相机/自动聚焦/暂停/事件合并/搜索筛选核心。
- **测试**：新增 `tests/unit/territoryCard.test.ts` 5例（全134 feature概述校验与常见政区非空；英文type映射与TS/validator词表对齐且不漏英文；必填/35–90/1–2句/兜底例外；主卡模型无技术字；legacy缺失兜底与source URL条件）；`data.test`断言 `territoryOverviewCount=134`；atlas E2E 新增 v12 territory card（1776大不列颠字号/1707–1800·王国/无SEED技术字/了解更多抽屉/Esc两步/关闭按钮；法国、奥属尼德兰、1801联合王国、非洲land fallback锚点点击/不空白/不溢出/不遮挡地区按钮），并更新旧 New France territory-note用例。截图 `docs/screenshots/32-territory-card-great-britain-1776.png`、`33-territory-card-source-drawer.png`。
- **流程命令**：`npm run data:build` → `npm run verify:data` → `npm run verify:data:governance` → `npm run lint` → `npm test` → `npm run build` → `npm run dist:win`；最终状态见 STATUS v12 与 ACCEPTANCE §29。

## 17. v21：状态提示收口到“关于与来源”、项目反馈与来源口径

- **界面**：顶栏不再渲染“离线运行”“演示数据 N（已核验）”；地图右下角不再渲染“含演示数据，来源待核 / 全部来源已核验”浮框，不保留隐藏占位。只保留右上角“关于与来源”按钮；顶栏三列对称布局使搜索框在默认1466px窗口及1180最小宽度保持居中，右侧只有该按钮。
- **统一弹窗**：
  - 软件与版本：英美历史地图（1600–2025）；版本 `v0.1.0` 通过本机应用信息读取自 `package.json`（`app.getVersion()`），不在启动时联网。
  - 仓库 https://github.com/Brichlinnn/AE_History ；反馈与纠错 https://github.com/Brichlinnn/AE_History/issues ；发布页 https://github.com/Brichlinnn/AE_History/releases 。主进程外链白名单仅额外允许 `github.com/Brichlinnn/AE_History` 路径前缀；仍拒绝其他 GitHub 项目/仿冒域名。三个链接均经 `shell.openExternal` 在系统浏览器打开，应用内不导航、不加载网页。
  - 离线说明：应用、地图底图、历史疆域、事件与地点数据全部内置，不请求在线瓦片/API/字体；外链只在用户点击时调用系统浏览器。
  - 数据状态：当前为演示 / 学习数据，事件来源待逐条人工核验；`seed` = 演示/待核（当前390），`verified` = 已核验（当前0）。历史疆域为简化示意、非精确边界；斜线纹理为未细分陆地/属地兜底示意。底图 Natural Earth 1:50m（Public Domain）；事件来源以 Wikipedia 条目及公开档案外链为主。
  - AI 声明原文：数据由 AI 辅助整理与初步校验，尚未逐条替代人工史料核验；历史疆域为示意。如发现史实、日期、来源或边界错误，请通过 GitHub Issues 反馈指正。不以“AI 审核保证准确”等绝对表述替代人工核验。
  - 日志：%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log 仅用于排查启动/运行问题，不是事件来源；弹窗同时显示当前本机实际日志路径与用户数据目录。
- **数据治理不变**：未改任何事件/地点/疆域数据源或生成物；当前 390 seed / 0 verified 的口径不变，不因隐藏顶栏徽章而升级或删除数据状态，详情来源 chip、疆域示意卡与 About 继续如实说明。
