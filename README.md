# 英美历史地图 · AngloAmericanHistoryAtlas

一部离线运行的 Windows 桌面历史地图集：以 **1600—2025** 为时间轴，把英美历史事件放在同一张北大西洋视角的地图上。地图、史料、图标与界面资源全部来自安装包，不依赖在线瓦片、在线字体、在线 API 或 API Key；运行时无需 Node、Python 或数据库。

当前仓库 `main`：**v0.1.0 + 内容审计补强 + 数据治理/schema + 事件地点聚焦**（2026-12-27，尚未重新发布） · [v0.1.0 发布说明](docs/releases/v0.1.0.md) · [GitHub Release](https://github.com/Brichlinnn/AE_History/releases/tag/v0.1.0)

> 已发布的 v0.1.0 下载资产仍是 343 条事件的旧构建；当前 `main` 已扩充到 **390 条事件**，并加入事件流筛选、主题检索、三视角切换、数据治理 schema、事件地点聚焦（自动恢复循环、同日分组、地图接管、主标记合并与三态暂停所有权）以及 1600–2025 的 Natural Earth 50m 海岸线派生历史疆域/高对比动态标签/关键地点年代过滤/低缩放城市折叠等。加入键盘 WASD 平移地图视角（可兼容输入法/大小写、按住连续平移、自动聚焦时让权）；已升级为统一 rAF 相机控制器：WASD 平移与滚轮、缩放按钮、键盘 `+`/`-`、双击缩放共享 `targetZoom`，同一帧合并为一次 center+zoom 更新，并在自动聚焦/拖拽/失焦时只暂停或让权、不抢相机。历史地图已升级为 **134 个示意 feature（122 具体政权/属地 + 7 个按洲全陆地兜底 + 5 个英国内部 outline）**：暖色兜底填充/低对比斜线纹理/低干扰 fallback 标签 + 全球网格/关键区域逐年强制校验，修补低地、北欧、德意志、意大利、巴尔干、俄罗斯全境、北美等跨年代交接。v7 进一步把主权/属地/land fallback 标签的 `max_zoom` 提高至 **12.0**，新增至少26个内部/首都/子区域候选与运行时动态视口内部锚点，并在 zoom≥5.3 显示正式历史全名（KINGDOM OF ENGLAND / KINGDOM OF GREAT BRITAIN / UNITED KINGDOM OF GREAT BRITAIN AND IRELAND / NORTHERN IRELAND 等），城市分级让位以保证 London/Oxford/Cambridge 与国名同时可读；详见 `docs/ACCEPTANCE.md` §25。v8 将时间轴改为 UTC 锚点+自然年/自然月/单日窗口，切粒度吸附自然单位起点并保留粒度，0.25×/1×/4× 作用于当前粒度自然单位（年/秒、月/秒、日/秒）且 dt≤100ms，末端2025-12-31停止提示不循环；自动聚焦只按连续锚点依次经过事件日期；新增上一/下一事件（Shift+←/→）并保持 userPaused；事件卡片/详情/搜索/事件流计数与筛选标题采用时代口径历史标签（1630 Boston=英属北美BNA，1707前英格兰/苏格兰王国，1707大不列颠，1801联合王国，1922后爱尔兰区分）；详见 `docs/INTERACTION_SPEC.md`。v12 重做左下角历史疆域/国家详情卡片：全部134疆域新增 overview_zh 中文历史概述（35–90字/1–2句，land fallback 通用短句）、英文 polity_type 中文映射、字号提升、顶部去 SEED、主卡去技术免责；“了解更多”在卡片内展开离线来源抽屉（含示意免责/source_status/真实 source_url），Esc 分两级关抽屉/卡片，且修复 land fallback 可点击。v11 修复时间轴滑块/按钮抢焦点并调整底栏：移除底栏当前窗口胶囊（事件流标题仍显示自然窗口），上一/下一事件改为日期状态右侧横排紧凑按钮组，默认及最小窗口无重叠；滑块 pointer-only、按钮点击即 blur，全局 keydown 捕获路由只让文本输入隔离，滑块/按钮聚焦时 Space、←/→、Shift+←/→、WASD、Esc 全部正常。新增单测 `shortcutRouting`/焦点分类与2条E2E，Vitest 19/136、Playwright40/40。v10 修复北美地图的阿拉斯加/夏威夷疆域与事件：Alaska 原住民→俄属美洲→美国阿拉斯加属地/军区→阿拉斯加领地→美国阿拉斯加州（1600/1741/1867/1912/1959），Hawaii 原住民酋邦→夏威夷王国→共和国→美国夏威夷领地→美国夏威夷州（1795/1893/1898/1959）；两地在1997均与美国本土同为青绿 `#3e8184` 并显示国家名/岛点+标签；跨州原住民示意层于1847-12-31结束并降为独立底层，现代美国不再被其覆盖。新增17条事件（清理/补强唯一已有 Pearl Harbor），覆盖 Bering、Shelikhov、Cook、Kamehameha、Alaska Purchase/Sitka Transfer、Klondike、Overthrow、Annexation、Alaska Territory/Statehood、Dutch Harbor、1964 Earthquake、Pipeline、Exxon Valdez、Fairbanks、Hawaii Statehood；最终 **390事件/149地点/134疆域**，事件去重与 Alaska/Hawaii 历史口径由现有两个 validator 强制。详见 `docs/ACCEPTANCE.md` §27–§29。本地 `release/` 已重新打包（2026-12-27 15:55）并覆盖本机安装，新的 Release 尚未上传。

![默认界面：1700 年窗口、北大西洋离线地图与关键地点](docs/screenshots/01-default-1700.png)

## 交付物

| 产物 | 说明 |
| --- | --- |
| [AngloAmericanHistoryAtlas-Setup.exe](https://github.com/Brichlinnn/AE_History/releases/download/v0.1.0/AngloAmericanHistoryAtlas-Setup.exe) | NSIS 安装包（Windows x64，perMachine=false，按用户安装，不请求管理员权限） |
| [AngloAmericanHistoryAtlas-portable.exe](https://github.com/Brichlinnn/AE_History/releases/download/v0.1.0/AngloAmericanHistoryAtlas-portable.exe) | 便携版单文件 exe，双击直接运行 |

安装包与便携版由 GitHub Release 提供（当前已上传的是 343 条事件的旧 v0.1.0 构建）；最新本地构建的大小与 SHA-256 见 [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md) §26，v0.1.0 发布基线见 §2。

### 界面预览

| 1776 年窗口与事件圆点 | 事件档案与来源 |
| --- | --- |
| ![1776 年时间窗口](docs/screenshots/02-timeline-1776.png) | ![事件详情与来源区](docs/screenshots/04-event-source.png) |
| **关键地点年表（London，94 条）** | **关于与数据来源** |
| ![London 地点面板](docs/screenshots/05-place-london.png) | ![关于对话框](docs/screenshots/07-about.png) |

更多截图：[搜索下拉](docs/screenshots/06-search.png) · [1776 事件详情](docs/screenshots/03-event-detail.png) · [事件流“只看美国”筛选](docs/screenshots/09-stream-filters.png) · [数据加载失败页](docs/screenshots/08-load-failure.png)。截图由实际运行的 Electron 窗口生成（Windows，1480×940 初始尺寸，1.5× 像素密度）。

历史地图视觉验收（v3 补充，实际窗口）：[1753 跨大西洋（欧洲周边全显示）](docs/screenshots/16-history-1753-atlantic.png) · [1753 远总览](docs/screenshots/17-history-1753-wide.png) · [1845 英国视角](docs/screenshots/18-history-1845-uk.png) · [1845 zoom5.389 内部区域](docs/screenshots/19-history-1845-uk-internal.png) · [1845 London 焦点](docs/screenshots/20-history-1845-london-focus.png)。

历史地图覆盖修复（v6 补充，实际窗口）：[1848 跨大西洋：暖色全球陆地兜底+斜线纹理](docs/screenshots/21-history-1848-atlantic.png) · [1848 欧洲/英国视角：SWEDEN–NORWAY / NETHERLANDS / BELGIUM / LUXEMBOURG / GERMAN CONFEDERATION 连续覆盖](docs/screenshots/22-history-1848-europe.png)；v3 的 01/10/16–20 截图已随新版数据刷新。
历史地图高缩放标签修复（v7 补充，实际窗口）：[1630 zoom7 伦敦：KINGDOM OF ENGLAND 与伦敦/牛津/剑桥同时清晰可读](docs/screenshots/23-history-1630-london-zoom7.png) · [1630 zoom8 根特/低地：DUTCH REPUBLIC / SPANISH NETHERLANDS / KINGDOM OF FRANCE，含动态可见内部锚点](docs/screenshots/24-history-1630-lowcountries-zoom8.png)
时间轴/历史口径修复（v8 补充，实际窗口）：[1630-09-07 日粒度单日视窗：大徽章「1630年9月7日」、日/秒、上一/下一事件、Shift 快捷键；Boston is founded 显示「英属北美 BNA」；左侧计数/图例不裁切](docs/screenshots/25-timeline-1630-day-boston.png)

Alaska/Hawaii v10 截图（2026-12-27，最终390事件构建）：[1741 Russian America + Hawaii chiefdoms + early indigenous underlay](docs/screenshots/26-alaska-russian-america-1741.png) · [1867 Alaska US District + Hawaiian Kingdom + indigenous gone](docs/screenshots/27-alaska-us-district-hawaii-kingdom-1867.png) · [1997 UNITED STATES + ALASKA·UNITED STATES + HAWAII·UNITED STATES 同青绿、8岛点、无INDIGENOUS大标签](docs/screenshots/28-north-america-us-1997.png)

底栏 UI v11 截图（1776-07-04 日粒度用户暂停、无当前窗口胶囊、横排事件按钮、默认/最小窗口）：[默认窗口全图](docs/screenshots/29-timeline-v11-footer-1776-day.png) · [底栏细节](docs/screenshots/30-timeline-v11-footer-detail.png) · [最小窗口响应式](docs/screenshots/31-timeline-v11-footer-narrow.png)

疆域卡片 v12 截图（1776大不列颠王国：无SEED、1707–1800·王国、中文概述、了解更多；及离线来源抽屉）：[主卡片](docs/screenshots/32-territory-card-great-britain-1776.png) · [来源与示意说明](docs/screenshots/33-territory-card-source-drawer.png)

v12.1 chevron 修复（1700 法国）：[全图](docs/screenshots/34-territory-card-france-1700-chevron.png) · [折叠态卡片放大](docs/screenshots/35-territory-card-france-1700-chevron-detail.png) · [展开态卡片放大](docs/screenshots/36-territory-card-france-1700-chevron-open-detail.png)

左侧面板 v14 最终布局截图（方案A）：[默认布局 1776](docs/screenshots/37-left-panel-v14-default-1776.png) · [深色排序菜单](docs/screenshots/38-left-panel-v14-sort-menu.png) · [深色国家菜单](docs/screenshots/39-left-panel-v14-country-menu.png) · [底部图例托盘](docs/screenshots/41-left-panel-v14-keydock-open.png) · [收起窄栏](docs/screenshots/42-left-panel-v14-collapsed-rail.png) · [300px 最窄宽度](docs/screenshots/43-left-panel-v14-width300-menu.png) · [筛选空状态](docs/screenshots/45-left-panel-v14-filtered-empty.png)

v15 标题/摘要清理对比（1807）：[默认全图](docs/screenshots/46-left-panel-v15-1807-default.png) · [筛选全图](docs/screenshots/47-left-panel-v15-1807-filtered.png) · [默认面板](docs/screenshots/48-left-panel-v15-1807-default-detail.png) · [筛选面板](docs/screenshots/49-left-panel-v15-1807-filtered-detail.png)

v16 视觉对齐三态（1807）：[默认全图](docs/screenshots/50-left-panel-v16-1807-default.png) · [筛选全图](docs/screenshots/51-left-panel-v16-1807-filtered.png) · [收起全图](docs/screenshots/52-left-panel-v16-1807-collapsed.png) · [默认面板](docs/screenshots/53-left-panel-v16-1807-default-detail.png) · [筛选面板](docs/screenshots/54-left-panel-v16-1807-filtered-detail.png) · [收起面板](docs/screenshots/55-left-panel-v16-1807-collapsed-detail.png)

v17 紧凑图例与图层（1807）：[收起全图](docs/screenshots/56-left-panel-v17-legend-collapsed.png) · [展开全图](docs/screenshots/57-left-panel-v17-legend-expanded.png) · [收起面板](docs/screenshots/58-left-panel-v17-legend-collapsed-detail.png) · [展开面板](docs/screenshots/59-left-panel-v17-legend-expanded-detail.png)

v18 字号放大四态（1801）：[默认全图](docs/screenshots/60-left-panel-v18-default.png) · [筛选全图](docs/screenshots/61-left-panel-v18-filtered.png) · [图例展开全图](docs/screenshots/62-left-panel-v18-legend-expanded.png) · [收起全图](docs/screenshots/63-left-panel-v18-collapsed.png) · [默认面板](docs/screenshots/64-left-panel-v18-default-detail.png) · [筛选面板](docs/screenshots/65-left-panel-v18-filtered-detail.png) · [图例面板](docs/screenshots/66-left-panel-v18-legend-expanded-detail.png) · [收起面板](docs/screenshots/67-left-panel-v18-collapsed-detail.png)

v19 现代参考边界全局清晰化：[1654–1812 开关对照](docs/screenshots/68-modern-boundaries-years-1654-1812.png) · [1848–2025 开关对照](docs/screenshots/69-modern-boundaries-years-1848-2025.png) · [1776 多区域开关对照](docs/screenshots/70-modern-boundaries-regions-1776.png) · [图例展开+开启全图](docs/screenshots/71-modern-boundaries-legend-on.png) · [图例放大](docs/screenshots/72-modern-boundaries-legend-on-detail.png)

v20 全局搜索并入日期跳转：[1776 年日期建议](docs/screenshots/73-search-date-suggestion-1776.png) · [日粒度建议放大](docs/screenshots/74-search-date-suggestion-day-detail.png) · [1776-07-04 跳转成功](docs/screenshots/75-search-date-jump-day.png) · [1776-07 跳转保留英国筛选/空态](docs/screenshots/76-search-date-jump-month-filtered.png) · [文本搜索兼容](docs/screenshots/77-search-date-text-search.png)

v21 状态提示收口到“关于与来源”：[干净顶栏/全图](docs/screenshots/78-topbar-clean.png) · [关于与来源顶部](docs/screenshots/79-about-sources-top.png) · [数据状态与免责声明](docs/screenshots/80-about-sources-data-ai.png) · [AI 声明与日志](docs/screenshots/81-about-sources-log.png) · [小窗滚动不溢出](docs/screenshots/82-about-sources-small-window.png)



历史地图视觉验收（v2，实际窗口）：[1756 欧洲居中（15 个目标标签）](docs/screenshots/13-history-1756-europe.png) · [1654 跨大西洋](docs/screenshots/11-history-1654-atlantic.png) · [1654 英国放大](docs/screenshots/12-history-1654-uk.png) · [1776](docs/screenshots/14-history-1776.png) · [1861](docs/screenshots/15-history-1861.png) · [1700 默认](docs/screenshots/10-history-1700-refined.png)。

## 快速使用

1. 双击安装包，按向导安装到当前用户目录（无需管理员权限）；或直接双击便携版。
2. 启动后默认停在 **1700 年**的锚点 `1700-01-01`，窗口为自然年 **1700-01-01 至 1700-12-31**。按空格或左下角播放键开始连续流动，再按空格冻结锚点和窗口。默认开启“事件地点聚焦”：自动播放命中历史事件时暂停、移近并闪烁两下，短暂停留后自动恢复并继续到下一组；可在底部「聚焦 开/关」关闭。
3. 在顶部搜索地点或事件标题，点击左侧当前国家事件流、地图上的事件圆点或金色关键地点标记，查看右侧档案。
4. 底部的 14 个预设年份（含 1630）一键跳到该年 1 月 1 日并保持当前粒度；拖动时间轴按当前粒度吸附到自然单位起点（日粒度可看任意一天）。

### 运行数据位置

- 用户数据：`%APPDATA%\AngloAmericanHistoryAtlas`
- 主日志：`%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log`（超过 5 MB 自动轮转至 `main.log.1`）
- 安装目录与卸载：由 NSIS 按用户管理；卸载不删除 `%APPDATA%` 下的用户数据/日志（`deleteAppDataOnUninstall: false`）。
- 单实例：重复启动会退出第二个进程并聚焦已有窗口。

> **数据状态提示**：当前 `main` 全部 390 条事件均为 `seed` 状态，界面角落始终显示「含演示数据，来源待核」。引用前请按详情页的 Wikipedia 条目链接自行核对，详见 [`docs/DATA_PROVENANCE.md`](docs/DATA_PROVENANCE.md)。

## 功能

- **离线地图**：MapLibre GL JS 4.7.1 渲染内置 Natural Earth **1:50m** 国家/海岸线 GeoJSON（242 要素）；深海军蓝海洋（`#091826`）与暖石板色陆地底（`#2b3837`）形成清楚陆海层次，历史政权半透明色系叠在暖色陆地之上。不再对 USA/GBR 做现代高亮；现代国界改为可选极淡细点线（默认关闭，线透明度 0.055）。支持平移、缩放、重置视图及**英国 / 美国 / 跨大西洋**三种视角切换；无远程瓦片/样式/字体/雪碧图。
- **时间轴自然单位**：范围严格 1600-01-01 至 2025-12-31。锚点 `currentDate` 使用 UTC 纯日期算术，窗口始终是包含锚点的自然单位：年 `YYYY-01-01..YYYY-12-31`（闰年 366 天）、月真实日历月（28/29/30/31 天）、日单日。大徽章按粒度显示 `1630` / `1630年3月` / `1630年3月15日`；v11 删除底栏冗余「当前窗口」胶囊，自然窗口起止由左侧事件流标题（`stream-window`）与年份/粒度状态表达；状态文案为 `年粒度 · 自然年视窗` / `月粒度 · 自然月视窗` / `日粒度 · 单日视窗`。切到年吸附到当前年 01-01，切到月吸附到当月 01，切到日保留当前日。14 个预设（1600、**1630**、1707、1776、1801、1815、1861、1865、1914、1939、1945、1963、2001、2025）总是落到当年 01-01 并保持当前粒度。滑块 v11 为**仅鼠标/指针点击与拖动**（`tabIndex=-1`、阻止默认聚焦、Pointer Capture、结束即 blur、无选中描边/焦点框/原生方向键步进），按当前粒度吸附自然单位起点；全局快捷键改为捕获阶段统一路由，焦点在滑块或时间轴按钮时 `←/→` 仍前后一年、`Shift+←/→` 上下事件、Space 播放/暂停、WASD 平移仍生效，只有文本输入/textarea/select/contentEditable 隔离。到 2025-12-31 自动停止并显示「已到 2025-12-31 · 时间轴结束（不循环）」，再按播放也不会回到 1600。详见 `docs/INTERACTION_SPEC.md`。
- **播放速度按粒度**：0.25× / 1× / 4× 作用于当前粒度自然单位：年粒度 `年/秒`（1×=1自然年/秒、0.25×约3个月/秒、4×=4年/秒），月粒度 `月/秒`（1×=1自然月/秒），日粒度 `日/秒`（1×=1日/秒、0.25×=4秒/日、4×=4日/秒）。rAF+deltaTime 连续推进且单帧上限100ms；暂停/后台/blur 不累积跳变。窗口只含当前自然单位且不会因播放帧更新而滑动，只有锚点跨自然边界才换窗口。自动聚焦仍只按**连续锚点依次经过事件日期**触发（不会因为自然年窗口列出全年事件就一次全部触发）；相机飞行/闪烁/dwell 仍只随速度倍率缩放、clamp 不变，与粒度单位解耦。
- **暂停冻结与窗口过滤**：当前窗口始终显示为「当前窗口：YYYY-MM-DD 至 YYYY-MM-DD」自然单位；暂停/后台/blur 后锚点与窗口不推进（rAF 单帧 deltaTime 上限 100ms）；地图、左侧事件流和地点“当前窗口”视图都只使用与当前窗口相交的事件（`date_start..date_end` 含首尾）。
- **事件自动聚焦循环（`聚焦` 开关，默认开启）**：自动播放推进到下一条未处理事件的 `date_start` 时，时间轴暂停该日并打开当日重要度最高的事件档案；完成飞行 → 两次闪烁 → 停留后自动恢复播放，继续到下一组。1× 为 **1000 ms 飞行 + 350 ms × 2 闪烁 + 600 ms 停留 = 2300 ms**；每段随倍速缩放并 clamp：0.25× 为 1500/350/800（合计 3000 ms），4× 为 250/120/200（合计 690 ms）。同一自然日的事件按整组保留：闪烁作用于每条事件归属的地图主标记（关键地点事件只有关键地点主标记，非 key 事件为其独立/聚合事件标记），主档案只按重要度选一条。**单事件**用城市级 flyTo（zoom 7）；**同日多城市**用 fitBounds（padding 100 px、maxZoom 8.5、最小跨度 0.08°）纳入全部坐标，坐标相同/极近（<0.03°）时回退为城市级 flyTo（zoom 8），跨大西洋宽范围组使用固定的大西洋总览 fitBounds。
- **聚焦期间的相机接管**：仅在自动聚焦的飞行与闪烁阶段禁用地图拖拽/滚轮/双击/触摸缩放等交互并清除拖拽惯性，地图缩放与视角按钮同时变灰；进入停留阶段立即恢复，提前取消或关闭开关也立即释放并中止当前镜头动画。手动点击事件、关键地点、搜索跳转不启用这层独占锁，保持原有交互。时间轴显式区分三态：**播放中 / 事件聚焦暂停中 · 即将继续 / 已手动暂停 · 当前事件锁定**。在 playing 按空格/暂停键直接进入 userPaused 并冻结窗口；在 autoFocusPaused 按空格/暂停键是“锁定暂停”——取消自动恢复与剩余强调、保持当前时间/事件/视角、不跳下一事件；只有 userPaused 下再按空格/点击播放才恢复，并从下一个未处理事件继续（当前事件组触发时已写入 `handledEventIds`，不会重复）。暂停按钮在 autoFocusPaused 显示 Pause 图标与“锁定暂停”文案，只有 userPaused 显示 Play 图标；状态文案、空格提示与 About 快捷键说明均按三态更新，userPaused 显示“再按空格 / 播放继续”。关闭开关时 playing 保持播放、autoFocusPaused 取消计划并保持暂停，之后手动播放不再自动聚焦。`lastFocusedEventId` 为该组主事件；手动拖动/预设/箭头步进/搜索跳转以及到终点后重新播放会开始新的去重周期。开关为会话级。
- **地图主标记合并与定位**：事件优先按 `place_id` 归属关键地点；不在关键地点但距关键地点 **≤15 km**（可配置）的事件也吸附到关键地点并按其坐标渲染。关键地点事件不再额外画独立事件点，而由常驻关键地点主标记的 `is-selected` 高亮、圆点/标签脉冲和右上角事件数角标表示。非关键地点事件保留独立事件点（单个 marker offset 为 0，位于真实经纬度）；同一非关键 place 同一自然日的多条事件合成一个带角标的聚合主标记，点击打开该地点事件列表。所有事件/关键地点 marker 都通过 `maplibregl.Marker.setLngLat` 投影；坐标非法时事件回退 place 坐标，仍非法则跳过并记 warning。脉冲动画只作用于子元素（`.event-marker-pulse` 或 `.key-place-dot/.key-place-label`），不在 MapLibre Marker 根节点上写 `transform`，因此 flyTo/fitBounds/切换事件时不会漂移到左上角。合并只影响地图层：左侧事件流、筛选、搜索、详情和既有地点面板仍按每条事件/原 place_id 工作。
- **上一事件 / 下一事件**：v11 把「上一事件」「下一事件」从竖排改为日期/播放状态右侧的**横向紧凑按钮组**（高度30px、与速度/粒度分段按钮一致，保留 hover/active/disabled），底部无当前窗口胶囊；指针点击时间轴按钮后主动 blur、无长期焦点环。按钮与 `Shift+←` / `Shift+→`（不与 ←/→ 前后一年、WASD、Space、Esc、/ 或输入控件冲突）。相对锚点找严格更早/更晚的最近事件日期，跳到该日期后窗口自动对齐当前粒度的自然单位，复用同日事件组的 flyTo/fitBounds/同时闪烁逻辑，保持 `userPaused` 不自动播放；无上一/下一项时按钮禁用并提示，文本输入/下拉/可编辑区聚焦时不触发；焦点在时间轴滑块/按钮时全局快捷键照常生效，详见 `docs/INTERACTION_SPEC.md` §8。\n- **历史口径标签**：事件卡片、详情、地点事件列表、搜索、事件流图例/计数/筛选标题按事件日期与地点显示时代口径，而非一律“英国/美国”。1776-07-04 前北美为「英属北美 BNA」（如1630 Boston is founded），1783 后为美国；1707 前不列颠按地点分英格兰王国/苏格兰王国，1707–1800 大不列颠王国，1801 起联合王国；1922-12-06 后爱尔兰地点区分自由邦/爱尔兰/北爱尔兰（Belfast/Derry 1972/1998 为北爱尔兰（联合王国））。内部 UK/US/BOTH/OTHER 分组与着色保留，但用户可见标签不再在1630宣称“美国 US”。\n- **事件圆点与事件流**：非关键地点的独立事件圆点按国别着色（UK 珊瑚红、US 青绿、英美共有金色、其他灰色），大小按重要度 1–5 变化；左侧按重要度降序列出当前窗口的 UK/US/BOTH 事件，并可按**国家、类别、重要度**组合筛选（筛选只作用于事件流，不改地图或地点面板）；点击条目地图平滑移动到地点并打开详情。
- **关键地点（按年代生效、低缩放折叠）**：数据仍内置 16 个关键地点（任务要求的 12 个，加 Oxford、Cambridge、Jamestown、Gettysburg），**每个至少 5 条事件**。`places.json` 可选 `founded_year` / `active_from` / `active_to` / `historical_names`：1654 只显示已建立的 London、Edinburgh、Manchester、Liverpool、Bristol、Oxford、Cambridge、Boston、New York（历史显示名“新阿姆斯特丹”）、Jamestown，未来城市不渲染。跨大西洋低缩放只保留各年代优先级城市（1654/1700 为 London、Edinburgh、Boston、New York、Jamestown；有当前窗口事件、被选中或放大到 4.5 级后，其余已成立城市恢复）；普通城市是 7px 深色小圆，优先级 9px，窗口有事件时 11px 暖金高亮并显示紧凑红色数字徽章。`New York` 的历史名由合并后的关键地点标签显示，不再另画重复的 `NEW AMSTERDAM` DOM pill。搜索/地点面板/事件流/详情仍全量 16 个关键地点/390 事件，15km 吸附和单一主 marker 不变。
- **精致化历史疆域（Natural Earth 50m 派生）**：`territories.geojson` 为 **134 个示意 feature / 25,100,099 字节（约 23.94 MiB）/ 296,400 顶点**，1600–2025 逐年有快照（122 个具体政权/属地（含阿拉斯加/夏威夷各5阶段）+ 7 个 `layer_role:"land"` 按洲分组的全球陆地兜底 + 5 个 `layer_role:"internal"` 英国内部区域 outline/label）；全球陆地兜底以暖灰褐填充、低对比斜线纹理和低干扰 fallback 标签接住未逐一建模区域，`countries-fill`/land fallback 共用 NE50m 海岸线，任何年份不露海洋色；低地/北欧/德意志/意大利/波兰-波罗的海/俄罗斯/巴尔干/北美等按年交棒（详见 DATA_GUIDE §14–§15）。沿海岸线采用真实 Natural Earth **1:50m** 国家/美国州界/加拿大省界多边形做 union/clip/dissolve，不再手写十几顶点凸包。英格兰/苏格兰/爱尔兰由真实 GBR/IRL 轮廓裁出（1654 为英格兰联邦/苏格兰/爱尔兰分离示意，1660 王政复辟）；美国 1776/1783/1803/1819/1848、Union/Confederacy 按真实州界组合；New France、British Colonies、New Netherland、New Spain、British India 等由真实国家/州省轮廓合并；大不列颠、法国、西班牙、葡萄牙、荷兰共和国、瑞典、丹麦-挪威、普鲁士/德意志诸阶段、波兰-立陶宛、哈布斯堡、俄罗斯诸阶段、奥斯曼等均为真实 1:50m 海岸线。全部 `source_status:"seed"`，Wikipedia 只是线索、不是精确边界；但几何已不是粗糙拼块。政权配色：英国陶土红、法国靛蓝、西班牙赭金、哈布斯堡琥珀、普鲁士钢灰蓝、荷兰暖沙橙、波兰-立陶宛玫瑰紫、瑞典钢青、丹麦-挪威冰蓝灰、奥斯曼青绿、早期殖民地/原住民低饱和土色/灰绿；填充 0.20–0.27，原住民重叠示意仅 0.03。历史边界是细实线（约 0.5–1.4px 随 zoom，无满屏虚线），同一时期主要政权间无意的大面积重叠为 0（重叠检查阈值 0.03 平方度；原住民低透明示意除外）。现代参考默认关闭且仅极淡点线；三个图层开关（历史疆域/周边标注/现代参考边界）仍持久化。点击多边形显示名称、起止年、`示意 / source_status=seed / 非精确边界` 与来源提示。
- **清晰动态标注（缩放不丢国名）**：中英文政权标签为暖象牙/浅金高对比字色 + 深色 2px 级描边/光晕，海洋为淡蓝灰斜体，早期聚落为深色半透明药丸。跨大西洋低缩放使用紧凑字号并允许长名称折行；每国已增至 **至少 26 个预先计算的内部候选锚点**（普通国家约 26–33、平均 30；美国州级合并阶段因城市/子区域锚点较多可达 45–74；包含主多边形内部质心、33×33 全域分散最远点采样与真实首都/聚落/子区域锚点），运行时还可在当前视口内动态寻找可见陆地内部锚点（**viewport-visible interior anchor**，优先粗 9×7 再细 17×11 屏幕网格），解决深放大到局部/沿海时预置质心全部在视口外的问题。所有锚点必须经真实多边形 point-in-polygon 校验（不得落海/边界外/洞内），只避让硬 dot/主城市/事件 marker/UI/已接受标签且要求完整在视口内。政权标签 `max_zoom` 由 5.0 **提高到 12.0**（城市级仍以低干扰水印式存在）；内部区域标签仍为 5.05–10.5。
  - **多边形与国名在高缩放持续存在**：`selectActiveTerritories` 只按年份过滤；`territories-fill/outline` 对 1600–2025 每个年份的所有 active 主权 full render。`HOME_BOUNDS` 扩为 `[-123,24]→[28,61]`（默认 center -47.50,45.43 / zoom 2.292），1753 默认跨大西洋即看到 FRANCE、SPAIN、PORTUGAL、DUTCH REPUBLIC、SWEDEN、DENMARK–NORWAY、PRUSSIA、HABSBURG MONARCHY、OTTOMAN EMPIRE、POLAND–LITHUANIA、GREAT BRITAIN、IRELAND 等主要标签与全部 19 个主权填充；1654 默认跨大西洋快照包含欧洲主要政权及 NEW FRANCE、NEW NETHERLAND、BRITISH COLONIES、NEW SPAIN、SPANISH FLORIDA、INDIGENOUS PEOPLES、OCEANS、PLYMOUTH、DUBLIN（New York 关键地点标签“新阿姆斯特丹”），无现代 UNITED KINGDOM/UNITED STATES/CANADA 等。高缩放仍保留当前政权，且从 zoom≥5.3 起显示更正式的历史全名：1630 英格兰 `KINGDOM OF ENGLAND/英格兰王国`、苏格兰 `KINGDOM OF SCOTLAND/苏格兰王国`、法国 `KINGDOM OF FRANCE/法兰西王国`、荷兰共和国/西属尼德兰；1707 起 `KINGDOM OF GREAT BRITAIN/大不列颠王国`、1801 起 `UNITED KINGDOM OF GREAT BRITAIN AND IRELAND/大不列颠及爱尔兰联合王国`、1922 起 `UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND/大不列颠及北爱尔兰联合王国`；低/中缩放仍用短名以保持总览清晰。zoom<5 时政权名优先，普通/优先级城市药丸只在不冲突时保留；zoom≥5 时 London、Oxford、Cambridge、Edinburgh 及当前事件/选中的主城市标签成为硬避让对象，city-level 其余次要城市标签遇冲突可让位（不删除 DOM/仍可点击/悬停聚焦仍显示），确保 London/Oxford/Cambridge 与国名同时可读且重叠0；候选标签一律 `text-allow-overlap=false` 等价的自有矩形碰撞调度，主权按重要性排序，城市最后放置。
  - **高 zoom 内部层级**：v7 起主权/属地/land fallback 标签为 `min_zoom:1.2 / max_zoom:12.0`（不再放大即消失；≥5.3切换正式历史全名，动态视口内部锚点）；5 个 `layer_role:"internal"` 英国内部标签为 `5.05–10.5`，`fill_opacity:0`、独立细实线内边界层。1845 UK view (zoom4.389) 显示全名前的 UNITED KINGDOM 与全部主权填充；zoom5.389 起可同时看到 `UNITED KINGDOM OF GREAT BRITAIN AND IRELAND` 与 ENGLAND/SCOTLAND/WALES/IRELAND（1922+ NORTHERN IRELAND）和城市标签且重叠0；1654 的 `england-commonwealth` 等历史名称仍正常。城市优先级与正式全名详见上文 v7 动态标注说明。
  - **不再有顶部空快照浮层**：删除 `territory-empty-notice` 的绝对定位黑框；正常数据 1600–2025 连续覆盖。仅空 territories 夹具时在左栏图例底部显示低干扰 `territory-empty-note`（“当前年份暂无历史疆域快照；底图仍显示陆地与可选现代参考边界。”），不遮挡地图。**1756 欧洲居中视图**（UK view 后缩小并拖动）仍可见全部 15 个目标标签；1654 UK view 10、1756 UK view 10、1845 UK view 9、1845 zoom5.389 6、zoom7 1，均 overlaps=0。
- **搜索**：事件结果副标题同样使用时代口径历史标签（如 Boston is founded → 英属北美 / British North America）；按地点中英文名/别名、事件中英文标题搜索，另支持“光荣革命 / 工业革命 / 美国内战 / 二战 / 民权运动 / 冷战 / 反恐”等通称别名定位具体事件；结果分组、键盘 ↑/↓/Enter 导航、无结果提示；事件结果会跳转并暂停到事件日期。
- **右侧详情面板**：中英文标题、日期与持续天数、地点与坐标、类别、重要度、中文摘要、来源条目、状态标签（演示数据 / 已核验）、外部来源链接（经白名单与系统浏览器打开）。
- **空状态/异常保护**：事件流空状态及建议年份；数据加载失败页与重试；地图渲染错误覆盖层与重试；React ErrorBoundary；全局错误/未处理 Promise 拒绝写日志；`render-process-gone` 崩溃提示并可重启。
- **其他**：图例（左栏底部，可折叠）、关于与数据来源对话框（统计、快捷键、离线说明、用户数据/日志路径、第三方许可指引，以及时间轴之外的《大宪章》背景阅读链接）、全局错误日志与滚动轮转。

### 键盘快捷键

| 按键 | 作用 |
| --- | --- |
| `Space` | 播放 / 暂停（搜索框或“关于”对话框打开时不抢占输入） |
| `←` / `→` | 向前 / 向后一年并暂停（地图画布已禁用 MapLibre 自带方向键平移） |
| `W` `A` `S` `D` | 平移地图视角：北 / 西 / 南 / 东（`event.code`，约 600 屏幕 px/s；按住连续平滑移动、松开即停，斜向归一化；与滚轮/缩放按钮/`+`/`-`共享同一 rAF 相机循环，同帧合并为一次 center+zoom 更新，可同时平移缩放；输入框/筛选下拉/contentEditable、About 打开或自动聚焦飞行/闪烁锁定时不生效并清空按键；blur/隐藏/卸载自动释放） |
| `+` / `-` | 放大地图 / 缩小地图（与缩放按钮、滚轮、双击共用平滑 targetZoom 和阻尼缩放；输入框、自动聚焦锁定期间忽略） |
| `Esc` | 关闭右侧面板；若“关于”对话框打开则先关闭对话框 |
| `/` | 聚焦顶部搜索框 |
| `↑` `↓` `Enter` | 在搜索结果中选择并打开 |

## 内置数据

| 项目 | 数值 |
| --- | ---: |
| 事件 | 390 |
| 纯英国事件 | 162 |
| 纯美国事件 | 191 |
| 英美共有事件 | 19 |
| 其他事件（OTHER） | 1 |
| 地点 | 149 |
| 关键地点 | 16（每个 ≥5 条事件） |
| 类别 | 10（全部有事件） |
| 有日期的起始范围 | 1600-12-31 至 2025-11-04 |
| `seed` / `verified` | 390 / 0 |
| Natural Earth 1:50m 要素 | 242（3,083,490 字节） |
| 历史疆域示意要素 | 134（25,100,099 字节，296,400 顶点；122 个具体政权/属地 + 7 个全球陆地兜底 + 5 个内部区域 outline/label） |

五个数据文件由主进程按白名单读取，渲染进程只能通过 `window.historyAtlas.readData(fileName)` 访问：

- `data/events.json`：事件数组，必填基础字段（`id`、`place_id`、`lat`、`lon`、`country`、`title_zh`、`title_en`、`summary_zh`、`category`、`importance`、`source_url`、`source_title`、`source_status`、`date_start`、`date_end`）之外，新增**可选、向后兼容**的治理字段：`date_precision`、`subcategory`、`context_zh`、`significance_zh`、`key_people[]`、`tags[]`、`related_event_ids[]`、`source_publisher`、`verified_at`。当前 390 条全部生成默认值：`date_precision` 387条为`day`、3条年度事件为`year`；`source_publisher:"Wikipedia"`、`verified_at:null`、`historical_affiliation` 对18条Alaska/Hawaii事件显式给出、其余为`null`，其余叙事/分类字段为 `null` 或空数组，待人工编辑；旧格式缺失这些字段仍可加载。
- `data/places.json`、`data/key_places.json`：地名录与关键地点列表（`active_from` / `active_to` 当前均为 `null`）。
- `data/countries.geojson`：Natural Earth v5.1.2 **1:50m** 国家边界（Public Domain，242 要素，3,083,490 字节，SHA-256 `3e458fc0…fdeb`）；作为暖色陆地底图/海岸线，并供可选现代点线参考层使用。
- `data/territories.geojson`：134 个由 1:50m 海岸线/真实州省边界派生的历史疆域示意（25,100,099 字节；全部 `source_status:"seed"`），其中 122 个具体政权/属地（含 Alaska/Hawaii 各5阶段）、7 个 `layer_role:"land"` 按洲分组的全陆地兜底、5 个 `layer_role:"internal"` 英国内部细边界/标签层；字段与生成流程见 [data/README](data/README.md) 和 [DATA_GUIDE §12–§15](docs/DATA_GUIDE.md)。启动时读入一次，时间轴/缩放仅按年份过滤已解析的 main feature ids（永不由 zoom 删除多边形），不重新解析 GeoJSON；标签碰撞也用预计算锚点，不请求在线字体/glyph。

数据生成、核验与局限见 [`docs/DATA_PROVENANCE.md`](docs/DATA_PROVENANCE.md) 与 [`data/README.md`](data/README.md)。

## 安全与离线设计

- `BrowserWindow`：`contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`、`webSecurity: true`、`webviewTag: false`，打包版禁用 DevTools。
- preload 只暴露冻结的 `historyAtlas` 对象（`readData`、`log`、`openExternal`、`getAppInfo`、`restartApp`），不暴露 `ipcRenderer` 或 Node 原语。
- 生产 CSP：`default-src 'self'`、`script-src 'self'`、`connect-src 'self' data: blob:` 等，无远程脚本/样式/字体源。
- 主进程 `session.webRequest.onBeforeRequest` 拦截运行时 http/https/ws/wss 请求并记录 `[network-guard]` 日志；权限请求全部拒绝。
- `will-navigate` 阻止外部导航，`setWindowOpenHandler` 一律拒绝，`will-attach-webview` 阻止 webview；外部来源链接只能打开白名单域名的 http(s) 地址。
- 单实例锁在解析用户数据目录之后获取，隔离测试 profile 不会互相抢占锁；生产默认 profile 固定为 `%APPDATA%\AngloAmericanHistoryAtlas`。

## 项目结构

```text
electron/              Electron 主进程、preload、日志、数据白名单、外链白名单
src/                   React + TypeScript 渲染进程（components / hooks / lib / types）
data/                  随包分发的离线数据（Natural Earth 边界、事件、地点）
scripts/               数据源与生成/校验脚本、开发启动脚本
tests/unit/            Vitest 单元测试（时间、过滤、数据、日志、安全、ErrorBoundary）
tests/e2e/             Playwright + Electron 端到端测试
docs/                  状态、验收、数据来源、截图
build/                 应用图标（Pillow 原创绘制）
release/               最终 Windows 产物（由 npm run dist:win 生成）
```

## 开发与验证

要求：**Node.js 20 LTS** 与 npm（提交 `package-lock.json`）。本仓库在 Node `v20.20.2` / npm `10.8.2` 上验收。

```powershell
npm ci
npm run lint
npm test          # Vitest 单元测试 → 重新 build → Playwright Electron 端到端测试
npm run build
npm run dist:win  # 产出 release/AngloAmericanHistoryAtlas-Setup.exe 与 -portable.exe
npm run verify:packaged  # 用 Playwright 对 release/win-unpacked 内打包后的应用做冒烟校验
```

其他脚本：

- `npm run dev`：启动 Vite 开发服务器并运行 Electron（自定义 CSP 仅在开发命令中允许本地 5173 端口）。
- `npm run data:build` / `npm run verify:data`：从种子源重建数据 / 校验结构、数量与来源底线。
- `node tooling/validate-data.mjs`（或 `npm run verify:data:governance`）：本地数据治理校验（必填字段、可选字段类型、坐标/日期范围与精度、重复 id、source_url 格式、来源状态/verified_at 一致性、关键地点覆盖）；离线运行，不验证远端页面是否能打开。
- `npm run typecheck`：渲染进程与主进程 TypeScript 严格类型检查。

> 受网络限制时，可在运行 npm/构建前设置 `ELECTRON_MIRROR` 与 `ELECTRON_BUILDER_BINARIES_MIRROR` 指向可用的 Electron / electron-builder 二进制镜像。`electron-builder` 的 `winCodeSign`、`nsis` 与 `nsis-resources` 只是构建工具，不随应用运行。

### 测试概览

- **Vitest（23 文件 / 156 用例）**：自然年/月/日窗口、粒度吸附、预设保持粒度、UTC、连续播放速度0.25/1/4×、100ms帧上限与末端不循环、历史口径映射、时间窗口与日期边界、事件相交/排序/地点过滤、事件流三维筛选、中英文/别名/去重音搜索与主题别名、390 条数据底线与缺陷检测、快捷键捕获路由/焦点分类、疆域概述/类型中文映射、preload 数据加载器、主进程数据白名单/外链白名单/日志轮转、React ErrorBoundary 恢复页、事件聚焦的飞行/闪烁/停留/自动恢复 schedule、倍速 clamp、自然日分组、handledEventIds 去重循环、fitBounds 跨度/maxZoom、同坐标 flyTo 回退与大西洋总览、标记层坐标校验/回退/跳过、15km 关键地点吸附、主标记合并与同日同城聚合、播放三态（playing/autoFocusPaused/userPaused）转移、autoFocusStart/Resume 守门、锁定→手动恢复 handled 去重、历史疆域按年份过滤（**zoom 永不删除多边形**；1600–2025 连续、1845 active 与内部 UK 区域）、标签时代名称映射、标签 zoom 密度窗口（**主权/属地/land fallback 1.2–12.0** / 内部5.05–10.5）、高缩放仍返回政权标签与正式历史名、候选≥24含首都/聚落锚点、founded_year 关键地点年代过滤、历史名称回退、图层偏好持久化、**Natural Earth 50m 高密度几何回归（124 features / 280,390 顶点；总顶点 >100,000，关键政权各 >200–5,000 顶点、多部件）**、WASD `event.code` 按键集合/可编辑目标忽略/锁定清空/斜向归一化/600px/s 与 dt clamp 速度映射；统一相机控制器屏幕像素→center 换算/W+D 斜向/ targetZoom clamp/滚轮灵敏度/指数阻尼/帧率一致/ rAF 停止条件/自动聚焦禁用门控、全球 land fallback 与关键区域逐年覆盖、低地/北欧/俄罗斯/巴尔干长期交接 ID 断言。
- **Playwright + Electron**：离线加载与 16 个关键地点、无网络请求与 CSP、播放/暂停/速度/粒度/方向键/滑块端点、事件流排序/筛选与详情、自然年/月/日与预设保持粒度、上一/下一事件导航、历史口径标签、主题别名搜索、三视角切换与跨大西洋复位、About 背景阅读与来源外链 IPC、数据加载失败与重试、`window.onerror`/`unhandledrejection`/`render-process-gone` 重启路径、第二实例聚焦、事件聚焦自动恢复循环/手动取消/关闭开关/相机锁与释放/同日 flyTo/fitBounds；新增 autoFocusPaused 下空格/按钮锁定后冻结超过旧恢复期限、明确提示/暂停图标/快捷键语义、再按空格才继续并命中下一未处理事件、同一 task 连续 2/3 次 Space 稳定、playing 中 Space 直接用户暂停不触发后续聚焦，以及 Nottingham 真坐标脉冲不落左上角、London 单一主标记与角标、连续快速切换无残留闪烁；新增 1654 早期政权/早期城市与无现代标签、1776/1801/1861/1922/1991/2025 快照切换、点击疆域示意提示、图层开关 localStorage 持久化、空疆域提示；本轮更新/新增：1654 14 个可见标签与 `NEW NETHERLAND`、`british-colonies-1607`、现代边界默认关；只对可见 dot/城市药丸检查重叠且全部年份 0 重叠；1776/1861 UK/US 放大标签；English-only overview 聚落药丸与折行。本轮 v3 新增/更新：1753 默认 21 个标签（含法国/西班牙/葡萄牙/荷兰/普鲁士/哈布斯堡/北欧/奥斯曼/波兰）与 19 个主权；1845 连续覆盖，UK view/zoom5.389/zoom7.389 active ids 不变、内部 ENGLAND/SCOTLAND/WALES/IRELAND 标签与边界、London 搜索视角城市 marker 清晰、顶部无空提示；空 territories 夹具改测图例侧低干扰备注；`labelLabelOverlaps` 也断言 0。本轮 WASD 新增 `tests/e2e/mapKeyboardPan.spec.ts` 2 例：连续 W 按压平滑移动/松开停、WASD 方向映射与 Shift、W+D 屏幕像素归一化、搜索框键入 wasd 与筛选下拉不移动地图、About 不移动地图、blur 清键停 rAF；以及按住 W 触发自动聚焦后按键清空/不抢相机、dwell 解锁后仍不因系统重复漂移、新按 D 正常移动；并检查 `data-wasd-pressed/loop`、速度600与快捷键提示。统一相机控制器新增 `mapCameraController.spec.ts` 3 例：① W 按住同时滚轮放大/缩小，目标 zoom 与实际 zoom 单调平滑、center 持续向北不跳回；松开 W 后仍有待收敛缩放时继续平滑逼近并保持 center 冻结，随后 rAF 停止（并验证 50ms dt clamp/单调采样）；② W+A 斜向在按钮放大/缩小时屏幕像素路径与 W 单键比值 0.76–1.24；键盘 +/−、鼠标双击共用 targetZoom；鼠标拖拽时清空 WASD、拖拽后稳定且新按键可用；③ 自动聚焦飞行锁定期间 W/滚轮/键盘缩放全部无效且 loop idle，dwell 解锁后 wheel 与 W 恢复正常。`mapKeyboardPan.spec.ts` 2 例继续覆盖输入框键入/筛选下拉/About/blur/自动聚焦清键。v6 覆盖新增 E2E `1848 Europe fills the systematic coverage handoffs while global land fallback stays active`，历史快照逐检查年断言 `data-active-land-fallback-count=7`、1848 关键政权/属地 ID、标签含 SWEDEN–NORWAY/ITALIAN STATES/OTTOMAN EMPIRE 等与 `UNDIVIDED LAND · AFRICA`，UK 视角含 NETHERLANDS/BELGIUM/LUXEMBOURG/GERMAN CONFEDERATION 且 overlaps 0。v7 高缩放标注新增 2 个 E2E（1630 London/Oxford/Cambridge+正式英国/法国/西属尼德兰/动态锚点；1707/1762/1801/1848/1922/2025 全名持续+北美局部），更新 1845 UK zoom 断言。**最终 36 E2E（27 atlas +2 mapKeyboardPan +3 mapCameraController +4 resilience）**：完整 `npm test` **exit0，Vitest16/119 + Playwright36/36全过（6.3m）**；新增自然单位播放/三粒度速度矩阵、连续锚点自动聚焦、上一/下一事件及历史口径E2E；至少27个atlas测试另行全量通过。打包后的exe及断网 history/pause/focus/time smoke安装版与portable均通过（见 `docs/ACCEPTANCE.md` §26）。

## 已知局限

- 历史事件为 `seed` 演示数据（来源待核）；详见 [`docs/DATA_PROVENANCE.md`](docs/DATA_PROVENANCE.md)。界面和文档均明确标注。
- 数据治理、来源优先级、核验与禁止编造规则见 [`docs/DATA_GUIDE.md`](docs/DATA_GUIDE.md)。当前 `verified=0`；新可选字段已存在但绝大多数为 `null`/空数组，不能视为已填充的背景、意义、人物或关联。
- 海岸线为 Natural Earth 1:50m 的现代海岸线（不是 1600s 测绘岸线，存在围海/填海等现代差异）；不含道路、河流、地形瓦片或经考证的精确历史边界。历史疆域与动态标签仍为 `seed` 示意（非精确边界、非已核验史实）：英格兰/苏格兰/爱尔兰、北美殖民地/州、印度/巴基斯坦等由真实 1:50m 轮廓按现代行政单元组合，内部历史边界与年代归属仍是示意（例如普鲁士用现代德国轮廓近似，哈布斯堡=奥地利+匈牙利+捷克+斯洛伐克+斯洛文尼亚+克罗地亚+波黑，波兰-立陶宛=波兰+立陶宛+白俄罗斯+乌克兰+拉脱维亚+爱沙尼亚，俄国各阶段沿用现代俄罗斯轮廓，各美洲殖民地/州是选编）。不覆盖所有小邦、战争占领细节、殖民地内部边界与全球去殖民进程的许多局部；来源仅为英文 Wikipedia 线索。
- 搜索范围为地点名/别名、事件中英文标题与少量主题通称别名（不检索摘要正文）；地点面板默认全部时间，当前窗口可切换。
- 历史疆域按当前窗口起始年份以日历年快照近似（字段日期是说示意边界，不是精确到日）；全部 `source_status:"seed"`。**多边形永不由 zoom 隐藏（1600–2025 连续；主 feature 在 zoom10 仍 active）；zoom 只降低标签密度**：主权/属地/land fallback 标签窗口 min1.2/**max12.0**；5 个英国内部 outline 特征 min5.05/max10.5、fill0、只作细内边界与高层级标签，边界层 minzoom3.8；基础海洋/聚落各自 max_zoom 约5.8–7。非常高总览（zoom<2.05）隐藏城市 marker dot/label，把像素让给大国标签；zoom1.292 时 1753 仍显示17个主要标签，但荷兰/葡萄牙等挤压标签会按碰撞暂时让位（多边形仍全部渲染）；默认 zoom2.292 的1753 可显示21个标签含全部荷兰/伊比利亚/北欧/普鲁士/哈布斯堡/波兰/奥斯曼。标签锚点取所在陆块视觉中心/polylabel；同领土内至少26个备用锚点（含真实聚落/首都/子区域与33×33最远点采样）运行时轮换；高缩放静态候选全失效时使用当前视口动态可见内部锚点；低/中zoom部分城市及密集区低重要度fallback/周边标签仍会按碰撞让位（放大后可恢复，英/法/低地明示政权优先）。`NEW NETHERLAND` 总览英文单行，`PLYMOUTH`/`DUBLIN` 总览只英文；Dublin 药丸 1600–1921 显示、1922+让位。DOM 标签矩形碰撞在 moveend/zoomend/resize/数据变更重算；动画途中靠 z-index 保证 marker/脉冲在上层；无 glyph PBF/在线字体。1654 的 `NEW AMSTERDAM` 由合并关键地点 marker 中文标签显示，旧重复 base pill 已移除；空数据时只在图例区显示低干扰说明，无顶部浮层。
- 16 个关键地点中 `Plymouth`、`Dublin` 并不是 key_place 数据记录：1654 的显示由动态聚落药丸满足（Dublin 药丸只在 1600–1921 显示，让位于 1922+ Irish Free State/Ireland 标签；Plymouth 一直可显示），它们没有关键地点按钮/事件列表。所有 16 个 key place 的 DOM/数据仍存在，主标记按 founded_year/active_from 决定是否渲染；`is-low-zoom`（<4.5）折叠非优先级已成立城市（DOM/ARIA/计数仍在，放大 ≥4.5/自动聚焦 zoom7/active/selected 恢复），`is-far-overview`（<2.05）还隐藏全部 city dot 给大国标签让位，不影响搜索、地点面板、事件流、详情或自动聚焦闪烁。New York 在 1624–1664 显示“新阿姆斯特丹”。
- 内部 UK 区域是**示意增量**：England/Scotland/Wales 使用真实 50m GB 海岸线裁出的子轮廓，其中 Wales 与 England 的陆地边界是近似 Dee–Severn 线（非精确行政界）；`ireland-in-uk` 1801–1921 用全爱尔兰岛示意的联合王国成员，`northern-ireland-in-uk` 1922+ 用 GBR 的 Ulster 分块；这些 `layer_role:"internal"` 特征 `fill_opacity:0` 仅提供细实线与高层级标签，不替代主权 polygon/不改 `activeTerritoryIds` 主统计。1753 默认 widened 新相机更偏欧洲但覆盖北美至太平洋西岸边缘；美国视角按钮仍为完整美国 range。高 zoom 时主标签隐藏而内部标签接替，是标签层级不是政权消失。
- 窗口是完整自然单位而非固定滑动/截断窗口：1776 闰年自然年为01-01至12-31（366天），2025年仍为完整自然年；月为真实历月天数，日为单日。播放/按键导航后窗口不滑动，只有锚点跨自然边界才换窗；暂停后不推进。历史口径用户可见标签只修正显示，不改变事件数据 country/筛选分组。
- 安装包未做商业代码签名，Windows SmartScreen 可能显示“未知发布者”；这不影响按用户离线安装与运行。

## 文档

- [阶段状态](docs/STATUS.md)
- [验收记录](docs/ACCEPTANCE.md)
- [数据来源与局限](docs/DATA_PROVENANCE.md)
- [数据治理指南](docs/DATA_GUIDE.md)
- [第三方组件声明](THIRD_PARTY_NOTICES.md)

应用代码为本项目原创。第三方组件与数据按各自许可证/公有领域条款使用。
