# 内置离线数据

本目录的全部文件随安装包分发，应用运行时不会从网络补取或更新数据。主进程只允许预加载桥按白名单读取以下五个文件。

| 文件 | 说明 |
| --- | --- |
| `events.json` | 390 条英美/大西洋历史事件种子（含 Alaska 12、Hawaii 6）；字段与 `src/types/historyAtlas.ts` 一致 |
| `places.json` | 149 个地点（其中 16 个为关键地点），事件坐标直接取自此处；新增可选 `founded_year` / `active_from` / `active_to` / `historical_names`，用于年代过滤和历史名称 |
| `key_places.json` | 16 个关键地点及 `active_from` / `active_to`（当前均为 `null`） |
| `countries.geojson` | Natural Earth **1:50m** Admin 0 Countries（242 个要素，3,083,490 字节）；既是暖色陆地底色/海岸线底图，也提供可开关的现代参考点线边界（默认关闭） |
| `territories.geojson` | **134** 个由 Natural Earth 1:50m 现代海岸线/州省轮廓离线裁剪并合并的示意政权/属地/兜底多边形（**25,077,215 字节，约 23.92 MiB；296,400 顶点**），覆盖 1600–2025；全部 `source_status:"seed"`。122 个具体政权/属地（含 Alaska/Hawaii 各5阶段）+ **7 个 `layer_role:"land"` 按洲分组的全陆地兜底**（暖灰褐填充、低对比斜线纹理、fallback 标签）+ 5 个 `layer_role:"internal"` 英国内部区域（fill 0、只作内边界/高层级标签） |

## 数据来源与状态

- 底图/海岸线：Natural Earth `ne_50m_admin_0_countries.geojson`，版本 `v5.1.2`，取自
  `https://fastly.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_0_countries.geojson`；
  上游仓库为 `https://github.com/nvkelso/natural-earth-vector`，SHA-256 为
  `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`。Natural Earth 数据属于公有领域。
  北美的美国州/加拿大省界与历史殖民地拼块还使用 `scripts/sources/geodata/ne_50m_admin_1_states_provinces.geojson`
  （同一仓库/版本，SHA-256 `69a0e06e640b2d505858ae1cb63034e4677f3000b35a98e16312932b98c426b9`，2,325,694 字节）。
- 事件：依据公开历史常识整理，来源为各英文 Wikipedia 条目；构建网络无法连接 `en.wikipedia.org`，
  因此全部 390 条事件的 `source_status` 均为 `seed`（演示数据、来源待核），界面角落会显示
  「含演示数据，来源待核」。2026-12-26 内容审计补强新增 30 条事件（仍全部为 `seed`），主要补齐
  英国关键地点、1807 年废奴贸易法、工业革命/冷战/反恐条目与历史覆盖空档；新增来源页同样未直接打开核验。
- `scripts/sources/` 是可读的种子源文件；`npm run data:build` 除事件/地点/关键地点外，运行 `territories.mjs` 用
  `polygon-clipping`/`polylabel` 对 1:50m 国家/州省轮廓做 union/difference/intersection，再以 1e-4 度取整生成
  高密度海岸线的历史疆域示意（不手工写十几顶点凸包）；`scripts/sources/territoryDefinitions.json` 与
  `scripts/sources/territoryCoverageDefinitions.json`（68条：原58条 + Alaska/Hawaii 10阶段） 保存名称/年代/重要度/Wikipedia 线索等定义。`npm run verify:data`
  除结构/覆盖外，还要求 feature ≥40 顶点（真实微小型国家如 NE50m Luxembourg 46 顶点）、全库 ≥50,000 顶点（当前 296,400），
  防止退回粗块；它还串联 `tooling/validate-territories.mjs`：**4,971 个全球陆地采样点 × 64 个年份 + 28 个关键区域逐年
  426 年特定历史覆盖**，任何陆地空洞/fallback 漏点/交接缺年都会失败。`node tooling/validate-data.mjs` 做字段/坐标/日期/
  URL 格式/重复 id/关键地点覆盖的本地治理校验。
- 事件新增向后兼容的可选字段：`date_precision`、`subcategory`、`context_zh`、`significance_zh`、`key_people[]`、
  `tags[]`、`related_event_ids[]`、`source_publisher`、`verified_at`。当前 390 条中 387 条 `date_precision:"day"`、3 条（Kamehameha统一、Klondike淘金热、Fairbanks设镇）为`year`、
  `source_publisher:"Wikipedia"`、`source_status:"seed"`、`verified_at:null`；`subcategory`/`context_zh`/
  `significance_zh` 为 `null`，`key_people`/`tags`/`related_event_ids` 为 `[]`（尚未人工编辑）。旧数据缺少这些
  可选字段仍被 schema 接受。治理规则见 [docs/DATA_GUIDE.md](../docs/DATA_GUIDE.md)。
- **历史疆域示意**：`scripts/sources/territories.mjs` 以真实 1:50m 海岸线/现代州省轮廓为底，离线合并成 134 个
  历史政权示意块（英格兰/苏格兰/爱尔兰分离由真实 GBR/IRL 轮廓裁出；美国阶段由真实州界组合；大不列颠、
  法国、西班牙、荷兰、普鲁士、波兰-立陶宛、哈布斯堡、丹麦-挪威、瑞典等均为 1:50m 轮廓的 union/clip）。
  `scripts/sources/placeHistory.mjs` 保存 16 个关键地点的大致建城/设治年份及历史名称；生成产物仍全部
  `source_status:"seed"`，**不是经考证的精确历史边界**。`source_url` 只是英文 Wikipedia 条目线索，未人工核验。
  其中 5 个 `layer_role:"internal"`（`england-in-union`/`scotland-in-union`/`wales-in-union`/`ireland-in-uk`/`northern-ireland-in-uk`，前四 1845 同时可见，1922+ 用北爱尔兰替换 Ireland）只画细内边界/高 zoom 标签，`fill_opacity:0`、`stroke_opacity:0.34`；Wales 与 England 的陆界是近似 Dee–Severn 线，真实 50m 海岸线保留。各 feature 可选 `stroke_opacity`（0.10–0.48，原住民为低透明重叠示意）和 `label_candidates`（位于本政权陆地内、
  分散在可见中心周边的 **至少26个备用标签锚点（v7：33×33全域最远点采样 + 落在本几何内的真实聚落/首都/子区域锚点 + 四向极值；普通国26–33、USA阶段可达74）**）；`label_lng/label_lat` 为最大陆块的视觉中心/polylabel（个别大领土
  为避免标签落在高纬北缘做了区域内人工覆盖，如 New France/Canada/New Spain）。schema、配色和限制见
  `docs/DATA_GUIDE.md` §12–§14；验收/截图见 `docs/ACCEPTANCE.md` §20–§25。v7 起 territory/land 的 `max_zoom:12.0`（内部UK仍5.05–10.5），18个主要政权另有可选 `detail_name_en/detail_name_zh/detail_min_zoom:5.3`（正式历史全名，高缩放显示；低zoom仍短名）。7 个 land fallback 由同一
  `countries.geojson` 按洲分组保留全部原始多边形（不简化/不抽稀）；暖色始终不透明底图、低对比斜线纹理与低干扰
  fallback 标签只提示未逐一建模区域，不是没有历史政权，也不冒充精确边界。
- 详见 [docs/DATA_PROVENANCE.md](../docs/DATA_PROVENANCE.md)。
