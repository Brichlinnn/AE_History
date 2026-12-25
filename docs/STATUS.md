# AngloAmericanHistoryAtlas — 阶段状态

> 项目：英美历史地图（`C:\projects\uk-us-history-atlas`）  
> 最近更新：2026-12-26（Asia/Shanghai）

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

## 最终阶段清单
- [x] 阶段 1：工程骨架、Electron 安全壳、日志与单实例
- [x] 阶段 2：离线底图、地点与事件数据
- [x] 阶段 3：地图、时间轴及全部交互
- [x] 阶段 4：健壮性、错误恢复与界面走查
- [x] 阶段 5：测试、lint、build 与 Windows 打包
- [x] 阶段 6：实机验收与交付
