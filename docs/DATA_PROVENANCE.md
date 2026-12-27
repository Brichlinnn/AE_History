# 数据来源、生成方法与局限

> 生成日期：2026-12-21（Asia/Shanghai）；内容审计补强后重建：2026-12-26
> 生成器：`scripts/build-data.mjs`
> 种子源：`scripts/sources/places.mjs`、`events-uk.mjs`、`events-us-early.mjs`、`events-us-modern.mjs`、`events-shared.mjs`

> **现行 UI 口径（v21，2026-12-27）**：顶栏“离线运行/演示数据 N”和地图右下角“含演示数据，来源待核”浮框已删除；软件版本、仓库/Issues/Releases、离线说明、数据状态与免责声明、AI 辅助整理声明和日志位置统一收口在右上角“关于与来源”弹窗。数据源、生成物、seed/verified 统计与核验规则未改变。

## 1. 统计快照

| 项目 | 数值 |
| --- | ---: |
| 事件总数 | 390 |
| 纯 UK 事件 | 163 |
| 纯 US 事件 | 203 |
| BOTH 事件 | 19 |
| OTHER 事件 | 5 |
| 地点总数 | 149 |
| 关键地点数 | 16 |
| 来源为 seed 的事件 | 390 |
| 来源标为 verified 的事件 | 0 |
| 资料时间范围 | 1600-12-31 至 2025-11-04 |
| 类别数 | 10 / 10 均有事件 |

国别计数中的 `UK` 与 `US` 为纯国别事件数；`BOTH` 是同时具有英美意义的事件，不混入上述两个纯国别数。
US 事件中有 1840 年前后的建国前殖民地事件与部分发生在美国境外的美国外交/军事事件；UK 事件同样包含少量发生在欧洲大陆、亚洲或南大西洋的英国行动。

关键地点事件数（全部 ≥5）：

| 地点 id | 中文名 | 事件数 |
| --- | --- | ---: |
| london | 伦敦 | 94 |
| edinburgh | 爱丁堡 | 5 |
| manchester | 曼彻斯特 | 5 |
| liverpool | 利物浦 | 5 |
| bristol | 布里斯托 | 5 |
| boston | 波士顿 | 15 |
| new-york | 纽约 | 19 |
| philadelphia | 费城 | 7 |
| washington-dc | 华盛顿哥伦比亚特区 | 43 |
| chicago | 芝加哥 | 5 |
| los-angeles | 洛杉矶 | 7 |
| san-francisco | 旧金山 | 6 |
| oxford | 牛津 | 5 |
| cambridge | 剑桥 | 5 |
| jamestown | 詹姆斯敦 | 5 |
| gettysburg | 葛底斯堡 | 5 |

类别计数：politics 98、rights 61、war 51、science 37、culture 33、society 30、economy 26、disaster 24、treaty 16、exploration 14。

## 2. Natural Earth 底图

- 文件：`data/countries.geojson`（2026-12-26 v2 地图重构后改为 Natural Earth **1:50m** 原始字节未改写；旧 110m 版本为 838,726 bytes / SHA-256 `6866c877…977f`）。
- 数据集：`ne_50m_admin_0_countries.geojson`，`v5.1.2` 标签（242 要素，3,083,490 bytes，SHA-256 `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`）。
- 上游：<https://github.com/nvkelso/natural-earth-vector>；v2 从 `https://fastly.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_0_countries.geojson` 获取；州/省界使用同标签的 `ne_50m_admin_1_states_provinces.geojson`（2,325,694 bytes，SHA-256 `69a0e06e640b2d505858ae1cb63034e4677f3000b35a98e16312932b98c426b9`，只取 USA/加拿大）。
- 授权：Natural Earth 数据属于公有领域（Public Domain），详见
  <https://www.naturalearthdata.com/about/terms-of-use/>。
- 限制：1:50m 现代海岸线只用于地形/陆地参照及可选现代参考点线（默认关闭），不代表 1600–2025 年间任何具体年份的精确历史疆界。`territories.geojson`（**134 features / 25,100,099 bytes / 296,400 vertices**，全部 `source_status:"seed"`；122 个具体历史政权/属地（含 Alaska/Hawaii 各5阶段）+ 7 个由同一 NE50m admin-0 全部原始多边形按洲分组构成的 `layer_role:"land"` 全陆地兜底 + 5 个 `layer_role:"internal"` 英国内部 outline/高层级标签，Wales 陆界近似）由上述 50m 海岸线与现代州省轮廓离线 union/clip 派生，是**高质量但仍为示意**的政权几何，不能当作已核验历史边界；land fallback 暖色/斜线纹理/未细分标签不声称未建模区域没有历史政权。详见 `docs/DATA_GUIDE.md` §12–§14 和 `docs/ACCEPTANCE.md` §20–§24。应用运行时不加载任何在线瓦片、在线样式、在线字体或 API 密钥。

## 3. 事件与地点

- 地点经纬度为 WGS84 十进制度；城市使用市中心近似坐标，战场、庄园、沉船遗址和地区使用其惯用代表点。
  事件坐标在生成时直接复制对应地点坐标，保证标记与地点一致。
- 每个事件记录包含 schema 要求的全部字段。`source_url` 统一为
  `https://en.wikipedia.org/wiki/<条目标题>`，`source_title` 保存英文条目标题。
- 事件标题保留英文原名（`title_en`），并提供中文标题和中文摘要；日期使用 `YYYY-MM-DD`。
  对战争、危机、围城、博览会等持续过程，用 `date_start` 与 `date_end` 表示区间；其余事件取
  当天或法定生效日。个别历史事件存在新旧历或史料日期差异（如 5 月花公约、华盛顿生日、牛顿逝世等），
  种子采用常见现代日期，需待人工核验。
- 所有 390 条事件初始 `source_status` 为 `seed`：构建机的网络无法连接 `en.wikipedia.org`（连接超时/失败），
  无法逐条打开 Wikipedia 页面核对。我们使用通用网络搜索对部分高风险日期做了交叉抽查，例如：
  《1965 年投票权法》签署日 1965-08-06、1868-06-02 首届 TUC 大会、1963-04-30 布里斯托公交抵制、
  1846-06-26 谷物法正式成为法律、1952-12-05 伦敦烟雾事件、2025-04-27 利物浦提前夺得英超冠军、
  2025-11-04 马姆达尼当选纽约市长。由于来源链接页面本身仍未被直接抓取核对，这些事件仍不标为
  `verified`，事件详情来源状态仍标为「演示数据 · 来源待核」；v21 起顶栏与地图角标不再重复显示，当前总体状态统一收口在“关于与来源”弹窗（演示 / 学习数据，来源待逐条人工核验；seed=演示/待核，verified=已核验）。
- 2026-12-26 内容审计补强新增 30 条事件（例如 1807 年英国《废除奴隶贸易法案》、朝鲜战争、柏林墙、
  阿富汗战争、斯托克顿—达灵顿铁路，以及 Edinburgh/Liverpool/Bristol/Oxford/Cambridge/Jamestown、
  Gettysburg 的地点事件）；通用网络搜索对日期做了辅助核对，但 Wikipedia 页面仍未能直接打开，
  所以新增事件也全部保持 `seed`，没有把任何条目改成 `verified`。
- **不要在学术、出版或法律场景中把这些种子当作已核验史实。** 后续人工核验流程应为：
  打开 `source_url` → 对照日期、地点、事件描述 → 修订种子并仅对确有依据的条目改为 `verified`
  → 重新运行 `npm run data:build`、`npm run verify:data`。

## 4. 复现

```powershell
npm run data:build
npm run verify:data
```

`data:build` 会从 `scripts/sources/` 重新写出 `data/events.json`、`data/places.json`、
`data/key_places.json` 与 `data/territories.geojson`；不会改写 `data/countries.geojson`。
`verify:data` 校验字段类型、日期合法性、坐标一致性、数量底线、关键地点 ≥5 条、13 个预设年份
各至少 1 条有日期事件、类别覆盖、来源 URL 主机与底图要素存在性。

## 5. Schema 兼容升级与来源复核（2026-12-26）

- 事件新增可选且向后兼容的治理字段：`date_precision`、`subcategory`、`context_zh`、`significance_zh`、
  `key_people[]`、`tags[]`、`related_event_ids[]`、`source_publisher`、`verified_at`。现有 390 条上默认写入
  `date_precision:"day"`、`source_publisher:"Wikipedia"`、`verified_at:null`，`subcategory`/`context_zh`/
  `significance_zh` 为 `null`，三个数组为 `[]`；没有自动生成叙事/人物/关联。旧数据缺少这些可选字段仍能加载。
- `node tooling/validate-data.mjs`（`npm run verify:data:governance`）新增本地离线治理校验；`npm run verify:data`
  的产品级结构校验保留并扩展了可选字段/时间精度/伪 verified 检查。字段与核验规则见
  [DATA_GUIDE.md](DATA_GUIDE.md)。
- **来源复核**：390 个事件、384 个唯一 URL，全部为 `https://en.wikipedia.org/wiki/...`；空 URL 0、格式非法 0；
  `source_status` 仍为 seed 390 / verified 0，`verified_at` 非空 0。`source_publisher` 全部为 `Wikipedia`。
  本机 DNS 可解析 en.wikipedia.org，但抽取 10 个来源 URL 的 HTTPS HEAD 请求均超时（4.5 秒），而对照站点
  nationalarchives.gov.uk 返回 200：属于本机到 Wikipedia 的链路不可用，不能确认页面实时可访问，也未把任何条目
  晋级为 verified。`places.json` 149 条没有 `source_url` 字段，本轮不适用 URL 检查。详细规则与快照见
  [DATA_GUIDE.md](DATA_GUIDE.md) §9。

## 6. 阿拉斯加、夏威夷与早期原住民叠加审计（2026-12-27）

- **唯已有相关条目**：在四个 `events-*.mjs` 源及生成文件中检索 Alaska/Sitka/Juneau/Anchorage/Aleutian/Dutch Harbor/Kodiak/Prudhoe/Valdez/Hawaii/Honolulu/Pearl Harbor/Kamehameha/Liliuokalani/Purchase/Statehood 及中文译名：仅 `events-us-modern.mjs` 的 `pearl-harbor`（1941-12-07，Attack on Pearl Harbor，place_id=pearl-harbor，US，seed，Wikipedia `Attack_on_Pearl_Harbor`）一条。**已有匹配1、原位修复1（补 `historical_affiliation:"hawaii-us-territory"`、tags并保持唯一）、合并0、新增17**；最终事件 **390**（UK163/US203/BOTH19/OTHER5；全部seed）；Alaska相关 **12**、Hawaii相关 **6**（含Pearl Harbor）。
- **新事件源位置**：`events-us-early.mjs` 追加9条（Bering1741-07-15、Shelikhov Kodiak1784-08-03、Cook抵达夏威夷1778-01-18、Kamehameha统一1810年度、Alaska Purchase treaty1867-03-30、Sitka transfer1867-10-18、Klondike gold rush1897年度、Overthrow of Hawaiian Kingdom1893-01-17、Hawaii annexation1898-08-12）；`events-us-modern.mjs` 追加8条（Fairbanks1903年度、Alaska Territory1912-08-24、Battle of Dutch Harbor1942-06-03/04、Alaska Statehood1959-01-03、Great Alaska Earthquake1964-03-27、Trans-Alaska Pipeline1977-05-31、Exxon Valdez spill1989-03-24、Hawaii Statehood1959-08-21）。三条仅有年份史料的新增/年度条目用 `date_precision:"year"` 完整年范围，其余精确日（见 DATA_GUIDE §7）；全部 `source_status:"seed"`、`source_url` 指向英文 Wikipedia 条目线索，未直接抓取核验，不能当作已核验定论。
- **历史口径**：每条 Alaska/Hawaii 事件显式 `historical_affiliation`：Alaska `alaska-indigenous`(≤1740)/`russian-america`(1741–1866)/`alaska-us-district`(1867–1911)/`alaska-territory`(1912–1958)/`alaska-state`(1959+)；Hawaii `hawaii-indigenous`(≤1794)/`hawaii-kingdom`(1795–1892)/`hawaii-republic`(1893–1897)/`hawaii-us-territory`(1898–1958)/`hawaii-us-state`(1959+)。1867前 Alaska 的 Bering/Shelikhov 为 `OTHER`，1898前 Hawaii 的 Cook 为 `UK`、Kamehameha/Overthrow 为 `OTHER`，不标 US；Pearl Harbor 1941 为 US 夏威夷领地；Alaska Purchase 1867-03-30 在 Washington 签署但以 tags/显式metadata归 Alaska。
- **地点**：`places.mjs`/`placeHistory.mjs` 新增 `kayak-island,kodiak,sitka,juneau,skagway,anchorage,fairbanks,dutch-harbor,prudhoe-bay,valdez,waimea-kauai,honolulu` 12个；已有 `pearl-harbor` 补历史元数据（founded1908）。总地点149（16关键地点不变）。Sitka founded1799/historical New Archangel1799–1867；Kodiak1784；Honolulu1804；Juneau1880；Skagway1897；Valdez1898；Fairbanks1903；Anchorage1914；Dutch Harbor1941；Pearl Harbor1908；Prudhoe Bay1968；Waimea1778；Kayak Island1741。不是永久定居点历史断言，是年代显示门槛；早于美国主权时期的现代城市不显示为美国/英国城市。
- **v12 疆域概述**：134 features 全部带 `overview_zh`（35–70字，7个land fallback精确27字通用句）；DATA_GUIDE §16 记录中文类型映射与校验；`npm run data:build`重新生成 territories，source_url均沿用源定义未新造链接。
- **疆域来源**：新增阿拉斯加/Hawaii链全部从同仓库 Natural Earth **1:50m admin-1** `US-AK`（62 polygons，含Aleutians）与 `US-HI`（8 polygons，含Midway）直接经 `keep_tiny:true` 清理，仍为公开领域 Natural Earth 海岸线；阿拉斯加与加拿大育空/BC只采用 NE 的 `US-AK`/`CAN` 分界，未改写精确条约界，示意图仍 seed。`territories.geojson` 最终 **134 features / 25,100,099 bytes (约23.94 MiB) / 296,400 vertices**（122 territory +7 land +5 internal）；全部seed。详见 DATA_GUIDE §15 / ACCEPTANCE §27。

## 7. v21：状态提示、统一来源入口与反馈渠道（2026-12-27）

- **状态提示**：删除顶栏“离线运行”与“演示数据 N / 已核验 N”徽章、地图右下角“含演示数据，来源待核 / 全部来源已核验”浮框，不留隐藏占位；保留唯一右上角“关于与来源”，顶栏搜索保持居中。
- **现行来源口径（与 UI 一致）**：当前390条事件全部为 `seed`（演示/学习数据、来源待逐条人工核验），`verified` 0 条；历史疆域134 features（122 territory +7 land +5 internal）为简化示意、非精确边界，斜线纹理仅作未细分陆地/属地兜底；底图 Natural Earth 1:50m Public Domain；事件来源以 Wikipedia 条目及公开档案外链为主。详情页仍保留每条来源链接与状态 chip，细节不因顶栏去重而消失。
- **统一收口内容**：关于与来源弹窗本地读取 `package.json` 版本显示 `v0.1.0`；列仓库/Issues/Releases 三个真实链接；说明应用/底图/疆域/事件/地点全内置，不请求在线瓦片/API/字体；外链只在用户点击时经 shell.openExternal 由系统浏览器打开，应用不加载或内嵌在线页；附 AI 辅助整理与初步校验声明（尚未逐条替代人工史料核验，发现错误请 GitHub Issues 反馈指正）；日志 `%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log` 仅排查启动/运行问题、不是事件来源。主进程白名单只新增项目自身 `github.com/Brichlinnn/AE_History` 路径前缀。
- **不变项**：未改事件、地点、疆域数据源或 data 生成物；时间轴、自动聚焦、搜索、图层、筛选排序与离线打包逻辑不变。验证见 STATUS v21 / ACCEPTANCE §37。
