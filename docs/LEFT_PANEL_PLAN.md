# 左侧面板改造方案：信息架构、交互契约与视觉审计

> 状态：**方案待确认，尚未实施**。审计基线为 `main` @ `88a04d8`（v12.1，2026-12-27）。
> 本文只读审计 `src/`、样式、测试及 `docs/`，没有修改 UI 代码、数据源、生成物或截图，也没有重跑数据生成。下文涉及的行为均指当前实现；“建议”均为待确认后的实现契约。

## 0. 结论先行

- 采用 **方案 A「固定工具头 + 单一事件滚动区 + 底部地图图例托盘」**，支持侧栏收起和调宽；不采用单列全滚动方案作为主方案。
- 把左侧三个筛选（国家、类别、重要度）和新增排序提升为 `App` 的统一事件视图状态，但不把搜索框变成持久筛选。
- 定义一份作用域：`scopeAll = 全时间轴事件 ∩ 当前筛选`，`scopeWindow = scopeAll ∩ 当前窗口`。列表、计数、地图事件标记、自动聚焦/闪烁/暂停、上一/下一事件、同日 fitBounds、空状态全部使用这一份结果；**排序只改变左侧显示顺序**。
- 国家筛选使用稳定的资料分组 `ALL / UK / US / BOTH / OTHER`，不按会随年代变化的历史政体名做筛选；“英格兰王国／大不列颠王国／联合王国”等仍只作为事件卡、详情和筛选解释里的年代标签。
- 搜索是显式的全局“带我去”入口，允许定位当前筛选范围外的事件或地点，但**不静默改筛选**，也不改变自动播放的范围。世界背景 `OTHER` 纳入 `ALL`，消除“列表没有、自动聚焦却有”的隐形第四类。
- 先做**行为不变的组件拆分（阶段 1）**，再做**作用域联动、排序、计数（阶段 2）**，最后做**布局、自定义下拉、去冗余、空状态、折叠/调宽/持久化与焦点隔离（阶段 3）**。每阶段有独立回归门，不同时改时间/相机核心。

---

## 一、当前结构与问题清单

### 1.1 组件、文件与状态来源

| 区域/文件 | 当前职责 | 状态与来源 |
| --- | --- | --- |
| `src/App.tsx` | 顶层数据、时间轴、选择、自动聚焦编排；把数据传给左侧、地图、详情、底栏 | `loadState`（App 本地）；`useTimeline()` 的播放/日期/窗口；`selection`、`placeScope`；`eventFocusEnabled`、`autoFocusPhase`、`focusPulse`、`focusTarget`、`autoFocusGroupIds`；`mapLayers`（App 本地并持久化）；自动聚焦的 refs（`lastScannedDayRef`、`autoFocusSessionRef`、`autoFocusTimerRef`、`handledEventIdsRef`） |
| `src/App.tsx` 的派生作用域 | 计算窗口/列表/导航候选 | `windowEvents = selectWindowEvents(events, startDate, endDate)`：窗口内全部事件，含 `OTHER`；`streamEvents = selectStreamEvents(...)`：窗口内 **排除 `OTHER`**、按重要度排；`eventDates` 及上一/下一事件日期来自**全部** `events`；自动聚焦 effect 直接把**全部** `events` 传给 `findTriggeredEventGroup` |
| `src/components/EventStream.tsx` | 渲染整个左侧 aside：标题/计数/窗口、筛选、空状态、事件卡、底部 Legend | `filters`（`country/category/importance`）为**组件内部** `useState`，初值全 `ALL`；`filteredEvents = filterStreamEvents(events, filters)` 仅在这里参与渲染。标题、`stream-total`、UK/US/BOTH 小计数、空状态、列表全部来自它；重挂载/刷新即清空 |
| `src/components/EventStream.tsx` + `styles.css` | 头部、滚动列表、底部图例 | `.stream-panel` 固定 `334px`（≤1340px 时 `312px`）；`.stream-header` 为 `flex:none`；`.stream-scroll` 是唯一 `flex:1; overflow-y:auto` 区；`.stream-legend-wrap` 为 `flex:none` 固定底部；`.stream-panel` 无收起/调宽控件 |
| `src/components/Legend.tsx` | 地图图例、四种事件点、重要度、关键地点、来源说明、三个图层开关、无疆域年份提示 | `expanded` 为组件本地 `useState(() => window.innerHeight >= 820)`，不持久化；`mapLayers`/`onToggleMapLayer` 由 App 传入；`hasTerritorySnapshot` 来自 App |
| `src/lib/mapLayerPreferences.ts` | 图层偏好模型/持久化 | `mapLayers` 在 App，键 `uk-us-history-atlas.map-layers.v1`（`territories`/`labels`/`modernBoundaries`），已有 `load/save/toggle` 与坏值回退 |
| `src/components/TopBar.tsx` + `SearchBox.tsx` | 全局地点/事件搜索；“关于与来源”；离线/seed 徽章 | `SearchBox` 内部 `query/open/activeIndex`；`searchAtlas(query, events, places)` 搜全量事件与全部地点，事件按相关度/重要度/日期；选择事件/地点走 App 的 `handleSearchSelectEvent`/`handleSelectPlace`；没有筛选 props |
| `src/components/DetailPanel.tsx` | 右侧事件档案或地点档案 | `selectedEvent`/`selectedPlace` 由 App 选择；`placeEventsAll`、`placeEventsInWindow` 由 App 从全量 `events` 计算，**不受左侧筛选**；`placeScope` 在 App；`onSelectEvent` 回到全局手动选择 |
| `src/components/AtlasMap.tsx` | 地图、事件标记/脉冲、关键地点、疆域、左下历史政区卡、地图内年份牌 | `windowEvents`（全量窗口事件，含 `OTHER`）来自 App；`focusTarget`/`focusPulse`/`focusPhase` 来自 App；`mapLayers` 来自 App；`epoch-plaque` 显示 `windowEvents.length` 个事件标记；`selectedTerritoryId`、`territorySourceOpen` 为 AtlasMap 本地状态；地图自身还维护相机、标签碰撞、可见候选等 refs/state |
| `src/components/Timeline.tsx` + `src/hooks/useTimeline.ts` | 播放、速度、粒度、年份预设、上一/下一事件、事件聚焦开关 | 时间轴状态在 App 的 `useTimeline`；`canPreviousEvent/canNextEvent` 由 App 的**全量** `previousEventDate/nextEventDate` 算；按钮只回调 `onPreviousEvent/onNextEvent`；`previous/nextEventDate` 不是筛选派生值 |
| `src/lib/filtering.ts` | 事件筛选、列表基础排序、时间窗口 | `filterStreamEvents` 已支持三条件，但当前只在 EventStream 内调用；`selectStreamEvents` 固定 `.filter(country !== 'OTHER').sort(compareByImportance)`；`compareByImportance` 为重要度降序→`date_start` 升序→`title_en`；`selectWindowEvents` 只是相交窗口 |
| `src/lib/eventFocus.ts` + App 自动聚焦调用 | 触发事件组、主事件、fitBounds/单点、闪烁与自动暂停计划 | 纯算法按传入的 `events` 工作；App 当前传全量 `events`。`handleNavigateEvent` 也传全量 `events.filter(date_start === targetDate)` 给 `startManualDateFocus` |
| `src/lib/shortcutRouting.ts`、`mapKeyboardPan.ts` | App 全局捕获键盘路由、地图 WASD/缩放/拖动控制、文本输入判定 | `isEditableTarget` 只认文本型 input/textarea/select/contentEditable；按钮/自定义 combobox 不在内。App 捕获阶段先跑 `resolveGlobalShortcut`；AtlasMap 的键盘处理也用 `isEditableTarget(document.activeElement)` 决定是否忽略 WASD |
| `src/lib/historicalAffiliation.ts` | 年代化的历史口径 | `getHistoricalGroupMeta(country, currentDate)` 给出随年代变化的 UK/US/BOTH 标签；EventStream 用它生成国家下拉 option 文本和三项小组计数 |
| `docs/INTERACTION_SPEC.md` | 既有行为契约 | §1–§4 时间轴/导航；§5 历史口径；§8 v11 键盘/底栏（仅时间轴控件特例、按钮指针点击后 blur）；§9 v12 疆域卡片/来源抽屉 |

样式相关：`src/styles.css` 的 `.stream-panel`/`.stream-header`/`.stream-heading-row`/`.stream-total`/`.stream-window`/`.stream-counts`/`.stream-filters`/`.stream-scroll`/`.stream-empty`/`.legend-*`/`.stream-legend-wrap`，以及 `.topbar`、`.search-*`、`.detail-panel`、`.timeline-dock`。

### 1.2 当前布局关系

```text
app-shell (column, 100vh, overflow hidden)
├─ TopBar（全局搜索、关于与来源、seed/离线徽章）
├─ workspace (flex row, flex:1, min-height:0)
│  ├─ aside.stream-panel（flex 0 0 334px；≤1340px 312px；z-index:20）
│  │  ├─ .stream-header（flex:none，全部标题/窗口/计数/筛选/提示）
│  │  ├─ .stream-scroll（唯一滚动区，flex:1，padding 8px 12px 12px）
│  │  │  └─ 事件列表 / 两种空状态
│  │  └─ .stream-legend-wrap（flex:none，固定在 aside 底部）
│  │     └─ Legend（expanded 时显示全部图例、来源、图层开关；折叠只留一行）
│  └─ section.stage-area（flex:1，min-width:0，overflow:hidden）
│     ├─ AtlasMap：absolute 覆盖层含 epoch-plaque（地图内上方）、map-controls（右侧缩放）、map-region-switch（左下视角）、seed-corner-notice、territory-note（left:20px; bottom:64px; 宽≤356px）
│     └─ DetailPanel（可选，stage 内右侧）；地图事件标记/选中档案同处此 stage
└─ Timeline（底栏；current anchor、上一/下一事件、速度/粒度、滑杆、预设年份）
```

- 左侧 `EventStream` 是独立文档流 aside，地图/详情在右 stage；左下疆域卡当前并不在 aside 内，而是 `AtlasMap` 的浮层，`bottom:64px` 留给地图左下 `.map-region-switch`。左侧收起/调宽只会改变 stage 的可用宽度，但必须确保地图 canvas 收到 resize、标签碰撞重算、疆域卡/视角按钮仍在 stage 内且不互相遮挡。
- 当前 `Legend` 已从地图浮层移入左侧 aside 底部（v11 后样式覆盖）；它**不是**被事件列表推着滚动——`.stream-scroll` 独立滚动，图例固定在同高 aside 底部；但展开的图例/来源/图层说明占较大固定高度，会挤压列表，这是“事件多时图例、图层开关被压到底部、列表很短”的实际根因。

### 1.3 用户已明确发现的问题（按代码证据）

| 问题 | 当前实现证据 | 影响 |
| --- | --- | --- |
| 事件数量不明显 | `.stream-total` 只是标题右侧 `20px` 金色数字、`min-width:30px`、`padding-bottom:2px` 加一条细下边线；没有背景/徽章/单位，未筛选时也只显示 `filteredEvents.length`，`title` 仅悬停提示。标题旁没有“已筛选/总数”的层级 | `2`、`0` 看起来像装饰或页码，不传递“本窗口多少条、筛后多少条” |
| 排序单一 | `selectStreamEvents` 固定 `sort(compareByImportance)`；EventStream 没有排序状态或控件；`.stream-sort-note` 只是写死“按重要度排序…” | 无法按时间升序/降序查阅或做时间线对照 |
| 筛选不联动播放/自动聚焦 | `filters` 在 EventStream 内、仅用于 `filteredEvents`；App `windowEvents`、`streamEvents` 没有筛选；自动聚焦 effect 用全局 `events`；`eventDates`、`previousEventDate/nextEventDate`、`handleNavigateEvent` 都来自全量 `events`；地图事件标记/年份牌用全体 `windowEvents` | 只筛英国后列表对了，播放仍在美国事件上暂停/聚焦；上一/下一、同日组、fitBounds、空状态、地图与计数彼此不同源 |
| 筛选下提示冗余 | `.stream-sort-note`（图标 + “按重要度排序 · 点击条目飞往地点并打开详情”）在筛选下常驻一行 `10.5px`，排序信息会由真正的排序控件取代，“点击条目飞往…”是重复的 affordance 说明 | 占用固定头部高度；在窄/矮窗口雪上加霜 |

### 1.4 补充审计问题

1. **原生下拉与挤压/截断**
   `.stream-filter select` 是系统原生控件：`height:28px; padding:0 4px; font-size:10.5px`，依赖 `color-scheme:dark` 不能保证 Electron/Windows 弹出 listbox 的浅色/浅蓝选中态。三项 `.stream-filter` 为 `flex:1 1 0; min-width:0`，`清除` 按钮 `flex:none` 插在同一行，激活后真正给 select 的宽度进一步缩小；option 文本来自动态历史名（如 `大不列颠王国（GB）`、`英帝国跨大西洋（ATL）`），option 弹出层可显示全名但 **trigger 按钮**在 312/334px 宽度下被截断或只剩数毫米。标签字号 `9.5px`、控件 `10.5px`、高度 28px 也低于舒适的桌面可读/可点标准。

2. **国家筛选的历史口径**
   `<option value="UK">` 实际以当前 `currentDate` 的 `getHistoricalGroupMeta` 文案显示：1700 显示“英格兰 / 苏格兰王国”类标签，1776 显示“大不列颠王国”，晚清/现代显示“联合王国”；US 早于 1776 显示“英属北美”，BOTH 也会变。值身份 `UK/US/BOTH` 是稳定的，所以选中后跨年代**不会丢失值**，但可见文案、分组名和三组 counts 会跟着时间变，用户会误以为筛选口径被改掉或选项换了。当前根本没有 `OTHER` 选项（但 `StreamFilters` 类型允许 `OTHER`），`selectStreamEvents` 还主动排除 `OTHER`，属于“隐藏分类”。建议在方案中固定宏观分组标签，并显式提供 `OTHER`；不把“历史政体”作为筛选 facet（那需要多选+年代映射，超出本轮）。

3. **空状态与预设重复**
   - `events.length === 0`（这里的 `events` 是已排除 `OTHER` 的 `streamEvents`，并未套本地筛选）显示“此时间窗口内暂无相关历史事件”，下面固定六个年份按钮 `1600/1776/1863/1940/2001/2025`。底栏 `PRESET_YEARS`（1600/1630/1707/1776/1801/1815/1861/1865/1914/1939/1945/1963/2001/2025）已包含其中 **1600/1776/2001/2025 四个**；另两个 1863/1940 不在底栏预设里，是额外的分叉入口。因此是“部分直接重复 + 部分不同口径建议”，既占位置又让用户不确定该信哪一组。
   - `filteredEvents.length === 0` 已有“当前筛选下没有匹配事件”和 `清除筛选`，但没有“下一事件”入口；文案只写“时间窗口有 N 条但没有同时符合…”，没有显式展示总数/筛选后数量。
   - 两种 0 条语义不同：真年份无事件 vs 有事件但被筛掉。当前 `events.length` 还不是“未经筛选的全量窗口”，统一作用域后必须用 `rawWindowEvents` 判断，不能把 `OTHER` 或筛选后的空误判为“历史没有记录”。

4. **当前窗口/年份重复**
   AtlasMap 的 `.epoch-plaque` 显示 `IN THE YEAR`、年份、`monthDay`、`{windowEvents.length} 个事件标记`；Timeline 显示 `current-anchor`（随粒度的锚点年月日/年）与 `currentDate`、播放态；左侧 `.stream-window` 带边框/图标显示“当前窗口：YYYY-MM-DD 至 YYYY-MM-DD”。三处都重复年份来源。不同点是**只有左侧完整写出窗口起止范围**，而事件过滤正依赖该自然单位窗口；顶部是地图视觉年份牌，底部是操作控件。建议保留左侧但压缩成一行无边框范围文字（带 `data-testid="stream-window"` 供测试），不保留“当前窗口：”的框和图标；地图年份牌的数字事件计数与左侧徽章必须统一取自事件作用域，避免数值不一致。不要删除底栏锚点/状态，因为它是时间和播放操作的唯一主控件。

5. **图例/图层拥挤、滚动与折叠**
   当前只有事件列表滚动；Legend 在 aside 底部固定。`expanded` 默认仅由首次 `window.innerHeight >= 820` 决定（打开后不随 resize 重算，也不持久化）；展开内容包含国家图例、圆点大小、关键地点符号、底图/事件来源、三个图层按钮、seed 长免责和 `.legend-territory-empty` 状态。窗口高度小/事件多时，展开的底部占掉大量空间，列表很小；收起后只剩 “图例”一行且无收起宽度/侧栏布局状态。计划把图例/图层做成**固定底栏 + 向上展开的有界托盘**（默认收起或记住用户选择，展开不再挤列表），来源说明/免责留在托盘内，不污染列表。

6. **侧栏可收起/可调宽/持久化**
   目前 `.stream-panel` 只是固定宽度 media query，没有收起按钮、没有拖拽分隔条、没有宽度/折叠状态或 localStorage；刷新后 Legend 展开状态回到基于窗口高度的默认值。收起/调宽是评估项而非现成行为，详见 §2.4。

7. **焦点冲突**
   App 在 `window` 的 **capture** 阶段先路由：Space→播放/暂停、←/→→前后一年、Shift+←/→→上一/下一事件、/→聚焦搜索；`resolveGlobalShortcut` 只对 `isEditableTarget` 提前放行。于是：
   - 顶部搜索 `input[type=text]` 自身是隔离的；但搜索框的 `search-clear` 是 `<button>`，聚焦后按 Space 会被全局捕获成播放而非清空，方向键/WASD 也不会被控件自己拥有。
   - 左侧清除、图例折叠、图层开关、空状态按钮都是 button；原生 `<select>` 是 select（因此它自身方向/空格暂时安全），但未来自定义 combobox 的 trigger/option 通常是 div/button，若不加新的分类会被全局截走。
   - AtlasMap 的 WASD/键盘处理使用同一个 `isEditableTarget`；如果只改 App 路由而不改地图分类，焦点在新的左侧选择器上按 W 仍会移动地图。
   - v11 已明确：时间轴滑块 pointer-only，底栏按钮指针点击后 blur；不能在本次误伤这些行为。搜索文本输入继续保留原生方向/空格/WASD 输入；**需要新增的是非文本的左侧/搜索辅助控件隔离域**，不能简单把 `isEditableTarget` 扩大到所有按钮（会影响既有全局快捷键设计/测试）。

8. **标题与筛选态可读性**
   `<aside aria-label="当前国家事件流">`、`<h2>当前国家事件流</h2>` 都是静态；只筛英国后标题不变，只有右侧裸数字和三个小组计数变化；group counts 用 `getHistoricalGroupMeta` 的历史名，还会被筛选后 counts 只加和 `UK+US+BOTH`（不包含 `OTHER`）。需要：未筛选标题/态、已筛选标题/态与 `已筛选数量 / 总数` 的可访问文本明确区分；不要只靠颜色/一个小数字。

9. **其他值得在实现前记录的点**
   - `stream-footnote` 当前写“地图仅显示与当前窗口相交的事件”。作用域统一后若地图标记改为筛选后，这句话会不准确，应删除或改为“列表、地图事件标记与自动聚焦使用同一筛选”。
   - 当前 `.stream-total` 只有悬停 `title`，没有 `aria-live`/可读的完整计数标签；筛选变化时不主动播报。Markup 应提供 `aria-label`（如“当前窗口 12 条事件，筛选后 3 条”）；aria-live 要谨慎，避免播放中年份变化过度播报。
   - 排序/筛选只在 EventStream 本地：右侧详情档案关闭再开、地图点击、搜索后都不会知道筛选；这既是问题也是搜索手动旁路的边界，需在契约里写清。
   - 右侧详情的地点事件列表 `placeEventsAll/placeEventsInWindow` 是全量数据而非左侧 scope；本轮不建议暗改地点档案为筛选后（它属于手动查看的完整语境），但必须在 UI/契约标明。

---

## 二、推荐信息架构方案

### 2.1 方案对比与推荐

| | **方案 A（推荐）：工具头 + 独立事件滚动 + 底部图例托盘** | 方案 B：单列全滚动 / 低改动 |
| --- | --- | --- |
| 结构 | aside 固定头部（标题/计数/窗口/筛选/排序）；中间唯一事件滚动；底部固定 `地图图例与图层` 摘要栏，展开为有界 overlay/上拉托盘；支持收起为窄栏与拖拽/键盘调宽 | 头部压缩后固定，事件列表与图例/图层/来源全部放进同一个滚动列（图例用 accordion 展开）；不调宽、不收起（或只做简单收起） |
| 优点 | 列表空间稳定；图例/来源随时可开且不挤压列表；计数/筛选固定可见；可回收地图宽度；完整解决用户列出的信息层级问题 | 组件少、状态少、改动较小；无需 overlay focus/resize |
| 代价/风险 | 需自定义下拉、焦点隔离、持久化、resize 与 overlay 可访问性；测试面更大 | 事件多时图例/来源又回到列表底部，需要滚到底，正是当前被抱怨的体验；不能解决多宽/窄屏优化；可读性收益有限 |
| 结论 | **推荐**，按阶段交付；可先做核心，收起/调宽在同一阶段最后做并由测试守门 | 作为降级/后续可选，不作为主方案 |

### 2.2 推荐 A 的左侧分区与层级

```text
aside.left-panel（flex column；默认宽度 334px→统一 token；可由分隔条调整）
├─ header.left-panel-header（固定，不参与列表滚动）
│  ├─ 标题行：[事件流 / 筛选结果]  +  大徽章 [3 / 12 条]  +  [收起 ◧]
│  ├─ 窗口范围：一行轻量文字（如 1776 自然年 · 01-01 至 12-31），不再用带边框卡片
│  └─ 筛选与排序区：
│     ① 标题行：已筛选摘要 / 「清除全部」只在有筛选时出现（独立行，不挤压字段）
│     ② 字段网格（两列；国家占整行）：国家 / 类别 / 重要度 —— 自定义深色 SelectMenu
│     ③ 排序行：排序 [重要度优先 ▾]（自定义深色 SelectMenu，不要写死提示语）
├─ .stream-scroll（flex:1; min-height:0; overflow-y:auto；唯一事件滚动区）
│  └─ EventList / EmptyState（年份真空 或 筛选空）
├─ MapKeyDock（固定底部，不参与上方滚动）
│  ├─ 摘要栏：[▧ 地图图例与图层]   [当前图层状态小点]   [展开/收起 chevron]
│  └─ 展开时：绝对定位在摘要栏上方、宽度 100%、max-height:min(58vh, 460px)、内部滚动；
│     背景不透明/高对比；地图图例、来源、图层开关、免责说明全在此；不改变事件列表高度
└─ 收起态：仅保留 ~48px 窄竖栏（展开按钮、竖向标题/事件流、计数徽章、筛选态小点）
```

- **顶部搜索框留在 TopBar**：它是全局地点/事件寻址，不是左侧持久筛选；本轮不移动它，不把 query 纳入作用域。焦点隔离规则覆盖 TopBar 的搜索输入与清空按钮。
- **事件卡保持现有信息层次**：国旗/年代标签、重要度、英文标题、中文标题、日期/类别/地点；只改容器布局与受控 props，不改内容数据。

### 2.3 事件数量、标题与筛选态反馈（UI 规格）

- **总徽章取代细装饰数字**：标题右侧放高对比度徽章：至少 44px 宽、约 28px 高、圆角、深金底/金边、数字用较高字重/近似等宽数字。没有筛选时显示 `12 条`（或大数字 `12` + 小「条」）；有筛选时显示 **`3 / 12`**：分子是 `scopeWindow.length`，分母是 `rawWindowEvents.length`（当前窗口全部事件）。0 时仍要清楚显示 `0 / 12` 或 `0 条`，不隐藏。完整可访问文本：`aria-label="当前窗口 12 条事件，筛选后 3 条"`；不只依赖 `title`。
- **标题/状态区分**：无筛选：`时间窗事件`（或保留产品名“事件流”作 eyebrow；建议去掉 `CHRONICLE · 纪事` 的装饰行以节省头部，保留主标题即可）；有任一筛选：主标题改为 `筛选结果`，徽章 `3 / 12`，并在筛选区上方有一行可读摘要（如 `已筛选：英国及英属 · 战争`）。没有匹配时不只显示 0，还显示筛选摘要 + 数量对比。右侧计数与筛选摘要属于同一状态，不要一个用“当前国家事件流”另一个用“筛选后”。
- **三项小组计数**：取消现在标题下的小字 `UK n / US n / BOTH n`（既弱又动态历史名且与总数字重复）。如需保留分布信息，放在国家自定义下拉的每个选项中显示当前窗口下该宏观分组的数量（`全部国家 12`、`英国及英属 8`…），并在选项描述中解释其包含哪些年代名称；这样不占头部固定高度，也不会截断 trigger。若产品后续要求常驻对比，可另做折叠的“本窗口分布”行，不与总徽章竞争。

### 2.4 固定/滚动/折叠、宽度与持久化

| 区域 | 固定/滚动/折叠规则 |
| --- | --- |
| 标题、计数、窗口范围、筛选/排序 | 固定在 aside 顶部；头部整体不随列表滚动，避免滚长列表时丢失“筛选态/清除” |
| 事件列表与空状态 | 唯一 `flex:1; min-height:0; overflow-y:auto` 事件滚动区；筛选/清除/排序/窗口改变时列表 `scrollTop` 回到顶部（避免停在不存在的旧位置） |
| 地图图例、图层、来源 | 固定底栏摘要永远可见（显示当前图层概况/数量）；详细内容可展开，建议默认：窗口很矮时收起，或尊重上次用户选择；展开为有界 overlay 并自己滚动，不再压缩事件列表。Esc 只关闭托盘并还焦点；toggle 保持 `aria-expanded` |
| 整个左侧 | 支持收起为窄栏（不是隐藏到无入口）；收起时保留展开按钮、事件流竖标、计数/筛选态小点；支持调宽；地图 stage 随宽度变化重新布局 |
| 宽度 | 默认保持 334px，≤1340px 默认 312px（若用户没有保存自定义宽度）；可拖拽范围为 **300–400px**；双击手柄或 Home/End 重置/边界；右侧分隔条可 Tab 聚焦，`role="separator" aria-orientation="vertical" aria-valuemin="300" aria-valuemax="400" aria-valuenow`，←/→ 调整、Enter/双击复位。宽度变化不触发地图镜头飞行动画，不改变时间/筛选/选择 |
| 折叠/展开 | 标题行有明确图标按钮 `aria-expanded`/`aria-controls`；收起后若焦点在面板内，焦点自动到展开按钮；展开后回到收起按钮；状态不改变筛选、播放、地图镜头或事件时间；不自动暂停（仅布局） |
| 持久化 | 只持久化**布局偏好**：`localStorage["uk-us-history-atlas.left-panel.v1"] = {"collapsed":false,"width":334,"keyDockExpanded":true}`（示意；加载时校验版本/类型、限制宽度、损坏回退；localStorage try/catch 失败不阻断）。图例托盘展开状态可作为该对象字段；已有图层状态继续用原 `uk-us-history-atlas.map-layers.v1`，不迁移/不改 key。**不持久化**筛选值、排序、搜索文本、selection、时间/播放，这些刷新后回到默认（过滤 ALL、重要度优先），避免“打开软件为什么列表空了”的隐藏状态。收起/宽度/托盘跨 reload 保留 |

### 2.5 筛选与排序的布局/控件建议

- 建议使用一个共享的 **自定义深色 `SelectMenu`**（select-only combobox/listbox）替换三个原生 select，并复用于排序：
  - Trigger 是可见的按钮（`role="combobox"`、`aria-haspopup="listbox"`、`aria-expanded`、`aria-controls`），有稳定文字、右侧 SVG chevron、清晰 focus ring；菜单是深色主题 listbox（`role="listbox"`/`option`、`aria-selected`、选中高亮、hover 与 focus 一致、不用系统浅蓝/灰）。
  - Trigger 的显示文本用稳定简短宏标签；完整解释放菜单选项/描述（不把 10.5px 的超长年代名塞进窄 trigger）。菜单宽度至少与 trigger 同宽、必要时可按内容加宽但不溢出侧栏；过长选项允许合理换行/有 `title`，绝不能出现“大不列颠王”“战争”这种半截。可给菜单 placement 自动上下翻转，避免被窗口底部截断。
  - 键盘按 APG：Tab 进入 trigger；Enter/Space 打开并聚焦选中项；↑/↓/Home/End 移动；Enter/Space 选择；Esc 关闭并还焦点；Tab/外点关闭；输入字母可选做 typeahead（不是必须）。不引入焦点陷阱。
- 字段布局：**国家独占一整行**（历史名/全称最长的维度），类别与重要度并排两列（`minmax(0,1fr)`），排序独占一行的 flex 行（label + select，可把排序放右侧紧凑区域）；清除按钮移到筛选区标题行右对齐，**不再与字段争宽度**，有筛选才出现但该行固定高度，避免跳动。标签至少约 11.5–12px，控件正文 12–13px，控件高度 32–34px（不低于可点面积），不再用 `9.5px` 标签/`10.5px` 选项。宽 300px 时两列下半区仍各 ~120px；国家整行 ~260px 应足够显示稳定标签（超长仍以菜单显示完整文本，不截成半字）。
- 排序默认 **重要度优先（重要度降序）**，与当前列表默认一致；选项和精确排序规则见 §3.4。

### 2.6 删除/保留/压缩清单

| 元素 | 决定 | 说明 |
| --- | --- | --- |
| `.stream-sort-note`“按重要度排序 · 点击条目…” | **删除** | 真正排序控件替代；点击 affordance 由卡片本身/既有 hover/focus 表达。若需要帮助，放排序 trigger 的 `title/aria-description`，不常驻占行 |
| `.stream-footnote`“地图仅显示与当前窗口相交…” | **删除/改写** | 作用域统一后若仍写“仅当前窗口”会产生反例；如保留只写“列表与地图事件标记使用同一筛选”，并放低权重位置 |
| 空状态六个预设年份按钮 | **删除** | 其中 1600/1776/2001/2025 与底栏 preset 重复，1863/1940 则是不在底栏的另一套建议；两套入口并存造成口径分裂。年份真空只留说明/引导看底栏；筛选空只给清除/下一事件（§3.5） |
| 标题下三项小组计数 | **移除原位；移入国家菜单选项** | 减少小字视觉噪声；若保留需用宏观稳定标签并清楚标记“筛选后”，但不推荐放回标题下 |
| `CHRONICLE · 纪事` eyebrow | **可删/压缩** | 装饰性、无核心信息，节约头部高度；保留金色顶部线品牌即可 |
| 左侧带框 `.stream-window` | **压缩保留** | 改成标题下轻量一行范围文字；保留完整起止与 `data-testid="stream-window"`，删去重复的“当前窗口：”框/图标，因为完整窗口范围只有这里提供 |
| 地图 `.epoch-plaque` | **保留** | 地图语境/空间年份感；只把其事件计数改为作用域一致 |
| Timeline 当前锚点/播放态/预设 | **保留** | 主操作与状态反馈，不与左侧空状态抢入口；不重复造按钮 |
| 图例/来源/图层开关 | **保留但重排** | 移到固定底部 `MapKeyDock` 的有界托盘；来源/免责仅托盘打开时展示；图层状态继续持久化 |
| 搜索框在 TopBar | **保留原位** | 全局寻址，不复制到左侧；其清空按钮纳入焦点隔离 |
| 排序 `streamSort` | **新增但不持久化** | 选择在筛选/清除/换年份/收折时保留（会话内），刷新回默认 |

---

## 三、核心交互契约（待确认的“单一事实”）——重点

### 3.1 事件作用域与过滤谓词

记：

- `E` = 全部事件（当前基线 390 条，UK 163 / US 203 / BOTH 19 / OTHER 5；只读审计结果，不用作硬编码）。
- `F` = 持久筛选 `{country, category, importance}`，初值全 `ALL`。**搜索 query 不进入 F**。
- `S = {e ∈ E | matches(e,F)}` = 全局筛选作用域（跨整个 1600–2025，不依赖当前窗口）。
- `W = {e ∈ E | e intersects [windowStart, windowEnd]}` = 原始窗口全集（含 OTHER）。
- `T = W ∩ S` = 当前窗口的筛选后事件集合。
- `sortMode` ∈ `{importance-desc, date-asc, date-desc}`；`L = sort(T, sortMode)` 只用于左侧列表。

**统一作用域规则：**

| 接触面 | 使用的集合 | 契约 |
| --- | --- | --- |
| 左侧事件列表 | `L`（显示顺序） | 只渲染 `T` 中的事件；不再在组件内部二次过滤 |
| 左侧总徽章/标题/筛选摘要 | `T.length / W.length` | 总数是原始窗口全集；有筛选显示 `筛选后/总数`；无筛选显示总数。UK/US/BOTH 等分项也由同一 `T` 计算 |
| 地图事件标记、窗口事件高亮、关键地点“当前窗口有事件”态、地图年份牌事件计数 | `T` | 必须与列表同一作用域；历史疆域、普通政治/海洋/城市标签、现代边界等底图仍是独立图层，不受事件筛选影响 |
| 播放时的自动聚焦（触发检测、飞往、闪烁、自动暂停） | `S`（跨全时间轴，不只是当前窗口） | `findTriggeredEventGroup(S, …)`；只会被筛选范围内的事件暂停/聚焦/闪烁。遇到范围外日期继续播放，不暂停、不闪烁、不计入 handled |
| 上一事件 / 下一事件（按钮、Shift+←/→） | `S` 的唯一日期集合 | 只取严格早于/晚于 `currentDate` 的最近 `S` 日期；同一日期多事件是一组。没有则按钮原生 disabled，tooltip 明确“当前筛选下没有上一/下一事件” |
| 同日多事件 `fitBounds` / 单点聚焦 / 主事件 | 触发的 `S` 组内事件 | 仅对本组 `S` 成员计算 bounds/主事件；先按既有 `getPrimaryFocusEvent`（重要度）选主卡，非 scope 成员不参与 fitBounds/闪烁/计数 |
| 手动搜索到的目标 | `E`（例外，见 §3.2） | 不计入 `T`；不进入自动聚焦序列；只是当前手动选择，可临时固定展示 |
| 空状态 | 先看 `W.length`，再看 `T.length` | `W=0` 为真窗口空；`W>0 且 T=0` 才为筛选空（见 §3.5） |
| 搜索候选列表、地点档案全部/窗口 tab | `E` / 地点全部事件 | 全局寻址/手动语境，保持完整数据；显示与 persisted filters 的关系说明但不被过滤 |
| 历史政区卡片、图层开关、图例 | 不受事件筛选影响 | 疆域/标签/边界是地图图层；图例仍显示颜色与开关，不因筛英国隐藏美国颜色说明 |

**`ALL/OTHER` 的明确化（有意的小变更）**：当前 `selectStreamEvents` 对列表剔除 `OTHER`，但自动聚焦和上一/下一用全量，造成“世界背景 5 条”只在自动流程出现。本方案统一 `ALL = 四个 country code 的全部事件`，国家筛选提供 `OTHER`（如“其他（世界背景）”）。这是有意的默认数据面变化：未筛选时窗口内的 OTHER（如阿拉斯加/夏威夷/苏联事件）也会出现在列表和地图事件标记中；不再有隐形分类。若不希望在 v1 扩大列表，可退回“`OTHER` 永不进入任何左侧自动作用域”的保守变体，但必须同时从自动聚焦/导航中排除并保留搜索可达；**不推荐保留现状的割裂**。此点请确认。

`S` 不依赖 `windowStart/End` 或 `sortMode`，所以播放穿过年份边界/窗口变化不会重新定义“可触发事件集合”；`handledEventIdsRef` 仅在手动 seek、手动导航/搜索、筛选改变/清除、重新播放等现有重置点重置。筛选改变时必须清空当前自动聚焦 session/timer/pulse，旧 handled 不得让新 scope 中事件被当作已处理。

### 3.2 手动操作与自动作用域的边界

| 手动操作 | 是否可定位筛选范围外目标 | 对 F / 播放 / 列表的影响 |
| --- | --- | --- |
| 点击左侧事件卡 | 不会：卡片只来自 `T` | 既有行为：取消自动聚焦、暂停（`userPaused`）、聚焦该事件/日期并打开详情；不修改 F |
| 点击地图事件标记 | 默认不可点到范围外：地图事件标记只渲染 `T`（以及下面搜索产生的临时固定目标） | 可点目标都是范围内；保持既有手动选择/暂停/聚焦逻辑 |
| TopBar 搜索选中事件 | **可以**，全 `E` 搜索（标题、别名、主题） | 这是明确的“带我去”覆盖：取消自动聚焦、暂停并锁为 `userPaused`、跳到 `event.date_start`、选详情/聚焦/闪烁；**不自动清除或改写 F、不改排序、不把事件加入 T**。若目标不在 `T`，详情/卡片显示中性提示“不在当前筛选范围 · 手动查看”，并提供“清除筛选”链接（不强制）。地图只对该当前手动选择临时固定/显示该目标标记，直到取消选择/下一次操作；不进入自动序列 |
| 搜索选中地点 / 点击地图 key-place / 点击疆域卡 | 地点/疆域不受 F 限制，可以 | 地点档案的“全部/当前窗口”列表保持全量（不是自动播放作用域），可视为独立手动参考页；不改 F、不清筛选、不进入自动聚焦。疆域卡完全不受 F 影响。切地点继续既有暂停/定位逻辑 |
| 左侧清除筛选 / 筛选 change | — | 见 §3.5；清除后列表回到 `W`，但当前 `currentDate` 不动，不自动选任何事件 |

**原则**：自动流程（播放触发/暂停/上一/下一/空状态）严格遵守 F；**手动搜索是显式逃生门**，可以越过 F，但必须可见（范围外提示/临时固定）且不暗改状态。任何手动操作都不会依据新 scope 重新播放；后续恢复播放才按 `S` 继续扫描。

### 3.3 国家筛选口径

- 筛选身份永远是数据中的稳定宏观 `country: 'UK' | 'US' | 'BOTH' | 'OTHER'`；**不是** `historical_affiliation`/年份派生政体。跨 1700→1776→1801→1922→2025，选中 `UK` 的值始终是 `UK`，不会因 trigger 文案从“大不列颠”变“联合王国”而重置/变成别的集合。
- Trigger 与菜单使用**不随年份变**的标签（建议如下，最终文案可改但必须固定并含解释）：

  | 值 | 稳定显示名（建议） | 包含/解释 |
  | --- | --- | --- |
  | `ALL` | 全部国家 / 地区 | 四类全含（含 OTHER） |
  | `UK` | 英国及英属（按年代） | 英格兰/苏格兰时期、大不列颠王国、联合王国、英属殖民地等，按事件年代显示历史标签 |
  | `US` | 美国及英属北美（按年代） | 1776 前的英属北美/独立中合众国、之后的美国；历史标签随年代 |
  | `BOTH` | 英美共有（跨大西洋） | 跨大西洋共有/联合事件；年份变名仍归此值 |
  | `OTHER` | 其他（世界背景） | 如阿拉斯加/夏威夷/苏联等世界背景事件，不随年代变名 |
- 事件卡 `CountryChip`、右侧详情、图例可按当前事件日期显示具体历史政体名（这是内容表达，不是筛选身份）；切换年份时菜单选中态只管 macro 值，历史名自然变化并可在筛选摘要/提示里解释“当前年代显示为大不列颠王国”。不要在 option 的**标识文本**中只放会变的历史名，否则用户无法确认筛选是否保持。
- 不提供“具体历史政体多选”作为本轮默认；那需要额外的 affiliation facet、朝代/并集规则和更多测试。筛选只按宏观分组，事件卡历史标签不因此被弱化。

### 3.4 排序选项、默认与影响范围

| 选项（UI 文案建议） | 内部值 | 比较顺序 |
| --- | --- | --- |
| 重要度优先（默认） | `importance-desc` | `importance` 降序 → `date_start` 升序 → `title_en` 升序 → `id` 升序（稳定 tie-break，补当前没有的最后一级） |
| 时间升序（最早在前） | `date-asc` | `date_start` 升序 → `importance` 降序 → `title_en` 升序 → `id` 升序 |
| 时间降序（最新在前） | `date-desc` | `date_start` 降序 → `importance` 降序 → `title_en` 升序 → `id` 升序 |

- 只影响 `L = sort(T, sortMode)` 的左侧**显示顺序**。不改变自动聚焦的检测/行进方向（永远按时间向前）、上一/下一事件按日期最近的方向、`findTriggeredEventGroup` 的成员/`handled` 判定、同日主事件的重要度选择、fitBounds 成员、地图标记、搜索相关度、计数、`scope` 判断。播放中仅切换排序不暂停、不取消当前闪烁/飞行、不重选事件；列表即时重排，下一条自动触发仍是 chronological next。
- 默认保持 **重要度优先** 以兼容现有习惯；不把时间降序设为默认。排序选择在筛选、清除、时间/窗口变化、收起/展开时保留（同一会话）；刷新后回到重要度优先（不持久化）。

### 3.5 筛选、清除、排序后的行为

| 动作 | 播放/自动聚焦 | 时间/窗口/地图 | 选择与详情 | 排序/筛选状态 |
| --- | --- | --- | --- | --- |
| 改变任一筛选（含设为全部单项） | **立即暂停并归为 `userPaused`**；取消任何 flying/flashing/session/timer，清除 pulse/group highlight，重置 handled 与上次扫描日；即使此前处于 autoFocusPaused 也不能自动续播 | `currentDate/窗口/粒度/速度/eventFocusEnabled` 不变；不主动跳转/复位镜头；地图标记随 `T` 更新 | 若当前选中的事件不在新 `T`（包括原先由搜索手动定位的范围外事件），取消事件选中并关闭事件详情，避免“列表/地图当前范围看不到但详情还开”；仍属于 `T` 则保留；地点档案/疆域选择属于独立手动参考，不因筛选被强关 | 保留其余筛选/排序；不重置窗口 |
| 点击清除（单个清除按钮/清除全部） | 同筛选改变：暂停 `userPaused`、取消自动聚焦、重置 handled；不自动恢复播放 | 同筛选改变：时间/窗口/镜头不变 | 若旧选中事件清筛选后属于 T 可保留；筛选后原本已被清除的不复活；地点/疆域不强关 | 三项 F 全部 `ALL`；**保留 `sortMode`**；徽章恢复总量 |
| 改变排序 | **不暂停、不取消自动聚焦、不重置 handled/选择/播放**；播放/闪烁继续 | 不跳时间、不动镜头 | 选中项保持（同 id） | 只改 `streamSort`，F 不变 |
| 搜索/手动导航/点击卡片 | 既有：取消自动聚焦、`userPaused`（手动详情/搜索）；手动操作绕筛选规则见 §3.2 | 既有 jump/fit/flash；不改 F/窗口粒度 | 更新选择/详情；搜索范围外有提示/临时固定 | 不改 F/sort |
| 收起/调宽/展开图例 | 不影响播放/自动聚焦 | 不改时间/镜头；仅地图需要 resize | 保留选择和详情 | 不改 F/sort；只更新持久 layout |

- **从筛选空→清除→恢复** 后，如当前窗口有事件，列表出现但**不会自动选中或自动恢复播放**；用户再按 Play/Space 才从当前日期按新的 `S` 扫描。
- 实现提醒：不要只依赖 `cancelAutoFocus()` 的既有回退状态；筛选/清除处理需显式把播放锁定为 `userPaused`，防止 v11 的“autofocusCancelled 后可能恢复播放”路径误续播。排序动作不得调用 pause/cancel/reset。

### 3.6 空状态与计数（两个 0 必须分开）

| 条件 | 身份/标题 | 说明与动作 |
| --- | --- | --- |
| `W.length === 0` | **时间窗空**（与筛选无关）：“此时间窗暂无历史事件” | 说明历史记录稀疏，用下方时间轴/年份预设或继续播放探索；**不放任何重复 preset 按钮**；若 F 当前有值也不归咎筛选。可提示「下一事件」在底栏统一提供；若 `S` 后面有事件，底栏下一事件自然可用；若没有，底栏 disabled。不要出现“清除筛选就能看事件”的误导 |
| `W.length > 0 && T.length === 0` | **筛选空**：“当前筛选没有匹配事件” | 明确“此时间窗共 `W` 条；当前筛选 0 条”，展示筛选摘要。主按钮 **清除筛选**（清 F、保 sort、暂停 userPaused、不跳时间，清除后列表立即出现 W）；次按钮 **下一事件**：仅当 `S` 中存在晚于 currentDate 的 `nextScopedDate` 时可用；点击遵循筛选 `S`、取消自动聚焦、锁 userPaused、跳到该日期并按同组聚焦。若没有后续匹配事件，禁用并说明“当前筛选下之后没有事件”，仍可清除筛选 |
| `T.length > 0` | 正常 | 渲染 L；不显示空状态。筛选状态下徽章仍显示 `T/W` |

- 年份真空时不显示“当前筛选 0 条”或清除按钮作为解决方案；筛选空时不能只显示 0/不提示总数；两个状态都不再显示六个预设年份按钮。底栏 `prev/next` 的 disabled 状态和提示帮助用户理解是否还有匹配事件。

### 3.7 焦点隔离与键盘契约

**目标**：在文本输入、清空按钮、自定义下拉、清除按钮、排序、筛选/清空、图例/图层、空状态按钮、侧栏收起/展开、调宽手柄上操作时，**空格、方向键、Shift+方向键、W/A/S/D、/** 不得触发播放/暂停、前后一年、上一/下一事件、地图平移或聚焦搜索；这些按键要么属于该控件（导航/激活），要么被该控件域视为无操作而不外泄。**

- 保留 **文本输入隔离**：TopBar `input[type=text]` 的 Space/←/→/↑/↓／WASD 继续是原生输入/光标行为；`textarea`、`select`、contentEditable 等现有判定不变。
- 新增 **atlas control 隔离分类**（建议共享纯函数 `isAtlasControlTarget(target)`，例如 `target.closest('[data-atlas-keyboard-scope="control"]')`，由左侧 `<aside>`、TopBar `.search-box`（输入与清空按钮）、自定义 SelectMenu/portal 菜单标记；或等价地维护明确选择器集合）。**App 的 capture 路由与 AtlasMap 的 WASD 键盘处理都必须使用这个共享分类**；不能只在一个地方修，也不能依赖 `stopPropagation`（capture 先于组件 onKeyDown）。
  - 在控制域内：不把 Space/箭头/Shift+箭头/WASD/`/` 映射为 atlas 动作，也不 `preventDefault` 抢走原生行为；button 的 Space/Enter 正常 click；SelectMenu 自己处理 ↑/↓/Home/End/Enter/Space 选择/Esc 关闭/Tab 离开；清空、折叠、图层按钮正常 Space/Enter；无原生行为的箭头/WASD 在控制域内被吞掉（不触发全局，也不会冒泡到地图）。
  - 例子：搜索输入聚焦时打字 W/A/S/D 改文字、空格输入空格；Tab 到“清空搜索”按钮按 Space 只清空；筛选 Select trigger 按 Space/Enter 展开，↑/↓ 选选项，Esc 只关闭并还焦点；筛选清除按钮 Space 不播放；收起按钮 Space 不播放；拖宽手柄 ←/→ 只改宽度、不换年份/地图平移。
  - Esc 优先级：自定义下拉已展开 → 关下拉并还焦点，不吃掉外层详情；`MapKeyDock` 展开 → 若有焦点其中或托盘是当前层，先关托盘并还焦点；否则沿用 v11/v12 Esc（关于→选择/疆域卡等）。不要因为焦点隔离让 Esc 永久失效或穿过。
  - 时间轴控件保持 v11 行为：滑块 pointer-only/无 tabindex，底栏按钮 pointer 点击后 blur，键盘 Tab/Enter 的 focus ring 保留；本次不得改用粗暴的全局 `[data-atlas-keyboard-scope]` 把底栏按钮一并吞掉。若将新 helper 用于所有控件，需要逐一回归底栏既有 E2E。
- `SelectMenu` 无障碍/焦点：`aria-expanded`/`aria-controls`/`aria-activedescendant` 或 roving tabindex 二选一保持一致；点击外部关闭，选项选中后焦点回 trigger；菜单打开时滚动到选中项；宽度不溢出；focus-visible 轮廓对比足够。图例托盘是 `role="region"`/有标题的 disclosure，不是模态、不锁死 Tab。

---

## 四、组件拆分与状态方案

### 4.1 建议文件/组件边界（实施阶段才创建；此处只命名与职责）

| 新/改模块 | 职责 | 备注 |
| --- | --- | --- |
| `src/lib/eventScope.ts`（新纯函数） | `selectScopedEvents(events, filters)`；`getWindowUniverse(events,start,end)`；`sortStreamEvents(events, mode)`；`getScopedEventDates` / `getAdjacentScopedEventDate`；`classifyStreamEmpty(rawCount, scopedCount, hasActiveFilters)`；复用/替代 `filterStreamEvents/selectStreamEvents` 中固定的过滤 | 不依赖 React/DOM；可单测 |
| `src/lib/streamFilters.ts` 或扩展 `filtering.ts` | `StreamFilters`、`StreamSortMode`、`ALL_STREAM_FILTERS`、`DEFAULT_STREAM_SORT`、选项定义/稳定标签、`hasActiveStreamFilters`、`normalize...` | 单一选项词表；不再用历史年代名当 option identity |
| `src/lib/leftPanelPreferences.ts`（新） | `LeftPanelLayout` 类型、默认宽度/边界、`parse/load/save/normalize`（参考 `mapLayerPreferences.ts` 安全风格） | key `uk-us-history-atlas.left-panel.v1`；仅 layout；坏值回退/裁剪 |
| `src/components/left/LeftPanel.tsx`（新，可由现 EventStream 演化） | aside 组合、Collapse 按钮、可变宽度 style、`data-atlas-keyboard-scope="control"`、`useLeftPanelLayout` | App 传筛选/排序/计数等受控 props；旧 `EventStream` 可保留薄导出或删除并更新测试引用 |
| `LeftPanelHeader.tsx` | 标题/筛选态标题、徽章计数、压缩窗口行、收起按钮 | 纯展示；计数 aria-label；不读 localStorage |
| `StreamFilterBar.tsx` + `SelectMenu.tsx`（新共享） | 国家/类别/重要度/排序受控控件、自定义深色 listbox、清除按钮行 | 只处理 keydown 自己菜单，不拥有筛选真源 |
| `EventList.tsx` / `EventCard.tsx` / `StreamEmptyState.tsx` | 独立滚动事件区、卡片复用 Badges、空状态区分/按钮 | App 提供已排序列表；滚动重置由容器 effect/ref 处理 |
| `MapKeyDock.tsx`（由 Legend.tsx 重构，保留 `Legend` 导出可选） | 底部摘要栏、展开 overlay、图例/来源/免责/图层开关、无疆域快照提示 | `mapLayers` 与回调用现有 props；展开状态来自 layout hook；焦点/aria 完整 |
| `LeftPanelResizeHandle.tsx`（可内联） | 竖向分隔条 pointer drag + keyboard arrows/Home/End/双击复位 | 更新 layout width，不直接改地图相机 |
| `TopBar.tsx`/`SearchBox.tsx` | 保持搜索输入自身；清空按钮加 control scope 标记；不改 searchAtlas/跳转语义 | 搜索是全量手动寻址 |
| `App.tsx` | 拥有 `streamFilters`、`streamSort`，派生 `S/W/T/L`、筛选后的 eventDates/相邻日期/空态输入；传给 LeftPanel、AtlasMap、Timeline、DetailPanel；实现筛选/清除/排序处理与自动聚焦依赖 | 不改变 timeline/相机核心算法；调用既有 `cancelAutoFocus/resetHandledEvents` 等 |
| `AtlasMap.tsx` | `windowEvents` prop 语义改名为/改为 scoped 事件（或新增明确 `scopedEvents`）；事件标记/关键地点高亮/`epoch-plaque` 计数使用它；保留临时 pinned 搜索目标；键盘隔离 helper 使用共享分类 | 地图图层/疆域卡/相机算法不改；需新增仅针对临时 manual target 的覆盖渲染 |
| `DetailPanel.tsx` | 不改地点全量语义；事件详情可接收 `isOutsideCurrentScope` 显示中性提示/清除筛选回调 | 只加提示，不重写详情 |
| `hooks/useTimeline.ts` | 不改 | 仅 App 传给 Timeline 的 canPrev/canNext 改为 scoped 日期；需回归所有粒度/边界 |

### 4.2 状态归属

| 状态 | 归属 | 初值/生命周期 | 持久化 |
| --- | --- | --- | --- |
| `streamFilters` | **App**（提升） | ALL/ALL/ALL；会话内跨窗口/排序/收折保留；刷新回 ALL；清除只重置它 | 否 |
| `streamSort` | **App** | `importance-desc`；会话内筛选/清除/窗口/折叠都保留；刷新默认 | 否（如需“记住排序”可确认后另加，但 v1 不建议隐藏默认） |
| `scopeAll`, `scopeWindow`, `sortedScopeWindow`, `scopedEventDates`, 前一/后一 scoped 日期, `rawWindowCount` | **App 派生 useMemo** | 纯推导；不存 state；放纯函数 `eventScope.ts` 便于单测 | — |
| `selection`、`placeScope`、`eventFocusEnabled`、自动聚焦 refs/state、`focusTarget/focusPulse`、`mapLayers`、时间轴 | App（现状）；`placeScope` 可留 App 或后续移 DetailPanel，本轮不改语义 | 按现有生命周期；筛选/清除联动见 §3.5；`mapLayers` 原 key | mapLayers 已有 key；其余不新增持久化 |
| `collapsed`、`width`、`keyDockExpanded` | **LeftPanel 本地**（`useLeftPanelLayout`） | 由 `leftPanelPreferences` 加载/校正；布局变化写回；不重挂载/刷新丢 | **是**，`uk-us-history-atlas.left-panel.v1` |
| 事件列表 `scrollTop` | EventList 本地 DOM/ref | 由筛选/排序/窗口变化触顶（DOM 状态，不持久化） | 否 |
| SelectMenu `open/activeIndex` | SelectMenu 本地 | 每次打开重算选中项；关闭回焦点；不提升 App | 否 |
| 搜索 `query/open/activeIndex` | SearchBox 本地 | 现有行为保持（不纳入筛选/不持久化） | 否 |
| `selectedTerritoryId`、`territorySourceOpen` | AtlasMap 本地（现状） | 不改；左侧布局变化不影响 | 否 |
| 自动聚焦 handled/lastScanned/timers | App refs | 由既有 reset 点 + 筛选/清除新 reset 点控制；sort 不触碰 | — |

### 4.3 迁移顺序与风险控制

1. **先定义纯契约与测试夹具**：`eventScope.ts`（或先测试驱动接口）+ `streamFilters.ts` + `leftPanelPreferences.ts`，用只读现有 `data/events.json`/数据加载结果写单测（不生成数据）。先让“ALL 包含 OTHER”、稳定国家标签、三种排序、两个空态、scope dates 可独立验证。
2. **阶段 1 只拆组件/提升受控 props，不接通新作用域**：`LeftPanel` 可先只是 EventStream 的壳与子组件，`streamFilters` 提升到 App 但继续只喂给左侧列表；保持 native select、旧头部/提示、旧计数/旧空态的实际外观与行为（包括暂时仍不联动播放）。通过原测试做重构保护；不加功能。
3. **阶段 2 接通统一作用域**：一次只改一条数据流：先 `S/W/T/排序` 派生与列表计数，再自动聚焦 effect，再相邻导航/同日 focus，再地图标记/年份牌/临时 pinned 搜索；每接一条补对应回归测试。筛选/清除暂停重置必须在接入 autofocus 同一步完成，避免半联动。
4. **阶段 3 再改外观/交互壳**：自定义下拉、两行网格、计数徽章/标题态、去提示、空态新动作、底部图例托盘、收起/调宽/持久化、焦点隔离。这样阶段 2 的行为契约不会被样式/焦点变更掩盖，反之阶段 3 可用行为绿测固守。
5. **主要风险**：自动聚焦 effect/闭包使用旧 `events` 或 `handled` 未随 F 重置；只改列表导致地图/年份牌/上一/下一仍全量；排序误进自动聚焦扫描或触发取消聚焦；`cancelAutoFocus` 后自动续播回归；`OTHER` 纳入导致 baseline 计数/测试变化未更新；搜索范围外目标无临时渲染导致“跳到了却看不到标记”；自定义 listbox 被 window capture 抢键；`isEditableTarget` 扩大误伤时间轴/搜索输入；调宽后地图 canvas 不 resize/标签碰撞/疆域卡重叠；localStorage 旧/坏数据卡死布局；旧 E2E 依赖 native select 标签、固定 text 和空态预设按钮。都为可列测试项，不在本轮提前改实现。

---

## 五、分阶段实施与验收计划

### 5.1 阶段总览

| 阶段 | 范围/产出 | 明确不做 | 退出门 |
| --- | --- | --- | --- |
| **阶段 1：组件拆分，行为不变** | 新增 `LeftPanel`/Header/FilterBar/EventList/EmptyState/MapKeyDock/SelectMenu 壳；`streamFilters/streamSort` 提升 App 受控（初始值/旧行为冻结）；纯函数/偏好模块可先落地但未启用新规则；保留旧 DOM/testid 或同步测试 | 不切换自动聚焦/导航作用域；不改排序选项（仍只重要度）；不改头部视觉/自定义下拉/空态按钮；不加 OTHER 选项；不做收起/调宽 | 原全量 `npm test` 绿 + 结构/可访问性 smoke；筛选仍只影响列表（临时现状不是缺陷）；无意外 UI 像素回归 |
| **阶段 2：筛选作用域联动 + 排序 + 计数** | 启用 `eventScope.ts`；F 包含 `OTHER`/ALL 四类；App 派生并下发 `S/W/T/L`；自动聚焦/暂停/闪烁、上一/下一、同日 fitBounds、地图事件标记/年份牌、空状态判断全部接同一 scope；三种排序与默认真实控件（可先 native 样式）；总徽章 `T/W`、标题/筛选态；搜索旁路 + 临时固定目标/范围外提示；筛选/清除暂停重置；排序只显示 | 不改自定义深色下拉最终皮肤、不做折叠/调宽/持久化布局、不删旧提示/空态预设（除改为按作用域判定），不动相机/时间算法 | 新增 scope 单测/E2E 全绿 + 全量旧测试按有意语义变化更新后绿；人工核对英国筛选播放不命中美国事件、搜索旁路、清除/排序行为 |
| **阶段 3：布局、控件、空状态、滚动/折叠、焦点** | 方案 A 头部排版/徽章视觉/压缩窗口/去 eyebrow/删提示；自定义深色 SelectMenu + 两列网格 + 清除独立行；新空态文案与清除/下一动作、去预设重复；底部 MapKeyDock overlay/来源/图层/免责；侧栏收起/调宽/双击复位/键盘手柄；localStorage 布局偏好；共享焦点隔离 helper + Esc 层级；列表触顶 | 不改数据/概述/生成物；不重写时间轴/相机/自动聚焦公式；不扩大成历史政体筛选/多选 | 视觉/E2E 1180×740 与桌面、长列表、窄宽300/400、收起/刷新持久化、键盘完整；全量 `npm test`、`lint`、`build`；打包后 installed/portable 断网 smoke |

阶段结束只在必要时提交/打包；最终交付必须更新 `docs/STATUS.md`、`docs/ACCEPTANCE.md`（以及交互规范/截图），若产出 exe 则重跑 `dist:win` 和离线冒烟。当前本轮只产出本方案，不执行任何阶段。

### 5.2 阶段 1 验收细目

- 文件职责/组件拆分完成，props/回调替换后旧 `data-testid`（至少 `stream-panel`、`stream-total`、`stream-counts`、`stream-window`、`stream-filters`、三项 filter、`stream-filter-clear`、`stream-filter-empty`、`stream-item`、`legend`、`legend-toggle`、`map-layer-*`、`search-input`、`search-clear` 等）有迁移映射，不无意丢失测试钩子。
- 原全量 Playwright 41 + Vitest 141（基线；新增测试会变）全部保持；筛选仍只影响列表、排序仍固定重要度、计数仍旧格式——证明拆分不夹带行为变更。记录重构前 DOM/截图基准（可选）以核对布局。
- 新纯函数单测先行可用：过滤谓词 AND 组合、ALL 含 OTHER、三个排序稳定 tie、窗口∩筛选、scope 日期前后/无日期、空态分类、layout 解析/裁剪/坏 JSON 回退（可以先写但阶段 1 不接入产品行为也要绿）。
- 无障碍静态检查：图标按钮有名称/`aria-expanded`/focus-visible；不从视觉隐藏丢失 label。

### 5.3 阶段 2 验收细目（交互核心）

**纯函数/Vitest**

- `S` 是全局筛选、`T` 是窗口交集；各种国家/类别/重要度 AND、ALL/OTHER、空集合；`W` 不含筛选。
- 三种排序的 exact comparator/稳定 tie；排序不改变同一集合的 id membership；排序函数不 mutate 输入。
- scoped adjacent dates：早/晚/同一天多事件只算一个日期、边界1600/2025、无匹配 null。
- 自动聚焦使用的筛选集合与实际触发组：给合成事件 fixture 验证英国筛选只触发 UK/BOTH（按数据代码）；不重要度/排序变化不改变 chronological 下一组；同日组只含 scope 成员及主事件仍重要度最高。
- 筛选变化重置 handled/计时器/回退 userPaused 的状态机测试；sort 不调用这些。

**E2E（建议新增 `left-panel-scope.spec.ts` 或扩展现有 atlas；避免依赖脆弱固定年份事件，必要时沿用测试专用 IPC fixture）**

1. 1776 窗口选 UK：列表全为 UK、总徽章 `UK数 / 原始数`、三项分组只用 T；播放跨到一个明显 US-only 日期不暂停不闪烁，继续到下一个 UK 匹配事件才触发 flying/flashing/autoFocusPaused；地图事件标记/年份牌计数与列表一致。
2. 同时类别/重要度过滤使窗口空但原始非空：出现筛选空（不是年份空），摘要 `0 / W`；清除筛选保持 currentDate/窗口/粒度/速度、暂停 userPaused、副标题恢复；清除后不自动播放。按下一事件只到 S 的下一个匹配日期；无后续时 disabled/说明。
3. 真空窗口（用合成或当前无事件日期）：显示年份空且不把它归因筛选，不出现六个预设年份按钮；底栏预设仍唯一入口。
4. 上一/下一（按钮 + Shift+←/→）：跳过被筛掉日期；同一日期多事件算一组；禁用态/标题说明；手动点击后保持 userPaused。
5. 同日多事件 fitBounds/合并：过滤只保留组内一部分时 bounds/闪烁只有 scope 成员；过滤掉全部该日时自动不触发；主事件仍按重要度选，不受左侧时间排序影响。
6. 排序：选择时间升序/降序后列表 DOM 顺序改变，徽章/集合不变；播放中切换排序不暂停不取消自动聚焦；上一/下一仍 chronological；刷新后回重要度优先；筛选/清除保留排序。
7. 搜索/手动：英国筛选下搜索 US-only 事件→跳日期、暂停、打开详情、F 仍 UK（列表/徽章未变），显示范围外提示/临时地图标记；不进入后续 autofocus；搜索地点保持全量档案。清除提示/关闭后临时固定消失。地图范围外状态无异常 console。
8. 筛选时选中事件不再匹配→详情/选中关闭；清除不复活；地点/疆域选择保留；收起/展开排序等不暂停的验收（可部分到阶段3）。
9. 国家跨年：选 UK 后切 1700/1776/1801/1922/2025，trigger 稳定显示宏观标签、值/选中态仍 UK、列表仍只 UK；卡片历史标签仍随年份；原 390/UK+US+BOTH+OTHER 计数符合含 OTHER 的新契约，旧测试只做有意更新。
10. 所有既有回归：Vitest、Playwright 全量（时间粒度年/月/日、0.25/1/4×、100ms 帧上限、末端不循环；自动聚焦默认开/关、锁定暂停不恢复、手动暂停；统一相机 WASD+滚轮/按钮缩放；事件合并/闪烁；搜索；图层开关持久化；疆域卡；右详情；离线等）。

### 5.4 阶段 3 验收细目（视觉/布局/焦点）

- **视觉/布局 E2E**（建议 1180×740、1280×800、1466×? 或 1833×1129 截图多档）：标题/徽章对比高、有筛选 `筛选结果`/`T/W`；无筛选标题不同；控件标签无截断（用 `scrollWidth <= clientWidth` 或给定文本完整可见）；300/312/334/400px 宽度均无横向溢出；清除出现/消失不推移筛选字段；排序控件可用；旧提示/重复 preset 不存在；窗口压缩行仍完整起止。
- **滚动/折叠**：构造多年份/多月度长列表（天然可滚动，不新增数据）；`.stream-header` 与底部 MapKeyDock 固定，只有事件列表滚动；滚到底后头部仍在；切筛选/窗口列表回顶部。展开 MapKeyDock 是叠加托盘、有最大高度并可内部滚到来源/免责/三图层按钮，列表滚动高度不缩水/不跳；图层开关仍即时改地图与层状态并持久化原 key；Esc 只关托盘、焦点返 toggle；无疆域快照提示仍在。
- **收起/调宽/持久化**：按钮 pointer+Enter/Space 收起，窄栏显示展开按钮、计数/筛选态；展开回焦点；收起不暂停/不改变筛选/窗口/选中/地图镜头。拖拽可调 300–400，键盘 ←/→ 调宽且不触发年份步进/WASD；双击复位；刷新后 collapsed/width/keyDockExpanded 保持；坏/旧 localStorage 回退默认；筛选/排序/搜索/时间/selection 刷新回默认。调宽/收起后地图 canvas 尺寸、标签碰撞、左下视角按钮与疆域卡不重叠（布局矩形断言 + 截图）。
- **自定义下拉/焦点隔离 E2E**：逐个 focus search input、search clear、国家/类别/重要度、排序、清除 filter、collapse/expand、MapKeyDock toggle、图层开关、空状态按钮、resize handle，按 Space/←/→/Shift+arrows/W/A/S/D（搜索输入另测字符输入）断言 **anchor date、playback mode、current window、map-center/zoom 不变**、无意外的播放/年份/地图移动；控件自己的 Enter/Space/方向/Esc 正常工作；菜单 dark 样式 computed background/颜色非默认浅蓝灰（可用截图+ computed role/listbox/aria-selected）；pointer 选中、键盘选中、Esc/外点关闭还焦点、Tab 顺序合理、focus-visible。搜索输入仍正常打字/光标；v11 时间轴滑块/按钮 pointer/键盘既有 E2E 全绿。
- **最终回归/发布门**：`npm run lint`、`npm test`（预期新增 scope/left-panel 用例，全绿）、`npm run build`；人工截图与可访问性检查；若交付 exe 则 `npm run dist:win`、unpacked/installed `verify:packaged`、installed/portable **断网** smoke 覆盖核心列表/筛选/排序/自动聚焦/键盘/收起/来源抽屉/疆域卡；更新 STATUS/ACCEPTANCE/INTERACTION_SPEC 与截图；不改数据源/不重生成数据（本轮及后续界面阶段均无需 data:build，除非另行批准内容）。

### 5.5 回归点清单（贯穿三阶段，不遗漏）

| 既有能力 | 关键守门 |
| --- | --- |
| 时间轴/粒度/速度 | 年/月/日自然窗口吸附、预设保粒度、0.25/1/4×、连续位置与100ms上限、末端停止不循环、上一年/下一年、指针滑块 |
| 自动聚焦/暂停锁定 | 默认开启时事件触发 flying→flashing→autoFocusPaused；锁定暂停 Space 不续播；手动暂停/播放；关闭聚焦不触发；新筛选/清除取消并停住；排序不打断 |
| 上一/下一事件 | scoped 最近日期、同日一组、按钮 native disabled/title、Shift 快捷键、不自动播放、handled 重置但不会重触发旧组 |
| 同日多事件/合并 | fitBounds/近景规则、主事件重要度、组内全部闪烁、合并 primary marker 不重复飞、过滤组子集不扩大 bounds |
| 统一相机 | WASD 归一化/持续收敛/停止释放、W+滚轮合成、按钮/双击缩放、自动聚焦锁镜头、手动拖动取消、resize 后地图正常 |
| 搜索 | 全局全量事件/地点/别名/主题、键盘选择/清空、跳转锁 paused、范围外手动提示/临时固定不污染筛选 |
| 标签/图层/疆域卡 | 各年代标签/关键地点、图层开关与持久化、无疆域快照提示、v12 疆域卡/来源抽屉/Esc（新布局下地图宽度变化仍不遮挡） |
| 右详情/离线 | 地点全部/窗口档案不暗改过滤、事件详情外范围提示、离线资源/无 console/page error、打包 exe 双版 |

---

## 六、待你确认的决策点（确认后我再拆分组件与实现）

1. **采用方案 A**（固定头 + 独立列表滚动 + 底部图例托盘 + 可收起/可调宽）还是更轻的方案 B？
2. **统一作用域包含 OTHER**（`ALL` 四类，列表默认可能多出5条世界背景事件；自动聚焦保持全量一致）是否同意？还是保留“OTHER 不进入自动播放”的保守变体？
3. **搜索选中范围外事件**按“允许手动跳转、保持筛选不变、临时固定并在详情提示范围外”执行？地点档案是否保持全量手动参考语义？
4. **排序只影响左侧列表顺序，默认重要度优先，不持久化**；筛选/清除暂停 userPaused、保留时间窗口、清除排序以外条件不动；这些契约是否确认？
5. **布局持久化只存 collapsed/width/keyDockExpanded**（`uk-us-history-atlas.left-panel.v1`），筛选/排序/搜索不持久化；宽度范围 300–400px、默认334/≤1340px 312px——是否同意？

> 以上均为方案，不是已实现状态。等待确认后才进入阶段 1；任何阶段若需偏离这些契约（例如把搜索并入筛选、改成历史政体筛选、改变时间/自动聚焦算法）会先另行说明，不在实现中夹带。
