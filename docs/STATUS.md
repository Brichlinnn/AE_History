# AngloAmericanHistoryAtlas — 阶段状态

> 项目：英美历史地图（`C:\projects\uk-us-history-atlas`）
> 最近更新：2026-12-27（Asia/Shanghai）

## 阶段 0 · 环境盘点与目录准备 — 已完成

### 变更文件
- 创建目标目录 `C:\projects\uk-us-history-atlas`
- 创建 `docs/STATUS.md`

### 执行命令
- 检查当前目录、目标目录、磁盘和 PATH：`node` / `npm` 不在系统 PATH 中，目标目录初始不存在。
- 网络探测：`https://nodejs.org/dist/index.json` 与 npm registry 均返回 HTTP 200。
- 下载并校验官方 Node `v20.20.2`（LTS Iron）Windows x64 压缩包到 `C:\projects\_tooling\node-v20.20.2-win-x64`，SHA-256 与官方 `SHASUMS256.txt` 一致；该工具目录不随应用分发。

### 验收结果
- Node：`v20.20.2`，npm：`10.8.2`（后续所有 npm 命令均用该 Node 20 运行）。
- 目标目录可写；网络可用，可用于一次性获取 Natural Earth 底图和安装构建依赖。
- 构建机架构：AMD64 / Windows x64。

### 已知问题 / 说明
- Node 20 为项目外部构建工具，不是运行时依赖；最终 exe 不要求用户安装 Node。
- 当前阶段尚未创建应用代码或安装包。

## 阶段 1 · 工程骨架、安全 Electron 壳与构建配置 — 已完成

### 变更文件
- 工程配置：`package.json`、`package-lock.json`、`tsconfig.json`、`tsconfig.electron.json`、`vite.config.ts`、`eslint.config.mjs`、`electron-builder.yml`、`index.html`、`.gitignore`
- 主进程/预加载：`electron/main.ts`、`electron/preload.ts`、`electron/logger.ts`、`electron/dataStore.ts`、`electron/externalLinks.ts`
- 渲染进程占位：`src/main.tsx`、`src/App.tsx`、`src/styles.css`、`src/types/historyAtlas.ts`、`src/types/global.d.ts`
- 开发脚本：`scripts/dev.mjs`

### 执行命令与结果
- `npm install`（首次因 GitHub Electron 资产下载停滞，改为从镜像下载官方 zip，并用 `node_modules/electron/checksums.json` 中的 SHA-256 `366ae2b4…fcfc2e1` 校验一致后解压；未修改官方二进制）。
- 发现 `electron-builder@26.18.1` 的传递依赖要求 Node ≥22，改为 `electron-builder@26.0.20`（传递依赖支持 Node 20）；重新生成 `package-lock.json`，npm 不再报告 EBADENGINE。
- `npm run typecheck`：通过（退出码 0）。
- `npm run lint`：通过（退出码 0）。
- `npm run build:renderer`：通过，Vite 5.4.21 产出 `dist/`。
- `npm run build:electron`：通过，TypeScript 产出 `dist-electron/`。
- Electron 启动冒烟（Playwright `_electron`，临时用户数据目录）：窗口标题「英美历史地图」，preload 暴露 `window.historyAtlas.readData`，渲染进程无 `require`/`process` 泄漏，`logs/main.log` 成功写入启动与窗口就绪日志。

### 安全与运行基线
- `contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`、`webSecurity: true`、`webviewTag: false`；preload 仅暴露白名单 IPC，不暴露 `ipcRenderer`。
- 单实例锁 + `second-instance` 聚焦已有窗口逻辑；`app.setPath('userData')` 默认指向 `%APPDATA%\AngloAmericanHistoryAtlas`。
- `logs/main.log` 由主进程同步追加、5 MB 轮转；已注册 `render-process-gone` 日志与原生「重新启动 / 退出」提示。
- 生产环境 CSP 严格限制资源为本地；主进程对 http/https/ws/wss 运行时请求做拦截（开发服务器除外），拒绝全部权限请求。
- 外部来源链接仅允许白名单域名的 http/https 地址，交由系统浏览器打开。
- 构建配置：Windows x64、NSIS `perMachine: false`、`allowElevation: false`、`requestedExecutionLevel: asInvoker`，同时生成 NSIS 与 portable；`data/` 作为 `extraResources` 随包分发。

### 已知问题 / 后续阶段处理
- 当前渲染页为占位页；地图、数据、交互、完整测试与安装包在后续阶段完成。
- 单实例聚焦、崩溃弹窗与安装包尚未在本阶段做端到端验证。
- 系统默认 `node` 不在 PATH；所有 npm 命令使用 `C:\projects\_tooling\node-v20.20.2-win-x64`（Node v20.20.2 / npm 10.8.2）。

## 阶段 2 · 离线底图与 200+ 条可追溯事件数据 — 已完成

### 变更文件
- 离线数据：`data/countries.geojson`、`data/territories.geojson`、`data/events.json`、`data/places.json`、`data/key_places.json`、`data/README.md`
- 种子与生成器：`scripts/sources/places.mjs`、`scripts/sources/events-uk.mjs`、`scripts/sources/events-us-early.mjs`、`scripts/sources/events-us-modern.mjs`、`scripts/sources/events-shared.mjs`、`scripts/build-data.mjs`
- 校验：`scripts/verify-data.mjs`、`scripts/lib/validateData.mjs`
- 文档：`docs/DATA_PROVENANCE.md`、`docs/STATUS.md`
- `package.json` 增加 `data:build` 脚本（`verify:data` 已在阶段 1 预留）

### 执行命令与结果
- 从 jsDelivr 获取 Natural Earth `v5.1.2` 的 `ne_110m_admin_0_countries.geojson`（原始 GitHub 资产链路在本机停滞）；大小 838,726 字节，SHA-256 `6866c877…d39c977f`。
- `npm run data:build`：成功，写出 343 条事件、129 个地点、16 个关键地点及空疆域 FeatureCollection。
- `npm run verify:data`：通过（退出码 0），结构、日期、坐标一致性与数量底线全部满足。
- `npm run lint`：通过（退出码 0，包含新增 `.mjs` 脚本）。
- 使用通用网络搜索抽查部分日期与条目标题；因 `en.wikipedia.org` 从构建网络超时/不可达，未将任何条目升级为 `verified`。

### 数据验收
- 事件总数 343（≥200）；纯 UK 144（≥80）、纯 US 183（≥80）、BOTH 16、OTHER 0。
- 来源时间范围 1600-12-31 至 2025-11-04；1600s–2000s 每个世纪均有事件；10 个类别全部有事件。
- 16 个关键地点：任务指定的 12 个（London、Edinburgh、Manchester、Liverpool、Bristol、Boston、New York、Philadelphia、Washington D.C.、Chicago、Los Angeles、San Francisco）加 Oxford、Cambridge、Jamestown、Gettysburg；每个地点 ≥3 条事件（最少 3 条）。
- 每条事件均有 `https://en.wikipedia.org/wiki/...` 来源链接与 `source_title`；343 条 `source_status = seed`，`verified = 0`；界面必须显示「含演示数据，来源待核」。
- `territories.geojson` 为空 FeatureCollection；`countries.geojson` 保留 Natural Earth 原始 177 个要素，不改写现代边界。
- 默认 1700 年窗口（1700-01-01 至 1700-12-31）中有 1 条事件：John Dryden 逝世（UK，伦敦）。

### 已知问题 / 说明
- 全部事件为 `seed`，未逐条人工打开来源核验；详见 `docs/DATA_PROVENANCE.md` 的核验流程与局限。
- Natural Earth 为现代国界参照底图，不是历史疆域；历史疆域图层留空待补。
- `date_start`/`date_end` 为区间语义，个别事件存在新旧历差异或史料日期分歧，种子采用常见现代日期，核验时需对照来源条目。
- 地点坐标采用城市中心或遗址/地区代表点（非精确边界），战场与地区类坐标仅供地图定位。

## 阶段 3 · 地图、时间轴及全部交互 — 已完成

### 变更文件
- 类型与业务逻辑：`src/types/historyAtlas.ts`、`src/lib/time.ts`、`src/lib/filtering.ts`、`src/lib/format.ts`、`src/lib/telemetry.ts`、`src/lib/data.ts`、`src/hooks/useTimeline.ts`
- 界面组件：`src/App.tsx`、`src/main.tsx`、`src/styles.css`、`src/components/` 下的 `BrandMark`、`TopBar`、`SearchBox`、`EventStream`、`Badges`、`Legend`、`AtlasMap`、`Timeline`、`DetailPanel`、`AboutDialog`
- 说明：`docs/STATUS.md`

### 已实现功能
- **离线地图**：MapLibre GL JS 4.7.1，本地 GeoJSON 样式（Natural Earth 1:110m 国家边界 + 空历史疆域 + 本地经纬网）；美国/英国高亮；缩放、平移、放大/缩小、重置视图；全 DOM 标记，无 glyph/sprite/瓦片请求。
- **时间轴**：1600-01-01 至 2025-12-31；默认 1700-01-01，365 天窗口（1700-01-01 至 1700-12-31）；播放/暂停；0.25/1/4 年每秒；年/月/日粒度（365/30/1 天窗口）；13 个预设年份；范围滑块；播放时窗口动态更新，暂停后冻结；到达终点自动暂停。
- **事件标记与事件流**：当前窗口与事件区间相交过滤；地图只显示相交事件；事件圆点按国别着色、按重要度 1–5 改变大小；左栏列出 UK/US/BOTH 事件并按重要度降序；点击事件流条目地图移动至地点（`easeTo`，900 ms）并打开详情。
- **关键地点**：16 个常驻标记；当前窗口内有事件的地点高亮（金色实心 + 光晕）；低缩放只显示主要标签，悬停/聚焦/选中可显示其余标签；点击打开地点面板，默认“全部时间”并按日期升序，另有“当前窗口”切换和空状态。
- **搜索**：支持地点中英文名/别名、事件中英文标题；分组下拉结果、键盘 ↑/↓/Enter、无结果提示、`/` 聚焦搜索；选事件会跳转并暂停时间轴；选地点会移动地图并打开地点面板。
- **详情面板**：右侧纸质风格面板展示英文/中文标题、日期及持续时间、地点（含坐标）、类别、重要度、中文摘要、来源条目链接、来源状态标签；Esc 关闭；来源链接通过白名单 IPC 调用系统浏览器。
- **其他**：地图图例（位于左侧栏底部、移动端/低高度可折叠）、事件流空状态与建议年份、About 对话框（数据统计、离线/来源说明、快捷键、用户数据与日志路径、许可）、键盘快捷键 `Space`、`←/→`、`Esc`、`/`。
- 日期窗口说明：365 天窗口按首尾均含计算，因此在闰年起始（如 1776-01-01）窗口结束日为 1776-12-30；1700-01-01 窗口结束日为 1700-12-31。本语义已写入界面提示和后续测试。

### 执行命令与结果
- `npm run typecheck`、`npm run lint`、`npm run build`：阶段内均曾以退出码 0 通过（lint 曾因临时脚本 `_*.mjs` 含 `document` 报错；已将临时脚本加入 eslint ignore 并计划在交付前删除）。
- 开发期 Playwright `_electron` 预览与交互检查：初始窗口 1700-01-01 至 1700-12-31、仅 1 个事件标记、16 个关键地点；1776 窗口 5 条事件（重要度 5,5,5,4,4）；月/日粒度窗口；`Space` 播放与暂停冻结；`←/→`；搜索事件跳转 1773-12-16；London 地点 91 条全部/当前窗口 0 条；Boston 当前窗口 2 条（1773-12-16、1774-06-01）；关键地点与事件标记真实点击；About 对话框 Esc 优先级；`/` 与无结果搜索均通过，控制台 0 报错。
- 开发期窗口缩放检查：`BrowserWindow.setSize(1180, 760)` 后标题栏、时间轴无横向溢出，地图仍能自适应完整显示美国与英国；图例改为紧凑布局并在低高度下默认折叠。
- 开发期发现并修复：MapLibre 标记 CSS 被 `position: relative` 覆盖导致位置错误（已移除）；详情面板打开时地图先缩小再执行相机动画，原 `flyTo`/`easeTo` 目标落在旧视口中心，现改为在聚焦 effect 中同步 `map.resize()` 再 `easeTo`；已用地图中心属性验证聚焦后中心为 Philadelphia（`-75.1652, 39.9526`）且标记位于新地图视口中心。

### 已知问题 / 后续阶段
- 本阶段验证以临时脚本完成，正式 Vitest 与 Playwright 测试套件在阶段 5 补齐并统一纳入 `npm test`。
- 尚未生成安装包与便携版；`/docs/ACCEPTANCE.md` 尚未编写。
- 高缩放下的 Natural Earth 1:110m 底图细节有限（仅国界与海陆），符合离线和轻量化定位。

## 阶段 4 · 日志、错误保护、恢复路径与界面走查 — 已完成

### 变更文件
- 渲染进程保护：`src/lib/errorReporting.ts`、`src/components/ErrorBoundary.tsx`、`src/main.tsx`
- 主进程日志补充：`electron/main.ts`（IPC 渲染日志 scope 允许 `.`；新增 `process.uncaughtException`、`process.unhandledRejection`、`app.child-process-gone` 日志）
- `eslint.config.mjs`：忽略临时 `scripts/_*.mjs`；`.gitignore` 同步忽略临时脚本。

### 验收结果
- `window.onerror` 与 `window.onunhandledrejection` 安装于 React 渲染前；同步错误与未处理 Promise 拒绝均被写入 `logs/main.log`（scope `renderer:window.onerror` / `renderer:window.onunhandledrejection`），页面继续正常运行。
- React `ErrorBoundary`：渲染错误时显示中文保护页，提供「重新加载界面」与「重新启动应用」；`componentDidCatch` 写入 `react-boundary` 日志。正式的 jsdom 单元测试在阶段 5 落地。
- `render-process-gone`：主进程写 `[crash] render-process-gone` 日志，弹出原生「地图窗口意外退出」对话框（重新启动 / 退出，默认重新启动）；开发期通过 `forcefullyCrashRenderer()` 验证了日志、提示内容、按钮顺序以及 `app.relaunch()` / `app.exit(0)` 的调用。
- 数据加载失败：通过临时替换 `ipcMain` 的 `read-data` handler 触发，页面显示「离线史料加载失败」、具体错误、重新加载与重新启动按钮；错误写入 `logs/main.log`（`renderer:data`）；恢复 handler 后点击「重新加载」成功回到 1700 默认视图。错误页已截图走查。
- 单实例：启动第二份 Electron 进程（相同用户数据目录）在 15 秒内以退出码 0 退出；首实例日志记录 `Second instance launched; focusing existing window` 与 `Existing window focused`，`BrowserWindow.getAllWindows().length === 1` 且 `isFocused === true`。
- UI 走查截图（开发临时目录 `C:\projects\_tooling\shots`）：默认 1700 视图、1776 窗口、事件条目详情（含来源区滚动）、London 地点面板（全部 91 条/当前窗口切换）、搜索下拉、About 对话框、1180×760 最小宽度默认视图与详情视图、数据加载失败页；未发现布局溢出或不可读的阻断问题。

### 已知问题
- 正式测试代码与文档验收在阶段 5、6 完成；最终结果见下文与 `docs/ACCEPTANCE.md`。
- 高 DPI 截图显示字体抗锯齿正常；字体使用 Windows 本地 Segoe UI、Microsoft YaHei、Palatino Linotype/Georgia，不含在线字体。

## 阶段 5 · 测试套件、Lint、构建与 Windows 打包 — 已完成

### 变更文件
- 测试配置：`vitest.config.mts`、`playwright.config.ts`；`vite.config.ts` 更名为 `vite.config.mts`（ESM 配置，消除 Vite CJS 弃用提示并设置离线大包体积阈值）。
- 单元测试（6 文件 / 34 用例）：`tests/unit/time.test.ts`、`filtering.test.ts`、`data.test.ts`、`dataLoader.test.ts`、`mainSecurity.test.ts`、`ErrorBoundary.test.tsx`。
- E2E 测试（helper + 2 spec / 9 用例）：`tests/e2e/atlasApp.ts`、`tests/e2e/atlas.spec.ts`、`tests/e2e/resilience.spec.ts`。
- 打包与图标：`build/icon.ico`、`build/icon.png`（Pillow 原创绘制，多尺寸 ICO 16–256px）、`electron-builder.yml`（notices/icon 作为 extraResources；依赖打包精简为纯 Vite bundle）、`package.json` / `package-lock.json`（jsdom devDependency；UI 库归入 devDependencies 由 Vite 打包；`verify:packaged` 脚本）。
- 文档与声明：`README.md`、`THIRD_PARTY_NOTICES.md`、`docs/screenshots/`（8 张由实际 Electron 窗口生成的截图）。
- 主进程/脚本增强：`electron/main.ts`（首次运行先创建 userData 目录；在锁之前写生命周期日志；默认 profile 与测试 profile 均能启动）、`scripts/verify-packaged.mjs`（打包后 Playwright 冒烟）、`scripts/dev.mjs` 与测试 helper 显式移除宿主继承的 `ELECTRON_RUN_AS_NODE`。

### 执行命令与最终结果（最终代码冻结后）
- `npm ci`：退出码 0（清空后重装 613 个包，约 30s；无 EBADENGINE）。
- `npm run verify:data`：退出码 0。
- `npm run lint`：退出码 0（0 warning）。
- `npm test`：退出码 0——Vitest 6 文件 / 34 用例通过；重新 build 后 Playwright 9 用例通过（约 28s）。
- `npm run build`：退出码 0；Vite 产物 `dist/assets/index-B9oZnZb_.js` 1,021.30 kB、CSS 120.91 kB、HTML 0.78 kB。
- `npm run dist:win`：退出码 0，生成 NSIS 安装包与便携版。
- `npm run verify:packaged`：退出码 0（unpacked 包）；`node scripts/verify-packaged.mjs <installed exe>`：退出码 0（安装后 exe）。
- `npm audit --omit=dev`：退出码 0，`found 0 vulnerabilities`；完整 dev 工具链审计为 35 个 dev-only 传递依赖公告（不进入运行时产物）。

### 构建问题与修复记录
- 首次打包因非管理员 7-Zip 无法创建 `winCodeSign` 归档中的 macOS 符号链接而失败（最小复现与解决过程见 `docs/ACCEPTANCE.md` §1）；用已下载归档的 Windows 解出文件准备 electron-builder 缓存后，多次 `dist:win` 均退出码 0。
- 开发期通过测试发现并修复：地图原 `keyboard:true` 会在点击画布后吞掉 `←/→` 年份快捷键（已设为 `keyboard:false`）；搜索下拉静止指针悬停误选（改为 `onMouseMove`）；地图面板打开时相机目标偏离（同步 `resize()` + `easeTo`）；首次运行 profile 目录不存在时先创建再取单实例锁；宿主 `ELECTRON_RUN_AS_NODE=1` 会使普通启动被 Node 模式接管而静默退出（测试/验证/开发脚本均移除该变量，真实双击不受影响）。
- 初次 `npm test` 的 3 个失败均为测试断言/顺序问题（空资源时间线、不存在的 preset-1700、静止指针触发搜索 hover、未等待 reload 完成），已修复后整套通过；没有删除已通过的功能。

### 已知问题
- 343 条事件全部为 `seed`，来源待核；详见 `docs/DATA_PROVENANCE.md`。
- exe 未做商业代码签名；Windows SmartScreen 可能提示未知发布者。
- dev-only 依赖审计存在工具链公告，运行时 bundle 不含 node_modules 生产依赖。

## 阶段 6 · 实机验收、安装包/便携版验证与交付 — 已完成

### 变更文件
- 验收文档：`docs/ACCEPTANCE.md`（环境、最终产物哈希、命令退出码、测试明细、安装/便携版实测、逐项需求核对、已知限制）
- 状态文档：`docs/STATUS.md`（本文件）
- 截图：`docs/screenshots/01-default-1700.png`、`02-timeline-1776.png`、`03-event-detail.png`、`04-event-source.png`、`05-place-london.png`、`06-search.png`、`07-about.png`、`08-load-failure.png`

### 实机验收结果
- **NSIS 安装包**：在非管理员、Medium 完整性 shell 中静默安装，退出码 0（最终重装约 26.3s）。安装到 `%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas`，安装内容含 `app.asar`（1,172,869 字节，仅 dist/dist-electron/package.json）、全部离线数据、图标与第三方声明；创建桌面/开始菜单中文快捷方式；注册 HKCU 卸载项；未触发 UAC。
- **安装后程序**：`verify-packaged` 对已安装 exe 验证通过（`ok=true, isPackaged=true, events=343, places=129, keyPlaces=16, countryFeatures=177, consoleErrors=0, pageErrors=0`）。
- **便携版 exe**：从项目外工作目录启动（移除宿主遗留的 `ELECTRON_RUN_AS_NODE`，模拟普通双击），3.2s 内写入 `%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log` 的 `Atlas data loaded` / `Offline map ready`；实际子进程窗口标题「英美历史地图」、`MainWindowHandle=4983938`、`Responding=True`；关闭主窗口后便携 stub 退出并自动清理 `%TEMP%\AngloAmericanHistoryAtlas-portable`。完整日志摘录与路径见 `docs/ACCEPTANCE.md` §5.2。
- **最终产物**：
  - `release/AngloAmericanHistoryAtlas-Setup.exe`：88,778,382 字节，SHA-256 `49E7C38259FD2F378370101F19593CA9A7365C71C18B9F1541A705EC657ECF73`
  - `release/AngloAmericanHistoryAtlas-portable.exe`：88,354,538 字节，SHA-256 `E7F427A3736D41E674B83AE58F56817937D423457B7DD2A9129405E538EC7BB8`
  - 两个 exe 的 Authenticode 状态均为 `NotSigned`（未配置代码签名证书）。

### 已知问题 / 交付限制
- 历史事件 343 条全部 `seed`；没有 `verified` 条目；底图为 Natural Earth 现代国界，不是历史疆域。
- 便携版通过真实启动 + 默认 profile 主日志 + 进程窗口标题/响应状态验证；未以 CUA 对其窗口再逐项点击（同一打包内容已由 unpacked/已安装 exe 的 Playwright 全交互覆盖）。
- 验收采用静默安装 + 自动化启动；未人工逐步点击 NSIS 向导或执行卸载器。
- 其他限制（系统字体回退、Windows x64 only、active_from/active_to 为 null、dev 工具链审计）见 `docs/ACCEPTANCE.md` §8。

> 注：以上阶段 6 的 1.0.0 哈希与测试数字是 2026-12-21 的内部验收记录，已由下方 v0.1.0 正式发布验收取代；旧版本从未创建 Tag 或 Release。

## 发布准备 · v0.1.0 首个公开预览版 — 2026-12-26

### 发布适合性检查
- 功能与交付完整性通过：离线数据与地图、时间轴、搜索、地点/事件面板、单实例、日志与崩溃恢复均已实现，且公开仓库 `Brichlinnn/AE_History` 的 `main` 与本地 `363ec35` 一致。
- 发布阻断项：`package.json` / `package-lock.json`、`FileVersion` 和验收文档仍是内部验收版本 1.0.0，与目标 `v0.1.0` 不一致。发布前已统一改为 0.1.0 并重新验收，避免标签与产物版本不一致。
- 可接受但必须在发布说明披露的限制：343 条史料全部 `seed`、现代国界、未签名 exe、`UNLICENSED`（公开源码但未授予开源许可）、仅 Windows x64。

### 变更文件
- `package.json`、`package-lock.json`：版本 1.0.0 → 0.1.0（`npm version 0.1.0 --no-git-tag-version`，仅改版本字段，不新增运行时依赖）。
- `docs/ACCEPTANCE.md`：更新为 0.1.0 重新验收记录、新哈希/大小/测试耗时/安装与便携版实测。
- `docs/releases/v0.1.0.md`：发布标题、简洁发布说明、当前功能、数据与限制。
- `README.md`：添加当前版本与 GitHub Release 链接；下载链接改为 Release 资产地址。
- `docs/STATUS.md`：本节。
- 构建产物（未入库，作为 Release 资产）：
  - `AngloAmericanHistoryAtlas-Setup.exe`：88,778,419 字节，SHA-256 `22be6515923454a000d29ec0224f876905ba2012657ff04346811fa2b5ccd8ed`
  - `AngloAmericanHistoryAtlas-portable.exe`：88,354,670 字节，SHA-256 `34d4cc8836571ecca6bfeb97863c9ca9e4e054d4751946927de88f92dca1cc99`
  - 两个 exe 的 `FileVersion=0.1.0`，`NotSigned`；`app.asar` 内 `package.json` 版本为 `0.1.0`。

### 执行命令与验收结果
- `npm ci`（Node 20.20.2 / npm 10.8.2，重装 613 个包）：退出码 0。
- `npm run verify:data`：退出码 0（343/129/16/177）。
- `npm run lint`：退出码 0（0 warning）。
- `npm test`：退出码 0——Vitest 6 文件 / 34 用例通过；Playwright Electron 9 用例通过（30.5s）。
- `npm run build`：退出码 0；Vite `built in 4.57s`。
- `npm run dist:win`：退出码 0；产出 v0.1.0 的 NSIS 安装包、便携版与 win-unpacked。
- `npm run verify:packaged`：退出码 0（unpacked v0.1.0）；`node scripts/verify-packaged.mjs <installed exe>`：退出码 0（安装后 v0.1.0）。
- 卸载/安装实测：用旧安装的静默卸载器 `/currentuser /S`（退出码 0，文件/快捷方式/HKCU 项移除，留下空目录已清理），再执行 v0.1.0 Setup `/S`（退出码 0，7.2s，Medium 完整性非管理员）；已安装 exe 的 `FileVersion=0.1.0`，HKCU `DisplayName=英美历史地图 0.1.0`。
- 便携版实测：从项目外目录启动，3.18s 内主日志出现 `version=0.1.0`、`Atlas data loaded`、`Offline map ready`；窗口标题「英美历史地图」、`MainWindowHandle=1530028`、`Responding=True`；关闭后 stub 退出并清理临时解包目录。
- `npm audit --omit=dev`：退出码 0，`found 0 vulnerabilities`；dev-only 审计 31 条公告（随审计库波动）。

### 已知问题
- 无新增功能性缺陷；继承的限制（seed 史料、现代底图、未签名、未获开源许可、Windows x64）均写入发布说明。
- `resources/app-update.yml` 与 `release/latest.yml` 为 electron-builder 自动生成的更新元数据；应用代码没有启用自动更新，不产生运行时网络请求（E2E 离线检查通过）。
- 从未推送过 exe 到 Git 历史；v0.1.0 Release 资产单独上传，源压缩包由 GitHub 自动生成。

## 内容缺口审计（只读）· 2026-12-26

### 范围与变更文件
- 新增 `docs/CONTENT_AUDIT.md`：内容缺口审计报告与最小修复计划（覆盖矩阵、关键事件、16 个关键地点、数据质量、时间轴、交互、历史地图、A–D 分级）。
- 更新 `docs/STATUS.md`：本节。
- **未改 UI、业务代码、数据或已发布验收产物；未重新提交、打 Tag、发布 Release 或推送。** 只读临时统计/探针脚本位于项目外的 `C:\projects\_tooling\`（不进入仓库）。

### 执行的只读检查
- 解析 `data/events.json`、`places.json`、`key_places.json`、`countries.geojson`、`territories.geojson`，计算时代×国家×类别矩阵、预设窗口、密度、重复/缺失/来源统计与关键词检查。
- 以 Playwright `_electron` + 隔离临时 profile 只读运行 `release/win-unpacked/AngloAmericanHistoryAtlas.exe`（即 v0.1.0 基线）：初始 1700 窗口、16 个关键地点位置/标签、16 个地点的中英文搜索、英国 7 个地点面板与范围切换、13 个预设、月/日粒度、空状态建议、真实事件标记点击命中/放大后详情字段。
- 人工核对 20 条固定随机种子抽样事件的日期/地点合理性；代码核对地图、搜索、筛选、详情与时间轴逻辑。未重新执行完整 `npm test`（v0.1.0 验收基线另见 `docs/ACCEPTANCE.md`），只读运行无崩溃或错误屏。

### 审计结果摘要
- **分级：A 级 0 项；B 级 4 项；C 级 8 项；D 级 4 项。** 无稳定/验收阻断。
- **矩阵**：343 条事件，UK 144 / US 183 / BOTH 16 / OTHER 0；8×4×10 = 320 格仅 122 格非零。treaty 缺 3 个时代、disaster 缺 3 个时代、exploration 缺 4 个时代；`OTHER` 全部为 0；1991–2025 `war` 仅 1 条（伊拉克）。
- **最优先 B-01**：默认 1700 首屏唯一事件点 `john-dryden-death` 被 `key-place-cambridge` 按钮遮挡（zoom 2.470；圆内采样仅 9% 命中事件点），直接点击超时，放大到 zoom 4.470 才可打开详情；详情字段本身完整。最小修复：提高 `.event-marker` z-index 并加首屏点击回归。
- **B 级其余**：事件流没有国家/类别/重要度筛选（B-02）；1600 预设年窗口 0 条、日/月粒度稀疏、日粒度空状态点 1776 仍是空的 1 天窗口（B-03）；“光荣革命/工业革命/美国内战/二战/民权运动/冷战/反恐”等通称标题搜索 0 命中（B-04）。
- **关键事件**：1707 联合法案、独立宣言、美国宪法、光荣革命、具体的一战/二战/民权事件均有可点击条目；缺失《大宪章》背景、英国 1807 年废除奴隶贸易法、工业革命命名总览；冷战无朝鲜战争/越南战争/柏林墙/苏联解体，2001 后无阿富汗战争等；2025 年有 4 条（全部 seed）。
- **关键地点**：16/16 在初始视野；16/16 中英文可搜；英国 7 个逐一面板验证，全部 91/4/5/3/3/3/3 条与数据一致，`全部时间/当前窗口` 切换有效。初始低缩放隐藏 8 个标签（含 Manchester、Liverpool、Bristol、Oxford、Cambridge 5 个英国地点；圆点仍可点，悬停/聚焦显示）。
- **数据质量**：缺 source_url 0；`seed=343, verified=0`；所有 URL 为 en.wikipedia.org 格式；无完全重复事件（343 个不同 date_start）；20 条抽样日期/地点均无明显不合理，5 条为城市中心代表点/单一落点，不能当精确场馆坐标；未发现明显编造，但不等于来源核验。
- **现代占比**：1991–2025 44 条（12.8%）总体不高；2020–2025 18 条（5.25%，只占 1.4% 时间）密度约为全期 3.7 倍，记为近期偏密而非总体过高。201/426 个年份无事件，最长空档 1708–1720。
- **历史地图**：仅 177 个现代国家边界；`territories.geojson` 为 0 要素；无历史疆域/领土变化；无英国/美国/跨大西洋视角切换（仅缩放/缩小/重置 3 个控件）。

### 已知问题 / 后续
- 该轮审计 16 项缺口当时均**只报告、未修复**；逐项最小修复方案、涉及文件和验证方法见 `docs/CONTENT_AUDIT.md` §8。其后同一日期已按用户指示实施 B/C 补强（见下节与 `docs/CONTENT_AUDIT.md` §9）。

## 内容审计补强（B/C 级）· 2026-12-26

### 变更文件
- 数据源：`scripts/sources/events-uk.mjs`（+18）、`events-us-early.mjs`（+6）、`events-us-modern.mjs`（+2）、`events-shared.mjs`（+4）、`places.mjs`（新增 8 个地点）；由 `node scripts/build-data.mjs` 重新生成 `data/events.json`（373）、`data/places.json`（137）；`data/key_places.json` 仍 16 项。
- 校验：`scripts/lib/validateData.mjs`（关键地点最低事件数 3→5；每个预设年份至少有 1 条有日期事件）；`scripts/verify-packaged.mjs`（373/137 断言）。
- 交互/逻辑：`src/lib/filtering.ts`（`filterStreamEvents`、主题别名合并）；新增 `src/lib/topicAliases.ts`；`src/components/EventStream.tsx`（国家/类别/重要度三维筛选、筛选空态、清除）；`src/App.tsx`（`handleJumpToYear` 恢复年粒度并避开 1600 闰年空窗；传递 About 外链回调）；`src/components/Timeline.tsx`（预设 title 文案）；`src/components/AtlasMap.tsx` + `src/styles.css`（英国/美国/跨大西洋视角按钮；事件标记 z-index 4→6；筛选条/About 背景/视角按钮样式）；`src/components/AboutDialog.tsx`（《大宪章》背景阅读与外链）。
- 测试：`tests/unit/filtering.test.ts`（+2：三维筛选、通称别名）；`tests/unit/data.test.ts`（+2：别名 id 完整性、预设年缺失缺陷；计数与 ≥5 断言）；`tests/unit/dataLoader.test.ts`（373/137）；`tests/e2e/atlas.spec.ts`（数量更新 373/137/London 94/Boston 15，新增 3 个用例：首屏事件点+稀疏年份+筛选；视角+通称+大宪章背景；13 预设有事件）。
- 文档与截图：`README.md`、`docs/DATA_PROVENANCE.md`、`data/README.md`、`docs/CONTENT_AUDIT.md`（§9 修复后记）、`docs/ACCEPTANCE.md`（§10 内容补强验收）、`docs/STATUS.md`（本节）；重新生成 `docs/screenshots/01`–`07`，新增 `09-stream-filters.png`，08 沿用。

### 执行命令与结果（内容补强后最终构建）
- `npm run verify:data`：退出码 0——373 事件 / 137 地点 / 16 关键地点 / 177 国界要素；UK 162、US 191、BOTH 19、OTHER 1；seed 373、verified 0；13 个预设年份均有事件。
- `npm run lint`：退出码 0（0 warning）。
- `npm test`：退出码 0——Vitest **6 文件 / 38 用例**；Playwright Electron **12 用例**（44.3s，含新增 3 个）。
- `npm run build`：退出码 0——Vite `3.78s`；JS 1,027.58 kB（gzip 290.71 kB）、CSS 123.02 kB（gzip 21.59 kB）。
- `npm run dist:win`：退出码 0——electron-builder 26.0.20，产出新安装包与便携版。
- `npm run verify:packaged`：退出码 0（unpacked：`events=373, places=137, keyPlaces=16, countryFeatures=177, consoleErrors=0, pageErrors=0`）；对 `/S` 重装（退出码 0）后的已安装 exe 运行 `node scripts/verify-packaged.mjs` 同样退出码 0。
- 便携版烟测：`Atlas data loaded {"events":373,"places":137,"keyPlaces":16}` / `Offline map ready`，窗口「英美历史地图」Responding=true；最终离线交互验证见下方冻结验收。
- 本轮未修改依赖或版本：`package.json`/`package-lock.json` 保持 0.1.0，沿用此前干净 `npm ci` 环境；未运行 `npm ci`。

### 验收结果摘要
- **事件/地点**：373 事件、137 地点。关键地点：London 94、Edinburgh 5、Manchester 5、Liverpool 5、Bristol 5、Boston 15、New York 19、Philadelphia 7、Washington D.C. 43、Chicago 5、Los Angeles 7、San Francisco 6、Oxford 5、Cambridge 5、Jamestown 5、Gettysburg 5——**16/16 ≥5**。
- **覆盖矩阵**：8 时代 × 10 类别 **80/80 全部非零**（修复前有整格空档）；8×4×10 320 格非零从 122 提升至 **136**；空年从 201 降至 **186**。新增 30 条事件全部既有 `source_url`又有`source_status=seed`。
- **缺失关键事件**：已新增英国 1807《废除奴隶贸易法案》、斯托克顿—达灵顿铁路（工业革命线索）、朝鲜战争、柏林墙、苏联解体（OTHER）、阿富汗战争；《大宪章》以 About 背景卡片（非时间轴事件）呈现。
- **B 级交互**：B-01 默认 1700 事件点可点击（z-index 6，E2E 通过）；B-02 事件流三维筛选（仅作用事件流）；B-03 日粒度空状态/1600 闰年预设跳转修复，13 预设逐个验证均 ≥1 条可点击；B-04 通称别名搜索。
- **视角 / 历史疆域**：地图左下新增英国/美国/跨大西洋三视角按钮，E2E 验证中心范围与复位；历史疆域种子本轮未实现，`territories.geojson` 仍为空（按用户允许的“至少视角切换”完成，未伪造边界）。
- **最新本地 exe（冻结基线，未发布）**：
  - `release/AngloAmericanHistoryAtlas-Setup.exe`：88,785,275 字节，SHA-256 `37e770a5ec98fc26d68905a7e6737f97433db64465ccd856c95b1657e879382b`
  - `release/AngloAmericanHistoryAtlas-portable.exe`：88,361,436 字节，SHA-256 `5d67264143ebe0135d6da93c063b276dbcea1d7f0f0f91c48d6d9a7316509007`
  - `app.asar` 1,181,884 字节，内部 `package.json` 版本 0.1.0；两个 exe 仍为 `NotSigned`。

### 已知问题 / 后续
- 来源核验仍未完成：全部 373 条 `seed`、`verified=0`；Wikipedia 页面仍不可达，新增 30 条只经通用搜索辅助核对日期，未打开来源文章逐条核验。不要将 seed 当已核验史料。
- 历史疆域多边形没有补齐（仅三视角）；C-08 部分仍开放。
- D 级未做：低缩放仍隐藏 8 个次要标签（含 5 个英国关键地点）；地点级代表点/单一落点；同名英文标题与 `active_from/active_to`。
- 2020–2025 仍 18 条（373 的 4.8%）；1991–2025 47 条（12.6%）；早期仍稀疏，320 格中仅 136 非零（OTHER 仅 1 条）。筛选只影响事件流，不影响地图与地点面板。
- **未重新发布**：GitHub `v0.1.0` Tag/Release 及两个下载资产仍对应提交 `21dd712` 的 343 事件旧构建；本轮改动尚未推送、重打 Tag 或上传 Release。最新验收详见 `docs/ACCEPTANCE.md` §10–§11。

## 基线冻结验收（最终复验）· 2026-12-26

### 范围与变更
- 冻结本轮 B/C 补强后的代码与数据；**未继续新增内容**。相对 `21dd712`：32 个已跟踪文件 + 3 个新文件（`docs/CONTENT_AUDIT.md`、`src/lib/topicAliases.ts`、`docs/screenshots/09-stream-filters.png`），共 35 个路径；另有被忽略的 `release/` 重新打包。完整逐文件清单与统计表见 `docs/ACCEPTANCE.md` §11.1–§11.2。
- 数据统计（上一版 → 冻结）：事件 343 → **373**；UK 144 → **162**、US 183 → **191**、BOTH 16 → **19**、OTHER 0 → **1**；地点 129 → **137**；关键地点仍 16、最低事件数 3 → **5**；seed 343 → **373**、verified **0 → 0**；缺 `source_url` **0 → 0**。8 时代 × 10 类别非零 **80/80**；320 全格非零 122 → **136**；有事件年份 225 → **240**、空年 201 → **186**。
- 16 个关键地点事件数：London 94、Edinburgh 5、Manchester 5、Liverpool 5、Bristol 5、Boston 15、New York 19、Philadelphia 7、Washington, D.C. 43、Chicago 5、Los Angeles 7、San Francisco 6、Oxford 5、Cambridge 5、Jamestown 5、Gettysburg 5（全部 ≥5）。

### 最终冻结命令（退出码全 0）
- `npm run verify:data`：0（373/137/16/177；所有关键地点 ≥5；13 个预设年均有事件）。
- `npm run lint`：0（0 warning）。
- `npm test`：0——Vitest **38** + Playwright Electron **12**（44.3 s）。
- `npm run build`：0（Vite 3.78s）。
- `npm run dist:win`：0，exe 重新生成（见下方哈希）。
- `npm run verify:packaged`：0（373/137/16/177，0 错误）；`Setup.exe /S` 非管理员静默重装退出码 0；已安装 exe 的 `verify-packaged` 退出码 0。
- 便携版断网交互验收：0（见下）。

### B 级修复与新增功能逐项结论
- **B-01 通过**：默认 1700 唯一事件点 `john-dryden-death` 直接点击成功打开详情（不再被 Cambridge 关键地点按钮遮挡）；事件标记 z-index 6。
- **B-03 通过**：日粒度空状态点 1776 → 年窗口 `1776-01-01..1776-12-30` 5 条；日粒度点 1600 → `1600-12-31..1601-12-30` 1 条 East India Company；全部 13 个预设逐个从日粒度点选均有 ≥1 条并可开详情。
- **B-04 通过**：光荣革命/美国内战/冷战/反恐/废除奴隶贸易/工业革命等通称均返回对应事件；通称字面不再需要出现在标题中。
- **B-02 通过**：1776 窗口筛选 UK→1、US→4、US+war→2、再选重要度 5→0（筛选空态），清除恢复 5；过滤仅作用于事件流。
- 新筛选、三视角切换（英国/美国/跨大西洋）、“全部时间/当前窗口”（London 94 ↔ 1 ↔ 94）均通过；12 个 E2E 包括原 9 个回归。**历史疆域种子仍未补齐**：`territories.geojson` 0 要素，按用户允许的备选完成了三视角切换。
- 断网便携版：因账户非管理员未禁用系统网卡，改为进程级阻断（失效代理 `127.0.0.1:9`、DNS `MAP * ~NOTFOUND`、禁用后台网络）。便携版实际启动后：初始 1700 窗口/1 条事件/16 关键地点；地图缩放 2.470→3.470；1776 预设窗口正常、播放约 450ms 后暂停并冻结窗口推进；搜索 Boston Tea Party 打开详情并跳转 1773-12-16；London 地点面板 94/1/94；0 console/page error，非本地资源 0，日志无 `[network-guard]`，正常退出无残留。**限制：未做系统级拔网线/禁网卡测试。**

### source_url / verified 真实性
- 373 条全部有非空 `source_url`、`source_title`、`source_status`；缺 `source_url` 0；格式/主机校验通过；**seed 373、verified 0，无伪 verified**。
- 新增 30 条全部 seed；通用搜索索引核对标题时发现并修正了两处规范条目标题（`Great_Boston_Fire_of_1760`、`Cocoanut_Grove_nightclub_fire`），重新生成数据并复验。
- 本机至 Wikipedia/Wikimedia API 仍连接超时，无法完成全部 URL 的 HTTP 200 可达性测试；因此“无不可达 URL”不能在本机最终确认。下一批需在可访问网络环境做 URL/标题/内容核验，再逐条晋级 verified。

### 最终本地 exe（冻结，未推送/未发布）
- Setup：**88,785,275** 字节，SHA-256 `37e770a5ec98fc26d68905a7e6737f97433db64465ccd856c95b1657e879382b`
- Portable：**88,361,436** 字节，SHA-256 `5d67264143ebe0135d6da93c063b276dbcea1d7f0f0f91c48d6d9a7316509007`
- 两 exe `NotSigned`；`release/SHA256SUMS.txt` 已同步为上述两个值。重新打包会改变 NSIS 字节级哈希，以上是冻结时磁盘上的实际产物。

### 遗留问题与下一批建议
1. 历史疆域多边形仍是空种子：下一批补 2–3 个有 `valid_from/valid_to`、明确为示意/seed 的快照与窗口切换测试。
2. 来源核验仍是 0 verified：下一批先做 373 条 URL/标题可达性检查，再按重要度逐条核验前 20 条，禁止批量晋级。
3. 320 格仍有 184 个零格（OTHER 仅 1、BOTH 19、1991–2025 纯 UK/US war=0 等）：下一批补 15–20 条零格/跨大西洋条目；2020–2025 新增保持冻结。
4. D 级未做：低缩放隐藏 8 个次要标签、地点级代表点/单一落点、Montgomery bus boycott 英文同名、`active_from/active_to` 全 null；大宪章只作为 About 背景。
5. 1180×760 下筛选条占左栏高度，事件流滚动区约 135px；可选紧凑布局优化。
6. 本轮只冻结本地基线，未推送；GitHub v0.1.0 Release 仍是 343 事件的旧构建。下一批完成核验/疆域后可升版本、重新发布，并补做真实系统级断网测试。

## 数据治理与 schema 兼容升级 · 2026-12-26

### 范围
- 本阶段**不新增事件、不重写 UI、不批量生成内容**：事件仍 **373**、地点 **137**、关键地点 **16**；UK 162 / US 191 / BOTH 19 / OTHER 1；`seed=373`、`verified=0`；缺 `source_url=0`。唯一 URL 368 个，全部 `en.wikipedia.org`。
- 只升级 schema/生成器/校验链并补充治理文档；UI 组件（`src/App.tsx`、`src/components/*`、`src/styles.css`）与 Electron 主进程/preload 未改动；依赖、版本、`package-lock.json` 未改。

### 本阶段变更文件（相对 b45eac4）
- 数据/schema：`data/events.json`；`scripts/build-data.mjs`（生成默认治理字段、支持第 12 项可选元数据对象并校验）；`src/types/historyAtlas.ts`（可选字段类型）；`src/lib/data.ts`（仅增加可选字段的兼容类型检查）。
- 校验：`scripts/lib/validateData.mjs`（可选字段/时间精度/伪 verified 检查）；新增 `tooling/validate-data.mjs`（本地离线治理校验）；`package.json`（新增 `verify:data:governance` 脚本）；`eslint.config.mjs`（tooling 的 Node 全局）。
- 测试：新增 `tests/unit/governance.test.ts`；`tests/unit/dataLoader.test.ts`（旧格式兼容 + 非法可选字段拒绝）。
- 文档：新增 `docs/DATA_GUIDE.md`；更新 `README.md`、`data/README.md`、`docs/DATA_PROVENANCE.md`、`docs/ACCEPTANCE.md`（§12）、本文件。

### 新增可选字段（全部向后兼容）
- 新增：`date_precision`（`day|month|year|era`）、`subcategory`、`context_zh`、`significance_zh`、`key_people[]`、`tags[]`、`related_event_ids[]`、`source_publisher`、`verified_at`；已有 `title_zh/title_en`、`date_start/date_end`、`category`、`importance`、`summary_zh`、`source_url/source_title`、`source_status` 保留。
- 当前 373 条均带全部新键：`date_precision:"day"` 373；`source_publisher:"Wikipedia"` 373；`verified_at:null` 373。`subcategory`/`context_zh`/`significance_zh` 全为 `null`，`key_people`/`tags`/`related_event_ids` 全为 `[]`（未人工编辑，不冒充已填充内容）。
- 旧数据缺少全部新字段仍通过旧生成数据校验和 app loader；错误类型（如 `date_precision:"century"`、`related_event_ids` 悬空/自引、`seed` 带 `verified_at`、`verified` 缺 `verified_at`、仅 Wikipedia 的 `verified`）会被拒绝。`scripts/build-data.mjs` 支持旧 11 项元组及可选第 12 项元数据对象。
- 新指南：`docs/DATA_GUIDE.md`，包含来源优先级（官方档案/公共领域/Wikidata/Wikipedia/OpenHistoricalMap）、核验规则、禁止编造、去重、时间跨度/精度规则、字段字典与变更流程。

### 来源复核与真实性（2026-12-26）
- 全量事件：373 个、368 个唯一 `source_url`，空/缺失 0、格式非法 0；全部 `https://en.wikipedia.org/wiki/...`（`source_publisher="Wikipedia"`），属可信公共参考但只是 T3；**没有新增或伪标 verified**。
- 本机抽查 10 个 URL 做 4.5s HTTPS HEAD：10/10 超时；`en.wikipedia.org` DNS 可解析，对照组 `nationalarchives.gov.uk` 返回 200 → 本机到 Wikipedia 链路不可用，无法确认页面实时可访问；全部保持 `seed`、`verified=0`；`verified_at` 非空 0。
- `places.json` 137 条不含 `source_url` 字段（其坐标/别名来源未在本轮新增），不适用 URL 可达性检查；列为数据治理遗留。

### 本地校验与最终命令
- `npm run data:build`：0（`Wrote 373 events, 137 places, 16 key places.`）。
- `node tooling/validate-data.mjs` / `npm run verify:data:governance`：0；`events=373; places=137; key_places=16`；重复 id 全 0；source_url 缺失 0、格式非法 0、唯一 368、host `en.wikipedia.org:373`；`seed=373`；`date_precision=373/373`；最少关键地点事件 5；日期范围 `1600-12-31..2025-11-04`。
- `npm run verify:data`：0（原产品级结构/覆盖/关键地点/预设年/URL 底线检查继续通过）。
- `npm run lint`：0（`eslint . --max-warnings=0`，含新 `tooling/validate-data.mjs`）。
- `npm test`：**首轮** unit 45 通过，E2E 11 通过 + 1 个原有 resilience 用例失败（`electronApplication.evaluate` 执行上下文被导航销毁：`tests/e2e/resilience.spec.ts:62`，加载失败→重试恢复）；**立即全量重跑退出码 0**：Vitest **45（7 文件）** + Playwright Electron **12**（42.4s）。该失败与本次 schema/UI 无关，列为既有 E2E 偶发（flaky）待加固，不能宣称零波动。
- `npm run build`：0；Vite 5.4.21 `5.32s`；产物 JS **1,027.98 kB**（gzip 290.85），CSS 123.02 kB（gzip 21.59），HTML 0.78 kB；新增 schema 元数据使 JS 略增。
- 本轮**未运行 `npm run dist:win`**，未重新生成/签名 exe；`release/` 中仍是上一阶段冻结的 Setup/Portable（旧数据快照不含新字段，UI 行为相同）。按本轮“只做治理/兼容升级”要求仅重跑 lint/test/build。

### 遗留与下一批
1. 全部 373 条仍 `seed`；需在能访问 Wikipedia 或 T0/T1 的网络环境逐条核验后，仅对人工确认条目填写 `verified_at` 并改 `verified`；Wikipedia 单独不得晋级（规则与校验器已落实）。本阶段没有增加任何 `verified`。
2. `subcategory`、`context_zh`、`significance_zh`、`key_people`、`tags`、`related_event_ids` 仍是空默认，需编辑分批人工补充，禁止批量模型生成或填随机值。
3. `places.json` 尚无 `source_url`/坐标精度元数据；历史疆域 `territories.geojson` 仍为空；后续单独 schema 阶段处理。
4. 新增非 Wikipedia 的 T0/T1 来源需要随后 UI 阶段调整外链白名单/详情来源文案；本轮只做 schema 与本地校验，不扩宿主。
5. 既有 resilience 重试恢复 E2E 首轮偶发失败，下一批可加固导航等待/上下文重建；本轮未改 UI/测试行为，只记录并重跑通过。
6. 未推送、未运行 dist:win / Release 重建；发布需在后续阶段重新打包并更新验收哈希。

## 基线收口：schema 基线重打包与断网 portable 冒烟 · 2026-12-26

- 起点为提交 `6a4c9af`；按“只收口、不补新内容”执行：**未新增事件、未批量填写 `context_zh`/`significance_zh`、未改 UI 与 schema 字段**；新包仍为 373 事件 / 137 地点 / 16 关键地点，全部 `seed=373`、`verified=0`。
- **最终命令一次通过**：`npm run lint` 0；`npm test` 0（Vitest **45** + Playwright Electron **12**，43.8s）；`npm run build` 0（Vite 3.51s，JS 1,027.98 kB）；`npm run dist:win` 0（electron-builder 26.0.20，x64 Setup+portable）；`npm run verify:packaged` 0（`ok=true, isPackaged=true, events=373, places=137, keyPlaces=16, countryFeatures=177, consoleErrors=0, pageErrors=0`）。本轮 `npm test` 没有复现上一阶段的 resilience 偶发失败。
- 新生成 `release/AngloAmericanHistoryAtlas-Setup.exe`：**88,787,934 字节**，SHA-256 `b8478613a46ecb3aa39bdf77f486285ce91caa31f77ddfd654ad64b47eb42b90`（14:52:50）；`release/AngloAmericanHistoryAtlas-portable.exe`：**88,364,092 字节**，SHA-256 `05b713c397d194b3a9d2a2155a4f128c0170944e41b3c6b53decdbf8476445db`（14:52:52）。两 exe `NotSigned`，`release/SHA256SUMS.txt` 已同步为以上最终哈希。
- **新 portable 断网冒烟通过**（进程级失效代理+DNS 阻断；非管理员未禁用网卡）：默认 1700/1 条/16 关键地点，地图 zoom 2.470→3.470；1776 跳转 5 条、播放约 450ms 后暂停冻结；筛选 UK→1、US→4、US+war→2、importance=5→0 空态、清除恢复 5；搜索 Boston Tea Party 打开详情并跳 1773；London 全部 94 ↔ 当前窗口 1 ↔ 全部 94；0 console/page error、0 非本地资源、0 `[network-guard]`；stub 退出/端口关闭/无残留。
- **新 schema 读取确认**：便携版 preload IPC 读到 373 事件 / 137 地点，373 条全部具备 9 个新可选字段（`date_precision:"day"`、`source_publisher:"Wikipedia"`、`seed=373`、`verified=0`、`verified_at:null`、缺 `source_url=0`）。主进程日志 `dataDirectory` 为解包目录下 `\\AngloAmericanHistoryAtlas-portable\\resources\\data`；其中 `events.json` 实测 373 条、SHA-256 `93828ac0ca6512e740f1c5d7172240e0f6a399fa76a37276cecc3d271dd6e265`，与工作区数据文件完全一致。
- 遗留（详见 `docs/ACCEPTANCE.md` §13）：`context_zh`/`significance_zh`/`subcategory`/`key_people`/`tags`/`related_event_ids` 仍为空默认，等待人工审核清单；全部 373 条仍 seed、无伪 verified；历史疆域/地点来源字段未补；exe 未签名、未推送/未发新 Release（远程 v0.1.0 仍是旧 343 事件资产）。上一阶段 resilience E2E 偶发项本轮未复现但仍作为已知 flaky 观察。

## 事件地点强调缩放 · 2026-12-26

### 变更文件
- 新增 `src/lib/eventFocus.ts`（聚焦缩放/时长/触发纯函数）、`tests/unit/eventFocus.test.ts`（6 用例）。
- 修改 `src/App.tsx`（事件聚焦开关状态与播放扫描触发、自动暂停/选中事件/聚焦时序、脉冲清理）、`src/components/AtlasMap.tsx`（可变时长 camera easeTo、关键地点闪烁与事件圆点回退、诊断 data 属性）、`src/components/Timeline.tsx`（`聚焦` 开关）、`src/styles.css`（开关样式与两轮闪烁 keyframes）、`tests/e2e/atlas.spec.ts`（+2 个聚焦 E2E，原纯播放速度用例显式关闭聚焦隔离变量、事件点选后的 zoom 期望更新为 7.0）。
- 文档：`README.md`、`docs/ACCEPTANCE.md`（§14）、本文件。**数据/ schema 未变**：仍 373 事件 / 137 地点 / 16 关键地点、`seed=373 / verified=0`；没有批量补 `context_zh`/`significance_zh` 或新增事件。

### 已实现行为
- 时间轴底部新增 `聚焦` 开关（`event-focus-toggle`，默认开）。开启时播放推进到下一条事件的 `date_start`：**时间轴自动暂停并停在事件当天、打开事件档案、镜头移到事件城市并放大到 7.0 级**；事件地点是 16 个关键地点之一时，该地点的金点与标签**精确闪烁两次**（CSS `animation-iteration-count:2`）。即使事件不在关键地点（137 条），也改为闪烁该事件自身圆点两次，不会错误闪别的地点。
- 倍速联动：0.25×/1×/4× 下平移时长为 **3600/900/225 ms**、单次闪烁为 **1680/420/105 ms**（每次固定两次）。触发扫描按原播放倍速推进；到终点自动暂停后再次播放从 1600 重新扫描。
- 已停在事件日再次播放不重复触发同日事件；同日多事件取重要度最高者；不追溯触发开始日早于当前播放点的事件。手动点选事件在开关开启时也走同一暂停/聚焦/闪烁路径，关闭时保留原有详情/定位行为。
- 开启开关时候选事件自动打开详情；关闭时自动播放经过事件不打开详情、不暂停、不移动、不闪烁。开关为会话级（重启回默认开启，未持久化）。

### 验证结果
- `npm run lint`：0（0 warning）。
- `npm test`：0——Vitest **8 文件 / 51 用例**全过（新增事件聚焦 6 用例）；Playwright Electron **14 用例**全过（52.4s；新增 2 个聚焦用例，分别 5.0s / 6.2s）。
- `npm run build`：0——Vite 5.4.21 `3.54s`；JS **1,031.21 kB**（gzip 292.03）、CSS **125.07 kB**（gzip 21.92）、HTML 0.78 kB。
- 1× 实测：从默认 1700-01-01 空格播放后到 1700-05-12 自动停；“Death of John Dryden”，地图最终中心 `-0.1278,51.5074`、zoom `7.000`，关键地点 London 动画 `2` 轮、`0.42s`、平移 900ms；闪烁后自动移除类。关开关后 4× 跨过后续事件仍持续播放、不自动暂停/聚焦。
- 倍速实测：4× 触发属性 pan/flash=`225/105ms`，0.25× 从 1939 预设首次事件触发为 `3600/1680ms`、实际动画 `1.68s ×2`；搜索 Shakespeare（非关键地点）时回退为 `event-marker-shakespeare-death` 的两次 `event-focus-marker-flash`，`data-last-focus-target="event-marker"`。
- 布局探针：1466×903 与 1168×726 均无页面溢出，三组时间轴控件在右边界内（聚焦开关 44px）；已生成项目外截图 `_tooling/content-shots/event-focus-{toggle,flash,landed}.png` 人工查看。

### 遗留
1. **本轮未运行 `npm run dist:win`**：`release/` 的 Setup/portable 仍是 §13 重打包版本，不含本次事件聚焦功能；正式分发前必须重新打包、复验并刷新哈希。
2. 聚焦开关为会话级，不跨重启保留；若需长期偏好可后续写入用户配置。
3. 自动触发只在播放向前穿过事件 `date_start` 时发生；不追溯触发当前点之前已开始的事件，同日次要事件不重复停表（避免循环）。当前无 `date_precision` 非 day 事件，未来若使用 month/year/era 需按归一化 `date_start` 语义验证触发点。
4. 其余既有遗留不变：全部 373 条 seed、verified 0；历史疆域空；可选叙事字段未批量填写；远程 Release 仍为旧 343 条资产。

## 事件聚焦版最终重打包与覆盖安装 · 2026-12-26

- 基于提交 `5447921`（事件地点强调缩放）重新运行完整链，日志在项目外 `_tooling/event-focus-release-logs`：`npm run lint` 0；`npm test` 0（Vitest **51** + Playwright Electron **14**，50.5s）；`npm run build` 0（Vite 3.23s，JS 1,031.21 kB / gzip 292.03、CSS 125.07 kB / gzip 21.92）；`npm run dist:win` 0；`npm run verify:packaged` 0（`ok=true, isPackaged=true, 373/137/16/177, consoleErrors=0, pageErrors=0`）。
- **新最终产物**：`release/AngloAmericanHistoryAtlas-Setup.exe` **88,788,995 字节**、SHA-256 `210b977aab6752958a3363aea49f3eccde4897b4aab505618cbb079303f6da4d`（15:24:34）；`release/AngloAmericanHistoryAtlas-portable.exe` **88,365,255 字节**、SHA-256 `3394a869e2b593f664152a7ffda0a3b4311737d2ccfb768336292c14355d84ee`（15:24:35）。均 `NotSigned`，`release/SHA256SUMS.txt` 已刷新。
- **已覆盖安装到截图中的目录**：`Setup.exe /S` 退出码 0；`%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas\AngloAmericanHistoryAtlas.exe` mtime **2026-12-26 15:24:30**、大小 210,221,568 字节、SHA-256 `946c95dda4aed09e55e2afdf3d409d8cdeb730225d0b8291547486818f4eba65`，与 `release/win-unpacked` 的 exe 哈希相同。对已安装 exe 运行 `scripts/verify-packaged.mjs` 退出码 0（373/137/16/177，0 报错）。
- **已安装 exe CDP 聚焦冒烟**（隔离 profile、进程级断网，退出码 0）：`event-focus-toggle` 存在且默认开；空格从 1700 播放 → 自动停在 1700-05-12 “Death of John Dryden”，London 关键地点 `.key-place-dot` 动画 `event-focus-dot-flash`、**2 次**、0.42s、pan=900ms，地图中心 `-0.1278,51.5074`、zoom 2.470→**7.000**；关闭开关后 4× 跨过后续事件仍播放（窗口至 1702-02-04..1703-02-03）、无详情、地图保持 zoom 2.470、最后聚焦事件未变；console/page error 0、非本地资源 0、`[network-guard]` 0；子进程正常退出。
- **新 portable 在失效代理/DNS 阻断下同样通过聚焦冒烟**（退出码 0）：同样的暂停/档案/动画 2×0.42s/pan900/中心/zoom7.000/关开关继续播放结果；0 错误、stub 退出无残留。两条路径的日志 `dataDirectory` 分别指向安装目录或临时解包目录的 `resources\data`，其中 `events.json` 均为 373 条且 SHA-256 `93828ac0ca6512e740f1c5d7172240e0f6a399fa76a37276cecc3d271dd6e265` 与工作区一致；`allHaveOptionalFields=true`、`seed=373`、`verified=0`。
- 文档：`docs/ACCEPTANCE.md` §15（完整命令、哈希、覆盖安装与冒烟）、`README.md` 顶部状态、本文件。仍为 373 事件 / 137 地点 / 16 关键地点，数据未新增或改动；无版本升级、未推送/重打 Tag/上传 Release（远程 v0.1.0 仍是旧 343 条资产）；exe 仍未签名。

## 事件自动聚焦 v2：自动恢复、地图接管与同日分组 · 2026-12-26

### 范围与实现
- 只改事件自动聚焦相关状态机、地图相机、动画与测试；未重写 UI、未改数据/schema（仍 373 事件 / 137 地点 / 16 关键地点、seed=373、verified=0）。手动点击事件/关键地点、搜索、事件流筛选、视角切换保持原行为。
- 修改 10 个路径：`src/lib/eventFocus.ts`（新 timing/clamp、顺序 schedule、整组触发/主事件、相机 plan/fitBounds/回退）、`src/App.tsx`（token 化 flying→flashing→dwelling→auto-resume 状态机、handledEventIds/lastFocusedEventId、用户接管/开关取消、手动导航重置）、`src/components/AtlasMap.tsx`（阶段相机锁 handlers/按钮、map.stop、flyTo/fitBounds、全组同帧闪烁）、`src/components/Timeline.tsx`（开关 title 更新）、`src/styles.css`（动画默认值 350ms、disabled 样式）、`tests/unit/eventFocus.test.ts`、`tests/e2e/atlas.spec.ts`、`README.md`、`docs/ACCEPTANCE.md`（§16）、本文件。
- **自动循环**：自动播放命中下一个未处理自然日 → 暂停并打开组内重要度最高的事件档案 → `flyTo`/`fitBounds` 飞行 → 同组所有事件圆点+对应关键地点同帧闪 2 次 → dwell 停留 → 自动恢复播放 → 继续下一组。触发时把整组事件 id 写入 `handledEventIdsRef`/`lastFocusedEventId`（handled 计数与组 id 暴露在 app-root data 属性），早于 timer；同一事件在向前自动播放中不重复触发。
- **参数**：1× fly **1000 ms** + flash **350 ms ×2** + dwell **600 ms** = **2300 ms**；按倍速 n：fly clamp(1000/n,200,1500)、flash clamp(350/n,120,350)、dwell clamp(600/n,200,800)。0.25×=1500/350/800（总3000 ms）；4×=250/120/200（总690 ms）。每阶段单独 token 化 timeout，旧 timer/token 不生效；自动恢复不依赖 map 回调。
- **用户优先**：自动暂停/强调中点击播放键或按空格 → 取消剩余强调与自动恢复 timer、释放地图锁、立即按用户操作继续；关闭开关 → 立即取消当前聚焦/自动恢复、解锁、保持暂停；关闭时手动播放不再自动聚焦。
- **相机接管**：仅自动聚焦 `flying`/`flashing` 阶段禁用 MapLibre dragPan/scrollZoom/boxZoom/doubleClickZoom/touchZoomRotate 及地图缩放/复位/视角按钮，并 `map.stop()` 清惯性；进入 `dwelling` 即恢复、取消/关闭也立即释放并中止飞行。手动事件/地点/搜索不进入该独占锁。
- **同日分组**：自然日整组（importance 只选主档案，不丢成员）；同坐标/极近（<0.03°）回退城市 flyTo zoom **8**；普通多城市 fitBounds（padding **100 px**、maxZoom **8.5**、最小跨度 **0.08°**）；跨大西洋宽组（lon≥60°或lat≥26°，且在 `[-129,24]..[4.5,60]` 内）使用固定大西洋总览 fitBounds；组内全部事件标记+关键地点同帧闪 2 次。

### 验证
- 日志 `_tooling/event-focus-v2-release-logs`：`npm run lint` **0**；`npm test` **0**（Vitest **57**（8 文件）+ Playwright Electron **17**（13 atlas + 4 resilience），**1.3m**）；`npm run build` **0**（Vite **3.49s**；JS **1,036.53 kB** / gzip 293.86，CSS **125.25 kB** / gzip 22.01）；`npm run dist:win` **0**；`npm run verify:packaged`（unpacked + 已安装）均 **0**（373/137/16/177，0 报错）。
- 新增/改写 E2E（均通过）：自动循环/真实拖拽锁定/二段相机与闪烁/自动恢复再命中 yale-founded（9.4s）；0.25× 按钮取消并在旧 deadline 后仍播放、空格手动暂停恢复（8.1s）；真实 Gettysburg 同日 2 事件整组、zoom8、回退 flyTo、两圆点+关键地点同帧闪 2 次（4.4s）；IPC fixture 同日 London+Philadelphia 跨城市触发 **fitBounds**，4 个目标同时闪、两点均在视口内（5.9s）；强调中关闭开关立即解锁且不自动恢复（7.1s）。原 8 个 atlas + 4 resilience 全通过；关闭开关的播放测试断言跨事件不暂停/不聚焦/不闪。
- 单测 `eventFocus.test.ts` 12 用例：倍速/clamp（含 8×、0.1×、0/负值）、schedule 自动恢复边界、整日分组、handledEventIds 去重循环、同日重要度主事件不丢其他成员、同坐标/近坐标回退、fitBounds 最小跨度与 padding/maxZoom、大西洋总览。
- **最终产物**：Setup **88,790,930 字节** / SHA-256 `1bbdda35a2b928fc818423f7624177518077d487329812170eac5e77a7f487b9`（15:50:10）；portable **88,367,089 字节** / SHA-256 `25e88e46cf19c252fd63f7c72ab85ffc82a3ae61dc162505090c258f285016ce`（15:50:12）；已安装 exe mtime **15:50:08**、SHA-256 `7e87ab41ca466bad204aebdc50c1f72767106b03bdfd82d721adf21809a7d708`（与 win-unpacked 一致）。`release/SHA256SUMS.txt` 已同步；两 exe `NotSigned`、版本 0.1.0。
- 已安装 exe 与新 portable 的断网 CDP 冒烟均退出码 0：flying 时 playing=false/locked/缩放按钮禁用，真实拖拽后仍落在 London/zoom7；动画 2×0.35s、pan1000/flash350；dwelling 解锁且闪烁类消失；自动恢复 playing=true 并继续命中 yale-founded（handled2）；第二次 flying 关闭开关 → idle/保持暂停/解锁/窗口冻结；之后关闭状态下手动空格可恢复播放。console/page errors 0、非本地资源 0、`[network-guard]` 0；各自 `resources\data` 哈希同工作区；子进程正常退出。

### 已知限制
1. handledEventIds 只在手动时间导航（滑块/预设/箭头/搜索事件/到终点重播）时重置；单纯暂停/继续或开关 off→on 不重置。自动触发只向前穿过 `date_start`，不追溯当前点前已开始的区间事件。
2. 强调周期的 fly/flash/dwell 以触发时 speed 捕获，中途改速只对下一组生效；本轮未做中途重算。
3. fitBounds 的 0.03°/0.08°/100px/maxZoom8.5 与大西洋总览为固定策略；跨日期变更线/全球多点未特殊处理。跨城市同日 E2E 使用仅测试内 IPC fixture，工作区数据未改；真实数据同日组仍是 Gettysburg 同坐标。
4. 开关仍为会话级；exe 未签名、未推送/未重打 Tag/未上传 GitHub Release（远程 v0.1.0 仍是旧 343 事件）；离线烟测为进程级阻断，未禁用系统网卡；数据未改，373 条全部 seed/verified 0，历史疆域等既有遗留不变。

## 标记定位与重合渲染 bug 修复 · 2026-12-26

### 根因与修复
- **根因 1**：旧 `.event-marker.is-focus-flash` 把含 `transform: scale()` 的脉冲动画直接加在 MapLibre Marker 根节点，覆盖了 MapLibre 用于定位的内联 `transform: translate(...)`，动画期间 marker 掉到地图容器原点（左上角）；动画后/关键地点子元素脉冲不受影响。**修复**：事件 marker 脉冲移到子元素 `.event-marker-pulse`，根节点不再有任何 transform animation；关键地点继续用 `.key-place-dot/.key-place-label` 子元素；所有 DOM marker 继续由 `maplibregl.Marker.setLngLat` 投影定位（move/zoom/resize/fly/fit 自动同步）。单事件 marker offset 改 `[0,0]`，仅多个非 key marker 同 place 时才用径向 offset。
- **根因 2**：旧实现对 `windowEvents` 每个事件都无脑建独立 `.event-marker`，关键地点又建常驻 marker，London 等事件出现金点+红点双点；也没有距离吸附/同日同城聚合。**修复**：新增 `src/lib/mapMarkers.ts` 单一 marker model：`resolveEventCoordinates`（事件有效坐标→place 有效坐标→null）、`findAssociatedKeyPlace`（优先 place_id 对应关键地点，否则 15km 可配置阈值最近关键地点）、`buildWindowMarkerModel`（关键地点/15km 吸附事件只进关键地点主标记与计数角标，不建独立点；非 key 事件保留独立 event marker；同一非 key place+自然日多事件合成一个 `event-cluster` 主标记；无效坐标入 `skippedEventIds` 不渲染，`AtlasMap` 用 `safeLog('warn','map',...)` 记警告）。
- `AtlasMap` 重新接入 model：关键地点 marker 加计数角标（`place-count-<id>`、`data-window-event-count/ids`、`is-selected` 可来自关联事件）、非 key 独立/cluster marker 以 `markerId` 做 diff/清理并每次 `setLngLat`；flash effect 通过同一个 `eventTargets` 找主 marker 并去重，所以合并后不会多闪一个点。关键地点 marker 增加 priority/active/selected z-index，修复低缩放 London 主标记被 Cambridge hit-area 拦截的问题。
- 仅改标记/强调层与测试：事件流、筛选、搜索、详情、计数、时间轴、自动恢复 token 状态机未改。数据文件/schema 未改，仍 373 事件 /137 地点 /16 关键地点、seed=373/verified=0。`scripts/verify-packaged.mjs` 与 `tests/e2e/atlasApp.ts` 的就绪等待改等 `key-place-*` 并断言默认无独立 event dot。

### 验证
- 日志 `_tooling/markerfix-release-logs`：`npm run lint` 0；`npm test` 0——Vitest **9 文件 / 68 用例**（新增 `tests/unit/mapMarkers.test.ts` 11 例：坐标/回退/非法跳过/15km 可配置阈值/同城吸附/同日同城聚合）；Playwright Electron **20 用例**（16 atlas + 4 resilience，1.7m）全部通过。首次完整跑时旧 resilience 重试恢复用例出现一次已知 `electronApplication.evaluate` 导航上下文销毁 flake；单独 resilience 4/4 通过，随后完整 `npm test` 20/20 通过，flake 留档 `test-first-flake.log`。
- `npm run build` 0（Vite **4.78s**；JS **1,041.58 kB** / gzip 295.41，CSS **126.06 kB** / gzip 22.19，HTML 0.78 kB）；`npm run dist:win` 0；对新 unpacked 与覆盖安装后的 exe `verify:packaged` 均 0（373/137/16/177，0 报错）。
- 新增/更新 E2E 通过：Nottingham 真实坐标脉冲（pulse 动画 2×0.35s、root animation none、落点与 stage 中心误差<2.5px、关闭详情后点击 marker 仍打开详情）；London 单主标记/角标/零相邻事件点；快速切换 5 个 UK/US 事件每次仅一个当前 flash、最终无残留；自动聚焦循环、手动按钮/空格取消、关闭开关、Gettysburg 同日主标记聚合、跨城市 fitBounds 组仍通过。原 16 atlas 回归全部通过。
- **最终产物**：Setup **88,792,370 字节** / SHA-256 `99c385bd4513827b8c370fccd18be74b10821ff5e5f87d477eca6eb4a18bd60a`（16:26:25）；portable **88,368,630 字节** / SHA-256 `a9324f89622e7b1954b8be7c17507ad05351d05f44873aae55d3ada4341d8e1e`（16:26:27）；已安装 exe mtime **16:26:22**、SHA-256 `5716ea3cd705e4a24681c7b786e350eee157d3a298c7686fe06eca2079b62af5`（与 win-unpacked 一致）。`release/SHA256SUMS.txt` 已同步；两 exe 仍 NotSigned、版本 0.1.0。
- 已安装 exe 与新 portable 断网 CDP 冒烟均 0：默认 London 主标记脉冲 2×0.35s/pan1000/flash350、落点 London/zoom7；dwell 解锁自动恢复、再次命中 yale-founded（handled2）；关闭开关取消后解锁并保持暂停；关闭状态空格可恢复播放；console/page errors 0、非本地资源 0、`[network-guard]` 0；`resources\data` 哈希同工作区；子进程正常退出。

### 已知限制
1. 15km 吸附只改地图渲染：关键地点角标计数包含被吸附的附近 place_id 事件（共 7 条：harvard-founded、putney-debates、royal-observatory-greenwich、louise-brown-ivf、dolly-sheep-born、facebook-founded、curiosity-lands-mars），但原有地点面板仍按精确 place_id 列出（例如 London 仍 94 条）。这些事件仍在事件流/搜索/自身地点搜索中可打开；未改面板列表/计数语义，作为下一批可选统一项。
2. 非关键地点同日聚合仅对相同 place_id+date_start；非 key 同 place 不同日期仍各自独立 marker（沿用径向 offset 摆位）；15km 阈值可经 helper 参数配置，未加 UI 设置。
3. 当前数据所有坐标有效；无效数据的跳过与警告由单测/代码路径覆盖，未造无效真实数据。自动聚焦 schedule/handled 重置、开关会话级、未签名 exe、未推送发布等其他遗留同 §16.5/§17.5；未改数据内容。

## 自动聚焦“系统暂停 / 用户暂停”冲突修复 · 2026-12-26

### 根因与状态机
- 旧实现只有 `playing` boolean，autoFocusPaused 是 `playing=false + autoFocusPhase` 的隐式组合。自动聚焦时时间轴已暂停，旧 `handleTogglePlay` 却先 `cancelAutoFocus()` 再 `togglePlay()`，把暂停反转为播放，于是用户在聚焦暂停中按 Space/暂停按钮会直接跳过强调并推进下一事件；UI 同时显示 Play 图标和泛化的“Space 播放 / 暂停”。
- 新增纯模块 `src/lib/playbackState.ts` 明确三态 `playing` / `autoFocusPaused` / `userPaused`：`getPlaybackMode(playing, autoFocusPhase)`、`transitionPlaybackMode`、`getPlaybackTogglePlan`、`PLAYBACK_MODE_TEXT`。`toggle` 在 playing/autoFocusPaused 都转 userPaused，仅 userPaused→playing；`autoFocusStart` 仅 playing→autoFocusPaused；`autoFocusResume` 仅 autoFocusPaused→playing（userPaused 上无效）；`autoFocusCancelled/focusDisabled` 只把 autoFocusPaused→userPaused；manualNavigation 永远→userPaused。只有 userPaused 的 toggle plan 才 `play`，其余 `pause`。
- `App` 用 `playbackModeRef` 同步跟踪即时模式（同 task 连续 Space 也读取最新值）；`handleTogglePlay` 依 plan 先 cancel 再显式 `pause()` 或 `play()`。`useTimeline` 新增幂等 `play()`（不再仅靠 toggle 布尔反转）。`beginAutoFocusGroup` 只允许从 playing 进入；自动恢复末步同时校验 enabled/token/session/playing/autoFocusPaused 后才转 playing、idle 并 `play()`；取消/用户接管继续清 token/timer/session/pulse 并 `map.stop()`。手动选择、搜索、滑杆、方向键、关闭开关按各自规则转 userPaused 或保持 playing。
- UI：根节点/Timeline/按钮加 `data-playback-mode`；状态徽标精确显示“播放中” / “事件聚焦暂停中 · 即将继续” / “已手动暂停 · 当前事件锁定”；autoFocusPaused 按钮显示 Pause 图标、`is-auto-paused`、aria“锁定暂停，停止自动继续”和明确的 title，只有 userPaused 显示 Play 图标；userPaused 追加可见提示“再按空格 / 播放继续”（`playback-state-hint`）；空格提示随态变为“暂停” / “锁定暂停（不恢复）” / “播放 / 继续”；AboutDialog 的 Space 说明同步更新。Esc 仍仅关面板；方向键仍跳年并 userPaused；未改地图/标记/事件流/筛选/详情/关键地点面板逻辑，数据/schema 未动。

### 验证
- `_tooling/pausefix-release-logs`：`npm run lint` 0；`npm test` 0——Vitest **10 文件 / 74 用例**（新增 `tests/unit/playbackState.test.ts` 6 例覆盖三态、toggle/resume/cancel/manualNavigation 转移及锁定→恢复后 handled 去重）；Playwright **21 用例**（17 atlas + 4 resilience，1.8m）全过；`npm run build` 0（Vite 3.42s；JS 1,043.44 kB / gzip 296.06，CSS 126.51 kB / gzip 22.30，HTML 0.78 kB）；`npm run dist:win` 0。
- 新增 E2E `Space locks auto-focus pause; only the next explicit Space resumes to the next unhandled event`（9.9s）：playing 中 Space→userPaused 且越过事件日期 handled 仍 0；随后命中 John→autoFocusPaused 文案/Pause 图标/锁定提示验证；Space 锁定→idle/userPaused、John 详情/handled1/lastFocused 保留、解锁、pulse0；等 2.7s（超过 1× 2300ms 恢复期限）window/slider/center/zoom 完全不变；再 Space 才播放并命中 yale-founded（handled2，不重触发 John）；同一 task 连按 2 次 Space：autoFocusPaused→userPaused→playing，最终 playing/idle、handled2、随后 anne-accession（handled3）；同一 task 连按 3 次 Space 最终 userPaused/idle/handled3，等 1s 冻结；Esc 关面板不改状态、ArrowRight 跳年仍 userPaused 且 handled 归零。
- 改写 `manual button/Space during emphasis locks the event; only userPaused resumes`（8.2s）：0.25× flying 中点击按钮→idle/userPaused/aria false/解锁、John 详情保留；等 3.3s 超过旧 3s 恢复期限仍暂停且 window 不变；再 Space 才播放并推进，之后普通暂停/恢复继续正常；三态 icon/aria/shortcut 断言通过。`auto focus … loops`（11.9s）里第二次 Space 改断言锁定（userPaused、2.5s 冻结），再切关闭开关并显式 Space 恢复、验证普通暂停/拖拽/缩放；同日 Gettysburg 聚合/auto-resume（4.5s）、跨城市 fitBounds（5.8s）、关闭开关取消（7.1s）及所有手动/搜索/筛选/关键地点/标记回归均通过。
- **最终产物**：Setup **88,792,848 字节** / SHA-256 `1defa26b7027a89787f48a92b5f9c6f53a5017f8fee0306e787e22df0da7b169`（18:21:33）；portable **88,369,099 字节** / SHA-256 `7e4fc30f4735513620d52f85f9845d18272773ad4c247e745de6253ec92b80e8`（18:21:35）；已安装 exe mtime **18:21:30**、字节 210,221,568、SHA-256 `95b07938c4af42d93ecf4787aabd980a58a51b95ba360c34147f756b41f52dd2`（与 win-unpacked 一致）；两 exe 仍 NotSigned、版本 0.1.0。`Setup.exe /S` 覆盖安装 0；`verify:packaged` 对新 unpacked 和已安装 exe 均 0（373/137/16/177，0 报错）；`release/SHA256SUMS.txt` 已刷新。
- **断网 CDP 冒烟**：新 `_tooling/packaged-pause-smoke.mjs` 在已安装与 portable 均 0——初始 userPaused→Space 命中 John（autoFocusPaused 文案/锁定暂停文案）→Space 锁定 userPaused/idle/详情保留/handled1→等 2.8s 超过旧恢复期限 window/slider/center/zoom 完全冻结→再 Space 恢复至 yale-founded（handled2）→同 task 2 次 Space 最终 playing/idle、handled2、随后 anne-accession（handled3）→同 task 3 次 Space 最终 userPaused/idle/handled3 并 0.9s 冻结；console/page errors 0、非本地资源 0、`[network-guard]` 0、日志 packaged true、子进程退出。原 `_tooling/packaged-focus-smoke.mjs` 在已安装/portable 也仍 0（自动循环、关闭开关取消、恢复播放、离线 0 报错）。结果见 `_tooling/installed-pausefix-*.json` / `_tooling/portable-pausefix-*.json`。

### 已知限制
- 在飞行/闪烁途中锁定/用户接管会立即停止相机动画并清 pulse，视角停在锁定瞬间的当前投影，不补播未完成动画；当前整组已记 handled，只有 userPaused 下的显式 Space 才从下一未处理事件继续。
- 关闭自动聚焦开关时：playing 保持播放；autoFocusPaused 清计划并转 userPaused（保持暂停）；userPaused 不变。`handledEventIds` 在触发时先记整组、锁定不撤销；手动滑杆/步进/搜索/方向键仍按原规则重置去重。Esc 只关面板不改状态。≤1280px 响应式隐藏 `playback-state-hint` 的可见文字（状态徽标/按钮 title+aria/快捷键提示仍在），默认 1480px 可见。
- 本轮只改播放状态机、快捷键/按钮行为、自动恢复/取消路径、快捷键提示与必要样式；既有 schedule 参数/中途换速、地图 marker 15km 合并与地点面板差异、开关会话级、未签名 exe、未推送/未重打 Tag/Release、离线为进程级等限制沿用 §16.5/§17.5/§18.4。数据仍 373 seed / verified0，schema 未改。

## 历史疆域、动态周边标注与关键地点年代过滤 · 2026-12-26

### 实现
- **历史疆域（示意 seed）**：`scripts/sources/territories.mjs` 与 `placeHistory.mjs` 并入 `npm run data:build`；`data/territories.geojson` **60 features / 92,063 bytes**（远小于 2–3MB），覆盖 1600–2025 年逐年至少一个 active feature；全部 `source_status:"seed"`、Wikipedia 线索 URL、低饱和低透明度。新增字段完整 schema 见 `DATA_GUIDE.md` §11。时期包括 England/Scotland/Ireland（1649–1659 `england-commonwealth` 英格兰联邦）、Great Britain、United Kingdom、France/Spain/Portugal/Dutch Republic/Batavian/Netherlands/Sweden/Denmark–Norway/Denmark/Prussia/German Empire/Germany（冷战 West/East Germany）/Habsburg/Austrian Empire/Austria-Hungary/Austria/Russian Tsardom/Empire/USSR/Russia/Ottoman/Turkey/Poland–Lithuania/British India/India/Pakistan，以及 New France/New Netherland/British Colonies/British North America/New Spain/Spanish Florida/British Florida/Mexico/Dominion of Canada/Canada/US 1776/1783/1803/1819/1848/Union/Confederacy/1865+/Indigenous regions。
- **现代参考**：移除旧 USA/GBR 强高亮、`country-glow`/`focus-outline`；`countries-fill/outline` 改为低饱和；历史层开启时 opacity 0.08/0.22，历史层关时 0.42/0.56；`现代参考边界` 开关可隐藏。历史层用 setFilter 只渲染当前年份 & min/max zoom 的 feature，使用 feature 的 fill_color/fill_opacity/stroke_color，细虚线描边。
- **动态标签**：`src/lib/historicalMap.ts` 纯函数按年/缩放选标签；各政权标签取自 territory 的 name_zh/name_en + label_importance + min/max zoom，加上 BASE_MAP_LABELS（North Atlantic Ocean、Caribbean Sea、Gulf of Mexico、North Sea、Plymouth、Dublin、1624–1664 New Amsterdam）。全部为离线 DOM marker（无 glyph/font/tile 请求），先按标签重要度排序，再用投影矩形碰撞避开 key-place/event/pulse marker 和 UI 控件/可见标签；`z-index:2`、`pointer-events:none`，key marker≥5 / event 6 / 脉冲 10 永远在上层。`data-visible`/`data-collision` 可诊断；在 moveend/zoomend/resize/数据变化时重算。低缩放隐藏次要/peripheral 政权，放大后出现更多。
- **关键地点年代**：`places.json` 全 137 条新增兼容可选 `founded_year/active_from/active_to/historical_names[]`；16 个 key place 有 founded_year（London 43、Edinburgh 1124、…、New York 1624、Philadelphia 1682、Washington 1790、Chicago 1833、LA 1781、SF 1776、Jamestown 1607、Gettysburg 1786 等）。AtlasMap 只用当年代可见的 key places 建主 marker（1700 为 11，1654 为 10）；New York 于 1624–1664 标签显示“新阿姆斯特丹/New Amsterdam”，1700 后恢复“纽约”。搜索/地点面板/事件流/详情/计数仍全量 16 地点/373 事件。`buildWindowMarkerModel` 增加 `activeKeyPlaceIds`：隐藏 key place 的未来事件若存在会退化为独立事件 marker，不会消失。Plymouth/Dublin 是动态聚落标签，不是第17/18个 key place。
- **图例与开关**：Legend 新增三按钮（`map-layer-territories`/`map-layer-labels`/`map-layer-modern-boundaries`，默认 true，aria-pressed），`mapLayerPreferences.ts` 用 localStorage key `uk-us-history-atlas.map-layers.v1` 持久化，异常安全回退默认；新增“示意 seed”说明。点选多边形显示 `territory-note`（名称、起止年、polity_type、非精确边界/source_status=seed/来源待核、查看来源提示）不替换事件详情；空 territories fixture 显示精确提示“该年份暂无疆域快照，仅显示现代参考底图”。未改整体 UI、时间轴/聚焦/三态/事件流/筛选/搜索/详情逻辑。

### 验证
- 日志 `_tooling/historymap-final-logs`：`npm run lint` 0；`npm test` 0——Vitest **12 文件 / 92 用例**（新增 historicalMap 10、mapLayerPreferences 4，另 dataLoader/data/data governance/mapMarkers 增例）；Playwright **25 用例（21 atlas +4 resilience）全过，2.1m**；`npm run build` 0（Vite **3.54s**；JS **1,054.95 kB** / gzip299.99，CSS **130.86 kB** / gzip23.18，HTML0.78kB）；`npm run dist:win` 0；`npm run data:build` 0（60 territories）、`npm run verify:data` 0、`npm run verify:data:governance` 0。
- 新增 E2E：1654（2.3s，15 可见标签/10 key places、近代城市隐藏、England领土为 Commonwealth、New York 标签新阿姆斯特丹、无 UNITED KINGDOM/UNITED STATES/CANADA、无标签-marker 重叠、z-index）；历史快照 1776/1801/1861/1922/1991/2025（4.3s，逐年 territory ids/可见标签/无现代残留/无重叠；1654 UK 放大后 DUTCH REPUBLIC/NORTH SEA 出现、active territories 9→20；1776 US 放大）；点击疆域（3.2s，New France 示意说明且不打开事件详情；三开关关闭、重载后 localStorage 保持）；空 historical snapshot 提示（3.7s）。原 17 atlas +4 resilience 全部通过；1700 DOM key marker count 改 11（resilience/boot 同步）；1654 验证 New Amsterdam/无未来城市。
- **最终产物**：Setup **88,802,752 bytes** SHA-256 `4f2e05f81c7d5aac9d2c507c791bd898ae0952a4eaf49175863e1f7663010d6e`（19:21:30）；portable **88,379,014 bytes** SHA-256 `a295bdb36346edc5854a6ba03ca75ecfe4dabb82c48ef01894d480dd291a642d`（19:21:32）；安装 exe 210,221,568 bytes mtime19:21:28 SHA-256 `8f6f1e30341ed3fcec5db3d6e049fe727c0214e7630cfc4f0afdf5499dc97a3a`（等于 win-unpacked exe hash）；版本0.1.0/NotSigned；SHA256SUMS 已刷新；Setup /S 覆盖安装0；verify:packaged 对新 unpacked 与已安装 exe 0（373/137/16/177，console/page errors0）。
- **断网 CDP 冒烟**（隔离临时 profile、失效代理/DNS 阻断）：新 `_tooling/packaged-history-smoke.mjs` 在已安装和 portable 均0：初始1700 13标签/11 key places；1654 slider 后15标签/10 key places/active territory9/标签-marker 无重叠/England active为 england-commonwealth/New York标签新阿姆斯特丹；UK 放大 DUTCH REPUBLIC & NORTH SEA、active territory 20；点击 New France 弹出示意说明；关闭三开关后 attrs off、0 visible labels；reload 后 localStorage 保持开关 false/attrs off；console/page errors 0、非本地资源0、network-guard0、packaged:true、子进程退出。同 hash 的最终安装/portable exe 上 `_tooling/packaged-pause-smoke.mjs` 与 `packaged-focus-smoke.mjs` 亦都通过（自动恢复/闪烁/三态/暂停无回归；初始 keyPlaceCount 11）。结果 `_tooling/installed-historymap-final-smoke.json` / `_tooling/portable-historymap-final-smoke.json` 等。

### 已知限制
1. 所有历史多边形、动态标签、founded_year 均为示意 seed，非精确历史边界或已核验事实；按窗口起始日历年快照（date 字符串是年粒度示意，不是精确到日），选编遗漏小邦/殖民地内部边界/战争占领细节/许多去殖民局部；`parent_id` 可只是概念色系分组。现代 Natural Earth 仍是现代参考，不得混同为精确历史边界。
2. 标签是 DOM 文本+简单矩形碰撞而非 MapLibre glyph/symbol，锚点为避让可偏移（1654 英国标签在岛屿西/西南海面），低缩放会优先隐藏次要/peripheral 标签（France/Dutch 等 1654 default 不显示，UK 放大才出现）；碰撞只在 moveend/zoomend/resize/数据变化重算，动画途中靠 z-index 不遮 marker；未对字形/阴影做亚像素校验。默认 1654 15 个标签比旧静态 4 个更丰富但保持低对比度。
3. 仅 16 个 key place 有 founded_year 主要元数据，其余 121 个 place 的 founded_year/active_to 为 null/空数组；historical_names 目前实质只有 New York 新阿姆斯特丹（1624–1664）。Plymouth/Dublin 只是动态聚落标签，无 key-place 点击/事件列表。旧 key_places.json untouched；events/schema 未改。
4. 其余既有 schedule/handled 周期、15km marker 合并/地点面板差异、未签名 exe、未推送/未重打 Tag/Release、进程级离线验证等沿用 §16.5/§17.5/§18.4；本次没有新增外部字体/瓦片/glyph/网络 API。

## 历史地图视觉质量重构（v2）· 2026-12-26

### 本轮改动
- **告别粗块**：`countries.geojson` 升级 Natural Earth 1:50m（242 要素，3,083,490 bytes）；新增 dev-only 50m admin1（美国 51 州/特区 + 加拿大省，2,325,694 bytes）；`territoryDefinitions.json` 保留 61 个政权定义。`territories.mjs` 用 `polygon-clipping@0.15.7` / `polylabel@2.0.1` 对真实海岸线/州省轮廓离线 union/clip/dissolve，输出 **61 features / 10,166,401 bytes（约10.17MB）/ 120,624 顶点**，最小 feature 186 顶点（Portugal）；海岸线 land-only，英国/爱尔兰/法国/低地/西班牙/普鲁士/波兰-立陶宛/哈布斯堡/丹麦-挪威/瑞典等均不再是手绘凸包。1654 `england-commonwealth`、1664 前独立的 `british-colonies-1607`（排除 NY/NJ/DE）保留以避免同期 New Netherland 重叠；美国各阶段由真实州界分组。除低透明原住民 overlay 外，对 10 个检查年 active 对求交无 >0.03 平方度重叠。
- **配色/线型**：海 `#091826`+微径向层次；常驻暖石板陆底 `#2b3837`（不再暗蓝灰/暗黑）；英文/中文标签亮象牙/暖金+深色描边，海洋斜体淡蓝，聚落改深色药丸；英国陶土红/法国靛蓝/西班牙赭金/哈布斯堡琥珀/普鲁士钢灰蓝/荷兰暖沙橙/波兰-立陶宛玫瑰紫/瑞典钢青/丹麦挪威冰蓝灰/奥斯曼青绿/早期殖民地与原住民低饱和土色/灰绿；fill .20–.27、stroke .48，**细实线无虚线**；原住民 .03/.10。现代参考边界 `countries-outline` 改为默认关闭的极淡点线（opacity .055）；三开关持久化不变。
- **标签与标记**：primary 锚点是本政权最大真实多边形视觉中心（大范围 New France/Canada/New Spain 用区域内锚点），同陆地预计算 14–18 个备用锚点；运行时按重要性逐点尝试并避开**实际可见 dot/key-label pill/event marker/pulse/UI/既有标签**且完整在 viewport 内；高 zoom >6.5 隐藏政权标签；overview 紧排/长名称折行、`NEW NETHERLAND` 单行英文；移除了重复的 base NEW AMSTERDAM pill（关键地点标签“新阿姆斯特丹”保留），Dublin 药丸 1922+ 让位。城市普通 dot 7px、priority 9px、active 11px 暖金，计数徽章改 14px 深珊瑚红+白字；London 单一金色点+一个 badge+“伦敦”标签，无双点/浅色空心圈。低缩放 CSS 折叠非优先级非 active/selected 城市（DOM/ARIA/计数仍在；放大/聚焦恢复）。
- **明确保留**：不改事件/地点/历史名称数据，不改自动聚焦、闪烁、同日 fitBounds、三态暂停、15km 合并、事件流、筛选、搜索、详情、整体 UI；`Base NEW AMSTERDAM` 移除是标签避免重复（数据/关键地点历史名仍 New Amsterdam）。1756 Europe 截图由现有 UK view→zoom out→轻拖居中生成，不新增 preset。

### 验证与产物
- 日志 `_tooling/historymap-v2-release-logs`：lint 0；`npm test` 0（Vitest **12 文件 / 93 用例**，Playwright **25 用例，2.7m**）；build 0（Vite 3.76s；JS 1,055.89 kB/gzip300.24；CSS133.07 kB/gzip23.66）；dist:win 0；data:build/verify:data/verify:data:governance/typecheck 0；`territoryFeatures=61, territorySeedCount=61, territoryVertexCount=120624, countryFeatures=242`。此前一次空历史快照 evaluate context flake 单测重跑通过，最终全量 25/25。
- 目视/probe：1756 欧洲居中 15 标签（全部目标政权+PT/PL/RU/Otto；overlaps0）；1654 默认14 标签/UK10；1776 12；1801 11；1861 11；1922 10；1991/2025 10；各检查年 overlaps0 / console errors none；实际截图 `docs/screenshots/10-history-1700-refined.png`、`11-history-1654-atlantic.png`、`12-history-1654-uk.png`、`13-history-1756-europe.png`、`14-history-1776.png`、`15-history-1861.png`、`01-default-1700.png`。1700/1654 等见 README。
- 性能：dev 冷启动 **2,398ms**；24 次跨年 seek median **3.6ms**/p95 **4.5ms**/max **7.3ms**；zoom-in 271.7ms（含260ms动画）。打包冒烟从头到 map ready：已安装 **2,706ms**（含脚本400ms等待），portable 5,020ms（electron-builder 自解压开销）；数据只启动解析一次。详见 `_tooling/historymap-v2-perf.json`、`_tooling/historymap-v2-release-logs/probe-final.log`。
- 最终产物：Setup 89,619,920 bytes 20:05:52 SHA-256 `1fa7cf052b3df8315a1bb8589f14cd1edc9c117066dfb4f3e6d7d4f121c0ce53`；portable 89,196,077 bytes 20:05:53 SHA-256 `c9d2f404a27c036e7ef8b0a42917095e7cd43e4ae2d48e40a327c5910ed13c72`；安装 exe 210,221,568 bytes 20:05:48 SHA-256 `c4e3a0f960b5e8312cb3255fe6ec9e9452127252c0d476fcf720a9b784a58703`（= win-unpacked）；SHA256SUMS 已刷新；Setup `/S` 覆盖安装0；verify:packaged unpacked/installed 0（373/137/16/242，errors0）。
- 断网 CDP 冒烟 v2：已安装/portable 均0，1654 14 labels/overlaps0/ukOverlaps0/modernInitial off→on→off/reload 三开关全 off、0 labels、errors0、nonlocal0、guard0、packaged true、child exited；`packaged-pause-smoke` 与 `packaged-focus-smoke` 对最终安装/portable 仍通过（自动恢复/冻结/再继续/三态/关闭开关无回归；初始 keyPlaceCount11）。结果 `_tooling/installed-historymap-v2-smoke.json`、`_tooling/portable-historymap-v2-smoke.json`、`*-v2-pause-smoke.json`、`*-v2-focus-smoke.json`。

### 已知限制
1. 仍是示意 seed：真实 50m 现代海岸线与现代国家/州省轮廓组合，不是 1600s 精确岸线/历史边界；Prussia/Germany、Habsburg、Poland-Lithuania、Russia、北美殖民地等为现代轮廓近似，未覆盖小邦、战争占领、殖民地内部边界等；source_url 仅 Wikipedia 线索。
2. 1756 欧洲居中视图是既有 UK view→zoom-out→拖动的结果，不是新预设。低 zoom 折叠非优先级城市且可能隐藏次要标签；`NEW NETHERLAND` 总览只显示英文，PLYMOUTH/DUBLIN 总览只英文；1922+ Dublin 不显示；`NEW AMSTERDAM` 只由关键地点中文标签显示；DOM 矩形碰撞为近似，动画中只保证 marker/脉冲 z-index 更高。
3. portable 首启约5s 为 electron-builder 自解压开销；安装版与 dev <3s。数据增至10.17MB（原始 50m admin1 2.33MB 只作仓库 dev 源；polygon-clipping/polylabel 只 dev build）。事件、地点与旧交互限制未变；未推送/未重打 Tag/Release、未签名 exe、离线验证为进程级。

## 历史地图 v3：取消多边形 zoom 隐藏、1845 连续覆盖与英国内部层级 · 2026-12-26

### 修复与实现
- **1753 欧洲 gallery**：`selectActiveTerritories` 不再使用 `min_zoom/max_zoom`，任何 zoom 只按年份筛 active 主权；`activeTerritories` 在 1753 默认保持19个主 feature（France/Spain/Portugal/Dutch/Sweden/Denmark-Norway/Prussia/Habsburg/Ottoman/Poland-Lithuania/GB/Ireland/NewFrance/BritishColonies/NewSpain/SpanishFlorida/Indigenous 等）全部进入 fill/outline filter。`HOME_BOUNDS` 从 `[-129,24]→[4.5,60]` 扩为 **`[-123,24]→[28,61]`**，默认 center=-47.50,45.4309 zoom=2.292；1753 默认现显示 **21 labels**（含法、西、葡、荷、瑞、丹挪、普、哈、奥、波等），1654 默认 **22**、1700 21、1776 21、1801 18、1861 18、1922/1991/2025 各18；极宽 zoom1.292 仍17标签、19主权全渲染（仅部分挤压标签让位，city dot/key label在该zoom<2.05折叠）。
- **1845/high zoom**：所有主权 feature `max_zoom` 由6.5改为仅标签窗口（主标签1.2–5.0），主 polygon 永不由 zoom 过滤；1845 active 含 UnitedKingdom1801/US1819/BNA/France/Spain/Portugal/Netherlands1813/Sweden/Denmark1814/Prussia1701/AustrianEmpire/RussianEmpire/Ottoman/BritishIndia/Mexico/Indigenous =16。新增 **5 个 `layer_role:"internal"`** 英国内部区域（fill_opacity0，仅细内边界/高层级标签）：England（1707+）、Scotland（1707+）、Wales（1707+，Dee–Severn近似的内部界线，真实50m海岸）、Ireland in UK（1801–1921）、Northern Ireland（1922+）。独立 `territories-internal-outline` 线层 minzoom3.8、width .35→.55→.95、opacity .34，active 由 detailIds filter；`data-active-territory-ids/count` 仅统计主权，新增 `data-active-internal-region-ids/count`。`selectMapLabels` 独立按标签 zoom 窗口筛选：UK view zoom4.389 仍显示 UNITED KINGDOM；zoom≥5.05 改显 ENGLAND/SCOTLAND/WALES/IRELAND，zoom7.389 16主权仍 active 且有内部标签；1845 London place focus zoom6 有 ENGLAND/WALES 与 London 单一 marker+badge。数据 **66 features / 10,288,534 bytes / 121,961 vertices**（61主权+5内部）；>=0.03平方度主权重叠检查（排除internal/indigenous）仍0。
- **提示降噪**：删除地图顶部绝对定位 `territory-empty-notice` 浮层与 collision UI 条目。`App` 派生 `hasTerritorySnapshot`（selectActive 按当前年份），经 EventStream 传 Legend；仅 territories 开且真空时在左栏图例内显示 `<p class="legend-territory-empty" data-testid="territory-empty-note">当前年份暂无历史疆域快照；底图仍显示陆地与可选现代参考边界。</p>`。正常1600–2025无空快照；空 territories E2E 验证无地图 overlay、只有图例备注。未改事件/地点数据、自动聚焦/闪烁/暂停锁定/同日fitBounds/合并/事件流/筛选/搜索/详情/整体UI/离线行为。

### 最终验证/产物
- 日志 `_tooling/historymap-v3-release-logs`：lint 0；`npm test` 0（Vitest **12文件/95用例**，Playwright **26用例（22 atlas+4 resilience）2.4m**）；build 0（Vite3.63s；JS1,056.93kB/gzip300.51，CSS133.48kB/gzip23.76）；dist:win 0；verify:data 0（countryFeatures242, territoryFeatures66, territorySeedCount66, territoryVertexCount121961）；verify:data:governance 0；typecheck 0。新增 E2E `1753 keeps the European gallery and 1845 UK zoom keeps polygons, internal regions and labels` (5.0s)；1654更新22标签；各快照 E2E 均检查 label-marker/label-label overlap0。
- 最终探针（`probe-v3-final.log`/`probe-classic-final.log`）：1753-default zoom2.292 labels21 active19 overlaps0；1753-wide zoom1.292 labels17 active19；1845-uk-view zoom4.389 labels9 active16；zoom5.389 labels6 active16；zoom6.389 labels3；zoom7.389 labels1 active16；1845-london-focus zoom6 labels2 active16；均无空提示/无重叠。1654默认22 labels/20 active、1700 21、1756欧洲居中15、1776 21、1801 18、1861 18、1922 18、1991 18、2025 18，console errors none。截图新增 `docs/screenshots/16-history-1753-atlantic.png`、`17-history-1753-wide.png`、`18-history-1845-uk.png`、`19-history-1845-uk-internal.png`、`20-history-1845-london-focus.png`；刷新 01/10–15。
- 性能：dev冷启动 **2,012ms**；24次seek median **2.4ms**/p95 **3.1ms**/max **4.2ms**；zoom-in 265.7ms（含260ms动画）；DOM603 nodes。打包断网CDP（安装/portable）：启动 **2,121 / 4,588ms**（安装含脚本400ms settle；portable为自解压开销）；1700 initial21 labels、1654 early22、earlyOverlaps0/ukOverlaps0、modern off→on→off、reload全off且0 labels、errors0/nonlocal0/guard0/packaged true/child exited；pause/focus smoke最终安装+portable全通过。
- **最终产物**：Setup **89,627,501 bytes**，20:57:38，SHA-256 `177fdcb49fa5426982a1921f4709c729e05dede874c6d18d1475dca7f9c2e913`；portable **89,203,661 bytes**，20:57:40，SHA-256 `49c441d4f09e429fef12e9ef9b828ca795c67560398b2eac7a2890c8a08173a4`；安装 exe **210,221,568 bytes**，20:57:36，SHA-256 `fad2b501ea4b4dd3eeb5ffdde2f87ebaf521e534682af9a49dc9b9b0e1f721a1`（与 win-unpacked 一致）。`release/SHA256SUMS.txt` 已刷新；Setup `/S` 覆盖安装0；verify:packaged unpacked/installed 0（373/137/16/242，errors0）；版本0.1.0/NotSigned。

### 已知限制
1. 英国内部区域是示意：Wales–England 用近似 Dee–Severn 线，非精确行政界；内部层 `fill_opacity0` 只画细边/高层级标签，不计入主多边形统计，不替代主权 UK 填充。极宽 zoom1.292 仅17标签（荷兰、葡萄牙等让位），但19主权多边形全渲染；默认1753 zoom2.292显示21标签含荷兰/伊比利亚/北欧。高zoom主标签让位给内部标签/城市不表示政权消失；矩形碰撞/标签位置为近似。
2. 相机默认更偏欧洲使最西到-123°；完整美国仍由 US view 提供；`UK/US` bounds、自动聚焦 flyTo/fitBounds、地图交互未改。未变更事件/地点数据与其它既有功能限制（未签名exe、未推送/未重打Tag/Release、离线验证进程级等）。docs DATA_GUIDE §12 的 v2 数字/旧缩放说明已由 §13 明确标注取代；ACCEPTANCE §21 为本轮最终哈希/验收。

## 键盘 WASD 平移地图视角 · 2026-12-26

### 实现
- 新增 `src/lib/mapKeyboardPan.ts` 纯 helper：`wasdKeyFromCode`（只认 `event.code` 的 KeyW/KeyA/KeyS/KeyD）、`isEditableTarget`、`resolveWasdKeyDown`/`resolveWasdKeyUp`、`normalizeWasdVector`、`clampWasdFrameDelta`、`getWasdPanDelta`、`pressedWasdKeysAttribute`。**W=北(dy<0)、S=南、A=西、D=东**；恒定 **600 屏幕 px/秒**，W+D 等斜向归一化；dt 上限100ms；`repeat` 与 Alt/Ctrl/Meta chord 忽略，不处理 `event.key`（CapsLock/Shift/中文输入法状态兼容），未加可选 Shift 加速；Shift+方向仍按600px/s工作。
- `AtlasMap` 新增 `keyboardPanEnabled`（App传 `!aboutOpen`）和 WASD effect：`wasdPressedRef` Set + 单一 requestAnimationFrame loop；非repeat keydown 添加方向，`map.panBy([dx,dy],{duration:0})` 每帧按实际 dt 积分；从空集合起按新键时 `map.stop()`；松完最后键 cancelAnimationFrame、idle；`data-wasd-pressed` / `data-wasd-loop` / `data-wasd-speed=600` 诊断。输入隔离：`document.activeElement` 是 input/textarea/select/contentEditable 时不 preventDefault、不加入并清空已有；`focusin` 到可编辑也清空；keyup 总移除。cleanup：自动聚焦 `interactionLocked`（flying/flashing）或 aboutOpen 时 effect cleanup 清空Set/cancel rAF/移监听，`interactionLockedRef` 帧内再守门；系统 repeat 在解锁后不会恢复旧按住键（需新 keydown）；window blur、document visibilitychange hidden、地图组件卸载/mapReady false/attempt 重建都清空；`userPaused`/初始暂停/focus off 可正常平移。未改时间轴/自动聚焦/闪烁/暂停锁定/合并/筛选/搜索/详情/图层开关和数据。
- UI：Timeline footer 新增 `shortcut-wasd-hint`（W A S D 移动地图，1480×940不溢出），About 快捷键表新增 WASD 平移说明并更新 note，README 快捷键表加入 WASD；未重写 UI。

### 验证与产物
- 单测新增 `tests/unit/mapKeyboardPan.test.ts` 4例（event.code映射+Set、输入/锁定清空、可编辑目标识别、方向/斜向/速度/帧率积分/dt clamp），总计 **13文件/99用例** 通过。Playwright 新增 `tests/e2e/mapKeyboardPan.spec.ts` 2例（14.1s/6.3s）：初始 userPaused 下持续W（无 repeat）移动/松键rAF idle/停止；D/A/S方向、Shift、W+D 像素位移比0.76–1.24；搜索框实际键入 wasd 保留文本且地图不动；筛选select聚焦不动；About打开不动；window blur清空停rAF；按住W触发自动聚焦后飞/闪锁定期清Set/rAF、dwell解锁仍旧W未漂移且repeat忽略、新按D可正常移动。先前 atlas22 + resilience4 全通过。
- 全量 `_tooling/historymap-v4-release-logs`：lint 0；test 0（Vitest **13/99**，Playwright **28（atlas22+mapKeyboardPan2+resilience4）**，2.8m）；build 0（Vite3.48s；JS1,060.42kB/gzip301.64；CSS133.48kB/gzip23.76）；dist:win 0；typecheck 0；无数据改动（66 features/121,961顶点/242 countries）。
- 断网CDP：`packaged-history-smoke.mjs` 扩展 WASD，最终安装/portable 均0：startup **2,160 / 4,743ms**；初始1700 21 labels；W180ms 安装版中心45.4309→55.6357（KeyW/running），松开后56.0419（''/idle）；portable 45.4309→55.4309→55.8345；搜索框输入wasd值正确且中心不变；1654 early22、earlyOverlaps0/ukOverlaps0、modern off→on→off、reload全off0labels、errors0/nonlocal0/guard0/packaged true/exited。安装/portable pause/focus smokes最终版仍全通过（无回归）。
- 最终产物：Setup **89,628,721 bytes**，21:24:48，SHA-256 `b884c40f33b77e4236446ac8a9db2db695b91e7a97795403d42e80bc06d15468`；portable **89,204,982 bytes**，21:24:49，SHA-256 `7738ed6adf6e4d62159482c2fa7313dd0dc07ce41c8336d6bf814521a4f5c928`；安装 exe **210,221,568 bytes**，21:24:44，SHA-256 `769b47d1d1237c24656e016cc2c84b50a0accb3c9b9b5c55d674b6eeeda5a85c`（=win-unpacked）；SHA256SUMS刷新；Setup /S覆盖安装0；verify:packaged unpacked/installed 0（373/137/16/242，errors0）；v0.1.0/NotSigned。截图01/10刷新含footer WASD hint。

### 已知限制
- 恒定600px/s，无Shift加速、无惯性/缓动；dt clamp100ms（休眠恢复不跳屏，极低帧率<10fps实际速度会低于600）；物理键位按event.code（非字符布局），中文输入法/大小写不影响。输入/可编辑/About/自动聚焦锁定时不生效并清Set/rAF；无blur/visibility而丢失keyup的系统异常可能保留按键，正常失焦/隐藏/卸载/focusin均清理。不新增重绑/速度设置UI；既有快捷键/自动聚焦/播放三态/数据/离线规则无改；未push/未新建Tag/Release、未签名exe等沿用。

## 统一地图相机控制器：WASD + 缩放同帧合成 · 2026-12-26

### 根因与实现
- 旧 §22 WASD rAF 每帧 `panBy({duration:0})`（进入 Camera.stop 重置原生手势并取消缩放），同时原生 scrollZoom/doubleClickZoom 各自缓动，导致同时操作卡顿/跳回/忽略。新统一控制器：`src/lib/mapCameraController.ts` 定义 min/max zoom1.2/12、缩放步1、指数阻尼16/s、收敛epsilon0.0025、滚轮灵敏度0.0022 zoom/px且单事件cap±1、dt clamp50ms（`WASD_MAX_FRAME_DELTA_MS` 100→50）与纯函数 `clampTargetZoom/stepTargetZoom/zoomDeltaFromWheel/advanceZoomTowards/shouldContinueCameraLoop/offsetCenterByScreenPixels/computeCameraFrame/isCameraControlAllowed`。
- `AtlasMap` 统一 effect：`pressedKeys` Set + `cameraTargetZoomRef` + 单 rAF `frame/lastTimestamp/isCameraAnimating`。tick：当前 zoom→`advanceZoomTowards(targetZoom)` 阻尼→按住 W/A/S/D 时用 `getWasdPanDelta`（600px/s、斜向归一化、dt≤50ms）计算屏幕dx/dy，`map.project(center)`→加偏移→`map.unproject` 得 nextCenter→**同一帧仅一次 `map.jumpTo({center,zoom,bearing:当前,pitch:当前})`**。无按键且zoom收敛→停rAF；有键或zoom未收敛→继续。tick无`stop()`无`panBy()`无原生easing。诊断：`data-wasd-loop`（统一循环running/idle）、`data-camera-animating`、`data-camera-target-zoom`、`data-wasd-pressed`、`data-wasd-speed=600`。
- 初始化`scrollZoom.disabled/doubleClickZoom.disabled/boxZoom.disabled`；自动聚焦lock effect只切换`dragPan/touchZoomRotate`，不再重新启用原生缩放。wheel容器passive:false监听`preventDefault`并更新targetZoom；双击容器`dblclick`、键盘`+/-`（=/_/NumpadAdd/Subtract）、`map-zoom-in/out`按钮全部走`requestZoomDelta`/`zoomBy`，无`map.zoomIn/zoomOut({duration})`。输入隔离用`isCameraControlAllowed`+`isEditableTarget(document.activeElement/target)`；About失活；Ctrl/Alt/Meta不抢占；Shift/CapsLock/IME用code不受影响。
- 自动聚焦：`interactionLocked`变化→effect cleanup清pressed/停rAF/token失效/target=map.getZoom；fly/flash期间wheel/双击/键盘缩放监听不存在、按钮disabled、原生缩放停用，WASD/滚轮/+/-不抢镜头；dwell解锁→effect重建同步target=map.getZoom，WASD与缩放同时恢复。reset/区域视角fitBounds经`runNativeAnimation(start)`先停loop/清键/target同步，`map.once('moveend')`后sync；用户输入可一次stop+token中断后接管。
- 拖拽关键：`map.jumpTo()`自带`Camera.stop()`会重置原生handler，故在容器`mousedown`/`touchstart`时立即停循环清按键清target并标记dragging，再让原生dragPan拖动；`dragend`/`window mouseup`/`touchend`同步target并允许fresh keydown。触摸双指保留原生touchZoomRotate、暂停自定义loop、zoomend/touchend同步（best effort）。window blur/visibilitychange hidden→清pressed/停rAF/清target；可编辑focusin只清WASD且若有未收敛zoom让它继续；卸载/mapReady false/attempt重建失效token、remove全部listeners。
- UI仅About快捷键新增`+ -`缩放行、README增row/描述；footer WASD提示保持；未重写UI/数据/搜索/筛选/合并/自动聚焦逻辑。

### 验证与产物
- 单测新增`tests/unit/mapCameraController.test.ts` 5例（像素→center/斜向/同帧合并、targetZoom clamp/wheel参数、阻尼帧率一致/rAF停止条件、自动聚焦锁/输入/拖拽门控），`mapKeyboardPan.test`更新dt50；**14文件/104用例全过**。Playwright新增`tests/e2e/mapCameraController.spec.ts` 3例（约9.8s/16.6s/8.2s）：W+wheel in/out单调平滑且center持续北移不跳回，松W后pending zoom继续收敛center冻结随后idle；W+A同按钮+/-路径比0.76–1.24、键盘+/-与双击共target、拖拽清WASD且dragend稳定再D可用；自动聚焦lock期间W/wheel/+/-无效，dwell解锁wheel/W恢复。`mapKeyboardPan.spec`新增“输入框聚焦滚轮不缩放”断言，全部通过。既有atlas22/resilience4通过；实时相位断言在本机高CPU占用时曾偶发超时，单跑通过14.2s；统一控制器首次全量31/31通过5.2m（添加pointerdown拖拽协调前），之后相机3例/其它30通过，未发现产品逻辑回归。最终lint0、build0、dist:win0、typecheck0；Vite10.51s，JS1,065.01kB/gzip303.04，CSS133.48kB/gzip23.76。
- 断网CDP：最终安装/portable`packaged-history-smoke` exit0，startup4,448/9,612ms（本机另有高占用进程）；初始1700 21 labels、W180ms45.4309→54.8204(KeyW/running)→松键56.0419(''/idle)、搜索框wasd值正确且center不变、后续1654 early22/overlaps0:0/modern off→on→off/reload全off0labels/errors0/nonlocal0/guard0/packaged true/child exited。安装/portable`packaged-pause-smoke`通过（初始userPaused、冻结、恢复yale-founded/handled2、rapidTwo/Three无回归）；`packaged-focus-smoke`在高CPU占用下卡固定3s flashing类断言（自动聚焦本身在屏幕/探针/camera E2E正常，v4离线focus曾通过；未改自动聚焦实现）。
- 最终产物：Setup **89,630,083 bytes**，22:41:33，SHA-256 `c6da3285f90d72084c5084b58b7355842b6be09865af3ff2396562b3033a27ae`；portable **89,206,240 bytes**，22:41:36，SHA-256 `533807a8bff0c0933a2faf2b7bf30ebb917ce57524a96c75383dac4c66702249`；安装exe **210,221,568 bytes**，22:41:26，SHA-256 `fd79818c5247d06a2d0ad181731438ef01fb00f89fe3abb6e7df37fdd84a328d`（=win-unpacked；22:41:05生成）；SHA256SUMS刷新；Setup /S覆盖安装0；verify:packaged unpacked/installed均0（373/137/16/242，errors0）；v0.1.0/NotSigned。

### 已知限制
- 缩放围绕地图中心（非鼠标/双击锚点）；原生scrollZoom/doubleClickZoom/boxZoom停用，仅自定义地图容器事件生效；输入控件上不缩放。dt≤50ms（极低帧率/挂起恢复每帧最多补50ms），速度600px/s/阻尼16/s/灵敏度0.0022/步±1为常量；无Shift加速、无重绑/设置UI、平移无惯性；target接近0.0025时snap并停rAF。reset/区域视角与自动聚焦仍用原生fitBounds/flyTo/easeTo；普通点击地图也经mousedown让位停当前运动，拖拽惯性仍归原生，需fresh keydown；触摸双指缩放best-effort、Windows桌面未逐帧真实多点触控E2E；`data-wasd-loop`语义扩为统一循环。不改Space/←→/Esc///↑↓Enter及播放三态/自动聚焦/数据/离线规则；未push/未新建Tag/Release、未签名exe等沿用。

## 历史地图 v4：全球陆地兜底与系统性政权覆盖 · 2026-12-26

### 实现与数据
- **问题定位**：`territories.geojson` 原66个 feature 只覆盖少量大国/殖民地，全球其余陆地仅靠 `countries-fill` 深色块（#2b3837），无明确陆地图层/纹理/低干扰标签；挪威1814–1904、低地1714–1830、意大利、东欧/巴尔干/俄罗斯全境、加拿大/美国西段等大量年份露出暗底；不是1848局部补丁能解决。
- **新增全局陆地兜底**：`territoryCoverageDefinitions.json` 58条，`data/territories.geojson` 现 **124 features / 23,571,690 bytes（22.48 MiB）/ 280,390 vertices**：112 `territory` + 7 `land`（按洲：africa/asia/europe/north-america/south-america/oceania/antarctica）+ 5 `internal`。land fallback 从同一NE50m admin0 242国全部原始多边形按大洲保留（不简化/不抽稀/`keepTiny:true`），全区间1600–2025 active、`polity_type:"undivided"`、暖灰褐 fill_opacity0.92、stroke0、source naturalearthdata；fallback标签低对比度（kind `fallback`, importance1.25, zoom1.2–4.7；Europe/North America因具体覆盖密 no_label）。
- **渲染层**：`countries-fill`改暖深灰褐#4b4436；新增 `territories-land-fill` + `territories-land-hatch`（Canvas本地12×12 RGBA斜线pattern，line alpha0.17，load时map.addImage，无网络资产），layer顺序 ocean → graticule → countries-fill → land-fill → land-hatch → territories-fill → territories-outline → internal-outline → countries-outline（现代参考已移到之上、默认off）→ DOM markers/pulse/labels。historicalMap `layer_role`加`land`、`MapLabelKind`加`fallback`；CSS `.map-label-fallback`低对比暖灰9.5/8.5px；Legend note加“斜线纹理为未细分陆地/属地兜底（示意）”。land layers始终可见（关闭历史疆域开关仅隐藏具体政权填充/边界，不露海洋色）；`activeTerritoryIds/count`只算territory，新增 `data-active-land-fallback-ids/count`（正常7/7）。
- **系统交接补齐（旧年份修订+新feature）**：低地 SpanishNetherlands1600–1713→Austrian1714–1794→FrenchLow1795–1814→UnitedNetherlands1815–1830→Belgium1831–1838(BEL+LUX)/Belgium1839+/Luxembourg1839+/Netherlands1831+；荷兰本体 Dutch→Batavian→KingdomHolland→FrenchNetherlands1811–12→Netherlands1813–14→UnitedNeth→Netherlands1831+；Switzerland1600+。北欧 Sweden1600–1813→Sweden–Norway1814–1904→Sweden1905+/Norway1905+；Finland Sweden1600–1808→RussianGrandDuchy1809–1916→Finland1918+；DenmarkNorway→Denmark；Iceland/Greenland归丹麦。HRE1600–1700→Prussia1701–70（加Kaliningrad飞地、含Rhineland）→GermanEmpire/Germany/West+East/Germany1991；GermanConfederation1815–66低压复合；意大利五段1600–96/1797–1814/1815–60/1861–45/1946+。俄罗斯 Tsardom1600–1720→Empire1721–94(RUS)→Western1795–1808(POL/BLR/UKR/MDA/Balts/Caucasus/CentralAsia)→Imperial1809–1917(+FIN)→SovietRussia1918–21→SovietUnion1922–39(不含Baltics)+BalticStates1918–39/Poland1918–38→PolandOccupied1939–44+SovietUnion1940–90(含Baltics)→Poland1945+/PostSovietStates1991+(不含RUS)+Russia1991+。巴尔干 OttomanBalkans1600–1829→Greece1830+Ottoman1830–77→Bulgaria/Romania/Serbia(1878–1911)/Montenegro1878–1917+OttomanLate1878–1911(ALB/MKD)→Albania1912+/Serbia&Macedonia1912–17→Yugoslavia1918–91→WesternBalkans1992+；Austria-Hungaryends1917,Austria1918+。北美 MexicoNorthernFrontier1821–47、PacificNorthwestPeoples1600–47、CaribbeanColonies1600+、CentralAmerica1600+、Greenland1600+；美国/加拿大/新西班牙/佛罗里达既有。

### 强制校验与测试
- **`tooling/validate-territories.mjs`**（`npm run verify:territories`，已串入 `npm run verify:data`）：NE50m全球2°offset网格 **4,971个陆地采样点**；先land fallback单层point-in-polygon `fallbackMisses=0`；对 **59个年份**（1600–2025每10年+1654/1707/1762/1776/1801/1815/1845/1848/1861/1914/1922/1939/1945/1963/1991）检查active territory或land覆盖，`uncoveredLandSamples=0`；**26个关键点×全部426年（11,076区域年）**必须有非fallback具体territory（挪威/芬兰/比荷卢/莱茵兰/波兰/波罗的海/保加利亚/塞尔维亚/希腊/爱尔兰/德意志中部/意大利/瑞士/西葡/法国/土耳其/加西美西美西北墨西哥/格陵兰/古巴/中美洲）；land元数据opacity≥.75、fill亮度比ocean高≥.14等；运行30.9s通过。`validateData`允许land role/naturalearthdata URL、微国轮廓下限40（Luxembourg46顶点），整体280,390顶点；stats124/124/280390。
- 单测新增 `territoryCoverage.test.ts` 3例（fallback元数据/标签、17关键点逐年覆盖、交接年份ID），更新 data/historicalMap counts66→124、1845 `netherlands-1831`；**15文件/107用例通过**。E2E更新bridge territory124、历史快照逐检查年assert active-land-fallback-count7；新增1848 E2E（overview active ids含北欧/低地/德意志/意大利/巴尔干/俄帝国/英美，fallback标签可见，UK view包含NETHERLANDS/BELGIUM/LUXEMBOURG/SWEDEN–NORWAY/GERMAN CONFEDERATION且active ids不变、overlaps0）；**32 E2E（23 atlas+2 mapKeyboardPan+3 mapCameraController+4 resilience）** 中29通过；3个既有时序敏感自动聚焦实时断言在本机高CPU占用（游戏进程Load≈70%）下超时，单独重跑仍受高负载影响（详见ACCEPTANCE §24）；coverage/1848/相机/WASD5例与其它通过项无回归，相机/WASD、自动聚焦/闪烁/暂停/同日fitBounds/合并/搜索/筛选/图层次序回归通过。截图新增21/22历史1848，刷新01/10/16–20；1848欧洲截图目视低地/莱茵兰/北欧/意大利/德意志/巴尔干、俄境内连续，叠加暖色hatch/fallback label，无大片海洋色空洞。
- 性能/数据：数据22.48MB（规格10–30MB）；`npm run data:build` 6s；启动解析一次、年份过滤仅在已解析数据上进行，无每帧解析；统一相机E2E5例1.2m通过。最终lint0/typecheck0/verify:data0/governance0/build0/dist:win0；Vite8.70s，JS1,066.39kB/gzip303.41，CSS133.73kB/gzip23.82；打包断网history smoke安装/portable exit0（startup5,405/8,982ms；1700 29labels、1654 30labels、overlaps0/0、WASD、modern/reload开关、errors0/nonlocal0/guard0/exited）；pause smoke双版通过；focus smoke固定3s flashing类断言同受高负载超时。最终产物：Setup **90,272,706 bytes**，23:33:48，SHA-256 `2bb4dddd5798aa0750e1a719a67bb65d24ef035db0909b218e430bbd98126383`；portable **89,848,863 bytes**，23:33:52，SHA-256 `8c55ff4756c779563594667efc604d426b091dd4253359cd0ee91e65b5bf68c1`；安装exe **210,221,568 bytes**，23:33:42，SHA-256 `7628e01e41673664b29d9b6c2c37a9c66cbeee355a7c263b3a5a31c5817ddab2`（=win-unpacked）；SHA256SUMS刷新；Setup /S覆盖安装0；verify:packaged unpacked/installed均0（373/137/16/242，errors0）；v0.1.0/NotSigned。

### 已知限制
- 所有新macro均为示意性复合/年粒度，不保证边界精确或年内日期；全部seed，不声称已核验历史边界。land fallback仅到“洲级未细分陆地/属地（示意）”，非洲/亚洲/南美/大洋洲大部分未逐国建模（暖色+hatch+fallback labels提示）；Europe/North America不显示fallback标签；fallback区域点击不打开政权说明，不冒充具体政权。
- 数据从66→124/10.29→22.48MB会增加首次加载解析耗时/内存；仍无在线瓦片/字体/glyph/API/新运行时依赖；`polygon-clipping/polylabel`仍dev-only；land hatch需Canvas ImageData pattern，不支持时退化暖色叠层仍连续。关闭周边标注/历史疆域不隐藏land base；内部UK近似、极宽标签让位等v3限制沿用。未改事件/地点/统一相机/自动聚焦/暂停/合并逻辑；未push、未建Tag/Release、exe未签名等沿用。

## 历史地图 v7：高缩放政权标签、正式历史全名、动态可见内部锚点 · 2026-12-27

- **根因**：v6 具体政权 `max_zoom=5.0` / land fallback `4.7` 把标签限制在区域概览以下；放大到英格兰/低地/北法或城市级时 `selectMapLabels` 直接返回空，只剩填充和城市。碰撞顺序先 reserve 全部可见城市再排政权，London/Oxford/Cambridge 等可挤掉整组国名；静态质心/全域候选只有14–18个，局部放大时可能全在视口外。
- **数据/标注元数据**：`scripts/sources/territories.mjs` 对全部 territory/land 写 **`max_zoom:12.0`**（内部UK仍5.05–10.5；高zoom不再hide政权/兜底）。`labelCandidates` 改为33×33网格最远点采样 + `data/places.json` 落在该国真实几何内的聚落/首都/子区域锚点 + 四向极值与质心，校验内部point-in-polygon；**117个非内部有标签feature候选至少26、平均30.0、普通国26–33、USA阶段最大74**（England1600 29、France1600 29、Dutch28、SpanishNeth27、UK1801 33）。18政权新增 `detail_name_en/zh/detail_min_zoom:5.3`（运行时≥5.3切正式名：1630 KINGDOM OF ENGLAND、KINGDOM OF SCOTLAND、KINGDOM OF FRANCE，DUTCH REPUBLIC、SPANISH NETHERLANDS；1707 KINGDOM OF GREAT BRITAIN；1801/1848 UNITED KINGDOM OF GREAT BRITAIN AND IRELAND；1922/2025 UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND；低zoom仍短名）。`data/territories.geojson` 现 **124 features / 23,683,187 bytes（22.59 MiB）/ 280,390 vertices**（112 territory+7 land+5 internal，几何/交接未动，仅标签候选/detail元数据，较v6 +111,497 bytes），仍全部seed、10–30MB规格内。
- **动态可见内部锚点**：`AtlasMap.tsx` 新增 `findDynamicAnchor`：仅当所有静态候选都超出视口/碰撞时，才按当前屏幕视口先粗9×7再细17×11网格（由中央向外）unproject→真实MultiPolygon内部point-in-polygon（bbox/ring/hole，WeakMap缓存）→必须落境内且盒避开硬dot/主城市/事件/UI/已接受标签/视口边界。局部/沿海/部分可见但有足够陆地即可显示国名；诊断 `data-anchor-mode=dynamic`、`data-anchor-index=dynamic-coarse|fine`、`data-dynamic-map-labels`。实测1630 Ghent zoom6 England、zoom8 France动态；Bristol zoom12 England动态，城市/国家重叠0、console越界0。
- **城市优先级/碰撞**：政权标签仍按importance排序（主权/属地>fallback）；`zoom<5` 政权名优先、城市只在不冲突时保留；`zoom≥5` 的 London/Oxford/Cambridge/Edinburgh、既有priority、active/selected/focus-flash城市作为硬避让（dot始终硬避让）；其余软城市最后放置，冲突则 `data-label-collapsed=true` CSS隐藏但保留DOM/点击/hover/选中可见，不删城市数据。主权标签始终高对比暖象牙/浅金+深描边，land fallback低对比/斜线兜底不变；无UI重写。
- **必要相机兼容**：统一相机控制器增加 `moveend` 外部同步（非自定义循环/非原生程序动画/非拖拽时 `syncTargetFromMap`），修复搜索/地点 `flyTo` 后 `targetZoom` 停留旧值致使下一 `+`/wheel拉回旧目标；不改WASD/滚轮/按钮目标合并/阻尼/自动聚焦锁。标签碰撞 schedule 改为 **48ms trailing debounce**（初始/图层切换立即），避免每帧 `jumpTo` 的 moveend 连续触发昂贵碰撞/动态几何工作而争用统一相机 rAF；无相机逻辑删除。
- **测试**：`npm run lint`0、typecheck0、unit **15文件/107用例全过**；更新 historicalMap单测（高zoom 10/12仍返回England/France/Dutch/Spanish；max_zoom≥10；detail名；候选≥24）。E2E新增2例并全过：①1630 London zoom6→7→10正式英国/法国/西属尼德兰、London/Oxford/Cambridge三城市仍可读且overlaps0；Ghent zoom6/8 Dutch/Spanish/France（动态）；Paris zoom8 France；Bristol zoom12 England dynamic。②1707/1762/1801/1848/1922/2025 London zoom6正式历史全名持续；New York zoom6 2025/1922 UNITED STATES+纽约，overlaps0。既有1845 UK zoom5.389更新为英国全名+四内部区域同时存在；1753/1848/历史快照/land fallback7/搜索筛选图层等仍过。全量 `npm test`：Vitest107/107过；E2E **31/34**（新2例、25 atlas历史/新测试等通过）；3失败全为本机高CPU实时时间窗 `auto focus locks...`（10s未捕捉到flash class）、`same-day fitBounds...`（2s相位wait timeout）、`W plus wheel...`（松键60ms采样zoom2.688已=target2.688却预期<2.685）；**逐项隔离重跑三例均通过**（auto focus与same-day pair同跑通过、same-day fitBounds单独过、W+wheel单独9.7s过，其余相机/WASD4例full run过）。`verify:data`0（4,971点×59年+26区×426年，uncovered0/fallbackMisses0，124/112/7/280390）；governance0。未报告为全绿full suite，但无确定性功能失败。
- **打包/断网**：`npm run build`0（Vite8.48s；JS `index-B7xjQC5x.js`1,070.11kB/gzip304.89；CSS `index-DlAn6e2u.css`134.15kB/gzip23.88）；`dist:win`0；Setup **90,282,438 bytes**，2026-12-27 00:14:56，SHA-256 `84d41e16065200277c78bb6513a7a2c37d28726059b9434759092dd74074d2c4`；portable **89,858,697 bytes**，00:14:59，SHA-256 `5034ff3854070c71b12fca0b4c46eaf9ed0a306a527d67c92e6d97e32cd712d2`；安装exe **210,221,568 bytes**，00:14:50，SHA-256 `63535355b52e8fd341929cd4b97d30317d49fc561befd2bd0cd594f2f66e22d7`（=win-unpacked）；SHA256SUMS刷新；Setup /S覆盖安装0；unpacked/installed verify0（373/137/16/242, errors0）。断网 history smoke双版exit0（startup4,165/8,417ms；1700 30labels、1654 31labels；WASD、early/UK overlap0、modern/reload、errors0/nonlocal0/guard0/exited）；pause smoke双版exit0；focus smoke双版exit0（London zoom7 flash动画/自动循环/取消/开关全部通过）；新 packaged highzoom smoke双版exit0（1630 London zoom7 KINGDOM OF ENGLAND@13+伦敦/布里斯托/牛津/剑桥，overlaps0；Ghent zoom8 France动态+Dutch/Spanish，overlaps0；errors[]/nonlocal[]/guard0/packagedTrue/exited）。新增v7实际窗口截图 `23-history-1630-london-zoom7.png`、`24-history-1630-lowcountries-zoom8.png`（目视国名/中文/城市清晰无叠，根特视角DUTCH REPUBLIC/SPANISH NETHERLANDS/KINGDOM OF FRANCE）。README/data README/DATA_GUIDE v7注/DATA_PROVENANCE/ACCEPTANCE§25已更新。
- **已知限制**：动态锚点屏幕网格对极窄、连标签盒都容不下的海岸尖角仍可能让位；普通城市/land fallback点击/低zoom说明等既有行为沿用；正式全名只覆盖18主要政权，USA等保持原短名；低zoom部分城市（含London）可为大国名让位，zoom≥5硬城市恢复同时可读；候选最多74增加约111KB非几何字节，动态只在静态失败时运行且debounced；全部seed示意、不精确历史边界；未push、未建新Tag/Release、未签名exe/GitHub旧资产沿用。

## 时间轴自然单位、按粒度播放速度、事件导航与历史口径 · 2026-12-27

- **根因**：旧 `useTimeline` 的 `dayPosition→getTimelineWindow` 仍把年/月当固定365/30天滑动窗口（1630-03-15→1631-03-14、闰年12-30截断），播放始终按DAYS_PER_YEAR×speed的“天/秒”推进，速度面板单位写死年/秒；稀疏日/年缺上一/下一事件入口；事件数据country=US/UK直接显示成现代“美国US/英国”导致1630 Boston等误标。
- **时间模型**：`src/lib/time.ts` 自然单位窗口（年YYYY-01-01..YYYY-12-31真实365/366天；月YYYY-MM-01..真实月末28/29/30/31；日单日）；新增UTC `snapIsoDateToNaturalUnit/snapDayIndexToNaturalUnit/formatAnchorDateZh/naturalUnitDayCount/advanceTimelinePosition`，`clampDayPosition`。范围1600-01-01..2025-12-31 clamp，`PRESET_YEARS`增加1630共14个。`useTimeline.ts`重写：连续小数UTC日位置+rAF deltaTime；速度以当前自然单位真实天数为基准（年1×=1自然年/秒含闰年；月1×=1自然月/秒含28/29/30/31；日1×=1日/秒；0.25/4×线性）；单帧deltaTime硬上限100ms；暂停/jump后同步playingRef阻止已排队旧rAF偷跑一帧；到MAX精确停住、`play()`末端不回1600；30ms提交UI；speed/granularity refs切换不断loop；`setGranularity`年吸附当前年01-01/月吸附当月01/日保留当前日，保持播放与handled；`jumpToDate`精确事件日，滑杆`jumpToDayIndex`按当前粒度吸附自然单位起点；stepYears=←/→前后一年不变；暴露currentDate/position/atEnd。
- **时间轴UI**：大徽章按粒度 `1630`(后带年)/`1630年3月`/`1630年3月15日`、锚点ISO日期辅助行；窗口自然起止；hint精确 `年粒度 · 自然年视窗`/`月粒度 · 自然月视窗`/`日粒度 · 单日视窗`；速度单位动态 `年/秒|月/秒|日/秒`并更新按钮title；终点 `timeline-ended`「已到 2025-12-31 · 时间轴结束（不循环）」+atEnd/play title，永不再循环。预设跳转不再强设年粒度/回退首条事件，总跳YYYY-01-01并保持当前粒度，月/日落Jan1对应自然单位。滑杆拖动/Home/End吸附当前粒度起点。时间轴data-anchor-position诊断供速度测量。
- **上一/下一事件**：`App`按全部事件日期去重排序计算严格早/晚最近日期；按钮 prev-event/next-event加在时间轴日期块（Chevron图标+标题含Shift提示，无项原生disabled+title/aria无效提示）。点击/Shift+←→：取消自动聚焦及timer→userPaused→resetHandled→跳到事件日期（窗口当前粒度自然单位）→`startManualDateFocus(group)`复用planEventGroupFocus（单点flyTo、同城近景、同日异地点fitBounds、全组focusPulse同时闪烁，主事件lastFocused+选中）；保持暂停不自动恢复，除非再播放。输入/下拉/contenteditable聚焦时全局快捷键不触发；Shift+箭头不与普通←/→年步进/WASD/Space/Esc/'/'冲突。About快捷键表/Timeline shortcut提示新增Shift；legend-countries CSS flex-wrap避免长口径标题裁切。
- **历史口径**：新增`src/lib/historicalAffiliation.ts`；`getHistoricalAffiliation(date,country,lat,lon)`日期/地点近似：US<1776-07-04英属北美BNA（never美国US）；1776-07-04..1783-09-02北美合众国（独立中）；≥1783-09-03美国US。UK<1707苏格兰坐标苏格兰王国SCO/其他英格兰王国ENG；1707–1800大不列颠王国GB；1801+联合王国UK；爱尔兰地点<1801爱尔兰王国，1801–1922-12-05联合王国，1922-12-06后北爱尔兰=Belfast/Derry等北爱尔兰（联合王国）UK·NI，非北爱1922-12-06..1937-12-28爱尔兰自由邦IFS，之后爱尔兰IE。BOTH<1776英帝国跨大西洋ATL/1776–1800大不列颠与美国GB–US/1801+联合王国与美国UK–US；OTHER不变。内部country/筛选value/地图着色不变。`Badges.CountryChip` date/lat/lon必需，事件流卡、DetailPanel主/地点事件、SearchBox副标题都用date-aware历史标签+title英文全称+data-affiliation诊断；EventStream顶部计数与country下拉option标题用`getHistoricalGroupMeta(currentDate)`（1630英格兰/苏格兰王国、英属北美、英帝国跨大西洋；1707 GB；1801 UK；1922+含北爱尔兰），Legend静态说明改英国/英属（按年代）、美国（1776后）、英美共有（跨大西洋）。
- **交互规范/文档**：新建 `docs/INTERACTION_SPEC.md`（原本不存在）：时间状态模型、自然窗口、吸附/预设/滑杆、显示、速度矩阵/推进/dt、事件导航、历史口径映射表、保持的相机/聚焦/暂停/搜索筛选/图层/地图约束、测试对照。README 时间轴/速度/预设/暂停/导航/历史口径/测试数/限制相应更新；新增截图 `docs/screenshots/25-timeline-1630-day-boston.png`（1630-09-07日粒度：大徽章1630年9月7日、日/秒、自然单日窗口、上一/下一事件及Shift提示、Boston=英属北美BNA、长计数/图例换行无裁切）。
- **测试全绿**：`npm test` exit0 — Vitest **16文件/119用例** + Playwright **36/36（atlas27+mapKeyboardPan2+mapCameraController3+resilience4）全过，6.3m**（`_tooling/historymap-v8-logs/test-final.log`）；此前atlas27全量单独也exit0。单测新增时间16例+历史口径5例；E2E新增/重写：自然单位年/月/日速度实测0.25/1/4×、吸附/滑杆/年步进/末端不循环；14预设（含1630）保持粒度；1776自然年窗口有5事件但自动聚焦只按连续锚点先Common Sense(handled1)再Adam Smith(handled2)、不批量；上下事件/Shift导航逐项pause+focus+flash、边界禁用提示、输入框不触发；1630 Boston卡片/详情/搜索=英属北美BNA，1700=英格兰王国ENG，BOTH1765/Acts1707/1800/Good Friday1998各口径；既有自动聚焦/闪烁/自动继续/暂停锁定/同日pair/fitBounds/事件合并/搜索/筛选/图层次序/高缩放正式标签/1848覆盖/land fallback/相机3+WASD2全过。`npm run lint`0、typecheck0、`verify:data`0（124/112/280390，4971×59、26×426、uncovered0/fallbackMisses0）、governance0、build0、dist:win0。
- **最终产物与断网**：build Vite8.23s，JS `dist/assets/index-7YNbauMt.js`1,076.73kB/gzip307.23，CSS `index-B9dFKjjL.css`134.93kB/gzip24.06，HTML0.78；dist:win0。Setup **90,284,606 bytes**，2026-12-27 01:05:22，SHA-256 `6c3b00ae3abee1c92d9b27e96a66686f297e72b5af89e200020fddbcfcbafc00`；portable **89,860,762 bytes**，01:05:26，SHA-256 `09ad01e8988ddc376cef9cf00289d26e4466227a8abdf820485659214fb8a0a0`；安装exe **210,221,568 bytes**，01:05:18，SHA-256 `4ef48bd1ad25c69afe84f42ed5c45e078b9aa7df829b77e614232e3fc11a954d`（=win-unpacked 01:04:56）；SHA256SUMS刷新；/S覆盖安装0；verify unpacked/installed0（373/137/16/242，errors0），0.1.0/NotSigned。断网history smoke双版0（startup5,719/10,645ms；30/31labels；overlaps0/0；errors0/nonlocal0/guard0/packagedTrue/exited）；pause双版0（userPaused冻结/恢复yale-founded/2/rapidTwo playing/anne-accession）；focus双版0（flashing event-focus-dot-flash循环2→dwell→自动恢复/取消/关闭）；**新packaged time smoke双版exit0**：1700自然年→1630自然年/自然月Jan1-31/单日Jan1，单位年/秒→月/秒→日/秒+hints；下一事件Boston 1630-09-07单日窗、title Boston is founded、lastFocused boston-founded、bostonFlashOnNext=true、保持userPaused；上一事件1629-03-10 Charles I...；切回年粒度吸附1629自然年；1×年实测安装1.00095、portable1.00828年/秒；滑块max→2025-12-31 atEnd/结束提示，play后仍停/不循环；offline errors[] nonlocal[] guard0 packagedTrue exited。全部日志`_tooling/historymap-v8-logs`。
- **已知限制**：速度按自然单位真实时间长度推进，不是日历月加减；粒度切换吸附到年/月起点可使局部锚点回退但不重做handled；日粒度预设仅Jan1单日可能无事件（规格）；上下事件严格不含同一天；历史口径坐标近似仅显示层不改数据/筛选/着色，无事件覆盖的自由邦通过规则支持；极低帧率受100ms cap实际速度可能低于名义（防跳变优先）；其余seed示意、地图/相机既有约束沿用。未push、未新建Tag/Release、exe未签名、GitHub旧资产沿用。

## 阿拉斯加/夏威夷疆域、事件与早期原住民叠加 · 2026-12-27

- **审计去重/新增**：仅已有 `pearl-harbor` 1条（events-us-modern.mjs；无同义重复）；原位修复1（historical_affiliation+tags，保留US/日期/坐标/source/seed），合并0；新增17（early9+modern8），最终 **390事件 / 149地点 / 16关键地点 / 134疆域**（122 territory+7 land+5 internal；全部seed）。Alaska相关12、Hawaii相关6；country UK163/US203/BOTH19/OTHER5；唯一URL384；tags18；3条年度（Kamehameha1810、Klondike1897、Fairbanks1903）其余日精度。详见 `docs/DATA_PROVENANCE.md §6`、`DATA_GUIDE.md §15`、`ACCEPTANCE.md §27`。
- **实现**：源 `territoryCoverageDefinitions.json`58→68、`territoryDefinitions.json` indigenous active_to1847-12-31；`territories.mjs`新增 US-AK 62岛/陆多边形与 US-HI 8岛（keep_tiny），Alaska链原住民→俄属美洲→US district→领地→州，Hawaii链酋邦→王国→共和国→US领地→州；颜色/名称/seed/年度阶段。新Hawaii8 markers、label_offset[0,-38]修标签避让（1898/1941可见），US_BOUNDS扩至[-180,18]..[-65,72]，1997 lower48/Alaska/Hawaii同#3e8184并显示3个美国名标签；indigenous-regions 1848起不active且渲染移到独立 `territories-indigenous-fill` 主权下层（1997无INDIGENOUS PEOPLES）。源places新增12、pearl-harbor补元数据；源events新增17+原位metadata/搜索topicAliases；historicalAffiliation/CountryChip显式口径；build-data支持optional `historical_affiliation`。无手改生成物（`npm run data:build` exit0）。
- **校验器扩展**：新增共享 `scripts/lib/eventQuality.mjs` 同时被现有 `scripts/lib/validateData.mjs` 与 `tooling/validate-data.mjs` 调用：同日同义/高相似标题摘要、≤3天≤15km同主题去重并输出ids；Alaska/Hawaii必填日期一致historical_affiliation、禁止1867前Alaska/1898前Hawaii US/BOTH；要求关键IDs。`validate-territories` 增1741/1867/1898/1959/1997、Alaska/Hawaii逐426年阶段、1997 overlay0/美国fill同色、28关键区×426、Alaska/Canada边界与岛屿完整性。`scripts/verify-packaged.mjs`更新390/149/134断言。最终 `verify:data`0（134/122/7/296400，sampledYears64，28×426=11928，uncovered0/fallbackMisses0，alaskaHawaiiUsColorMatches1997 true）、governance0（duplicate candidates0、alaskaEvents12、hawaiiEvents6）。
- **测试全绿**：`npm run lint` exit0；`npm test`最终exit0（`_tooling/historymap-v10-logs/test-final2.log`）：Vitest **18文件/132用例** + Playwright **38/38（atlas29+mapKeyboardPan2+mapCameraController3+resilience4）7.3m**。新单测alaskaHawaiiCoverage/eventQuality及扩展historicalAffiliation等；新E2E两例验证US view年代切换/标签/卡片/1997无原住民大层、搜索同义唯一/俄属美洲/夏威夷王国/Pearl Harbor US领地。前次全量中有旧视角纬度断言、新例重叠debounce与瞬时W+wheel coast flake；更新后隔离3/3通过，最终全量全过。
- **最终打包**：`npm run dist:win` exit0 67.7s；Vite build8.82s，JS `dist/assets/index-CfdnNrd9.js`1,080.60kB/gzip308.54、CSS `index-B9dFKjjL.css`134.93kB/gzip24.06、HTML0.78。**Setup 90,306,284 bytes，2026-12-27 02:12:23，SHA-256 `fff129aa025c4e23aa51b2963937fba1cedba74c829f3d67bf6b7402ecce2ff4`；portable 89,882,438 bytes，02:12:26，SHA-256 `ae2dc5910a647a8dfcc64b761a2f9811947bea012a945cd8e0e6ab226b68c688`；win-unpacked/installed exe 210,221,568 bytes，02:12:00/02:12:18，SHA-256 `ca7d27fc13f0e6f9e12383da9dfd1d5050b3e69f002bb1f5fd31829e1733dba3`；SHA256SUMS刷新；/S覆盖安装0，安装哈希=unpacked；0.1.0/NotSigned。**
- **打包验证/断网**：`verify:packaged` unpacked/installed双exit0（events390/places149/keyPlaces16/countries242/territories134/errors0）。installed与portable旧4例history/pause/focus/time-v8全部exit0（离线errors0/nonlocal0/guard0/packagedTrue/exited）；**新packaged-v10-smoke双版exit0各82项检查/0失败**：1741/1867/1898/1941/1959/1997 active+可见labels+overlay+8岛点+custom historical chips+5搜索查询唯一规范事件+offline0+packagedTrue。结果与日志全部 `_tooling/historymap-v10-logs`；截图 `docs/screenshots/26…1741.png`、`27…1867.png`、`28…1997.png`。README/data README/DATA_GUIDE §15/DATA_PROVENANCE §6/INTERACTION_SPEC §5.1/ACCEPTANCE §27已更新。
- **已知限制/未发布**：全部seed示意年粒度、非精确边界；3条年度事件按整年范围；4条OTHER区域事件不进UK/US/BOTH流但marker/搜索/详情/历史口径可用；land fallback暖色hatch为v7底层纹理不是原住民层；未push、未Tag/Release、exe未签名、旧GitHub资产沿用。

## 时间轴焦点释放、快捷键捕获路由与底栏 UI 重排（v11）· 2026-12-27

- **实现**：`Timeline.tsx` 滑块 pointer-only（tabIndex -1、pointer capture、pointerdown/mousedown preventDefault、up/cancel/lost blur、onKeyDown拦截原生步进、无 focus ring/选区），footer onClick委托 pointer点击按钮blur；删除当前窗口胶囊DOM/CSS与CalendarRange，上一/下一事件改横排30px紧凑组与速度/粒度按钮视觉一致，粒度hint移独立meta，shortcut提示改←/→、Shift+←/→等。App捕获阶段统一keydown路由新纯模块`shortcutRouting.ts`；`mapKeyboardPan.isEditableTarget`只识别文本输入/textarea/select/contentEditable；Space/←→/Shift+←→/WASD输入隔离正确；AtlasMap复用同分类不改控制器。
- **校验**：`npm run lint`0；`npm run build`0（Vite3.61s，JS index-mHeka2ct.js1082.71kB/gzip309.33，CSS index-BNlG9PIy.css134.96kB/gzip24.05）；**`npm test`最终exit0**（`_tooling/historymap-v11-logs/test-final3.log`）：Vitest **19文件/136用例** + Playwright **40/40**（atlas31+mapKeyboardPan2+mapCameraController3+resilience4）**5.1m**；新增shortcutRouting4单测、焦点分类扩展、2条v11 E2E；已有自然播放/自动聚焦/三态暂停/同日合并/相机等全过。此前个别既有标签debounce/dwell竞态用轮询/rAF观测硬化，最终全绿。
- **产物/断网**：`npm run dist:win`0（35.9s）。Setup **90,306,915 bytes**，2026-12-27 11:28:53，SHA-256 `8edb5a410aed806635dffa8680c92b5b0b08cead8864ff8beb65c3f8980acff6`；portable **89,883,073 bytes**，11:28:54，SHA-256 `b13a4fc84c3e0cf6c0d3d872804df22a0e07b0958528e02c29e558ad342cf594`；win-unpacked/installed exe **210,221,568 bytes**，11:28:39/11:28:50，SHA-256 `6b4c0096af89e56f46f0ee8bea19393705848f9d2f20e1b964b5dc6ed3ec4b89`；SHA256SUMS刷新；/S覆盖安装0；verify:packaged unpacked/installed双0（无current-window、slider tabIndex -1、390/149/16/242/134、errors0）。旧history/pause/focus/time-v8 + v10 smoke + 新v11 smoke **各双版全0**：v10 smoke各82检查0失败；新v11 smoke各23检查0失败（底部无pill、滑块pointer不聚焦/无选区、箭头/Shift/空格/按钮blur/拖拽年/月/日窗口与滑块值同步、搜索隔离、offline errors0/nonLocal0/packagedTrue/exited）。全部日志`_tooling/historymap-v11-logs`。
- **文档截图**：`docs/screenshots/29-timeline-v11-footer-1776-day.png`、`30-timeline-v11-footer-detail.png`、`31-timeline-v11-footer-narrow.png`；INTERACTION_SPEC §8/§1.2/§2/§4、README、DATA_GUIDE保持数据未改、ACCEPTANCE§28已更新。
- **已知限制/未发布**：DetailPanel打开时既有自动聚焦detail-close（非可编辑，快捷键仍路由全局）；滑块刻意不在Tab序内；未改数据/未data:build/未改历史疆域/相机核心。全部seed示意；未push、未Tag/Release、exe未签名。

## 历史疆域详情卡片、overview_zh 与来源抽屉（v12）· 2026-12-27

- **概述/数据**：134疆域源定义（60+68+5内联；earlyBritish继承）全部新增`overview_zh`，generator强制并写data/territories.geojson；7 land fallback用精确通用短句27字，其余35–70字、1–2句。新增`scripts/lib/territoryContent.mjs`与`src/lib/territoryCard.ts`：29类polity_type中文映射、必填/长度/句数/兜底校验（validateData stats territoryOverviewCount=134）、未知/legacy仅中文兜底。数据134 features/25,100,099 bytes/296,400 vertices；390事件/149地点/16关键地点不变。未手改生成物；`npm run data:build` exit0。
- **卡片/来源**：AtlasMap疆域卡重做，顶部只历史政区/历史疆域无SEED，中文主标题21/英文副标12.5/年代类型12.5/概述14.5×1.6/了解更多13.5/顶部11.5px，meta中文如1707–1800·王国，主卡去技术免责/seed字；了解更多条件渲染（合法source_url），展开内嵌来源抽屉含简化GeoJSON/非精确边界/source_status=seed/真实URL/打开来源/收起，Esc先收抽屉再关卡、×/关闭按钮逐级；map click含land-fallback/indigenous underlay，兜底区域可开卡显示通用句。
- **验证/产物**：`verify:data`0（overview134/territory134/122/7；296400；无uncovered/fallbackMisses）、governance0、lint0、**`npm test`最终exit0**（`_tooling/historymap-v12-logs/test-final4.log`）：Vitest **20文件/141用例** + Playwright **41/41**（atlas32+pan2+camera3+resilience4）**5.2m**；build0 Vite4.36s（JS index-Cy2vctB8.js1085.71kB/gzip310.70、CSS index-DvWrggp6.css136.88kB/gzip24.42、HTML0.78），dist:win0 39.7s。Setup **90,319,603 bytes** 12:34:17 SHA-256 `10ae6d2f1d64d1550091c715fd53032e6e851c720dfda4d0610851ad57504161`；portable **89,895,757 bytes** 12:34:18 SHA-256 `157ef926ef2dad6f977c10112736bcb81cd9b3daaa1222cc800946a30d8332b5`；unpacked/installed exe **210,221,568 bytes** 12:34:03/12:34:12 SHA-256 `9e9955c6932c29292be374ec8e160ae231945e557281e7a841cbf1a2d12da5b1`；SHA256SUMS刷新；/S覆盖安装0；verify:packaged双0。installed/portable旧history/pause/focus/time-v8、v10(82检查)、v11(23)、新v12 card(16)全exit0离线无网络错误。截图docs/screenshots/32-territory-card-great-britain-1776.png、33-territory-card-source-drawer.png；DATA_GUIDE§16、ACCEPTANCE§29、README/data README/DATA_PROVENANCE更新。
- **限制**：数据仍全部seed示意、年粒度；概述为编辑性历史简介非逐条核验；来源URL沿用源定义不新造；主卡技术词只存在了解更多抽屉。既有标签短暂collision/debounce测试竞态只硬化等待条件，不改相机/暂停/自动聚焦/标签算法。未push/未Tag/Release/exe未签名。

## 疆域卡片“了解更多”chevron 内联 SVG 修复（v12.1）· 2026-12-27

- **根因**：v12 的展开/收起图标用字体字符 `⌃`/`⌄` 渲染，处于带 underline 的按钮内且字体缺字/基线影响下显示类似 ¥ 或残缺箭头。现改为 **inline SVG chevron**：`width=13 height=13 viewBox="0 0 16 16" fill="none"`，路径 `M3.5 6 8 10.5 12.5 6` 默认朝下，stroke currentColor / width1.8 / linecap round / linejoin round；span `.territory-source-chevron` display:inline-flex、flex:0 0 13px、13×13，transform 0→180°（0.18s ease）由现有 `territorySourceOpen` 的 `is-open` 类驱动；无字体字符/裁切/变形。
- **下划线与点击**：`.territory-note-source` inline-flex + align-items:center + gap6px + `text-decoration:none`；下划线只在文字 `.territory-source-label` span 上（1px/offset3），图标不继承下划线；按钮仍 type=button、data-testid=territory-source-link、aria-expanded/aria-controls、onClick toggle 原逻辑不变，可 Tab 聚焦/键盘激活，来源抽屉/Esc 两级关闭/兜底/卡片其他 layout 未改；不碰数据、overview_zh或生成物。
- **验证**：v12 card E2E 新增 chevron 断言（SVG/viewBox/13×13/display/flex-shrink0/fill none/stroke currentColor/width1.8/round linecap+linejoin；按钮无下划线、label下划线、icon无下划线；无⌃⌄字符；折叠 matrix(1,0,0,1,0,0)→展开 matrix(-1,0,0,-1,0,0)）并保持原有 drawer/Esc/overflow 断言；1700法国卡片截图确认：关闭态清晰向下、展开态清晰向上、文字下划线不划到图标、卡片无溢出。`npm run lint`0、`npm run build`0（Vite3.56s，JS `index-BSJ7NE-k.js`1,086.00kB/gzip310.84，CSS `index-CQ2fzagV.css`137.35kB/gzip24.50，HTML0.78）、**最终 `npm test` exit0**（`_tooling/historymap-v13-logs/test-final3.log`）：Vitest **20文件/141用例** + Playwright **41/41**，**5.5m**；为彻底消除本机全量的既有电子IPC启动瞬时竞态，playwright `waitForAtlasReady` 尾部等待提升到700ms，same-day/empty-snapshot测试对 electronApp.evaluate 增加瞬态重试（只改测试等待，不改生产IPC）；最终全量全绿。
- **最终产物/断网**：`npm run dist:win` exit0 32.3s；Setup **90,319,588 bytes，2026-12-27 13:05:49，SHA-256 `b6a18b2d89ad2df59482b1150eb74e3823aaa50ecad42f701077cefbe4457d2b`**；portable **89,895,840 bytes，13:05:51，SHA-256 `516cbfaaf2a91e98a85ddbfe3e069722842918e08297a7a27a5c74b30f626c8c`**；unpacked/installed exe **210,221,568 bytes，13:05:37/13:05:46，SHA-256 `a9f6f7687b549b742a5321daef2b5332415fb0c582b24a8688175f1fe681b5e4`**；SHA256SUMS刷新；/S覆盖安装0，安装哈希=unpacked。`verify:packaged` unpacked/installed双0；新packaged v12 card smoke在installed与portable各 **18项检查/0失败**（含新增 SVG chevron 尺寸/viewBox/stroke/round/无下划线/展开旋转180°、1700法国/1776GB/兜底卡、来源抽屉/离线/errors0），全部日志`_tooling/historymap-v13-logs`。
- **截图/未发布**：新增 `docs/screenshots/34-territory-card-france-1700-chevron.png`（1700法国全图）、`35-territory-card-france-1700-chevron-detail.png`（关闭态卡片放大：向下正常chevron）、`36-territory-card-france-1700-chevron-open-detail.png`（展开态：向上chevron+来源抽屉）；README/ACCEPTANCE§29.1同步。未改数据/概述/生成物，未push/未Tag/Release/exe未签名。

## 左侧 UI 改造阶段 1：组件拆分、行为不变（2026-12-27）

- 确认并开始实施 `docs/LEFT_PANEL_PLAN.md` 推荐方案 A；本阶段只做结构拆分与受控 props 提升，不改变行为/外观，不修改数据源/生成物。
- 拆分：原单体 `src/components/EventStream.tsx` 移除，新增 `src/components/left/`：`LeftPanel.tsx`（组合、计数/空态分支、Legend 挂载）、`LeftPanelHeader.tsx`（eyebrow/标题/旧计数/窗口/三组计数不变）、`StreamFilterBar.tsx`（三项原生 select、清除、旧排序提示不变）、`EventList.tsx` + `EventCard.tsx`（列表/卡片，testid与a11y不变）、`StreamEmptyState.tsx`（两种旧空态与预设按钮不变）。
- 状态：`streamFilters` 从 EventStream 本地提升到 `App`（初值 `ALL_STREAM_FILTERS`，传 `filters/onFiltersChange/onClearFilters`）；App 新增 `handleClearStreamFilters`。本阶段 App 仍以旧 `selectStreamEvents` 计算列表基础，`LeftPanel` 内过滤仍只影响列表；自动聚焦/上一/下一/地图/空态语义完全未接新作用域；未加排序/新下拉/OTHER/收起/焦点隔离。
- 验证（`_tooling/left-panel-logs`）：`npm run lint` exit0；`npm run build` exit0（stage1-build.log）；**`npm test` exit0**（stage1-test.log）：Vitest **20文件/141用例** + Playwright **41/41**（5.4m）全绿，证明拆分无行为回归。仅工作区新增本方案文档及上述组件/App STATUS；不涉及数据/生成物。

## 左侧 UI 改造阶段 2：统一事件作用域 + 排序 + 计数（2026-12-27）

- **纯作用域模块**：新增 `src/lib/eventScope.ts`：`selectScopedEvents(S)` / `selectScopedWindowEvents(T)` / `sortStreamEvents` / `getScopedEventDates` / `previousScopedEventDate` / `nextScopedEventDate` / `classifyStreamEmpty` / `hasActiveStreamFilters` / `formatStreamFilterSummary`；`filtering.ts` 提取 `eventMatchesStreamFilters` 并移除旧“排除 OTHER、固定重要度排序”的 `selectStreamEvents/compareByImportance`。
- **App 单一事实**：`streamFilters`、`streamSort`（默认 `DEFAULT_STREAM_SORT='importance-desc'`，不持久化）；`rawWindowEvents=W`（含OTHER）；`scopedEvents=S`（全时间轴符合筛选）；`scopedWindowEvents=T`（W∩筛选）；`streamEvents=sort(T,sortMode)`（只用于左侧显示）。左侧列表/总徽章 `T/W`、地图事件标记/关键地点窗口事件计数/epoch-plaque 计数用 T；播放自动聚焦 effect与上一/下一候选日期、`handleNavigateEvent` 的同日组用 S。同日 fitBounds/闪烁/主事件仅 scoped 成员；上一/下一按钮 tooltip 在筛选态明确“当前筛选下没有上一/下一事件”。
- **筛选/排序契约**：筛选或清除时取消自动聚焦、清 focusPulse/handled/上次扫描日、显式锁定 `userPaused`，不跳时间/窗口/粒度/速度，不自动续播；若选中事件不在新 T 则取消选中/关详情（仍在新 T 保留），地点档案/疆域不强关。排序只改列表 DOM 顺序，不暂停、不取消聚焦、不重置 handled，不影响自动聚焦行进/同日主事件/导航；刷新回重要度优先、筛选保留到会话结束。`ALL` 包含 UK/US/BOTH/OTHER，新增 `OTHER`（其他·世界背景）选项；筛选值用稳定宏观标签（英国及英属按年代/美国及英属北美按年代/英美共有/其他），卡片/详情历史政区标签仍按年代。
- **搜索手动旁路**：TopBar 搜索仍查全量 E，不改筛选；搜索到范围外事件仍跳日期、暂停 userPaused、打开详情，并由 App 传 `pinnedEvent` 给 AtlasMap 仅临时渲染/聚焦该标记（epoch-plaque 仍只算 T），DetailPanel 显示“此事件不在当前筛选范围 · 已手动定位”及“清除筛选”按钮（清筛选后若事件在窗口 T 仍保留详情）；不进入自动播放序列。
- **阶段 2 UI（原生控件/过渡样式，阶段 3 会替换最终布局/自定义下拉）**：Header 标题无筛选“时间窗事件”、有筛选“筛选结果”；总计数改为明显徽章（无筛选大数字+条；筛选 `T / W`，aria-label 完整）；移除动态三组小计数；StreamFilterBar 新增稳定标签的国家/类别/重要度原生 select、`已筛选：…`摘要、原生排序 select（重要度优先/时间升序/时间降序）；删除旧排序提示语与“地图仅显示…”脚注；空态以 `W=0` 与 `T=0` 区分（旧预设年份按钮/清除按钮待阶段3改造）；styles追加徽章、摘要、排序行、详情范围外提示样式。未改时间/相机公式、数据/概述/生成物，未做自定义深色下拉/折叠/调宽/最终视觉。
- **验证（`_tooling/left-panel-logs`）**：`npm run lint` exit0；`npm run build` exit0（Vite3.40s，JS `index-DN7aSRiQ.js`1,087.47kB/gzip311.58、CSS `index-BzUi-NwT.css`138.48kB/gzip24.72）；**最终 `npm test` exit0**（`stage2-test-final2.log`）：Vitest **21文件/145用例** + Playwright **46/46**（原41 + 新 `tests/e2e/leftPanelScope.spec.ts` 5条），**5.8m**。新增单测 `tests/unit/eventScope.test.ts`（ALL含OTHER/稳定标签、AND谓词/窗口交集、三排序比较/不改输入、scoped相邻日期同日一组、两种空态）；新增 E2E 5条覆盖：UK筛选列表/徽章/地图/相邻导航/自动聚焦跳过美国事件/筛选中止锁定 userPaused/选中清除；三排序与默认/刷新重置/排序不打断聚焦；OTHER窗口与真空vs筛选空；搜索范围外提示/临时固定/清除筛选；1863-11-19 同日组筛选后仅scoped成员。既有 historical affiliation E2E按稳定标签/移除小组计数有意更新；过滤旧单测迁移到新scope契约。阶段1提交 `cddea4a`；阶段2尚未提交前工作区已核对无 data 变更。

## 左侧 UI 改造阶段 3：最终布局、深色下拉、可折叠托盘与调宽（2026-12-27）

- **最终布局（方案 A）**：`LeftPanelHeader` 移除 CHRONICLE eyebrow 与带框窗口卡，标题+明显计数徽章+收起按钮为一行，窗口内容压缩为轻量范围行；`StreamFilterBar` 改为独立筛选摘要/清除行 + 两列字段网格（国家独占整行，类别/重要度并排）+ 排序行；删除旧动态小组计数、旧排序提示和“地图仅显示…”脚注。保留阶段2全部 scope/排序语义，排序仍只影响左侧显示且不持久化。
- **深色自定义下拉**：新增 `src/components/left/SelectMenu.tsx`（select-only combobox/listbox，`role=combobox`、aria-haspopup/expanded/controls/activedescendant、role=listbox/option、aria-selected），替换三只原生 select + 排序原生 select；深色菜单固定主题（背景#0a1d28）、选中/hover/active 层级、宽度自适应且不溢出视口、键盘 Enter/Space/↑/↓/Home/End/Esc/Tab、点击外关闭还焦点；菜单打开标记 data-atlas-menu-open，数据值 data-value。国家稳定宏观标签/OTHER与阶段2一致，所有测试已迁移到自定义菜单交互。
- **底部图例托盘**：`Legend.tsx` 重构为 `src/components/left/MapKeyDock.tsx`；摘要栏常驻（42px，显示开启图层数），**默认收起**（已持久化 true 则保持展开），展开为向上 absolute overlay（max-height:min(58vh,460px)，内部滚动），不改变事件列表 clientHeight/滚动位置；含四类国家图例、重要度/关键地点说明、底图/来源、3个图层开关、疆域示意免责/无快照提示；Esc 仅关闭托盘并还焦点 toggle，图层状态沿用原 map-layers key。修复了旧 legend-card left/bottom 残留偏移，panel scrollWidth=clientWidth=333，无横向溢出。
- **侧栏收起/调宽/持久化**：标题行收起按钮→48px 窄栏（展开按钮、竖排“事件流”、实时计数/筛选态小点；焦点自动到展开按钮，展开后回收起按钮）。右侧分隔条（role=separator、aria-valuemin300/max400/now）支持拖拽、键盘 ←/→16px、Home/End、Enter/双击复位334；只改宽度，不触发年份/事件/播放/地图。`src/lib/leftPanelPreferences.ts` key **`uk-us-history-atlas.left-panel.v1`** 只存 `{collapsed,width,keyDockExpanded}`，默认 expanded334/dock收起，宽度钳制300–400/坏值容错/localStorage异常不崩；筛选/排序/搜索/时间/selection不持久化（reload reset ALL/importance-desc）；原图层持久化 key 不变。
- **空状态去冗余**：删除空状态的6个重复/分叉年份按钮（含不在底栏preset的1863/1940），年份真空仅说明“此时间窗暂无历史事件”并指向底栏；筛选空显示 `0/W` 说明，“清除筛选”主按钮 + “下一事件”次按钮（遵循 scoped 下一日期，跳到并 userPaused；无后续时 disabled + “当前筛选下之后没有更多事件”）。旧 E2E day1700 改点底栏 preset-1776（同样保持粒度）。
- **焦点隔离**：新增 `src/lib/keyboardScope.ts#isAtlasControlTarget`（`[data-atlas-keyboard-scope="control"]`）；`shortcutRouting.resolveGlobalShortcut` 对 control scope 返回 NONE，`App` 捕获处理先识别收起/展开/菜单；展开的 SelectMenu/MapKeyDock 自己处理 Esc（仅关自身并还焦点）；`AtlasMap` 的 +/−/WASD/滚轮/双击/焦点清除全部把 control scope 视为 UI 持有键（不能移动相机）。`LeftPanel` 与 `SearchBox` 标记 scope，因此搜索清空、自定义下拉、清除、收起/展开、图层、空态按钮上的 Space/箭头/Shift箭头/WASD/斜杠不触发播放、年份步进、上一/下一或地图平移；搜索文本输入的原生输入/光标、时间轴指针/键盘既有 v11 路由保持。
- **验证（`_tooling/left-panel-logs`）**：`npm run lint` exit0；`npm run build` exit0（Vite4.16s，JS `index-DxwODOCa.js`1,094.65kB/gzip313.69，CSS `index-D-_GWUIU.css`146.59kB/gzip26.24，HTML0.78）；**最终 `npm test` exit0**（`stage3-test-final2.log`）：Vitest **22文件/151用例** + Playwright **51/51**，**6.2m**。新增 `tests/unit/leftPanelPreferences.test.ts`（默认/裁剪/坏值/存储字段/失败容错/control isolation/路由）、`tests/e2e/leftPanelLayout.spec.ts` 5条（最终布局+徽章+overlay不挤压列表+Esc还焦点；深色SelectMenu键盘/鼠标/ARIA；收起rail/键盘与pointer调宽/双层持久化/reload重置filter&sort；clear/search/menu/collapse/dock焦点隔离；空态无preset+scoped下一事件+disabled说明）。原 E2E 迁移到自定义菜单、默认折叠托盘/图层操作前打开；阶段1 cddea4a、阶段2 72e2564之后本阶段提交见git log。
- **产物/断网**：`npm run dist:win` exit0 34.9s；Setup **90,323,784 bytes，15:00:02，SHA-256 `9a1f3518e168033087ad986456efb7a618e3850a05359c8fe2de7ed376777d5e`**；portable **89,899,942 bytes，15:00:03，SHA-256 `88b29f192c4695aca3c53708e02deeb82ef4f705dda04221e3a1dae16550c4ed`**；unpacked/installed exe **210,221,568 bytes，14:59:49/14:59:58，SHA-256 `dc1e1a2b79bb3466eff41f6bb5a7fe8cd24d2ce5eb057d60c4462c6d90e9ab90`**；SHA256SUMS刷新；/S覆盖安装0，安装哈希=unpacked；`verify:packaged` unpacked/installed双0。installed+portable 离线（阻断代理/非本地资源0/pageErrors0/consoleErrors0）：新增 `packaged-left-panel-smoke.mjs` **各18检查0失败**（334布局、默认折叠托盘、深色菜单键盘date-desc、UK筛选1/5、收起rail焦点/计数、存储字段、重载保持collapsed且filter/sort重置、键盘调宽300/400/334、Escape托盘、图层、无网络错误）；v12 card smoke各18检查0失败；旧 history/pause/focus/time-v8/v10(82检查)/v11(23检查) installed/portable 全exit0（history脚本先点开折叠托盘再点图层；属于冒烟脚本适配新默认收起，不是产品回归）。
- **截图/文档**：新增 `docs/screenshots/37-left-panel-v14-default-1776.png`（默认布局）、`38-left-panel-v14-sort-menu.png`（深色排序菜单）、`39-left-panel-v14-country-menu.png`（稳定国家标签菜单）、`41-left-panel-v14-keydock-open.png`（底部图例托盘）、`42-left-panel-v14-collapsed-rail.png`（收起窄栏1/5）、`43-left-panel-v14-width300-menu.png`（300px最窄+筛选1/5）、`45-left-panel-v14-filtered-empty.png`（筛选空清除/下一事件）；README/ACCEPTANCE§30/INTERACTION_SPEC§10同步。未改数据/生成物；未push/未Tag/Release/exe未签名。

## 左侧面板标题、计数与筛选摘要清理（v15）· 2026-12-27

- **范围**：仅改 `src/components/left/LeftPanelHeader.tsx`、`src/components/left/StreamFilterBar.tsx`、`src/styles.css` 及相关 E2E 测试/截图/文档；未改 App 事件作用域/排序逻辑、任何数据源或生成物，未改自动聚焦暂停锁定、WASD+缩放、搜索、空状态、折叠/调宽与持久化实现。
- **标题与层级**：标题统一固定为 **「当前事件流」**，筛选前后不变（删除「时间窗事件」「筛选结果」切换）；上方恢复 `CHRONICLE · 纪事` eyebrow；窗口范围行保留轻量展示；标题行高度默认/筛选/清除后保持一致。
- **去冗余**：删除整个 `.stream-filter-toolbar` 行（默认「筛选 全部条件」与筛选态「已筛选：…」摘要均不再渲染）；不保留摘要 data-testid；筛选态只由三个下拉选中值、徽章和清除按钮表达；旧 CSS `.stream-filter-toolbar* / .stream-filter-idle / .stream-filter-summary` 清理。字段网格现在直接接在窗口行下，保留顶部分隔线；国家整行/类别+重要度两列/排序行排列与深色自定义下拉均保持阶段3实现（不回退）。
- **清除按钮**：`清除全部` 移到排序行最右侧（在 sort SelectMenu 之后），仅 `hasActiveStreamFilters` 时出现，排序行固定 `min-height:32px`，按钮高28px；默认态不占占位行、不显示；筛选/清除前后 header、标题行、排序行高度不变。
- **计数徽章**：默认显示 **`N 条`**（如 `2 条`，数字17px/单位11px，flex gap4）；筛选时显示 **`筛选后 1 / 2`**（前缀10px、数字17px、斜线12px、总数12px，均用 flex gap 4 明确分开，不用贴紧的 `1/2`）；徽章固定29px高、右缘固定在收起按钮左侧（筛选变宽时右缘/纵向位置不跳）；`aria-label/title` 仍完整读作“当前窗口共 2 条事件，筛选后 1 条”。收起窄栏`0/1`等旧逻辑未改。
- **验收/测试**：新增 E2E `v15 title and count cleanup at 1807`（1807 年窗共2条：UK rights5 + US science4）验证：默认/筛选标题都为当前事件流、eyebrow可见、无“筛选结果/时间窗事件/筛选 全部条件/已筛选：/全部条件”等旧文字；默认徽章 `2 条`、筛选后 `筛选后 1 / 2` 且 aria/title完整；默认无清除、筛选后清除位于排序行触发按钮右侧并垂直居中；header/标题行/徽章/排序行高度差≤0.5px、徽章右缘/y不变；清除后回 `2 条` 无清除。阶段3 layout/scope 既有测试向新标题/无摘要/徽章文案更新后全部通过。**`npm run lint` exit0；`npm run build` exit0**（Vite4.36s，JS `index-BxCivDo7.js`1,094.40kB/gzip313.59、CSS `index-DTK-DawN.css`146.54kB/gzip26.23、HTML0.78）；**`npm test` exit0**（`_tooling/left-panel-logs/v15-test-final.log`）：Vitest **22文件/151用例** + Playwright **52/52**，**6.4m**。未改 scope/排序单测。
- **打包回归**：为确保离线打包未破坏，刷新 `npm run dist:win` exit0 33.9s——Setup **90,323,163 bytes，15:30:11，SHA-256 `06166d19884f406f7122c10648c5240fbcda38b1d381f6d35bed5e1d70004d9a`**；portable **89,899,423 bytes，15:30:14，SHA-256 `097be62e2435eae28aeca5e4599d05e2059420a8919f80cd1056a39da322052f`**；unpacked/installed exe **210,221,568 bytes，15:29:58/15:30:08，SHA-256 `5e0a7f068ce57ea49f4c4733d5668983fcb1a7b0d1e50033a3c5a079db429bf8`**；SHA256SUMS刷新；/S覆盖安装0，安装哈希=unpacked；verify:packaged unpacked/installed双0；新 left-panel offline smoke installed/portable各18检查0失败（布局/菜单/筛选/rail/持久化/焦点/托盘/图层/无网络错误），仍全绿。
- **对比截图**：`docs/screenshots/46-left-panel-v15-1807-default.png`（1807默认全图）、`47-left-panel-v15-1807-filtered.png`（1807筛选UK全图）、`48-left-panel-v15-1807-default-detail.png`（默认面板放大：当前事件流+2条）、`49-left-panel-v15-1807-filtered-detail.png`（筛选面板放大：同标题+筛选后 1 / 2+排序行右侧清除全部，无摘要行）。默认/筛选 header实测高度均267.15px。未push/未Tag/Release/exe未签名。

## 左侧面板头部/徽章/折叠条视觉对齐修复（v16）· 2026-12-27

- **范围**：仅改 `LeftPanelHeader.tsx`（计数数字 markup/统一 class）、`LeftPanel.tsx` 折叠窄条 counting markup（去掉 filter dot && 大号 strong）、`styles.css` 布局/字号/对齐、必要视觉断言、截图/文档。**未改** StreamFilterBar/SelectMenu/App/eventScope、筛选/排序/作用域、数据源/生成物、时间轴/自动聚焦/WASD/搜索/空态/折叠调宽持久化逻辑。
- **展开态头部**：`.stream-heading-row` 明确 flex 行、`align-items:center`、gap8/min-height30；h2「当前事件流」display:flex、align center、height30、line-height1、font-size21、nowrap；徽章 display:inline-flex/justify center/height30，折叠按钮30×30——三者同一水平中心线（实测中心 y 均120、高度均30）。「当前窗口」为 header 后独立块 width100%/line-height16/nowrap/overflow visible，1807完整显示且在300px最窄仍无裁切（scrollWidth≤clientWidth）。
- **徽章数字**：分子/分母都改 `.stream-total-count`（16px/700/#fff0cf/tabular-nums/min-width1.15em/居中），完全一致；前缀「筛选后」10px、斜杠仅11px/500/稍淡 #a99474，不再把分母画成下标；胶囊30px高与折叠按钮一致、gap4，右缘固定；默认「2 条」、筛选「筛选后 1 / 2」多位数不跳。
- **筛选区控制对齐**：字段标签统一16px高/line-height16、字段gap5；下拉/排序 trigger 保持32px高，清除按钮从28→32px、font12/weight500、radius6、padding0 8，与排序下拉同高同中心、radius/字号一致；sort label display:flex center height32；field grid gap8/margin-top12/padding-top10。国家整行、类别/重要度两列仍对齐；不改变控件排列或深色自定义菜单交互。
- **折叠窄条**：去掉大号圆徽章内 strong14px + 孤立 filter dot；JSX 改为紧凑 count 仅由 `.stream-rail-count` 内等大 `.stream-rail-count-num`（11px/600/同色，default仅一个总数数字；筛选时 `1/2` 两个数字同字号同色同字重，斜杠9.5px略淡；0时 opacity .58弱化）构成，无 strong/dot。rail flex column align-items:center gap16 padding14→16；展开按钮30×30、竖排 title width22/font12/letter-spacing.18em/text-orientation:upright、计数高22、min-width26——展开按钮/title/count 实测中心 x=23.6（panel中心24，受1px边框），间距均16px（expand bottom112→title128→count186.5）。所有元素沿窄条中轴，不再错位。
- **验证**：新增E2E `v16 visual alignment`（标题/徽章/按钮中心差≤0.6、同高30；窗口独立行nowrap/overflow visible/scrollWidth≤client；默认与筛选 count样式完全相等16px/700/同色tabular；slash更小更淡；筛选触发/清除均32px、label16px、两列gap8/同top、clear/select同radius与font；折叠无rail-filter-dot/无strong，三元素同轴、gap16、竖排writing-mode、两数11px同 style）。全套 **`npm test` 恢复后最终 exit0**（`_tooling/left-panel-logs/v16-recovery-test.log`）：Vitest **22文件/151用例** + Playwright **53/53**，**6.4m**；`npm run lint` exit0；`npm run build` exit0（Vite4.50s，JS `index-CW6fYc_l.js`1,094.57kB/gzip313.59、CSS `index-B4pCWvNq.css`147.06kB/gzip26.29、HTML0.78）。中断前同一代码 full `v16-test-final2.log` 也53/53 green；post-reboot recovery全量复验再次green。
- **中断恢复审计**：重启后工作区仅保留4个已完成的v16源/测试修改与6张未跟踪v16截图，无冲突标记、无lock/临时文件、package.json/lock未改（diff0）、JSON可解析、无残留electron/node测试进程；删除3个中断遗留临时profile（`atlas-packaged-smoke-YLXGNw/bKRA9N`、`atlas-e2e-jo1KWp`）。中断前仅卡在打包后 `verify:packaged` 的 Electron 启动超时（主进程日志停在Loading renderer；无代码异常），重启后干净环境重跑通过；不需要也不粗暴reset任何正确改动。
- **产物/离线**：`npm run dist:win` exit0 37.8s；Setup **90,323,590 bytes，15:55:36，SHA-256 `51e2d926141cc6c59cf2d62e1001d6d710f606bf1eb402c20e53bd988b5448cb`**；portable **89,899,846 bytes，15:55:38，SHA-256 `b744ed41e3b5512cc9be27ba88aab694769f5352107fb2010543af65ae9a9275`**；unpacked/installed exe **210,221,568 bytes，15:55:21/15:55:32，SHA-256 `7cfd2fbb7cb79f12ad1af5a7e4b1936e8110f39602c80727b9e612e74149173a`**；SHA256SUMS刷新；/S覆盖安装0，安装哈希=unpacked。恢复后 verify:packaged unpacked/installed 均exit0（unpacked 5.2s、390/149/16/242/134/errors0）；left-panel offline smoke installed/portable各18检查0失败（无page/console错误、无网络请求）。
- **三态截图（v16）**：展开+默认 `docs/screenshots/50-left-panel-v16-1807-default.png`、展开+筛选UK `51-left-panel-v16-1807-filtered.png`、收起（筛选态） `52-left-panel-v16-1807-collapsed.png`；面板放大对照 `53-left-panel-v16-1807-default-detail.png`、`54-left-panel-v16-1807-filtered-detail.png`、`55-left-panel-v16-1807-collapsed-detail.png`。1807 header实测default/filtered同276.6px；数字位置/大小风格一致、无下标感；收起干净居中。未push/未Tag/Release/exe未签名。

## 左下角「图例与图层」面板精简与开关改造（v17）· 2026-12-27

- **范围**：只改 `src/components/left/MapKeyDock.tsx` 展示文案/结构、`src/lib/eventScope.ts` 的 STREAM_COUNTRY_FILTER_OPTIONS 可见标签、`styles.css` 面板样式、必要测试/截图/文档。未改地图数据/历史疆域逻辑、筛选/排序/时间轴/自动聚焦/WASD/搜索/数据生成物；地图图层状态、`map-layers`持久化key、`keyDockExpanded`/宽度/收起逻辑不变。
- **去冗余**：删除底图 Public Domain、事件来源 Wikipedia（来源待核）两行、长脚注 `legend-layer-note`、底部的 seed/来源待核/非精确边界/现代参考默认关闭文字；图层按钮 title 提示也不再含 seed/非精确边界/来源待核。来源/示意说明仍统一在“关于与来源”与事件详情，未动 About。动态无疆域快照提示保留；单行短图例「斜线：未细分/属地兜底示意」+ CSS 斜线小色块替代长说明。
- **统一命名**：国家图例与左侧国家筛选使用同一短命名（组件从 `STREAM_COUNTRY_FILTER_OPTIONS` 取标签）：`英国 / 英属`、`美国 / 英属北美`、`英美共有`、`其他`；移除（按年代）/（跨大西洋）/（世界背景）后缀。筛选行为/身份/自动聚焦等逻辑未变，仅展示标签与对应断言更新。
- **紧凑图例**：面板 country 两列四格、重要度/关键地点说明保留（圆点大小 · 重要度 1–5、当年代关键地点/当前窗口有事件）；标题精简为「事件标记」「地图图层」；底部摘要按钮精简为「图例与图层」+ `2 / 3`（meta aria-label 仍完整“已开启2/3个图层”）。展开高度由阶段3 **330.55px → 255.10px（约-22.8%）**，在默认1466视口内容无内部滚动（scrollHeight254≤clientHeight254），事件列表clientHeight364在有/无展开时相同；max-height:min(52vh,360px)仍设上限保护小视口，向上overlay不挤压列表。
- **图层开关**：每项从仅小圆点改为**明确开关轨道+滑块（28×16px，开时translateX12px、亮金色）+ 开/关文字**（`data-testid="map-layer-*-state"`），保留 `aria-pressed` 与点击切换。默认历史疆域开、周边标注开、现代参考边界关，与 stage及持久化一致；测试真实切换 modern on→开、territories off→关，并 reload 验证 `map-layers.v1` 与 `keyDockExpanded` 仍保持（现代on/历史疆域off/2 / 3）。`legend-layer-dot`/旧source/note DOM已删除。
- **验证（`_tooling/left-panel-logs`）**：新增 `tests/e2e/legendDock.spec.ts`：展开面板 innerText 不含 Public Domain/Natural Earth/Wikipedia/来源待核/seed/非精确边界/默认关闭/可独立关闭/按年代/跨大西洋/世界背景/底图：/事件来源：；四国家标签与筛选菜单完全一致；标题仅事件标记/地图图层；短斜线图例；无 legend-source/layer-note/layer-dot；默认开关文字与 aria/stage相符；轨道/滑块样式有开/关差异；展开高度<270、无内部滚动、列表高度前後一致、面板在左panel内；切换与重载持久化。`npm run lint` exit0；`npm run build` exit0（Vite3.40s，JS `index-CnkOFKw3.js`1,094.43kB/gzip313.54、CSS `index-qhI7pCYL.css`150.01kB/gzip26.81、HTML0.78）；**`npm test` exit0**（`v17-test-final.log`）：Vitest **22文件/151用例** + Playwright **54/54**，**6.2m**。既有 legend/Affiliation/scope/layout/时间轴/自动聚焦/相机等全部通过（旧测试仅按新短标签、新开关状态文案与新图例文案更新）。
- **产物/离线**：`npm run dist:win` exit0 32.0s；Setup **90,323,727 bytes，16:46:57，SHA-256 `e10b2fe101ed9c4d2a1deb63ea398439cafe7bdae78583f543e430d3d0d6d4dc`**；portable **89,899,883 bytes，16:46:59，SHA-256 `9384527692346631210354d4d392b8454c4f0be73ad7712413703b86ed91633f`**；unpacked/installed exe **210,221,568 bytes，16:46:44/16:46:54，SHA-256 `e0683437c6ff5c0d2e6f51b040a05559ae10e5dc23db565557c4fae8a3877c59`**；SHA256SUMS刷新；/S覆盖安装0，安装哈希=unpacked；verify:packaged unpacked/installed双0；left-panel offline smoke installed/portable各18检查0失败（已更新外部smoke断言v17短文案/开关状态/隐藏技术字/紧凑高度）；installed v12 card smoke 18检查0失败。
- **截图**：`docs/screenshots/56-left-panel-v17-legend-collapsed.png`（收起全图）、`57-left-panel-v17-legend-expanded.png`（展开全图）、`58-left-panel-v17-legend-collapsed-detail.png`、`59-left-panel-v17-legend-expanded-detail.png`（1807，面板放大对照）。未push/未Tag/Release/exe未签名。

## 左侧 UI 字号、行高与控件整体放大（v18）· 2026-12-27

- **范围**：仅改 `src/styles.css` 左panel排版（scoped overrides）、`SelectMenu.tsx` 增加选中项完整 `title` 兜底、必要视觉断言、截图/文档；未改筛选/排序/作用域逻辑、数据源/生成物、右侧详情、时间轴、地图标签、自动聚焦锁定、WASD、搜索或离线打包逻辑。v18 新样式集中追加在 styles.css 末尾，不改旧规则行为，不改组件DOM结构（仅 SelectMenu title 属性）。
- **字号/层级（实测）**：CHRONICLE eyebrow **11.5px/1.4**；标题当前事件流 **19px/1.35**、高32；徽章计数分子分母均 **14px/700** 同色（前缀/斜杠/条 12px、斜杠略淡，gap4、高32）；当前窗口 **12.5px/1.4**（独立整行、nowrap、无裁切）；筛选标签与排序标签 **12.5px**（label高18、间距6）；下拉/清除按钮 **13.5px**、控件高 **38px**（原32，padding10）、排序行高38；清理后的深色菜单选项13.5px/padding8×10/max-height280。事件卡英标题17px/1.35、中文副标14.5px/1.5、政体chip12.5px、政体code12px、重要度数字13px、元信息12.5px、日期12px/1.4，卡片padding16/12/15/14。空状态h3 20px、正文13.5px/1.65、主/次按钮13.5px/38px、提示12px。图例托盘标题13px、国家项12.5px、重要度/关键地点/斜线说明12px、图层行13px（min-height30px）、状态开/关13px、底部折叠条13.5px/meta12.5px/高44px。折叠窄条标题13px、计数数字12px、斜杠10.5px、展开按钮32×32、间距16。所有辅助字号≥12px（除明确的 eyebrow 11.5）。
- **不溢出/不截断**：334px 实际默认 header310.7px、事件滚动区328px（>300）且 panel scrollWidth333≤clientWidth333；卡片无 child 越界/水平滚动；300px最窄时 header、筛选控件仍不重叠/不换行错位；国家/类别/重要度当前值在300px全部完整显示，最长排序“时间升序（最早在前）”如必要时仅省略视觉并以按钮 title 保留完整文本（SelectMenu trigger title=选中label）；窗口文本scrollWidth≤clientWidth；空态/图例无横滚；1998 长政体标签在300px仍在卡内且不撞重要度。滚动列表可用。
- **图例/图层**：字号放大后仍用向上overlay，不挤压列表；展开内容实测高 **292.9px**（v17旧255.1、v17前330.55；本轮仍低于330且无内部滚动 scrollHeight292≤clientHeight292，宽332≤332）；事件列表clientHeight328在开/关托盘时相同。底部摘要仍“图例与图层 2 / 3”（高44），图层开关28×16px、开/关文字13px不变，阈值更新为<310。
- **验证（`_tooling/left-panel-logs`）**：新增 `tests/e2e/leftPanelTypography.spec.ts`：334与300px两档检查所有指定字号/行高/控件高度、badge分子分母同style、标题/徽章/折叠按钮32px中心对齐且不重叠、窗口完整、筛选控件全部38px、图例分组13px/行12px/图层行30-32/展开<310且无横纵溢出、列表高度不变；事件卡标题/副标/元信息字体和child越界检查（1807/1807/1998，1998长政体chip不撞重要度）；排序长值在300仅允许带完整title的省略；折叠窄条48px宽、中心轴对齐/gap16、计数12px、panel scrollWidth≤clientWidth。既有layout/legend/scope/自动聚焦/时间轴/相机等视觉测试按新尺寸更新并全绿。**`npm run lint` exit0；`npm run build` exit0**（Vite3.63s，JS `index-C9jDkKNk.js`1,094.44kB/gzip313.54、CSS `index-vgvh7As6.css`154.22kB/gzip27.47、HTML0.78）；**`npm test` exit0**（`v18-test-final.log`）：Vitest **22文件/151用例** + Playwright **55/55**，**6.7m**。
- **产物/离线**：`npm run dist:win` exit0 29.0s；Setup **90,324,250 bytes，17:05:30，SHA-256 `23d68b8dc45be58eaf130afc674e46d0e86d9dadbe15a8ea561cd45ae2ff73f3`**；portable **89,900,410 bytes，17:05:32，SHA-256 `89ad4ffbed9adf0bd5a9d34fbd6e4776489a82418ed3dfc39c90a16035418662`**；unpacked/installed exe **210,221,568 bytes，17:05:18/17:05:28，SHA-256 `fbde026e8ea7753134cd33afb858760c02b892a66d388892bfb304cb049e76d9`**；SHA256SUMS刷新；/S覆盖安装0，安装哈希=unpacked；verify:packaged unpacked/installed双0；left-panel offline smoke installed/portable各18检查0失败（外部smoke阈值更新为dock<310；功能/持久化/焦点/无网络错误检查通过）。
- **截图**：1801年窗四态——`docs/screenshots/60-left-panel-v18-default.png`（默认展开全图）、`61-left-panel-v18-filtered.png`（筛选UK 1/1）、`62-left-panel-v18-legend-expanded.png`（图例/图层展开）、`63-left-panel-v18-collapsed.png`（收起）；面板放大 `64/65/66/67` 对应四态。未push/未Tag/Release/exe未签名。

## 现代参考边界全局清晰化（v19）· 2026-12-27

- **范围**：仅改 `AtlasMap.tsx` 现代参考边界两个 line layer 的样式/顺序/显隐联动和只读样式诊断属性、`MapKeyDock.tsx` 一行短图例、`styles.css` 图例间距微调（保持<310）、必要E2E与历史标签时序断言；未改国家countries.geojson/历史疆域/事件/地点数据源、生成物或筛选/排序/scope/时间轴/自动聚焦/WASD/搜索/折叠调宽/离线逻辑。
- **样式**：亮冷色 `#e6f4ff` 虚线，`line-opacity 0.9`，`line-dasharray [5,4]`；线宽 zoom 插值 `1.5→1.2, 4→1.5, 6→1.9, 10→2.6, 14→2.8`（低zoom约1.2–1.5、中高1.9–2.8；map max12实测2.7）。下方深色光晕 `#06131d`，opacity0.48，zoom线宽 `1.5→3.2, 6→3.6, 10→4`（3.2–4px）；round join/cap，虚线圆点节奏、不冒充历史实线。均使用现有离线 `countries` source，无在线瓦片/新数据。
- **顺序**：MapLibre style order实测 `ocean,graticule,countries-fill,territories-land-fill,territories-land-hatch,territories-indigenous-fill,territories-fill,territories-outline,territories-island-dots,territories-internal-outline,countries-modern-glow,countries-outline`——历史填充→历史实线/内部线→现代光晕→现代亮虚线；事件/关键地点/脉冲和主要标签均为DOM overlay位于canvas之上，未被现代线压住。旧仅0.055米色1.1/3.4细线已替换。
- **联动/全局**：两图层初始及默认layout.visibility none；同一effect由 `mapLayers.modernBoundaries` 同时设置 `countries-modern-glow`/`countries-outline` visibility（不依赖snapshotYear/地图区域/时间过滤）；关→nil/开→visible即刻生效。舞台只读属性 `data-modern-boundary-line-visible`/`-glow-visible`/`-layer-order`/`-style` 暴露实际MapLibre状态供E2E断言；开关UI文字开/关、`aria-pressed`、3/3计数、map-layers持久化与原有key不变。重载后实际线/光晕仍visible。
- **图例**：保留紧凑深色托盘，加一行「现代参考边界：亮色虚线」并配小虚线色块；未恢复Public Domain/Natural Earth/Wikipedia/来源待核/seed/非精确边界/默认关闭；展开内容实测高 **296.7px**（仍<310，v18为292.9），列表高度不变。全部图标说明/字号保持v18。
- **自动化验证（`_tooling/left-panel-logs/v19-test-final2.log`）**：新增 `tests/e2e/modernBoundary.spec.ts` 两测试。①实际样式/顺序检查：颜色、opacity、dash、各zoom线宽/光晕宽、光晕透明度/深色、历史outline在glow之前/glow在outline之前、默认双hidden、开关双visible/双none、开关文字与2/3↔3/3计数及持久化。②真实像素解码对比（同状态截图off vs on）：8个年份广域 + 1776北美/欧洲/跨大西洋共11状态；changed像素 1654=93,511、1700=93,523、1776=94,576、1812=95,130、1848=95,000、1945=95,830、1997=96,156、2025=95,907；1776 US=66,658、UK=44,500、Atlantic=94,277；亮冷色变化像素各>22,000，maxDelta>590；全部断言通过。关→开→关后再截图与最初off帧对比 meanDelta<0.05/changed<250（实际无残留）。历史标签测试原本在seek1654后于trailing rAF前读取旧年份标签，补等待后isolated及最终full通过；不改产品标签逻辑。**`npm run lint` exit0；`npm run build` exit0**（Vite3.85s最终test build；JS `index-1kbSffgC.js`1,095.97kB/gzip313.88、CSS `index-DfJtG_1N.css`154.48kB/gzip27.52、HTML0.78）；**最终 `npm test` exit0**：Vitest **22文件/151用例** + Playwright **57/57**，**7.1m**。
- **产物/离线**：`npm run dist:win` exit0 27.9s；Setup **90,324,466 bytes，17:35:34，SHA-256 `fada8a27080d3e35df330e3cbdf6e830c88b633c157e04c753377a518a52aea4`**；portable **89,900,730 bytes，17:35:35，SHA-256 `6da4ca4a8fee4c2aac9f1580e5d730dc7a35d44aea4b2069a353b465d3c0701e`**；unpacked/installed exe **210,221,568 bytes，17:35:22/17:35:32，SHA-256 `96253ce2c6dd32512c00bbf4c4017dd420106224f38ce3ddcfdaba5ec63c03f4`**；SHA256SUMS刷新；/S覆盖安装0、哈希=unpacked；verify:packaged unpacked/installed双0；更新后的 left-panel offline smoke installed/portable各**20检查0失败**（新增v19亮虚线/光晕样式、顺序、开/关实际可见性断言；仍无网络/无page/console error）。
- **多年代/多区域对比截图**：`68-modern-boundaries-years-1654-1812.png`（1654/1700/1776/1812各关闭|开启）、`69-modern-boundaries-years-1848-2025.png`（1848/1945/1997/2025）、`70-modern-boundaries-regions-1776.png`（北美/欧洲/跨大西洋）；`71-modern-boundaries-legend-on.png`为图例展开+现代参考边界开启的完整应用，`72-modern-boundaries-legend-on-detail.png`为图例小虚线说明/开关3/3放大。未push/未Tag/Release/exe未签名。
NaN
## 顶栏/地图状态提示收口到“关于与来源”（v21）· 2026-12-27

- **范围**：只改顶栏（TopBar 移除徽章与props）、地图右下角（AtlasMap 移除 seed-notice 及 seedCount prop）、AboutDialog 统一内容/链接、App 透传清理、styles.css 顶栏居中三列/弹窗新分区与响应式、electron/externalLinks.ts 仅新增项目GitHub路径前缀白名单、必要测试/文档/截图。未改事件/地点/疆域数据源或生成物、时间轴、筛选排序、自动聚焦暂停锁定、WASD+缩放、搜索、图例图层、折叠调宽和离线打包逻辑。
- **删除冗余提示**：顶栏不再渲染“离线运行”和“演示数据 N（已核验）”任何分支/DOM（`.runtime-badge`/`.source-badge` count0）；地图右下角不再渲染“含演示数据，来源待核/全部来源已核验”任何分支/隐藏占位（seed-notice count0）。保留右上角“关于与来源”唯一按钮；`.topbar-actions > *` 仅1个按钮；没有新增状态栏。
- **顶栏布局**：topbar 改三列 `minmax(0,1fr) minmax(250px,540px) minmax(0,1fr)`；默认1466px实测搜索框cx733.2=topbar中心/viewport中心，宽540、高40、顶栏高68；1180最小宽度也通过无重叠居中。右侧仅about按钮(约108×32)，无空洞徽章。
- **关于与来源统一内容**：标题改“关于与来源”；软件与版本显示“英美历史地图（1600–2025）”+ **版本：v0.1.0**（Electron app.getVersion读package.json，经appInfo）；仓库 https://github.com/Brichlinnn/AE_History 、反馈与纠错 .../issues、发布页 .../releases 三链接均可见可点击。离线说明（应用/底图/历史疆域/事件地点全内置，不请求在线瓦片/API/字体；外链仅点击时系统浏览器打开，不在应用内加载在线页面）。数据状态与免责声明：当前为演示/学习数据、事件来源待逐条人工核验；seed=演示/待核，verified=已核验（当前390/0，保留统计）；历史疆域简化示意、非精确边界；斜线=未细分陆地/属地兜底；底图 Natural Earth1:50m（Public Domain）；事件来源以 Wikipedia 条目及公开档案外链为主。AI辅助声明原文完整展示（尚未逐条替代人工史料核验、错误请GitHub Issues反馈指正）；默认日志 `%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log` 仅排查启动/运行问题、不是事件来源；同时显示实际本机log/userData/Electron运行环境。删除旧错误描述（territories空种子、Natural Earth1:110m、全部已核验等）；保留Magna Carta背景阅读、快捷键、第三方许可。
- **外链与离线**：主进程白名单新增仅 `github.com/Brichlinnn/AE_History` 路径前缀（仓库/子路径/末尾，拒绝其他项目及仿冒域名）；既有Wikipedia等保留。E2E真实点击三链接经IPC→shell.openExternal stub记录依次repo/issues/releases，BrowserWindow仍1个、dialog保持、renderer性能资源无http(s)请求、无page/console error；启动/断网 exe 正常。About `.about-scroll` overflow-y:auto；720×540小窗 dialog (14,14,692,512)在viewport内、scrollHeight1742>CH377、scrollW=CW=682、body/overlay无横溢，可滚到底部日志；默认也可滚动（1494>690）。
- **测试（`_tooling/left-panel-logs/v21-test-final.log`）**：新增 `tests/e2e/topbarAbout.spec.ts` 2测试（DOM不存在/无文本残留、顶栏布局宽/窄居中、About所有分区/版本/原句/三个href/小窗滚动；桥接三链接真实点击+无网络/无新窗）；mainSecurity新增GitHub项目/子路径允许与仿冒拒绝断言（6用例）。更新既有atlas启动/About断言（不期待旧徽章）；更新repo内 `scripts/verify-packaged.mjs`：旧seed-notice断言改为clean DOM+About版本/AI声明/3链接/href检查（因旧断言等待已删除节点）。**`npm run lint` exit0；`npm run build` exit0**（最终test build Vite3.74s，JS `index-Dq4bJxTY.js`1,100.62kB/gzip315.24、CSS `index-YP0awtzw.css`159.39kB/gzip28.42、HTML0.78）；**`npm test` exit0**：Vitest **23文件/156用例** + Playwright **62/62**，**7.6m**。
- **产物/离线**：`npm run dist:win` exit0 30.3s；Setup **90,326,548 bytes，18:32:27，SHA-256 `c195ded0acb0f4ad25dcad4a1e8ffa265ffb385bb2c225fdfd0c69fd2f17cfc8`**；portable **89,902,706 bytes，18:32:29，SHA-256 `e6cf8d4a0f8255506a745072988ffb66d8daf2465ca903f81158ebd3b4cdc1ed`**；unpacked/installed exe **210,221,568 bytes，18:32:15/18:32:24，SHA-256 `f2dbd1acf868aebafc320c9ca0babd992f34217a78775881119c9cc166d89146`**；SHA256SUMS刷新；/S覆盖安装0，哈希一致；verify-packaged unpacked/installed双0（含新About断言）；left-panel offline smoke installed/portable各 **23检查0失败**（新v21 clean topbar/map+About版本/链接/AI/log检查）。
- **文档同步**：`docs/DATA_GUIDE.md` 现行UI口径注+§17、当前现代参考边界/图例/seed UI说明改为现行；`docs/DATA_PROVENANCE.md` 现行UI口径注+§7、旧「界面统一显示含演示数据」改为详情chip+About统一说明；README截图链接/计数更新。数据源与生成物未改。
- **截图**：`78-topbar-clean.png`（干净顶栏+居中搜索+无地图右下角浮框）、`79-about-sources-top.png`（关于与来源顶部：版本+三链接+离线+数据状态）、`80-about-sources-data-ai.png`（数据状态卡/免责声明）、`81-about-sources-log.png`（AI声明/背景/快捷键/日志/运行环境）、`82-about-sources-small-window.png`（720×540可滚动不溢出）。未push/未Tag/Release/exe未签名。

## v0.2.0 发布准备与公开更新 — 2026-12-27

- **发布判断**：适合发布 v0.2.0（相对 v0.1.0 是首个正式功能更新）。代码与数据验收全绿、离线打包/安装/verify/断网冒烟全通过、GitHub 仓库为 public 且当前 gh 账号 Brichlinnn 具 admin/push 权限；唯一发布注意项是演示数据/示意疆域口径、Windows x64 only 与 Setup/portable 未签名，已在 Release 说明和弹窗中明确，不构成阻塞。
- **版本/链接一致性**：`package.json` 与 `package-lock.json`（根版本）由 0.1.0 统一升至 **0.2.0**；About 实测显示 **v0.2.0**（读取 package.json，经 app.getVersion/appInfo）；README 当前版本/发布链接/下载资产链接与发布说明均指向 v0.2.0；仓库/反馈/发布 URL 统一为 `https://github.com/Brichlinnn/AE_History`、`.../issues`、`.../releases`。新截图 `docs/screenshots/83-about-v020.png` 记录 About 的 v0.2.0 版本与三链接；旧 v21 截图保留为历史。
- **Release 元数据**：Tag 名 **v0.2.0**（annotated）；Release 标题 **v0.2.0 — 英美历史地图 · 离线历史地图集公开更新**；发布说明文件 `docs/releases/v0.2.0.md`（主要更新、本轮功能清单、演示/待核、历史疆域示意、AI 辅助整理声明、反馈 Issues URL、已知限制、下载大小/SHA-256/验收）。从最终 release commit 创建并正常 push main 与 v0.2.0 tag，无 force push、无历史重写。
- **重新验收（`_tooling/left-panel-logs/v020-*.log`）**：最终版本重启验证 `npm run lint` exit0；`npm test` exit0（Vitest **23文件/156用例** + Playwright **62/62**，7.3m）；`npm run build` exit0（Vite3.38s，JS `index-Dq4bJxTY.js`1,100.62kB/gzip315.24、CSS `index-YP0awtzw.css`159.39kB/gzip28.42、HTML0.78）；`npm run dist:win` exit0 31.5s（Vite3.30s+cache）。全部版本标记为0.2.0。
- **最终产物（release/ 忽略目录，未入 git）**：Setup **90,326,586 bytes，2026-12-27 18:51:01，SHA-256 `f0469dd099bdfca520ee677eec38ee30fb0258660bdb8618d9756ae44367f9ce`**；portable **89,902,766 bytes，2026-12-27 18:51:02，SHA-256 `8d440104462329e235822b5adf51aedd117b6c4df08a4c2b37e035f6b6815499`**；unpacked exe **210,221,568 bytes，18:50:47，SHA-256 `f1017b6c929f619090f61a9d6b8641d1abd19e374782d53349ceacd457496124`**；`release/SHA256SUMS.txt` 按发布常规写 Setup/portable 两行（与 Release 说明一致）。/S 覆盖安装 exit0；installed exe哈希=unpacked；verify-packaged unpacked/installed 双0（验证 About 版本等于当前 package.json v0.2.0）；更新版 left-panel offline smoke installed/portable 各 **23检查0失败**（无网络/page error/console error）。
- **发布资产**：GitHub Release v0.2.0 上传 `release/AngloAmericanHistoryAtlas-Setup.exe`、`release/AngloAmericanHistoryAtlas-portable.exe`、`release/SHA256SUMS.txt`；源 tar/zip 由 GitHub 生成。
- **工作区/忽略项**：发布提交前 git status 应干净；`release/`、`node_modules/`、`dist/`、`dist-electron/`、`*.log`、`test-results/`、`playwright-report/` 均在 .gitignore；`git ls-files release node_modules '*.log'` 为空；验收日志保存在 `_tooling/left-panel-logs` 未提交。未修改事件/地点/疆域数据源/生成物或应用功能逻辑，仅版本与发布文档/截图更新。

## 最终阶段清单
- [x] 阶段 1：工程骨架、Electron 安全壳、日志与单实例
- [x] 阶段 2：离线底图、地点与事件数据
- [x] 阶段 3：地图、时间轴及全部交互
- [x] 阶段 4：健壮性、错误恢复与界面走查
- [x] 阶段 5：测试、lint、build 与 Windows 打包
- [x] 阶段 6：实机验收与交付
