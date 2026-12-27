# 交互规范：时间轴、事件导航与历史口径

本文件描述 2026-12-27 起的时间轴自然单位、播放速度、事件导航、历史口径标签以及必须保持的交互边界；v11 补充了底栏焦点/指针交互重排（见 §8）。所有日期均为 **UTC 纯日期**（`YYYY-MM-DD`，日序以 `Date.UTC` 计算），不使用本地时区或 DST。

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
- 滑块**只用于鼠标/指针点击和拖动**（`tabIndex={-1}`，不在 Tab 顺序；Home/End 不再驱动滑块）。按下时阻止默认聚焦并用 Pointer Capture 自行按指针位置定位，拖动期间持续 seek，结束后立即 blur；定位值再按当前粒度吸附到自然单位起点：年 → 1 月 1 日，月 → 当月 1 日，日 → 所选日；然后暂停并冻结窗口。年/月粒度下把滑块拖到最右会显示 2025 自然年/2025 年 12 月，不会把窗口截成单日。滑块自身不响应方向键/空格原生步进（捕获路由与自身 keydown 双重拦截），不显示焦点框/选中描边。
- `←` / `→` 仍表示前后一年（对锚点日期按年偏移并 clamp），自动暂停。
- `Shift+←` / `Shift+→` 是独立的**上一事件 / 下一事件**导航，不与方向键年步进、WASD、Space、Esc、`/` 冲突。

## 2. 显示

- **大日期徽章**（`data-testid="current-anchor"`，`data-anchor-date` 为当前 UTC 锚点）按粒度显示：
  - 年：`1630`（后有单位「年」）；
  - 月：`1630年3月`；
  - 日：`1630年3月15日`。
- 下方辅助行显示锚点 ISO 日期 `YYYY-MM-DD` 与播放状态（播放中 / 事件聚焦暂停中 · 即将继续 / 已手动暂停 · 当前事件锁定）。
- **底部窗口胶囊已删除（v11）**：底部时间轴不再渲染 `data-testid="current-window"` / `.timeline-window-pill`，也没有隐藏占位 DOM。自然窗口起止仍由左侧事件流标题 `data-testid="stream-window"` 显示 `当前窗口：YYYY-MM-DD 至 YYYY-MM-DD`，大年份卡/粒度按钮与状态属性继续表达当前锚点和粒度。
- **粒度状态文案**（`data-testid="timeline-window-hint"`，位于日期/事件按钮右侧的 `.timeline-status-meta`；宽屏可见，≤1280px 响应式隐藏）：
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

- 时间轴左组（播放按钮 + 大日期/锚点/播放状态 + 事件按钮）右侧有横向紧凑的「上一事件」「下一事件」按钮组（`data-testid="prev-event"` / `next-event`，Chevron 图标+文字、高度30px/圆角6px，与速度/粒度分段按钮视觉一致），提示文字包含 `Shift+←` / `Shift+→`；不再竖排，也不挤压轨道/预设行。按钮 native `disabled` 态清晰（opacity .34、不可点击），`title`/`aria-label` 保持无事件提示。
- 查找规则：相对锚点日期 `currentDate` 严格早于/晚于它的最近一个事件 `date_start`；同一日期多事件视为同一组（选择重要度最高者打开档案，同时脉冲该组所有成员）。
- 点击或快捷键后：
  1. 取消自动聚焦及自动继续计时器；
  2. 跳到目标事件日期（`currentDate = event.date_start`）；窗口自动对应当前粒度的自然单位（年→事件所在自然年，月→事件所在自然月，日→事件当天）；
  3. 复用 `planEventGroupFocus`：单点 flyTo，同日同城/同地点组按既有规则 flyTo 近景或 fitBounds，并对该组标记同时闪烁；
  4. 播放权限保持 `userPaused`，**不自动播放、不会自动恢复**；只有用户再次按播放/空格才从目标日期继续；
  5. 重置 handled 事件记录用于新的人工导航（避免旧计数污染），但不会自动触发旧事件。
- 无更早/更晚事件时按钮原生 `disabled`，`title`/`aria-label` 显示「没有上一事件（Shift+←）」/「没有下一事件（Shift+→）」。
- 搜索文本输入、筛选 `<select>`、文本域、contenteditable 聚焦时 `Shift+←/→`/方向键/空格保留给控件本身，不触发事件导航或时间轴/地图快捷键。焦点在时间轴滑块、时间轴按钮、`body`/地图时全局快捷键照常生效（§8）。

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

## 7.2 v11 补充验收对照

- 单测 `tests/unit/shortcutRouting.test.ts`（焦点分类/全局路由/时间轴控件 ArrowUp-Down 吞噬/修饰键/可编辑隔离）与扩展 `mapKeyboardPan.test.ts`（range、button、checkbox 不再被认作可编辑输入；text/search 仍是）；当前 Vitest **19 文件 / 136 用例**。
- E2E 新增 `timeline footer v11: window pill removed, horizontal event buttons/layout intact, and pointer/range focus never steals shortcuts` 与 `timeline v11 pointer drag syncs year/month/day windows without map drag; buttons blur and search input stays isolated`，覆盖：底部无 current-window/pill、按钮横排/30px/不换行、默认与最小窗口无重叠/不出界、点击滑块不聚焦无 outline/无选区、点击后 ←/→、Shift+←/→、Space 立即生效、程序聚焦 range 时 ↑ 不步进、聚焦按钮时 Space 只触发全局一次、各按钮指针点击 blur、指针拖拽年/月/日窗口同步且地图不动、拖后 WASD 正常/不卡键、搜索框输入 wasd/空格/方向键完全隔离。Playwright 总 **40 用例**。

## 8. 焦点释放、全局键盘路由与底栏 v11（2026-12-27）

- **仅文本输入隔离**：`src/lib/mapKeyboardPan.ts#isEditableTarget` 只把普通文本输入（默认/text/search/email/url/tel/password）、`textarea`、`select`、contentEditable 宿主（含 plaintext-only）视作编辑目标；`input[type=range]`、按钮、checkbox/radio/button 型 input 不再隔离地图或时间轴快捷键。App 和 AtlasMap 共用这一个分类函数。
- **全局捕获路由**：`src/lib/shortcutRouting.ts#resolveGlobalShortcut` 为纯函数；App 在 `window.addEventListener('keydown', handler, true)` 捕获阶段运行，先处理 Esc/About/加载状态，再用当前焦点分类并路由：Space → 播放/暂停（autoFocusPaused 下进入 userPaused 锁定，不恢复）；←/→ → 前后一年；Shift+←/→ → 上一/下一事件；`/` → 聚焦搜索；Alt/Ctrl/Meta 组合留给浏览器/控件。焦点在时间轴滑块或按钮上的 ↑/↓ 没有 atlas 动作，但同样 preventDefault 吞噬，避免 range 原生步进；滑块自身 `onKeyDown` 亦拦截方向键/Home/End/PageUp/PageDown/空格，确保脚本聚焦时也不原生步进。
- **滑块指针化**：时间轴 `<input type="range">` 设置 `tabIndex={-1}`；`onPointerDown` 取消默认聚焦/原生拖拽、立即 seek 并 setPointerCapture；`onPointerMove` 以 15px thumb 半径校正可用轨道宽度后按 x 比例 round 到日序；up/cancel/lostpointercapture 释放 capture 并 blur；`onMouseDown` 双重阻止聚焦。无焦点选中态、无伪 ::-webkit-slider-thumb focus ring、`outline:none`、`touch-action:none`；不触发选区或地图拖拽。拖动触发既有 `handleSeek`（manualNavigation→userPaused、按粒度吸附、currentDate/窗口同步）。
- **按钮指针释放**：Timeline footer 的 `onClick` 冒泡委托对 `event.detail>0` 的指针点击找到触发 button 并立即 `button.blur()`；保留 hover/active/disabled（CSS :active 使事件按钮轻压，白字/金色反馈）与键盘 Tab/Enter 正常焦点环。点击“上一/下一事件”若打开详情面板，DetailPanel 既有行为会把焦点移到其关闭按钮（detail-close）；该按钮不是可编辑输入，因此全局路由仍照常工作；时间轴按钮自身不留焦点。
- **底栏布局**：删除 `CalendarRange` 导入与当前窗口胶囊 DOM；`Timeline` 不再接收 startDate/endDate（App 仍把窗口起止传给 EventStream/地图筛选）。首行左到右 = 播放按钮 + 日期/锚点/播放状态 + 横排事件按钮（左边框分隔）+ 粒度状态文案（`.timeline-status-meta`），右组 = 速度/聚焦/粒度；第二行 = 1600…2025 轨道（slider 全宽、年份刻度）；第三行 = 跳转年份预设 + 右对齐快捷键提示（≤1340px 隐藏提示，≤1280px 隐藏次要状态 hint/速度后缀，最小 1180×740 窗口验证无重叠/溢出/换行）。快捷键提示文案：Space 动态（播放中「暂停」/自动聚焦「锁定暂停（不恢复）」/用户暂停「播放 / 继续」）、`←/→ 前后一年`、`Shift+←/→ 上一/下一事件`、`WASD 移动地图`、`Esc 关闭面板`。
- **截图**：`docs/screenshots/29-timeline-v11-footer-1776-day.png`（默认窗口 1776-07-04 日粒度用户暂停，新底栏）、`30-timeline-v11-footer-detail.png`（底栏细节）、`31-timeline-v11-footer-narrow.png`（最小窗口响应式）。

## 9. 历史疆域详情卡片与来源抽屉（v12，2026-12-27）

- 点击历史疆域多边形（地图 click 查询主权 `territories-fill` → 早期原住民示意 `territories-indigenous-fill` → `territories-land-fill` 兜底，主权优先）打开左下角 `territory-note`；点击事件/地点、切换年份或关闭疆域层时按既有逻辑收起。
- 卡片顶部标签只用「历史政区」（一般政权/属地/构成区域）或「历史疆域」（undivided、indigenous、复合示意）；不显示 `/ SEED`、`source_status`、GeoJSON 技术免责。中文主标题、英文副标、`起–止年 · 中文政体类型`（kingdom→王国、republic→共和国、empire→帝国、province→行省等映射，绝不裸露英文 taxonomy）、简要 `overview_zh` 历史概述（35–90字、1–2句；land fallback 显示精确通用短句27字）。字号：标签11.5px / 中文标题21px / 英文副标12.5px / 年代类型12.5px / 概述14.5px、行高1.6 / 了解更多13.5px；卡片宽度≤356px、bottom64px，不遮挡左下角英国/美国/跨大西洋视角按钮，不溢出地图。
- 底部按钮「了解更多」（仅当 feature 有合法 `source_url` 时显示，URL直接取数据不新造）在卡片内展开离线来源抽屉 `territory-source-panel`：展示 Natural Earth 1:50m 简化 GeoJSON 示意、非精确边界、`source_status=seed`、来源待核、真实 URL、在浏览器打开来源与收起按钮。Esc 第一下收抽屉、第二下关卡片；×关闭卡片，抽屉收起按钮只收抽屉；主卡片收起状态不含技术/seed词。
- 数据/校验规则见 `docs/DATA_GUIDE.md` §16：v12全部134 feature必须带 overview_zh 并经 `scripts/lib/territoryContent.mjs` / `validateData.mjs` 校验；卡片与抽屉由 `AtlasMap.tsx` + `territoryCard.ts` 实现，截图32/33，自动化见ACCEPTANCE§29。

## 10. 左侧面板最终布局、筛选/排序与键盘所有权（阶段 3，2026-12-27）

- 左侧 = 固定头部（CHRONICLE · 纪事 + 固定标题「当前事件流」+ 明显计数徽章：默认「N 条」/筛选「筛选后 T / W」+ 收起按钮 + 压缩窗口范围）→ 筛选区（国家整行/类别+重要度两列自定义深色 SelectMenu + 排序行及仅筛选时显示的「清除全部」按钮；无整行摘要或默认占位文案）→ 唯一事件滚动区 → 固定底部「图例与图层」摘要栏。标题不随筛选改变，默认/筛选 header 高度一致，徽章右缘/纵向位置稳定。自定义下拉 ARIA select-only combobox/listbox，Enter/Space/↑↓/Home/End/Esc/Tab 可用；排序只影响左侧显示且不持久化。
- 徽章分子/分母同一字号字重颜色与基线（斜杠只略小略淡）；默认N条/筛选筛选后T / W，胶囊与折叠按钮同30px；标题/徽章/折叠按钮同一flex行中心线，窗口范围独立一行完整显示；筛选标签/下拉/排序/清除统一高度与基线。收起为48px窄栏：展开按钮、竖排「事件流」、紧凑计数（无筛选仅数字；筛选T/W，数字等大；无孤立小点）沿中轴居中、间距16px，焦点转移并保留；分隔条可拖拽、←/→、Home/End、Enter/双击复位，宽度300–400默认334；仅 `uk-us-history-atlas.left-panel.v1` 的 collapsed/width/keyDockExpanded 持久化，筛选/排序/搜索/时间不持久化。底部图例托盘默认收起，展开是向上overlay并独立滚动，不改变事件区高度；Esc只关托盘并还焦点toggle；来源/免责/图层开关在托盘内。空态：W=0仅说明，不再放预设年份按钮；W>0且T=0显示清除筛选 + scoped下一事件（无后续disabled并说明）。
- 键盘：`keyboardScope.ts` 标记左侧与搜索框为 control scope；App capture 的 `resolveGlobalShortcut` 返回 NONE，AtlasMap 的 +/−/WASD/滚轮/双击/焦点清除也忽略该scope。这些控件上 Space/箭头/Shift箭头/WASD/斜杠只服务自身或吞掉，不播放/换年/导航/移动地图；打开菜单/图例托盘拥有 Esc，搜索文本输入原生行为与 v11 时间轴焦点规则保持。
- 底部「图例与图层」托盘（v17）：收起仅显示「图例与图层」与开启数（如2 / 3）；展开紧凑内容只留事件标记国家图例（英国 / 英属、美国 / 英属北美、英美共有、其他，与筛选同标签）、圆点大小·重要度1–5、关键地点/当前窗口有事件、短图例“斜线：未细分/属地兜底示意”和地图图层（历史疆域/周边标注/现代参考边界）；图层每行明确开关轨道+滑块+开/关文字，aria-pressed与持久化一致（默认开/开/关）；无底图/事件来源/seed/非精确边界/默认关闭长说明，来源统一留在关于与来源；面板保持向上overlay不改变事件列表高度，约255px高（旧330.55），Esc只关托盘还焦点。
- 字号可读性缩放（v18）：左侧panel整体放大但紧凑——eyebrow11.5、标题19、徽章计数14同大、窗口12.5、筛选标签12.5、下拉/清除13.5且高38；事件卡英17/中文14.5/元信息12–13；空态正文13.5；图例标题13/项12–13/图层行13/状态开13/底部条13.5；折叠条标题13/数字12/按钮32仍沿中轴。334与300px均无重叠/裁切/横纵溢出；长排序文本可省略但title保完整；图例展开292.9px不挤压列表；仅视觉样式，所有交互/持久化行为不变。
- 现代参考边界清晰化（v19）：始终来自离线countries.geojson，默认关闭（双图层visibility none，状态关、2/3）；开启后全时间/全区域立即显示亮冷色#e6f4ff虚线（opacity0.9、dash[5,4]、zoom线宽1.2–2.8）及深色#06131d光晕（opacity0.48、宽3.2–4px），两图层均在历史填充/实线之后、所有DOM事件点/关键地点/标签之下；开关同步显隐、开/关文字、3/3计数与map-layers持久化。关闭恢复原图无残影；图例采用短句“现代参考边界：亮色虚线”和小虚线色块，不加技术/来源长注，托盘保持<310px紧凑高度。
- 统一搜索日期跳转（v20）：唯一顶部搜索框同时接受地点/事件文本与纯日期（YYYY/YYYY-MM/YYYY-MM-DD及中文年月日）；纯日期在建议列表置顶“跳转到 …”，下方仍保留文本匹配；其他文字仍走原文本搜索。越界按输入精度clamp并提示，非法月/日只给反馈不跳转。Enter选当前/首项，↑↓跨选项，Esc关闭，输入聚焦期间WASD/空格/箭头不触发全局快捷键；/聚焦不变。日期跳转立即取消自动聚焦/相机动画并锁userPaused、清旧选择/强调、按精度设年/月/日粒度与自然窗并更新时间轴牌/列表/地图标记/计数；不改左侧筛选，0事件沿用原筛选空态；轻toast“已跳转到…”；仅用户显式播放才可继续。
- 状态提示收口（v21）：顶栏不再显示“离线运行”或“演示数据N/已核验”徽章，仅保留右上“关于与来源”；地图右下角不再显示“含演示数据，来源待核”浮框。顶栏三列对称布局，搜索框在默认与最小宽度保持居中。关于与来源可滚动，分区承载软件与版本（package.json的v0.1.0）、仓库/Issues/Releases真实可点击链接（仅经shell.openExternal系统浏览器，不在应用内打开）、离线说明、数据状态与免责声明（演示/学习数据390 seed、0 verified；示意疆域；Natural Earth1:50m Public Domain；Wikipedia/公开档案）、AI辅助整理声明与反馈原句、日志位置（仅排查启动/运行、非事件来源）。外链白名单仅新增项目GitHub仓库路径前缀；小窗适配可滚不溢出；不改数据/生成物或既有交互逻辑。
