# 数据指南 · Data Governance Guide

> 版本基线：2026-12-26（内容审计补强冻结后）  
> 适用：`data/events.json`、`data/places.json`、`data/key_places.json`、`scripts/sources/*.mjs`  
> 本阶段只做数据治理、来源审查与 schema 兼容升级；不重写 UI，不批量添加事件。UI 只读取旧的基础字段，新增字段均为可选。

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

`places.json` 当前字段：`id`、`name_zh`、`name_en`、`lat`、`lon`、`key_place`、`aliases[]`。**places 没有 `source_url` 字段**，本轮不对其做 URL 核验；它不参与本指南的事件来源分级。若要为地点补充来源/坐标精度，需另立 schema 升级。

### 3.2 新增的可选治理字段（全部向后兼容）

这些字段在旧数据中可以缺失；新生成器会为当前全部 373 条事件输出默认值。字段存在时按下表校验。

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

- `seed`：可由模型/编辑整理，已有 `source_url`/`source_title`/`source_publisher`，但尚未完成逐条来源核验。界面显示“演示数据 · 来源待核”。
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
| `day` | 按日记录（缺省）；精确到日或已知起止日 | 真实起始日 | `null`（单日）或 ≥起始真实结束日 | 绝大多数事件；当前 373 条全为 `day` |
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

## 9. 本轮来源复核快照（2026-12-26）

- `events.json`：**373 条事件、368 个唯一 source_url**；全部为 `https://en.wikipedia.org/wiki/...`（`en.wikipedia.org: 373`）；空 URL 0，格式错误 0；`source_publisher: "Wikipedia"` 373 条；`source_status: seed` **373**、`verified` **0**；`verified_at` 非空 **0**。
- 来源 URL 复用：5 组同一 URL 对应相关但不同的里程碑（如人物出生/逝世、抵制开始/结束），属允许情况；无空/非法主机；所有 URL 由 `scripts/build-data.mjs` 生成，不指向短链、搜索结果或本地路径。
- **实时可达性抽检**：在本机对 368 个唯一 URL 分层抽 10 条做 HTTPS HEAD 探测（4.5s 超时）：10/10 超时；`en.wikipedia.org` DNS 能解析；对照站点 `https://www.nationalarchives.gov.uk/` 返回 HTTP 200。说明本机到 Wikipedia 的链路不可用，而不是这些 URL 全部被判为不存在的页面。**因此当前无法确认全部来源页面的实时可访问性，也未将任何条目升级为 verified。**
- 本轮之前（内容审计补强时）已通过通用搜索索引纠正两处来源标题：`Great_Boston_Fire_of_1760`、`Cocoanut_Grove_nightclub_fire`；不再使用不规范的 `Great_Fire_of_Boston_(1760)` 或 `Cocoanut_Grove_fire` 作为条目标题。`places.json` 137 条没有 `source_url` 字段，故不适用来源 URL 可达性检查。
- 结论：**来源类型为可信公共参考（英文 Wikipedia）但仅属 T3；全部保持 seed，无伪 verified。** 下一批必须在可访问 T0/T1 的网络环境先做 URL/内容核验，再逐条升级；禁止批量晋级。

## 10. 字段与流程的变更控制

- 新增/修改必填字段、枚举、URL 规则、时间精度规则时，同步更新本指南、`src/types/historyAtlas.ts`（仅可选字段）、`src/lib/data.ts`、`scripts/lib/validateData.mjs`、`tooling/validate-data.mjs`、生成器和单元测试。
- 不把可选治理字段用于未完成的叙事回填；UI 目前仍只显示旧的基础字段，新增字段不改变现有界面或交互。
- 事件内容补齐、历史疆域 polygon、来源核验分别列在下一批；不得以“填充更多内容”为由绕过本指南。
