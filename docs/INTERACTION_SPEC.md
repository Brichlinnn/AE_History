# 交互规范：时间轴、事件导航与历史口径

本文件描述 2026-12-27 起的时间轴自然单位、播放速度、事件导航、历史口径标签以及必须保持的交互边界。所有日期均为 **UTC 纯日期**（`YYYY-MM-DD`，日序以 `Date.UTC` 计算），不使用本地时区或 DST。

## 1. 时间轴状态模型

- **锚点 currentDate**：内部是连续的 UTC 日位置（可含小数，供 rAF 推进）；界面展示的 `currentDate` 是锚点所在的 UTC 日期。`dayIndex` 是锚点日序。
- **窗口 window**：永远是由 `currentDate` 与当前粒度决定的自然单位，不是固定长度滑动窗口：

  | 粒度 | 窗口 | 说明 |
  | --- | --- | --- |
  | 年 `year` | `YYYY-01-01` 至 `YYYY-12-31` | 完整自然年；闰年 366 天 |
  | 月 `month` | `YYYY-MM-01` 至该月最后一天 | 真实日历月：28/29/30/31 天 |
  | 日 `day` | `YYYY-MM-DD` 至同一天 | 单日视窗，1 天 |

- 范围严格 **1600-01-01 至 2025-12-31**，越界 clamp。到 2025-12-31 时播放自动停止并显示「已到 2025-12-31 · 时间轴结束（不循环）」；再次按播放/空格不会回到 1600，也不会循环。
- 窗口只包含与当前自然单位相交的事件（`date_start..date_end` 含首尾）；暂停、后台标签页或失焦后不累积时间，单帧 `deltaTime` 上限 100ms。

### 1.1 切换粒度时的锚点吸附

- 年：`currentDate` 吸附到当前锚点年的 `01-01`；窗口为该自然年。
- 月：吸附到当前锚点月的 `01` 日；窗口为该自然月。
- 日：保留锚点当前日；窗口为该单日。
- 切换粒度不重置到 1600，不清除当前速度倍率，不重置 handled 去重集合；若正在播放则继续播放并使用新粒度的速度单位，否则保持原暂停状态。
- 例：锚点 `1776-07-04` → 切月得到 `1776-07-01`、窗口 `1776-07-01..1776-07-31`；再切年得到 `1776-01-01`、窗口 `1776-01-01..1776-12-31`。切到日始终保留当前日期。

### 1.2 预设年份、滑杆与方向键

- 预设按钮包括 1600、**1630**、1707、1776、1801、1815、1861、1865、1914、1939、1945、1963、2001、2025。点击预设总是跳到 `YYYY-01-01` 并暂停（`userPaused`），**保持当前粒度**：
  - 年：窗口 `YYYY-01-01..YYYY-12-31`；
  - 月：窗口 `YYYY-01-01..YYYY-01-31`；
  - 日：窗口 `YYYY-01-01..YYYY-01-01`。
- 拖动滑块（或滑块键盘 Home/End）先按当前粒度吸附到自然单位起点：年 → 1 月 1 日，月 → 当月 1 日，日 → 所选日；然后暂停并冻结窗口。年/月粒度下把滑块拖到最右会显示 2025 自然年/2025 年 12 月，不会把窗口截成单日。
- `←` / `→` 仍表示前后一年（对锚点日期按年偏移并 clamp），自动暂停。
- `Shift+←` / `Shift+→` 是独立的**上一事件 / 下一事件**导航，不与方向键年步进、WASD、Space、Esc、`/` 冲突。

## 2. 显示

- **大日期徽章**（`data-testid="current-anchor"`，`data-anchor-date` 为当前 UTC 锚点）按粒度显示：
  - 年：`1630`（后有单位「年」）；
  - 月：`1630年3月`；
  - 日：`1630年3月15日`。
- 下方辅助行显示锚点 ISO 日期 `YYYY-MM-DD` 与播放状态（播放中 / 事件聚焦暂停中 · 即将继续 / 已手动暂停 · 当前事件锁定）。
- **窗口条**（`data-testid="current-window"`）显示 `当前窗口：YYYY-MM-DD 至 YYYY-MM-DD`，始终为自然单位起止。
- **粒度状态文案**（`data-testid="timeline-window-hint"`）：
  - `年粒度 · 自然年视窗`
  - `月粒度 · 自然月视窗`
  - `日粒度 · 单日视窗`
- 时间轴底部 `data-granularity`、`data-anchor-date`、`data-anchor-position`、`data-at-end` 仅为诊断/测试属性。

## 3. 播放速度与连续推进

- 速度按钮仍为 `0.25× / 1× / 4×`，含义是**当前粒度自然单位/秒的倍率**：

  | 粒度 | 1× | 0.25× | 4× | 单位显示 |
  | --- | --- | --- | --- | --- |
  | 年 | 1 自然年/秒 | 0.25 年/秒（约 3 个月/秒） | 4 年/秒 | 年/秒 |
  | 月 | 1 自然月/秒 | 0.25 月/秒 | 4 月/秒 | 月/秒 |
  | 日 | 1 自然日/秒 | 0.25 日/秒（4 秒/天） | 4 日/秒 | 日/秒 |

- 推进使用 `requestAnimationFrame` + `deltaTime`，与帧率无关；速度按当前自然单位的真实天数换算并在跨单位边界时扣除已消耗部分。年速度不受闰年 365/366 影响而改变“每年”的含义；月速度同样按各月真实长度消耗。
- 暂停、后台标签页、窗口 blur、长卡顿后单帧最多推进 100ms（`MAX_FRAME_DELTA_SECONDS`），不累积跳变。暂停/跳转后残留的 rAF 帧不会再偷走一天。
- **相机动画参数与时间推进解耦**：自动聚焦的 `fly/闪烁/dwell` 仍只随速度倍率缩放（1×：1000ms + 350ms×2 + 600ms=2300ms；clamp 规则不变），粒度=日不会让相机动画按“日”变慢。
- 自动聚焦只看连续锚点是否按时间顺序经过未处理事件日期；**不会因为自然年窗口显示全年事件就一次触发全部**。从 1776-01-01 1× 播放并按日期依次经过 1776-01-10、1776-03-09 等时，只触发当前经过日期的事件组（及同日组）。恢复播放保持当前粒度/速度从事件日继续，不重复已处理事件。

## 4. 上一事件 / 下一事件

- 时间轴区域有「上一事件」「下一事件」按钮（`data-testid="prev-event"` / `next-event`），提示文字包含 `Shift+←` / `Shift+→`。
- 查找规则：相对锚点日期 `currentDate` 严格早于/晚于它的最近一个事件 `date_start`；同一日期多事件视为同一组（选择重要度最高者打开档案，同时脉冲该组所有成员）。
- 点击或快捷键后：
  1. 取消自动聚焦及自动继续计时器；
  2. 跳到目标事件日期（`currentDate = event.date_start`）；窗口自动对应当前粒度的自然单位（年→事件所在自然年，月→事件所在自然月，日→事件当天）；
  3. 复用 `planEventGroupFocus`：单点 flyTo，同日同城/同地点组按既有规则 flyTo 近景或 fitBounds，并对该组标记同时闪烁；
  4. 播放权限保持 `userPaused`，**不自动播放、不会自动恢复**；只有用户再次按播放/空格才从目标日期继续；
  5. 重置 handled 事件记录用于新的人工导航（避免旧计数污染），但不会自动触发旧事件。
- 无更早/更晚事件时按钮原生 `disabled`，`title`/`aria-label` 显示「没有上一事件（Shift+←）」/「没有下一事件（Shift+→）」。
- 输入框、筛选 `<select>`、文本域、contenteditable 聚焦时 `Shift+←/→` 保留给控件本身，不触发事件导航。

## 5. 历史口径显示标签

- 内部事件分组、着色、流筛选仍使用数据字段 `country: UK | US | BOTH | OTHER`；**用户可见标签**由 `src/lib/historicalAffiliation.ts` 按事件日期与地点（经纬度）生成：

  | 情形 | 用户可见标签（中文 / code） |
  | --- | --- |
  | 北美事件，`< 1776-07-04` | 英属北美 / `BNA`（tooltip: British North America / English colonies） |
  | 北美事件，1776-07-04 至 1783-09-02 | 北美合众国（独立中） / `US` |
  | 北美/美国事件，`≥ 1783-09-03` | 美国 / `US` |
  | 不列颠（苏格兰地点），`< 1707-01-01` | 苏格兰王国 / `SCO` |
  | 不列颠其他地点，`< 1707-01-01` | 英格兰王国 / `ENG` |
  | 英国，1707-01-01 至 1800-12-31 | 大不列颠王国 / `GB` |
  | 英国，1801-01-01 起（爱尔兰地点另按下表） | 联合王国 / `UK` |
  | 爱尔兰地点，1922-12-06 起且在北部（如 Belfast/Derry） | 北爱尔兰（联合王国） / `UK·NI` |
  | 爱尔兰地点，1922-12-06 至 1937-12-28（非北部） | 爱尔兰自由邦 / `IFS` |
  | 爱尔兰地点，1937-12-29 起（非北部） | 爱尔兰 / `IE` |
  | 爱尔兰地点，1801–1922 前 | 联合王国 / `UK`；1801 前为 爱尔兰王国 / `IRL` |
  | `BOTH`，`< 1776-07-04` | 英帝国跨大西洋 / `ATL` |
  | `BOTH`，1776-07-04 至 1800-12-31 | 大不列颠与美国 / `GB–US` |
  | `BOTH`，1801-01-01 起 | 联合王国与美国 / `UK–US` |
  | 其他 | 其他 / `OTHER` |

- 事件卡片、详情面板主标签、地点面板事件列表、搜索结果、事件流图例均使用统一的 date-aware `CountryChip`/文本（`data-testid="country-chip"`，`data-affiliation-group` 保留内部组别）。
- 事件流顶部计数与“国家”筛选选项按当前锚点日期使用时代口径标题：1630 显示「英格兰 / 苏格兰王国」「英属北美」「英帝国跨大西洋」，不出现「美国 US」；1707 起「大不列颠王国」，1801 起「联合王国」，1922 起「联合王国（含北爱尔兰）」。内部 option value 仍为 UK/US/BOTH。
- 例：1630-09-07 Boston is founded 卡片、详情和搜索均显示「英属北美 BNA」；搜索 `Boston is founded` 副标题显示 `1630-09-07 · 英属北美 · British North America / English colonies`，不显示「美国 US」。

### 5.1 Alaska / Hawaii 历史口径与地图

- Alaska/Hawaii 事件可带显式 `historical_affiliation`（可选生成字段，区域事件必需）：Alaska `alaska-indigenous`(≤1740)→`russian-america`(1741–1866)→`alaska-us-district`(1867–1911)→`alaska-territory`(1912–1958)→`alaska-state`(1959+)；Hawaii `hawaii-indigenous`(≤1794)→`hawaii-kingdom`(1795–1892)→`hawaii-republic`(1893–1897)→`hawaii-us-territory`(1898–1958)→`hawaii-us-state`(1959+)。无显式字段时按事件坐标+UTC日期自动给出同样结果；显式字段用于 Treaty of Alaska Purchase 等在 Washington 签署但主题属 Alaska 的事件。
- 用户可见中文/英文：Alaska 原住民区域→俄属美洲（示意）/Russian America→美国阿拉斯加属地/军区 Alaska · U.S. District→阿拉斯加领地 Territory of Alaska→美国阿拉斯加州 Alaska · United States；Hawaii 原住民/酋邦（示意）→夏威夷王国 Hawaiian Kingdom→夏威夷共和国（过渡示意）Republic of Hawaii→美国夏威夷领地 Hawaii · U.S. Territory→美国夏威夷州 Hawaii · United States。1867前Alaska事件不归入US/BOTH；1898前Hawaii事件不归入US/BOTH；1941 Pearl Harbor 保留唯一事件并显示美国夏威夷领地。内部country/着色分组与筛选value不变。
- 地图：Alaska五阶段用 Natural Earth US-AK 62岛/陆多边形（俄属美洲 plum、美国各阶段 #3e8184）；Hawaii五阶段用 US-HI 8岛多边形（王国珊瑚褐、共和国金褐、美国 #3e8184），每阶段另有8个 `island_markers` 低zoom点与 `label_offset[0,-38]` 使 polity 标签避让 Honolulu/Pearl Harbor 事件点。US视角扩为 [-180,18]..[-65,72] 同时显示 Alaska、Aleutians、Hawaii、lower48；Hawaii低zoom至少显示岛点及国家名标签。跨州早期原住民示意 `indigenous-regions` 只到1847-12-31，并作为独立底层画在主权填色之下；1848起不active，1997不覆盖美国本土、不显示 INDIGENOUS PEOPLES，主权仍显示 UNITED STATES / ALASKA · UNITED STATES / HAWAII · UNITED STATES。
- 搜索别名（topic alias）：“阿拉斯加购买/Alaska Purchase”→`alaska-purchase-treaty`；“阿拉斯加建州/Alaska Statehood”→`alaska-statehood`；“珍珠港事件/偷袭珍珠港/Pearl Harbor attack”→唯一`pearl-harbor`；“夏威夷建州/Hawaii Statehood”→`hawaii-statehood`；“Annexation of Hawaii/Newlands Resolution”→`hawaii-annexation`。别名不产生新事件行；同一查询去重返回唯一规范事件。

## 6. 必须保持的既有交互

- 自动聚焦仍为 `playing → autoFocusPaused（flying→flashing→dwelling）→ playing`；飞行动画与闪烁期间独占相机交互并禁用缩放/视图按钮，dwell/取消/关闭聚焦立即释放。
- `autoFocusPaused` 下按 Space/暂停：进入 `userPaused`，只锁定当前事件，不跳到下一事件、不自动继续；只有再次显式播放/空格才恢复。手动暂停后任何计时器不得恢复或推进时间。
- 同日多事件继续走现有 `planEventGroupFocus`：同地点合并主 marker/脉冲；不同地点同日 fitBounds，同组同时闪烁。手动事件导航复用同一分组计划。
- 统一相机控制器（WASD 平移、滚轮/按钮/双击/+− 缩放同一 targetZoom/rAF、拖拽让权、自动聚焦锁定/释放）不改行为；标签碰撞节流不争用相机 rAF。
- 搜索、筛选、图层开关/持久化、历史疆域连续覆盖/land fallback、高缩放动态标签、离线资源与打包流程不变。

## 7. 验收对照（自动化）

- 单测：`tests/unit/time.test.ts`（自然年/自然月/闰年/单日、粒度吸附、预设、越界 clamp、UTC、连续推进与 0.25/1/4×、100ms 上限、终止不回绕）和 `tests/unit/historicalAffiliation.test.ts`（历史口径映射）。
- E2E：`natural-unit playback: year/month/day speeds, snapping, year arrows and a terminal stop at 2025-12-31`、`presets land on Jan 1 and preserve day granularity...`、`auto-focus consumes continuous anchor dates inside a natural year...`、`event cards, details, search and stream groups use era-appropriate historical affiliations`；同日、自动聚焦、暂停、搜索、筛选、图层、1848 覆盖、高缩放标注与统一相机测试沿用并回归。
