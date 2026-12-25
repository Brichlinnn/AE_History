# 验收记录 · AngloAmericanHistoryAtlas 0.1.0

> 验收日期：2026-12-26（Asia/Shanghai，UTC+8）
> 仓库：`C:\projects\uk-us-history-atlas`  
> 结论：**通过**——全部强制命令退出码为 0，最终安装包、已安装程序与便携版均经过实际运行验证；已知限制见文末。
> 发布定位：`v0.1.0` 首个公开预览版（发布前已将包版本/安装包版本从内部验收用的 1.0.0 统一对齐为 0.1.0，并重跑全部验收）。

## 1. 验收环境

| 项目 | 值 |
| --- | --- |
| 操作系统 | Microsoft Windows 11 Home China，Version 10.0.26300（64 位） |
| 当前用户权限 | 非管理员账户；`IsInRole(Administrator)=False`，完整性级别 `Medium`（未提权） |
| 构建 Node / npm | Node.js `v20.20.2` LTS / npm `10.8.2`（项目外部官方工具目录） |
| Electron | `38.8.6`（捆绑 Chromium `140.0.7339.249`） |
| 安装包技术 | electron-builder `26.0.20`，NSIS 3.0.4.1，x64 |
| 安装/进程时间 | 最终命令与安装验证约 02:13–02:18（Asia/Shanghai） |

**构建网络说明**：本机访问 GitHub 资产下载链路会停滞，因此构建时设置了  
`ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` 与  
`ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/`。  
Electron 官方 SHA-256 已核对一致；electron-builder 按内置 SHA-512 校验下载物。这些镜像只用于构建机获取二进制，不进入应用运行路径。

**构建机缓存说明**：首次 `npm run dist:win` 在解压 `winCodeSign-2.6.0.7z` 时，7-Zip 因当前用户无符号链接权限而无法创建该归档中两个 macOS `darwin/10.12/lib/*.dylib` 符号链接，退出码 2（最小复现：非管理员执行 `7za x -snld winCodeSign-2.6.0.7z`，报 `Cannot create symbolic link ... darwin\10.12\lib\libcrypto.dylib`）。Windows 需要的 `rcedit-x64.exe`、`signtool.exe` 等已完整解出；将它们所在的已下载缓存目录复制到 electron-builder 期望的 `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0` 后，后续所有 `npm run dist:win` 均成功。此为构建机外部缓存准备，未修改应用代码或任何官方归档内容。

**环境变量说明**：当前自动化构建宿主的 shell 会导出 `ELECTRON_RUN_AS_NODE=1`，普通用户双击 exe 不会有该变量。Playwright 测试 helper、`npm run verify:packaged`、`npm run dev` 与手动便携版验收均显式移除了该变量（见 `tests/e2e/atlasApp.ts`、`scripts/verify-packaged.mjs`、`scripts/dev.mjs`）。下文安装/便携版结果均在真实桌面进程（非 Node 模式）下获得。

## 2. 最终交付物

| 文件 | 大小（字节 / MiB） | SHA-256 | 说明 |
| --- | ---: | --- | --- |
| [`AngloAmericanHistoryAtlas-Setup.exe`](https://github.com/Brichlinnn/AE_History/releases/download/v0.1.0/AngloAmericanHistoryAtlas-Setup.exe) | 88,778,419 / 84.67 | `22be6515923454a000d29ec0224f876905ba2012657ff04346811fa2b5ccd8ed` | NSIS 安装包，x64，per-user，v0.1.0 |
| [`AngloAmericanHistoryAtlas-portable.exe`](https://github.com/Brichlinnn/AE_History/releases/download/v0.1.0/AngloAmericanHistoryAtlas-portable.exe) | 88,354,670 / 84.26 | `34d4cc8836571ecca6bfeb97863c9ca9e4e054d4751946927de88f92dca1cc99` | 便携版单文件 exe，v0.1.0 |

两个 exe 的 `ProductName` 均为 `AngloAmericanHistoryAtlas`，`FileVersion` 为 `0.1.0`。`Get-AuthenticodeSignature` 结果均为 `NotSigned`（未配置商业代码签名证书，详见已知限制）。`app.asar` 内 `package.json` 的 `version` 亦为 `0.1.0`。

`release/win-unpacked/` 是最终自解包目录，`release/AngloAmericanHistoryAtlas-Setup.exe.blockmap`、`release/latest.yml` 与 `release/builder-debug.yml` 是打包伴随文件。`app.asar` 为 1,172,869 字节，只含 `dist/`、`dist-electron/` 与 `package.json`，不含 `node_modules`；`resources/data/` 含全部 5 个数据文件（另有说明文件），`resources/icon.png`、`resources/THIRD_PARTY_NOTICES.md` 随包分发；`resources/app-update.yml`（110 字节）是 electron-builder 自动生成的元数据，应用代码未启用自动更新，不会因此发起网络请求。

## 3. 强制命令验收

最终代码冻结后按顺序执行（日志保存在构建机 `C:\projects\_tooling\release-v0.1.0-logs\`）：

| 命令 | 退出码 | 实际结果摘要 |
| --- | ---: | --- |
| `npm ci` | 0 | 清空 `node_modules` 后从 `package-lock.json`（version `0.1.0`）重装：`added 613 packages, and audited 614 packages in 1m`；Node 20 下无 EBADENGINE；仅有 electron-builder 传递开发依赖的 deprecated 警告。 |
| `npm run verify:data` | 0 | 343 事件、129 地点、16 关键地点、177 个 Natural Earth 要素；`✓ Atlas data passed all structural, coverage, and provenance-guard checks.` |
| `npm run lint` | 0 | `eslint . --max-warnings=0`，0 error / 0 warning。 |
| `npm test` | 0 | Vitest：**6 个测试文件、34 个测试全通过**；随后自动重新 build 并运行 Playwright Electron E2E：**9 个测试全通过**（30.5 s）。 |
| `npm run build` | 0 | `tsc --noEmit`（渲染 + 主进程）、Vite 5.4.21（`✓ built in 4.57s`）、`tsc -p tsconfig.electron.json` 全通过。渲染 JS `1,021.30 kB`（gzip `288.30 kB`）、CSS `120.91 kB`（gzip `21.23 kB`）、HTML `0.78 kB`；Vite chunk 警告已通过合理的离线打包阈值消除。 |
| `npm run dist:win` | 0 | 重新完成类型检查、Vite/TS 构建与 electron-builder 打包，产出上述两个最终 exe 与 win-unpacked。 |
| `npm run verify:packaged` | 0 | 启动 `release/win-unpacked/AngloAmericanHistoryAtlas.exe`（Playwright `_electron`，隔离 profile）：标题「英美历史地图」、1700 默认窗口、343 事件、129 地点、16 关键地点、177 国界要素、**0 console error / 0 page error**。 |
| `node scripts/verify-packaged.mjs <已安装 exe>` | 0 | 对 NSIS 实际安装后的 exe 重复同一验证：`ok=true, isPackaged=true`，读取 `resources/app.asar` 与 343/129/16/177 全部成功，0 报错。 |
| `npm audit --omit=dev` | 0 | `found 0 vulnerabilities`（最终打包不携带 `node_modules` 运行时依赖）。 |

说明：`npm ci` 对全部开发依赖（含 electron-builder、Playwright、Vitest、jsdom 的传递包）报告 `31 vulnerabilities (11 moderate, 15 high, 5 critical)`，属于构建/测试工具链的 dev-only 审计结果，不是随包运行时代码；公告数量会随 npm 审计库更新而波动，建议后续在有兼容版本时升级工具链。`npm test` 中每一步退出码均为 0（见 `test.log` 中 `Test Files 6 passed`、`Tests 34 passed`、`9 passed`）。

### 3.1 执行的实际命令

```powershell
$env:Path = 'C:\projects\_tooling\node-v20.20.2-win-x64;' + $env:Path
Set-Location 'C:\projects\uk-us-history-atlas'
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
npm ci
npm run verify:data
npm run lint
npm test
npm run build
npm run dist:win
npm run verify:packaged
node scripts/verify-packaged.mjs "$env:LOCALAPPDATA\Programs\AngloAmericanHistoryAtlas\AngloAmericanHistoryAtlas.exe"
```

## 4. 自动化测试明细

### 4.1 Vitest（34 个）

- `tests/unit/time.test.ts`（9）：1600–2025 边界、默认 1700/365 天窗口、1776 闰年 365 天结束于 12-30、30/1 天窗口、终点截断、日期往返、步进一年、闰日、边界钳制。
- `tests/unit/filtering.test.ts`（9）：单日/区间事件与窗口相交（含边界）、当前国家事件流（排除 OTHER、重要度降序）、地点时间升序与窗口过滤、地点计数、搜索规范化/中英文/别名/不搜索摘要/数量上限。
- `tests/unit/data.test.ts`（4）：内置 343 条数据全部结构/数量/关键地点/来源 URL/坐标一致校验；坏 `source_url`、重复 id、坏坐标、关键地点不足 3 条均能被检测。
- `tests/unit/dataLoader.test.ts`（4）：仅通过 `window.historyAtlas.readData` 读取 5 个白名单文件；IPC 拒绝、结构错误、缺失桥均报错。
- `tests/unit/mainSecurity.test.ts`（6）：数据文件白名单/路径遍历/缺失/坏 JSON；外链白名单（允许 Wikipedia/NPS/档案馆，拒绝 javascript/file/仿冒域/超长）；日志写入、结构化错误与循环引用、5 MB 轮转。
- `tests/unit/ErrorBoundary.test.tsx`（2）：健康子树正常渲染；渲染异常显示恢复页、错误摘要、日志路径与“重新加载界面 / 重新启动应用”按钮。

### 4.2 Playwright + Electron（9 个，全部通过）

1. `boots offline with the 1700 window, full bundled data, 16 key places and no network dependency`（2.6 s）——离线启动、默认窗口、343/129/16/177 读取、CSP、无外部资源、16 个关键地点均在视口内、无网络拦截日志、`window.open` 被拒绝、无 Node 全局泄漏、0 页面/控制台错误。
2. `plays, pauses and freezes the window; changes speed/granularity; steps years and seeks to range ends`（4.5 s）——空格播放与暂停冻结、0.25× 与 4× 实际推进量比较、年/月/日窗口、`←/→` 年份步进、滑块 `Home/End` 到 1600/2025。
3. `sorts the current stream by importance, opens event details from a row, and centres the map after resizing`（3.1 s）——1776 年 5 条事件重要度 5,5,5,4,4、点击条目打开 Common Sense 详情、验证摘要/日期/地点/类别/重要度/来源 URL/演示标签、地图中心为 `-75.1652,39.9526` 且标记在缩小后的地图视口中心、Esc 关闭。
4. `searches events and places, switches place scope, and opens details from map markers and keyboard search`（5.9 s）——事件搜索跳转至 1773-12-16 并暂停、London 91 条全部/当前窗口（0 条）/返回全部/点击进入事件、Boston 当前窗口 2 条日期升序、关键地点标记真实点击、事件圆点真实点击、`/` 聚焦搜索、↑/↓/Enter 键盘搜索、中文标题搜索、无结果与 Esc。
5. `shows About and legend controls, keeps Escape precedence, and opens a Wikipedia source through the main-process bridge`（2.7 s）——About 弹窗数据与路径、Esc 先关弹窗再关面板、图例折叠/展开及内容、来源链接经 preload IPC 到主进程 `shell.openExternal` 桩并写入日志、0 页面错误。
6. `first run creates a missing profile directory before taking the single-instance lock`（2.0 s）——传入一个尚未存在的 profile 路径，应用创建目录、取得单实例锁、写日志并完成离线启动。
7. `shows a load-failure screen, logs the failure, and recovers through Retry when data becomes readable again`（3.7 s）——故障 handler → 重新加载出现「离线史料加载失败」、重试/重启按钮、错误写日志；恢复 handler 后点击重试回到 1700 默认地图。
8. `captures window.onerror and unhandledrejection, then logs render-process-gone and offers restart`（2.1 s）——同步异常与未处理拒绝写入 `renderer:window.onerror` / `renderer:window.onunhandledrejection`；强制崩溃触发 `render-process-gone` 日志、原生提示参数（标题/原因/日志路径/按钮「重新启动」「退出」/默认按钮）并实际调用 `app.relaunch()` 与 `app.exit(0)`（在测试中打桩，不真正重启）。
9. `second launch exits promptly and focuses the single existing app window`（2.3 s）——第二进程退出码 0；首实例日志收到 `second-instance` 并聚焦已有窗口；`BrowserWindow` 数=1、`isFocused=true`、`isVisible=true`。

### 4.3 打包后烟测与日志证据

- `verify:packaged` 输出：`ok=true`、`isPackaged=true`、`appPath=...\resources\app.asar`、`events=343`、`places=129`、`keyPlaces=16`、`countryFeatures=177`、`consoleErrors=0`、`pageErrors=0`；主日志含 `"packaged":true`、`Atlas data loaded`、`Offline map ready`，无 `[network-guard]` 记录。对 win-unpacked 与实际安装后的 exe 各执行一次，均通过。

## 5. 安装包、安装后程序与便携版实测

### 5.1 NSIS 安装包

- 发布前用旧版（1.0.0）安装目录中的卸载器执行 `/currentuser /S`：退出码 0，程序文件、开始菜单/桌面快捷方式与 HKCU 卸载项均被移除（留下空安装目录，人工确认无文件后清理；用户数据默认保留）。
- 在本机未提权的 Medium 完整性 shell 中执行 v0.1.0 `AngloAmericanHistoryAtlas-Setup.exe /S`，退出码 0，耗时 7.2 s，**未出现 UAC 提权**。
- 安装位置：`C:\Users\hzxba\AppData\Local\Programs\AngloAmericanHistoryAtlas`（当前用户目录，非 `Program Files`）。
- 安装内容包含 `AngloAmericanHistoryAtlas.exe`（210,221,568 字节，`FileVersion=0.1.0`）、`Uninstall AngloAmericanHistoryAtlas.exe`（`FileVersion=0.1.0`）、`LICENSE.electron.txt`、`LICENSES.chromium.html`、`resources/app.asar`、`resources/data/*`（5 个离线数据文件）、`resources/icon.png`、`resources/THIRD_PARTY_NOTICES.md`、`resources/app-update.yml`（未启用自动更新的元数据）。
- 创建开始菜单快捷方式 `%APPDATA%\Microsoft\Windows\Start Menu\Programs\英美历史地图.lnk` 与桌面快捷方式 `C:\Users\hzxba\Desktop\英美历史地图.lnk`。
- 卸载注册表项写入 `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\3c6e684a-5911-5879-90db-2a88229c4fe5`：`DisplayName=英美历史地图 0.1.0`、`DisplayVersion=0.1.0`，`UninstallString="...\Uninstall AngloAmericanHistoryAtlas.exe" /currentuser`。
- `electron-builder.yml` 显式设置：NSIS `oneClick:false`、`perMachine:false`、`allowElevation:false`、`allowToChangeInstallationDirectory:true`，`win.requestedExecutionLevel:asInvoker`，`deleteAppDataOnUninstall:false`。
- 安装后的 exe 通过 `verify-packaged` 验证（见 §4.3），并在 `%APPDATA%` 之外使用隔离 profile，未写入管理员目录。

### 5.2 便携版 exe

- 从项目外工作目录 `C:\projects\_tooling\portable-run-v0.1.0` 以 `Start-Process release\AngloAmericanHistoryAtlas-portable.exe` 启动（移除构建宿主遗留的 `ELECTRON_RUN_AS_NODE`，模拟普通双击），**3.18 秒内**主日志出现 `Atlas data loaded`（343/129/16）与 `Offline map ready`；日志中 `"version":"0.1.0"`。
- 实际运行进程：主进程 `...\AppData\Local\Temp\AngloAmericanHistoryAtlas-portable\AngloAmericanHistoryAtlas.exe`，窗口标题为「英美历史地图」，`MainWindowHandle=1530028`、`Responding=True`；同一应用有 GPU/utility/renderer 子进程。
- 自解包目录 `%TEMP%\AngloAmericanHistoryAtlas-portable` 在运行时存在并在关闭后自动清理（验证 `extractedDirAfterClose=False`），说明便携版无需用户安装。
- 正常关闭主窗口后便携 stub 退出（`stubExited=True`），日志记录 `Main window closed`、`All windows closed`、`Application is quitting`。

便携版实际默认 profile 主日志（`C:\Users\hzxba\AppData\Roaming\AngloAmericanHistoryAtlas\logs\main.log`）关键行：

```text
[lifecycle] Requesting single-instance lock {"profile":"C:\\Users\\hzxba\\AppData\\Roaming\\AngloAmericanHistoryAtlas","packaged":true,"executable":"C:\\Users\\hzxba\\AppData\\Local\\Temp\\AngloAmericanHistoryAtlas-portable\\AngloAmericanHistoryAtlas.exe","argv":[]}
[lifecycle] Single-instance lock result {"acquired":true}
[main] Application starting {"version":"0.1.0",..."packaged":true,"userDataDirectory":"C:\\Users\\hzxba\\AppData\\Roaming\\AngloAmericanHistoryAtlas","dataDirectory":"C:\\Users\\hzxba\\AppData\\Local\\Temp\\AngloAmericanHistoryAtlas-portable\\resources\\data","logPath":"C:\\Users\\hzxba\\AppData\\Roaming\\AngloAmericanHistoryAtlas\\logs\\main.log"...}
[window] Main window ready and shown {"bounds":{"x":284,"y":105,"width":1480,"height":941}}
[renderer:data] Atlas data loaded {"events":343,"places":129,"keyPlaces":16}
[renderer:map] Offline map ready {"zoom":2.470076153934423}
```

默认 `%APPDATA%\AngloAmericanHistoryAtlas` 下可见 Chromium `Cache`、`Code Cache`、`Local Storage`、`logs` 等用户数据目录，验证了生产（非 `ATLAS_USER_DATA_DIR` 覆盖）路径。

## 6. 需求逐项核对

| 规格 | 结果与证据 |
| --- | --- |
| Windows x64 Setup（NSIS）与 portable 双产物 | §2、§3、§5；最终 dist:win 退出码 0 |
| 双击运行，不要求 Node/Python/数据库 | win-unpacked、实际安装后 exe、便携版均独立运行；Playwright / 日志证据见 §4–§5；asar 不含 node_modules |
| 数据随包、离线启动、无在线 API/瓦片/字体/Key | `resources/data` 全量；E2E 检查 CSP、全部资源为 `file:`/无外部 timing、主日志无 network-guard 记录；应用层仅有用户点击后的 Wikipedia 外链用系统浏览器打开 |
| 无管理员权限、perMachine=false、用户数据/日志在 `%APPDATA%\AngloAmericanHistoryAtlas` | §1、§5；非管理员 Medium 级别安装成功；便携版实际默认 profile 日志路径见 §5.2 |
| 单实例并聚焦已有窗口 | E2E #9；`second-instance` 日志、窗口数 1、聚焦/可见为 true；E2E #6 首次运行缺目录场景 |
| 日志与崩溃保护：`window.onerror`、`unhandledrejection`、`render-process-gone`、logs/main.log、崩溃提示并可重启 | E2E #8；`ErrorBoundary` 单元测试；`logs/main.log` 与 5 MB 轮转单元测试；主进程还记录 `uncaughtException` / `unhandledRejection` / `child-process-gone` |
| `npm run lint` / `npm test` / `npm run build` / `npm run dist:win` | §3 全部退出码 0 |
| Electron + React + TS + Vite + MapLibre GL JS + electron-builder；Vitest + Playwright；Node 20、npm ci、package-lock | package.json、package-lock.json；§1、§3、§4；Playwright 1.58.2、Vitest 2.1.9 |
| 禁止后端、GPL、在线依赖；contextIsolation + preload | 无后端进程/服务；运行时无 node_modules 依赖；第三方声明列出 MIT/ISC/BSD/BlueOak 组件；`contextIsolation:true`、`nodeIntegration:false`、`sandbox:true`，preload 只暴露白名单桥（E2E 验证无 Node 全局） |
| 地图：缩放/平移、国界、事件点、关键地点、默认覆盖英美大西洋 | E2E #1/#3/#4；`AtlasMap` 本地样式；截图 01/02/03/04/05 |
| 时间轴：1600-01-01—2025-12-31、默认 1700、播放/暂停、0.25/1/4、年/月/日、13 预设 | E2E #2；`src/lib/time.ts` + `tests/unit/time.test.ts`；预设 1600、1707、1776、1801、1815、1861、1865、1914、1939、1945、1963、2001、2025 |
| 暂停冻结窗口、365 天默认视窗、明确显示窗口 | E2E #2 冻结断言；`data-testid="current-window"` 精确文本；默认 1700-01-01 至 1700-12-31；含首尾 365 天 |
| 点击地点看事件：事件详情字段、来源链接；关键地点全部事件按时间排序、当前/全部切换 | E2E #3/#4；截图 03–05；91 条 London、13 条 Boston、当前窗口 2 条排序通过 |
| 当前国家事件流 UK/US，按重要度排序，点击飞往地点并开详情 | E2E #3；排序断言 `[5,5,5,4,4]`；地图中心与标记居中检查 |
| 关键地点内置至少 12 个并常驻显示、有事件高亮 | 16 个关键地点；`places.json` / `key_places.json`；每个 ≥3 条事件（`verify:data`）；低缩放仅隐藏次要标签，标记节点常驻；E2E #1 视口内 16 个；截图活动/静态样式 |
| 搜索地点名/事件标题并跳转 | E2E #4；`filtering.ts` 单测；中英文、别名、标题，不搜摘要 |
| 图例、空状态、加载失败提示、数据来源、演示/已核验标识 | E2E #4 空状态/#7 加载失败/#5 图例与 About；`seed-notice` 精确「含演示数据，来源待核」；详情状态标签；截图 07/08；已核验分支样式存在于组件与单元数据类型 |
| 快捷键 Space / ←→ / Esc | E2E #2/#4/#5；地图 `keyboard:false` 避免抢占方向键；About 打开时 Esc 先关弹窗；`/` 额外支持 |
| UI 中文为主，事件保留英文原名 | 截图与文案；`title_en` 保留，辅助中文标题与摘要 |
| 数据 schema、≥200 事件、UK/US 各 ≥80、覆盖 1600–2025、关键地点各 ≥3、每条 source_url | 343 条（UK 144、US 183、BOTH 16）、129 地点、16 关键地点、10 类别、1600-12-31 至 2025-11-04；`verify:data` + `tests/unit/data.test.ts` 全通过；全部 `seed` 并如实标记 |

## 7. 界面走查

实际 Electron 截图位于 [`docs/screenshots/`](screenshots/)：默认 1700 视图（16 个关键地点，其中伦敦高亮）、1776 窗口（5 个事件点、事件流排序与预设）、事件详情、滚动到来源区的事件详情、London 地点年表、搜索下拉、关于对话框、数据加载失败页。默认窗口 1480×940 下无横向/纵向溢出；另以 `BrowserWindow.setSize(1180, 760)` 做过最小尺寸适配检查（左栏紧凑图例、地图重新适配、标题栏/时间轴无溢出）。最终视觉与交互由 Playwright 截图/断言复核。

## 8. 已知问题、限制与未覆盖项

1. **史料全部为 `seed`**：343 条事件均标记「演示数据，来源待核」，没有 `verified`。构建网络不能连接 Wikipedia；通用搜索仅抽查部分日期（如 1965-08-06 投票权法、1868-06-02 首届 TUC、1963-04-30 布里斯托公交抵制、1846-06-26 谷物法、1952-12-05 伦敦烟雾、2025-04-27 利物浦夺冠、2025-11-04 纽约市长选举）。来源条目标题/URL 未经逐条页面可达性验证；详见 [`DATA_PROVENANCE.md`](DATA_PROVENANCE.md)。
2. **底图**：Natural Earth 1:110m 现代国界仅作参照，不是 1600–2025 历史疆域；`territories.geojson` 为空。高缩放无道路、河流、地形、地名瓦片；高缩放只显示国界矢量、经纬网与 DOM 标记。
3. **代码签名**：安装包/便携版/解包 exe 未做 Authenticode 签名，Windows SmartScreen 可能提示未知发布者。安装按用户、不提权。
4. **安装向导交互**：验证了 `/S` 静默安装、v0.1.0 静默卸载（`/currentuser /S`）、快捷方式/HKCU 卸载项、重新安装与安装后启动；没有人工逐步点击 NSIS 向导页。卸载默认保留用户数据（配置），本次卸载后留下空安装目录，确认无文件后已清理。
5. **便携版验证方式**：通过实际启动便携 exe、进程/窗口标题/默认 `%APPDATA%` 主日志和关闭清理确认；没有使用自动化点击其非常规解包路径中的窗口（同一打包内容已由 unpacked/installed Playwright 测试完整交互）。
6. **开发工具链审计**：`npm ci` 报 31 个 dev-only 传递依赖公告（electron-builder/Playwright 等工具链；公告数量会随 npm 审计库更新而波动）；无生产依赖（`npm audit --omit=dev` 为 0），最终 asar 不含 node_modules。Node 20 对 electron-builder 26.0.20 的传递依赖无 engine 警告。
7. **构建机特例**：GitHub 资产下载停滞与 winCodeSign 符号链接解压失败已在 §1 记录；最终构建成功不依赖应用侧 hack，但干净机器首次打包需要可用的 Electron / electron-builder 二进制来源；极端无 symlink 权限环境可预先准备 winCodeSign 缓存。
8. **本地字体回退**：不捆绑在线或第三方字体文件；标题优先使用 Windows 自带 Palatino Linotype/Georgia，正文使用 Segoe UI/Microsoft YaHei。缺少这些字体的其他 Windows 版本会使用系统 serif/sans 回退，版式可能微调。
9. **只交付 Windows x64**：未构建 macOS/Linux；应用窗口最小尺寸 1180×740，按桌面横屏设计。
10. **`active_from/active_to`**：16 个关键地点均为 `null`，字段已保留用于后续历史活跃期过滤；当前按需求常驻显示。

## 9. 复现与相关文档

从仓库根目录按 §3.1 执行即可复现全部检查。验证脚本：

- `npm run data:build` / `npm run verify:data`：从 `scripts/sources/` 重建并校验数据。
- `npm test`：Vitest → `npm run build` → Playwright Electron。
- `npm run verify:packaged [-- <exe 路径>]`：对 win-unpacked 或已安装 exe 做打包后烟测。
- [阶段状态](STATUS.md) · [v0.1.0 发布说明](releases/v0.1.0.md) · [数据来源](DATA_PROVENANCE.md) · [README](../README.md) · [第三方声明](../THIRD_PARTY_NOTICES.md)
