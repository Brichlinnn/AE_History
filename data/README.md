# 内置离线数据

本目录的全部文件随安装包分发，应用运行时不会从网络补取或更新数据。主进程只允许预加载桥按白名单读取以下五个文件。

| 文件 | 说明 |
| --- | --- |
| `events.json` | 373 条英美历史事件种子；字段与 `src/types/historyAtlas.ts` 一致 |
| `places.json` | 137 个地点（其中 16 个为关键地点），事件坐标直接取自此处；新增可选 `founded_year` / `active_from` / `active_to` / `historical_names`，用于年代过滤和历史名称 |
| `key_places.json` | 16 个关键地点及 `active_from` / `active_to`（当前均为 `null`） |
| `countries.geojson` | Natural Earth 1:110m Admin 0 Countries（177 个要素，现代国界） |
| `territories.geojson` | 60 个手工简化的历史疆域/政权示意多边形（约 92 KB），覆盖 1600–2025 的年代快照；全部 `source_status:"seed"`，非精确边界 |

## 数据来源与状态

- 底图：Natural Earth `ne_110m_admin_0_countries.geojson`，版本 `v5.1.2`，取自
  `https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_110m_admin_0_countries.geojson`；
  上游仓库为 `https://github.com/nvkelso/natural-earth-vector`，SHA-256 为
  `6866c877d39cba9c357620878839b336d569f8c662d3cfab4cb1dbe2d39c977f`。Natural Earth 数据属于公有领域。
- 事件：依据公开历史常识整理，来源为各英文 Wikipedia 条目；构建网络无法连接 `en.wikipedia.org`，
  因此全部 373 条事件的 `source_status` 均为 `seed`（演示数据、来源待核），界面角落会显示
  「含演示数据，来源待核」。2026-12-26 内容审计补强新增 30 条事件（仍全部为 `seed`），主要补齐
  英国关键地点、1807 年废奴贸易法、工业革命/冷战/反恐条目与历史覆盖空档；新增来源页同样未直接打开核验。
- `scripts/sources/` 是可读的种子源文件；`npm run data:build` 重新生成事件、地点、关键地点和简化历史疆域文件，
  `npm run verify:data` 做结构、数量、覆盖和来源底线校验；`node tooling/validate-data.mjs` 做字段/坐标/日期/
  URL 格式/重复 id/关键地点覆盖的本地治理校验。
- 事件新增向后兼容的可选字段：`date_precision`、`subcategory`、`context_zh`、`significance_zh`、`key_people[]`、
  `tags[]`、`related_event_ids[]`、`source_publisher`、`verified_at`。当前 373 条均为 `date_precision:"day"`、
  `source_publisher:"Wikipedia"`、`source_status:"seed"`、`verified_at:null`；`subcategory`/`context_zh`/
  `significance_zh` 为 `null`，`key_people`/`tags`/`related_event_ids` 为 `[]`（尚未人工编辑）。旧数据缺少这些
  可选字段仍被 schema 接受。治理规则见 [docs/DATA_GUIDE.md](../docs/DATA_GUIDE.md)。
- **历史疆域示意**：`scripts/sources/territories.mjs` 手工编写，`scripts/sources/placeHistory.mjs` 保存 16 个关键地点的大致建城/设治年份及历史名称；`npm run data:build` 一并生成 `territories.geojson` 和带可选年代字段的 `places.json`。疆域/标签的 `source_url` 只是英文 Wikipedia 条目线索（如 `Kingdom_of_England`、`New_France`），均 `source_status:"seed"`，未人工核验，不应当作精确边界或已验证史实。schema 见 `docs/DATA_GUIDE.md` §11，图层与验收见 `docs/ACCEPTANCE.md` §19。
- 详见 [docs/DATA_PROVENANCE.md](../docs/DATA_PROVENANCE.md)。
