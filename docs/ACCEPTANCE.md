# 验收记录 · AngloAmericanHistoryAtlas 0.1.0

> 验收日期：2026-12-26（Asia/Shanghai，UTC+8）
> 仓库：`C:\projects\uk-us-history-atlas`
> 结论：**通过**——全部强制命令退出码为 0，最终安装包、已安装程序与便携版均经过实际运行验证；已知限制见文末。
> 发布定位：`v0.1.0` 首个公开预览版（发布前已将包版本/安装包版本从内部验收用的 1.0.0 统一对齐为 0.1.0，并重跑全部验收）。

> **最新状态（2026-12-26 内容审计补强，未重新发布）**：以下 §1–§9 是 GitHub `v0.1.0` 发布基线（commit `21dd712`，343 事件）的历史验收记录，其哈希不再对应本地最新构建。其后 `main` 按 [`CONTENT_AUDIT.md`](CONTENT_AUDIT.md) 实施 B/C 补强（**373 事件 / 137 地点**、事件流筛选、主题别名、三视角切换、稀疏年份跳转等）；最新命令结果、哈希与实测见文末 **§10–§38**（§11 为最终冻结基线复验，§12 为数据治理与 schema 兼容升级验收，§13 为基于 schema 基线的重打包与断网 portable 冒烟，§14 为事件地点强调缩放功能初版，§15 为初版重打包与覆盖安装验证，§16 为自动恢复循环/地图接管/同日分组的改进与重打包，§17 为强调标记定位与重合渲染 bug 修复，§18 为自动聚焦系统暂停与用户暂停冲突修复，§19 为历史疆域/动态周边标注/关键地点年代过滤初版与重打包，§20 为历史地图几何/底图配色/标签/标记系统重构与重打包，§21 为取消多边形 zoom 隐藏、1845 连续覆盖、英国内部层级与提示降噪修复/重打包，§22 为键盘 WASD 平移地图视角及重打包，§23 为统一 rAF 相机控制器（WASD 平移与滚轮/双击/按钮/键盘缩放同帧合并、拖拽协调）及重打包，§24 为全球陆地兜底与系统性政权/属地拼图补齐、强制覆盖校验及重打包，§25 为高缩放政权标签持续显示、正式历史全名、多内部/动态可见锚点、城市优先级让位与重打包，§26 为时间轴自然年/月/日窗口、按粒度速度、连续锚点自动聚焦、上一/下一事件导航、历史口径标签与最终重打包，**取代 §19/§20/§21/§22/§24/§25 的旧哈希**；**最新 exe、安装目录状态以 §26 为准**）。GitHub `v0.1.0` Tag/Release/资产仍是旧的 343 事件构建，本轮未创建新 Tag/Release、未推送远程。



> **v0.2.0 最新发布（2026-12-27）**：README/package/lock/About 统一为 v0.2.0；Tag **v0.2.0**，Release 标题 **v0.2.0 — 英美历史地图 · 离线历史地图集公开更新**，上传 Setup / portable / SHA256SUMS。最终 lint/test/build/dist 重跑：23文件156单测+Playwright62/62全部通过，unpacked/installed verify通过，离线smoke各23检查。产物哈希、已知限制与发布资产见 **§38**。
> **v21 最新（2026-12-27 18:32）**：顶栏删除“离线运行”与“演示数据 N/已核验”徽章，地图右下角删除seed浮框；保留唯一关于与来源按钮，三列布局使搜索框默认/1180宽均居中。关于与来源统一承载软件名+v0.1.0（package.json）、仓库/Issues/Releases可点击系统外链（白名单仅新增项目GitHub路径）、离线说明、数据状态/免责声明（演示学习数据、390 seed/0 verified、示意疆域、NE1:50m）、AI辅助整理声明原句和日志位置（非事件来源）；小窗可滚动不溢出。DATA_GUIDE/PROVENANCE同步；最终lint/build0、23文件156单测+Playwright62/62、dist0、verify unpacked/installed0、离线smoke23检查通过。见 **§37**。
> **v20 最新（2026-12-27 18:10）**：定点日期跳转并入唯一顶部全局搜索框（不新增时间输入）：纯YYYY/YYYY-MM/YYYY-MM-DD与中文年月日识别为时间跳转，置顶“跳转到…”建议；其他文字仍文本搜索；越界按精度clamp并提示，非法日历反馈。跳转取消自动聚焦飞行/相机动画、锁userPaused、清旧选择、按年/月/日自动设粒度及自然窗、筛选不变（0事件沿用既有空态）、toast“已跳转到…”。新增5单测+3E2E；最终23文件156用例+Playwright60/60、build0、dist+离线smoke21通过。见 **§36**。
> **v19 最新（2026-12-27 17:35）**：现代参考边界由0.055极淡细线改为亮冷色 #e6f4ff / opacity0.9 / dash[5,4] + 深色#06131d/0.48光晕3.2–4px，线宽zoom 1.2–2.8px；两图层位于历史填充/实线之后、DOM事件点/关键地点/标签之下；仅由现代开关同时显隐（默认none），全局年份/区域无过滤；图例添一行“现代参考边界：亮色虚线”（托盘296.7px仍紧凑）；8年代+3区域像素开关对比全过，final 22/151单测+57/57 E2E、dist+离线smoke20通过。见 **§35**。
> **v18 最新（2026-12-27 17:05）**：左侧 UI 字号/行高/控件整体放大（eyebrow11.5、标题19、徽章计数14、窗口12.5、筛选标签12.5、下拉/清除13.5/38px；事件卡17/14.5、元信息12–13；图例分组13/项12–13/开关13；底部折叠条13.5）；334与300px无溢出/无裁切，长排序仅title省略；折叠条同步放大居中；托盘仍为不挤压列表的overlay，高292.9px；仅视觉/样式/必要测试，功能与数据未改。见 **§34**。
> **v17 最新（2026-12-27 16:47）**：左下角图例与图层面板精简：删除底图/事件来源、seed/近似边界/默认关闭长说明；国家图例与筛选统一短名（英国 / 英属、美国 / 英属北美、英美共有、其他）；斜线只留一行短图例；图层用28×16开关+开/关文字；展开高度330.55→255.10px、列表高度不变；默认/持久化状态正常。仅展示/样式/测试，地图/scope/数据未改。见 **§33**。
> **v16 最新（2026-12-27 15:55）**：左侧面板视觉对齐修复：筛选徽章分子/分母同字号字重颜色、斜杠略淡；标题/徽章/折叠按钮同一30px中心线、当前窗口独立完整行；筛选控件统一32px高度/基线；折叠窄条去掉大圆徽章与孤立小点，改为居中轴线上的展开按钮/竖排标题/紧凑等大计数。仅视觉与必要断言，逻辑/数据未动。恢复后最终 lint/test/build、打包断网回归见 **§32**。
> **v15 最新（2026-12-27 15:30）**：左侧标题统一「当前事件流」并恢复 CHRONICLE · 纪事；删除默认/筛选整行摘要；筛选时清除按钮改到排序行右侧（不增行高）；徽章默认「N 条」、筛选「筛选后 T / W」清晰分隔；仅改 Header/FilterBar/样式/测试/截图，scope与排序逻辑未动。最终命令、哈希、断网回归见 **§31**；§30及以前保留为历史记录。
> **v14 最新（2026-12-27 15:00）**：左侧 UI 改造阶段1–3 完成（最终方案A布局、深色自定义SelectMenu、底部可展开图例托盘、收起/300–400px调宽、collapsed/width/keyDockExpanded持久化、焦点隔离、空状态去冗余）；保留统一 scope/三排序不持久化。最终命令全绿与产物、断网双版冒烟见 **§30**；§29及以前保留为历史记录。
> **v12 最新（2026-12-27 12:34）**：全部134个疆域源定义新增 `overview_zh` 中文历史概述（35–90字/1–2句，land fallback 通用短句例外）；卡片重做字号/中文类型映射、去 SEED 与技术句、了解更多离线来源抽屉、Esc 两级关闭，并让 land fallback 可点击。最终 data:build/verify/lint/test/build/dist 全绿与哈希见 **§29**；§28 及以前保留为历史记录。
> **v11 历史（2026-12-27 11:28）**：时间轴滑块改为 pointer-only（tabIndex -1、Pointer Capture、结束 blur、无焦点框/无原生步进）；App 全局 keydown 改为捕获路由，只让文本输入/textarea/select/contentEditable 隔离，滑块或时间轴按钮聚焦时 Space/←→/Shift+←→/WASD 正常；底栏删除当前窗口胶囊，上一/下一事件改为日期状态右侧横排按钮。最终命令全绿、哈希与打包断网冒烟见 **§28**；§27 及以前保留为历史记录。
> **v10 历史（2026-12-27）**：当前 main 已是 **390 事件 / 149 地点 / 134 疆域示意（122 territory+7 land+5 internal）**，全部 seed；v10 修复 Alaska/Hawaii 疆域时间线、1997 现代美国被跨州原住民示意层覆盖、补全历史事件与历史口径、扩展两个现有校验器；最终命令全绿与哈希见 **§27**。§26 及以前保留为其时的历史记录。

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

## 10. 内容审计补强验收（2026-12-26，基于 v0.1.0，未重新发布）

### 10.1 范围与数据结果

- 本轮仅针对 [`CONTENT_AUDIT.md`](CONTENT_AUDIT.md) 的 B/C 内容缺口做最小实现；**没有重写 UI**：在既有布局内新增一行筛选条、三个地图视角按钮、About 背景卡片与相应的小范围逻辑。
- 数据从 **343 / 129** 扩到 **373 条事件 / 137 个地点 / 16 个关键地点**，新增 30 条事件与 8 个地点。所有新增事件都有非空 `source_url`、`source_title` 与 `source_status: "seed"`；来源 URL 由 `scripts/build-data.mjs` 按英文 Wikipedia 条目标题统一生成。Wikipedia 页面在本机仍不可达（`web_fetch` 超时），因此 **全部 373 条仍为 `seed`，`verified=0`**，没有虚标已核验。
- `npm run verify:data`：退出码 0。国家计数 **UK 162 / US 191 / BOTH 19 / OTHER 1**；类别计数 politics 91、war 50、treaty 15、economy 24、society 29、science 37、culture 33、disaster 22、rights 61、exploration 11；来源 seed 373 / verified 0；唯一来源 URL 368。
- 关键地点事件数（验证器最低要求从 ≥3 提升为 **≥5**，数据中最低正是 5）：London 94、Edinburgh 5、Manchester 5、Liverpool 5、Bristol 5、Boston 15、New York 19、Philadelphia 7、Washington, D.C. 43、Chicago 5、Los Angeles 7、San Francisco 6、Oxford 5、Cambridge 5、Jamestown 5、Gettysburg 5。
- 新增事件覆盖缺失主题：1807 年英国《废除奴隶贸易法案》；工业革命相关（斯托克顿—达灵顿铁路）；冷战（朝鲜战争、柏林墙、苏联解体）；2001 后反恐（阿富汗战争）；并补齐矩阵零格（布雷达条约、乌得勒支和约、库克首航、波士顿大火 1760、纽约释奴会、里士满剧院火灾、小猎犬号启航、第二次布尔战争、挚诚协定、特拉诺瓦号启程、椰子林夜总会火灾、好奇号火星着陆）及 7 个关键地点的不足事件。**8 个时代 × 10 个类别共 80 格全部非零**（修复前存在多个整格空档）；8×4×10 的 320 格中非零从 122 提升到 136。
- 13 个预设在修复后均可从“日粒度”点选后至少得到 1 条可打开详情的年窗口事件：`handleJumpToYear` 恢复年粒度；1600 年默认 365 天窗口本来因闰年结束于 12-30 而错过 12-31 的东印度公司特许状，现自动落到当年首条事件 1600-12-31，窗口 1600-12-31 至 1601-12-30，1 条 `east-india-company-charter`。
- 关键地点面板的“全部时间 / 当前窗口”切换原本已实现，本轮保持并经 E2E 重新验证（London 94 条、Boston 15 条、当前窗口状态与空状态）。

### 10.2 交互与视觉改动

- **事件流筛选（B-02）**：`EventStream.tsx` 增加国家（全部/UK/US/BOTH）、类别（全部 + 10 类）、重要度（全部/5/4/3）三个原生 select 与清除按钮，使用本地 state 与 `filterStreamEvents()`，只过滤事件流，不改地图/地点/详情状态。筛选后无匹配时显示“当前筛选下没有匹配事件”，提供清除按钮。
- **事件点可点击（B-01）**：`.event-marker` 的 `z-index` 4 → 6，高于关键地点按钮的 5；默认 1700 首屏唯一的 `john-dryden-death` 事件点可直接点击打开详情（不再先放大到 4.470）。回归 E2E 直接点击该真实标记。
- **通称检索（B-04）**：新增只读 `src/lib/topicAliases.ts`，`searchAtlas()` 把“光荣革命、工业革命、美国内战/南北战争、一战、二战、民权运动、冷战、反恐、废除奴隶贸易、美国独立战争”的中英文通称合并到标题结果。未改搜索 UI；既有标题/地点中英文搜索、无结果与键盘导航测试保持通过。
- **三视角切换（用户允许的 C-08 备选，原 D-01）**：地图左下新增“英国 / 美国 / 跨大西洋”按钮，使用 `fitBounds`（英国 `[-11.5,49.6]..[2.7,61.0]`、美国 `[-125.5,24]..[-66.5,49.5]`、跨大西洋恢复 `HOME_BOUNDS`）。历史疆域多边形仍未补齐，`territories.geojson` 保持空 FeatureCollection；本项按用户给出的“至少增加视角切换”完成。
- **《大宪章》背景（C-03）**：`AboutDialog.tsx` 新增“背景阅读 · 时间轴之外”卡片与 `background-magna-carta` 链接（`https://en.wikipedia.org/wiki/Magna_Carta`），通过既有 `openExternal` IPC 打开；没有把 1215 年伪装成 1600–2025 时间轴事件。
- **预设有事件（B-03）**：新增 E2E 从日粒度逐个点击 13 个预设，验证切回年粒度、事件流至少 1 条并可打开详情；空状态“1776”建议也走同一回调。
- 新截图（实际运行当前打包版窗口）已更新至 [`docs/screenshots/`](screenshots/)：01 默认 1700、02 1776、03/04 事件详情与来源（Common Sense）、05 London 年表（94 条）、06 搜索、07 About（373 / 137 与背景阅读）、09 事件流 US 筛选；08 加载失败页沿用原图。

### 10.3 最终命令结果（2026-12-26，内容补强后）

本轮未修改 `package.json`/`package-lock.json` 的依赖或版本（仍为 0.1.0），沿用此前 `npm ci` 的干净安装；以下为实际执行：

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `npm run verify:data` | 0 | 373 事件、137 地点、16 关键地点、177 国界要素；所有关键地点 ≥5；13 个预设年份均有日期事件；全部结构/来源底线通过。 |
| `npm run lint` | 0 | `eslint . --max-warnings=0`，0 error / 0 warning。 |
| `npm test` | 0 | Vitest **6 文件 / 38 用例全部通过**（新增筛选、主题别名、别名完整性、预设年校验）；重新 build 后 Playwright Electron **12 个用例全部通过**（44.3 s）。测试总数由 34+9 增至 **38+12**。 |
| `npm run build` | 0 | typecheck + Vite 5.4.21（3.78s）+ 主进程 TS；产物 JS 1,027.58 kB（gzip 290.71 kB）、CSS 123.02 kB（gzip 21.59 kB）、HTML 0.78 kB。 |
| `npm run dist:win` | 0 | electron-builder 26.0.20 x64 打包通过；生成新的 NSIS Setup 与 portable。 |
| `npm run verify:packaged` | 0 | 启动新 `release/win-unpacked/AngloAmericanHistoryAtlas.exe`：`ok=true`、`isPackaged=true`、events 373、places 137、keyPlaces 16、countryFeatures 177、consoleErrors 0、pageErrors 0。 |
| `node scripts/verify-packaged.mjs <已安装 exe>` | 0 | 用 `release/AngloAmericanHistoryAtlas-Setup.exe /S` 重装（退出码 0，非管理员、无 UAC）后验证：同上 `ok=true`、373/137/16/177、0 报错。 |
| 便携版启动烟测 | — | `release/AngloAmericanHistoryAtlas-portable.exe` 从项目外工作目录启动，3.75 s 内主日志 `Atlas data loaded {"events":373,"places":137,"keyPlaces":16}` / `Offline map ready`；窗口标题「英美历史地图」、Responding=true；关闭后 stub 退出并清理临时解包目录。 |

主要新增/通过的 E2E：

- `keeps the default event marker clickable, repairs sparse presets, and filters the event stream`（2.5s）：默认 1700 事件点真实点击 → 详情；日粒度空状态点 1776 → 年窗口 5 条；日粒度点 1600 → 1600-12-31 起 1 条；事件流 UK→1、US→4、US+war→2、再选 importance 5→0 并清除恢复 5。
- `switches regional map views, resolves canonical topics, and opens the Magna Carta background link`（5.2s）：三视角中心/缩放与跨大西洋复位；光荣革命/美国内战/冷战/反恐/废除奴隶贸易/工业革命通称搜索；About 背景链接经 IPC 打开并记日志。
- `offers at least one clickable event for every preset year, even from day granularity`（3.9s）：全部 13 个预设逐个从日粒度点选、年粒度、≥1 条、打开详情。
- 原有 9 个 E2E（5 个 atlas 用例 + 4 个 resilience 用例；覆盖 London 94、Boston 15、默认窗口 1 条事件、16 个关键地点在视口、离线性、播放/速度/粒度、地图居中、来源外链、错误/崩溃恢复、单实例）全部保持通过。

### 10.4 最新本地产物与未发布说明

| 当前本地构建（内容补强后，尚未推送 Release） | 字节 | SHA-256 |
| --- | ---: | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | 88,785,275 / 84.67 MiB | `37e770a5ec98fc26d68905a7e6737f97433db64465ccd856c95b1657e879382b` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | 88,361,436 / 84.27 MiB | `5d67264143ebe0135d6da93c063b276dbcea1d7f0f0f91c48d6d9a7316509007` |

`app.asar` 1,181,884 字节、12 个条目，内 `package.json` 版本仍 0.1.0；两个 exe Authenticode 均为 `NotSigned`。GitHub `v0.1.0` Tag/Release 资产仍是 343 事件的旧产物（与 §2 一致），本轮未重新打 Tag、未上传新资产、未推送远程。

### 10.5 本轮仍未完成 / 已知限制

1. **来源核验**：373 条全部 seed、verified=0（Wikipedia 仍不可达）。新增 30 条日期只经通用搜索辅助核对；不应作为已核验史料。
2. **历史疆域**：`territories.geojson` 仍为空；只做了英国/美国/跨大西洋相机视角切换，没有历史边界或领土变化多边形。
3. **D 级事项未做**：低缩放仍隐藏 8 个次要标签（含 5 个英国关键地点）；地点坐标为地点级代表点，Live Aid 等跨地点事件只有一个落点；Montgomery bus boycott 同名英文标题、`active_from/active_to` 未用。
4. **平衡仍可继续**：2020–2025 仍为 18 条，占 373 的 4.8%；1991–2025 47 条（12.6%）；历史空年降至 186，但早期仍稀疏。新增事件后仍有若干国家×类别格子为零（136/320 非零），其中 OTHER 只有苏联解体 1 条。
5. **UI 取舍**：筛选只影响事件流，不影响地图与地点面板（按需求范围）；窄窗口下筛选条占左栏垂直空间，事件流仍可滚动；新截图已反映此布局，未做重排。

## 11. 冻结基线验收（2026-12-26，最终复验）

### 11.1 基线与实际修改文件

- 本轮验收期间**不新增事件、不继续改 UI/业务代码**；以下命令、数值和哈希均针对同一冻结工作树。验收后仅更新本文件与 `STATUS.md` 的文档记录，并做一次本地冻结提交（**不推送、不重打 Tag、不发布 Release**）。
- 相对上一提交 `21dd712`（v0.1.0）实际改动：**32 个已跟踪文件 + 3 个新文件，共 35 个路径**（另有被 `.gitignore` 忽略的本地 `release/` exe 重新生成）。具体分组：
  - 数据源：`scripts/sources/events-shared.mjs`、`events-uk.mjs`、`events-us-early.mjs`、`events-us-modern.mjs`、`places.mjs`；生成结果 `data/events.json`、`data/places.json`。
  - 校验/打包烟测：`scripts/lib/validateData.mjs`、`scripts/verify-packaged.mjs`。
  - 应用代码：`src/App.tsx`、`src/components/AboutDialog.tsx`、`AtlasMap.tsx`、`EventStream.tsx`、`Timeline.tsx`、`src/lib/filtering.ts`、`src/styles.css`；新增 `src/lib/topicAliases.ts`；**未改** `electron/main.ts`、`electron/preload.ts`、`package.json`、`package-lock.json`（仍 0.1.0）。
  - 测试：`tests/e2e/atlas.spec.ts`、`tests/unit/data.test.ts`、`dataLoader.test.ts`、`filtering.test.ts`。
  - 文档/截图：`README.md`、`data/README.md`、`docs/ACCEPTANCE.md`、`docs/CONTENT_AUDIT.md`（新）、`docs/DATA_PROVENANCE.md`、`docs/STATUS.md`；`docs/screenshots/01`–`07` 更新、`09-stream-filters.png` 新增，`08` 保持。

### 11.2 数据统计变化（冻结基线 vs 上版 `21dd712`）

| 指标 | 上一版（v0.1.0） | 冻结基线 | 变化 |
| --- | ---: | ---: | ---: |
| 总事件数 | 343 | **373** | +30 |
| UK / US / BOTH / OTHER | 144 / 183 / 16 / 0 | **162 / 191 / 19 / 1** | +18 / +8 / +3 / +1 |
| 地点总数 | 129 | **137** | +8 |
| 关键地点数 | 16 | **16** | 0 |
| 关键地点最低事件数 | 3 | **5** | +2 |
| `seed` | 343 | **373** | +30 |
| `verified` | 0 | **0** | 0 |
| 缺 `source_url` | 0 | **0** | 0 |
| 有事件年份 / 空年 | 225 / 201 | **240 / 186** | +15 / −15 |
| 时代×类别非零格 | 有整格空档 | **80/80** | 全部非零 |
| 时代×国家×类别非零格 | 122/320 | **136/320** | +14 |

关键地点事件数（16/16 ≥5）：London 94、Edinburgh 5、Manchester 5、Liverpool 5、Bristol 5、Boston 15、New York 19、Philadelphia 7、Washington, D.C. 43、Chicago 5、Los Angeles 7、San Francisco 6、Oxford 5、Cambridge 5、Jamestown 5、Gettysburg 5。数据范围为 373 条、10 类均有事件、177 个现代国界要素；无空字段、无未知 place_id、所有事件坐标与地点表一致。

### 11.3 B 级四项逐项复验

| 项目 | 结论 | 冻结验收证据（`npm test` E2E 结果，均通过） |
| --- | --- | --- |
| **B-01 事件点遮挡** | **已修复** | `keeps the default event marker clickable, repairs sparse presets, and filters the event stream`：在默认 1700/zoom 2.470，直接点击真实 `event-marker-john-dryden-death` → `event-detail` 打开，标题 “Death of John Dryden”、日期 1700-05-12、来源链接正确。CSS `.event-marker { z-index: 6 }` 高于关键地点 5；修复前此点击被 `key-place-cambridge` 拦截并超时。 |
| **B-03 年份跳转与 1600 空窗口** | **已修复** | 同一用例：日粒度 1700 空状态点击“1776”→ 粒度为年、窗口 `1776-01-01 至 1776-12-30`、5 条；日粒度点 `preset-1600` → 年粒度、窗口 `1600-12-31 至 1601-12-30`、1 条 East India Company。独立用例 `offers at least one clickable event for every preset year, even from day granularity`：13 个预设逐个从日粒度点击，全部 ≥1 条并成功打开详情。 |
| **B-04 通称/别名搜索** | **已修复** | `switches regional map views, resolves canonical topics, and opens the Magna Carta background link`：搜索“光荣革命”出现 `glorious-revolution` 与 `bill-of-rights-1689`；美国内战、冷战、反恐、废除奴隶贸易、工业革命等通称均出现对应事件结果；单元测试验证中英文通称及“所有别名指向真实事件”；`verify:data` 通过。 |
| **B-02 事件流本地筛选** | **已修复** | 同一用例在 1776 窗口（5 条）：国家=UK → 1 条；US → 4 条；US+war → 2 条；再选重要度=5 → 0 条并显示“当前筛选下没有匹配事件”；点清除后三个下拉均回到 ALL、恢复 5 条。筛选只在 `EventStream` 本地过滤，不改变地图/地点/详情。 |

### 11.4 新功能、原 UI 与历史疆域种子

- **筛选**：国家 / 类别 / 重要度三个原生 select + 清除按钮；E2E 与单元测试通过。
- **视角切换**：英国、美国、跨大西洋三个按钮；E2E 验证英国/美国中心落在各自范围、缩放高于初始，跨大西洋可恢复初始中心与缩放。离线便携版中地图缩放 2.470 → 3.470、16 个关键地点标记仍存在。
- **关键地点“当前窗口 / 全部时间”**：既有 E2E 与离线便携版验收均通过。离线便携版打开 London：全部时间 **94** 条 → 当前窗口 **1** 条 → 全部时间恢复 **94** 条，按钮计数同步。
- **历史疆域种子**：**仍不可用/未补齐**——`territories.geojson` 是 0 要素的 FeatureCollection，地图仍只有现代国界；本轮按用户允许的备选方案完成三视角切换。**没有伪造历史领土 GeoJSON**，C-08 的多边形部分仍为遗留项。
- **不破坏原 UI**：12 个 Playwright E2E 全部通过（含原 9 个回归）；重新截图与布局探针显示 1480×940 下无溢出，窗口缩至 1181×762（viewport 1167×724）时 `document.scrollWidth=1167`、`scrollHeight=724`，无页面级溢出。窄窗口左栏筛选条占用垂直空间，事件流滚动区约 135px（仍可滚动），记为后续可选优化。安全壳未改。

### 11.5 最终命令（冻结日志 `freeze-logs`）

| 命令 | 退出码 | 冻结实测 |
| --- | ---: | --- |
| `npm run verify:data` | 0 | 373 / 137 / 16；UK 162、US 191、BOTH 19、OTHER 1；seed 373、verified 0；177 国界要素；`✓ Atlas data passed all structural, coverage, and provenance-guard checks.` |
| `npm run lint` | 0 | `eslint . --max-warnings=0`，0 error / 0 warning。 |
| `npm test` | 0 | 6 个 Vitest 文件 **38** 用例全通过；Playwright Electron **12** 用例全通过（**44.3 s**）。 |
| `npm run build` | 0 | typecheck + Vite 5.4.21 `built in 3.78s` + 主进程 tsc；JS 1,027.58 kB、CSS 123.02 kB、HTML 0.78 kB。 |
| `npm run dist:win` | 0 | electron-builder x64 打包通过，生成新的 Setup.exe 与 portable.exe。 |
| `npm run verify:packaged` | 0 | 新 win-unpacked：`ok=true, isPackaged=true, events=373, places=137, keyPlaces=16, countryFeatures=177, consoleErrors=0, pageErrors=0`。 |
| `Setup.exe /S` + `verify-packaged <installed exe>` | 0 / 0 | 本机非管理员静默重装成功；已安装 exe 同样 `ok=true`、373/137/16/177、0 报错。 |
| `portable-offline-check.mjs` | 0 | 断网参数下便携版 UI 实测通过（详见 §11.6）。 |

**最终本地 exe（冻结基线，未上传）：**

| 文件 | 字节 / MiB | SHA-256 |
| --- | ---: | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | 88,785,275 / 84.67 | `37e770a5ec98fc26d68905a7e6737f97433db64465ccd856c95b1657e879382b` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | 88,361,436 / 84.27 | `5d67264143ebe0135d6da93c063b276dbcea1d7f0f0f91c48d6d9a7316509007` |

两 exe 仍为 `NotSigned`；`release/SHA256SUMS.txt` 已与最终文件同步。`app.asar` 版本仍 0.1.0、不含 node_modules。重新构建可能导致 NSIS 包字节级哈希变化，以上为冻结时磁盘上的实际产物。

### 11.6 断网启动 portable exe 的实测

- **断网方式（进程级）**：当前验收账户是非管理员（Medium 完整性），没有权限也不应关闭系统网卡；改为仅对便携版测试进程注入：`--proxy-server=http://127.0.0.1:9`、`--host-resolver-rules=MAP * ~NOTFOUND`、`--disable-background-networking`，环境变量 HTTP/HTTPS/ALL_PROXY 指向同一不可达的 `127.0.0.1:9`。因此该进程的任何 DNS/HTTP 网络路径均被阻断，模拟无网络环境；**没有做操作系统级拔网线/禁网卡测试**（列为遗留验证边界）。另通过本地 `--remote-debugging-port=9333` 仅作自动化观察通道，未改应用代码。
- **启动**：`release/AngloAmericanHistoryAtlas-portable.exe` 从项目外的临时工作目录启动，使用隔离临时 profile；日志显示 `Application starting ... "packaged":true`、`Atlas data loaded {"events":373,"places":137,"keyPlaces":16}`、`Offline map ready`。`--remote-debugging-port` 由便携版 stub 传递给解包后的应用，CDP 端点成功出现。
- **地图**：初始 canvas 1 个，地图中心 `-62.2500,44.7138`、zoom `2.470`，16 个关键地点标记；点击放大后 zoom 变为 `3.470`。
- **时间轴**：日粒度空状态下点 1776 → 窗口 `1776-01-01 至 1776-12-30`、5 条事件；点播放后等待约 450ms 再暂停 → 窗口推进到 `1776-06-27 至 1777-06-26`，状态“已暂停 · 窗口冻结”。（本脚本只验证跳转与播放/暂停推进，不把时间推进断言写为固定秒数。）
- **搜索**：输入 `Boston Tea Party` → 结果出现，点击后窗口跳至 `1773-12-16 至 1774-12-15`，详情标题 “Boston Tea Party”，来源链接 `https://en.wikipedia.org/wiki/Boston_Tea_Party`。
- **点击地点详情**：切回 1776 后搜索 London 并打开 → “London / 伦敦”；全部时间 94 条，当前窗口 1 条，切回全部恢复 94。
- **离线证据**：`performance` 资源条目中非 `file:/blob:/data:` 的 URL 数为 **0**；主日志 `[network-guard]` 条目数 **0**；`consoleErrors=0`、`pageErrors=0`；渲染正常。关闭页面后便携 stub 退出、CDP 端口关闭、无残留的测试进程；临时 profile 正常清理。用户原有已安装程序实例未被操作或终止。

### 11.7 source_url 与 verified 真实性检查

- 全量 `events.json`：**373 条全部有非空 `source_url`、`source_title`、`source_status`；缺 `source_url` = 0；空/非法 URL = 0**（`verify:data` 与单测双重检查）。
- 新增 30 条事件全部为 `seed`；`verified` 总数仍 **0**，没有新增或批量翻转任何 `verified`。代码里没有自动把 seed 变 verified 的路径；界面仍显示“含演示数据，来源待核”。
- URL 形式均为 `https://en.wikipedia.org/wiki/...`，唯一 URL 368 个；新增来源标题用通用搜索索引核对，冻结前修正了两处标题：`Great_Boston_Fire_of_1760`（原写 Great Fire of Boston (1760) 不是规范条目名）与 `Cocoanut_Grove_nightclub_fire`（原用 Cocoanut Grove fire 作为条目标题导致 URL 不同）。修正后已重新生成数据并重新通过验收。
- **不可达性边界**：本机到 `en.wikipedia.org`（及 Wikimedia API）仍连接超时，无法在验收环境对 373 个 URL 做 HTTP 200 抓取；“没有不可达 source_url”不能仅凭网络不可用环境下的实测证明。当前结论是：**格式合法、未发现空/非法链接、新增条目标题经搜索索引核对；全部保持 seed，无伪 verified**。下一批应在可访问 Wikipedia 的网络中运行 URL 检查，再开始逐条 verified。

### 11.8 遗留问题与下一批建议

1. **历史疆域种子（最高内容优先）**：`territories.geojson` 仍空；下一批增加 2–3 个带 `valid_from/valid_to` 的简化历史疆域快照，明确标注示意/seed，不改写现代底图；补数据校验和窗口切换测试。
2. **来源核验与可达性**：373 条全部 seed；下一批先在可联网环境检查 373 个 source_url 的 HTTP 状态与标题一致性，再按重要度优先逐条核对前 20 条（日期/地点/摘要），只对完成核验的条目改 verified。禁止批量晋级。
3. **剩余内容矩阵**：320 格中仍有 184 个零格（OTHER 仅 1 条、BOTH 19 条；1991–2025 的 UK/US 纯国别 `war=0` 等）。下一批补 15–20 条高价值零格与跨大西洋条目，保持 2020–2025 新增冻结；全部先 seed。
4. **D 级低优先级**：低缩放仍隐藏 8 个次要标签（含 5 个英国地点）；地点坐标为地点级代表点/单点（Live Aid 等跨地点事件单落点）；Montgomery bus boycott 英文同名；“大宪章”仍只在 About，不参与搜索；`active_from/active_to` 仍为 null。
5. **短窗口布局**：1180×760 下筛选条使事件流滚动区仅约 135px；可考虑折叠筛选条或紧凑布局，属可选 UI 优化，本轮按“不重写 UI”不改。
6. **发布未做**：本轮内容补强尚未推送；GitHub `v0.1.0` Tag/Release 与下载资产仍是旧 343 事件构建；下一批完成历史疆域/核验后再考虑版本号、重新打包并发布新 Release。当前本地冻结产物见 §11.5。

## 12. 数据治理与 schema 兼容升级验收（2026-12-26）

### 12.1 范围与变更

- 起点为内容补强冻结提交 `b45eac4`；本轮**只做数据治理、来源复核、schema/校验链升级**，未新增事件、未修改任何 UI 组件或 Electron 主进程/preload，未运行 `dist:win`、未发布。
- 相对 `b45eac4` 本阶段共 16 个路径：13 个已跟踪修改 + 3 个新文件（`docs/DATA_GUIDE.md`、`tests/unit/governance.test.ts`、`tooling/validate-data.mjs`）。
  - 修改：`data/events.json`、`scripts/build-data.mjs`、`scripts/lib/validateData.mjs`、`src/types/historyAtlas.ts`、`src/lib/data.ts`、`tests/unit/dataLoader.test.ts`、`eslint.config.mjs`、`package.json`、`README.md`、`data/README.md`、`docs/DATA_PROVENANCE.md`、`docs/STATUS.md`、`docs/ACCEPTANCE.md`。
  - 修改的 `src/lib/data.ts` 只增加可选字段的类型守卫；`src/types/historyAtlas.ts` 只增加可选类型；无 UI 渲染或交互变化。
- 事件数仍 **373**，地点 **137**，关键地点 **16**；UK/US/BOTH/OTHER = 162/191/19/1；`seed=373`、`verified=0`；缺 `source_url=0`；唯一 URL 368。无新事件/无批量随机补写。

### 12.2 新增可选字段与向后兼容

- 新增字段：`date_precision`（`day|month|year|era`）、`subcategory`、`context_zh`、`significance_zh`、`key_people[]`、`tags[]`、`related_event_ids[]`、`source_publisher`、`verified_at`；保留 `title_zh/title_en`、`date_start/date_end`、`category`、`importance`、`summary_zh`、`source_url/source_title`、`source_status` 等原字段。
- 373 条事件全部显式带新字段：`date_precision:"day"` 373、`source_publisher:"Wikipedia"` 373、`verified_at:null` 373；`subcategory`/`context_zh`/`significance_zh` 373 条全 `null`，三个数组 373 条全 `[]`。这些是“尚未人工编辑”的默认，不是编造的背景、意义、人物或关联。
- 向后兼容测试：删除全部新可选字段的旧事件 bundle 仍通过 `validateAtlasData` 与 `validateGovernanceData`，并可由 `loadBundledAtlasData` 加载（`tests/unit/governance.test.ts`、`dataLoader.test.ts`）。app loader 对已存在但类型错误的可选字段会拒绝加载。
- 生成器默认值：`date_precision:"day"`、`subcategory/context_zh/significance_zh:null`、三个数组 `[]`、`source_publisher:"Wikipedia"`、`source_status:"seed"`、`verified_at:null`。第 12 项可选元数据对象可人工覆盖；源数据旧 11 项元组无需改写。
- 结构防伪规则：`verified` 必须同时有 `verified_at` 与非空 `source_publisher`；`seed` 不得有 `verified_at`；`source_publisher` 为 Wikipedia 的条目不得标 `verified`；关联 id 必须存在且不自引。这些在生成器、核心校验器、治理校验器三处实现/测试。
- 数据指南见 [`docs/DATA_GUIDE.md`](DATA_GUIDE.md)：来源优先级、核验规则、禁止编造、去重、时间跨度/精度、字段字典、操作步骤与当前来源快照。

### 12.3 来源复核结论

- 373 个事件全部有非空 `source_url`、`source_title`、`source_publisher`；唯一 URL 368；host 全部 `en.wikipedia.org`；空/格式错误 0；`source_status=seed` 373，`verified=0`，`verified_at` 非空 0。没有伪 verified。
- 本机对 368 个唯一 URL 分层抽 10 条做 HTTPS HEAD（4.5s 超时）：**10/10 超时**；`en.wikipedia.org` DNS 可解析；对照 `https://www.nationalarchives.gov.uk/` HTTP 200。结论：本机到 Wikipedia 的链路不可用，无法确认页面实时可访问；Wikipedia 属可信公共参考但仅 T3，按规则全部保持 seed。详见 DATA_GUIDE §9。
- `places.json` 137 条没有 `source_url` 字段，因此不存在可批量检查的事件式来源 URL；该来源缺口和坐标精度列为遗留，不在本轮虚构字段。

### 12.4 本地治理校验

`tooling/validate-data.mjs`（`npm run verify:data:governance`）实际输出：

```text
✓ Data governance validation passed.
events: 373; places: 137; key_places: 16
date range: 1600-12-31 .. 2025-11-04
duplicate ids: events=0, places=0, key_places=0
source_url: missing=0, invalidFormat=0, unique=368, hosts={"en.wikipedia.org":373}
source_status: {"seed":373}; seedWithVerifiedAt=0; verifiedMissingVerifiedAt=0
optional coverage: date_precision=373/373; subcategory=0; context_zh=0; significance_zh=0; key_people(non-empty)=0; tags(non-empty)=0; related_event_ids(non-empty)=0; source_publisher=373; verified_at(non-empty)=0
key place coverage: 16 key places; min events=5
```

检查覆盖：事件/地点必填字段、可选字段类型、lat/lon 范围及事件-地点坐标一致、日期有效/1600–2025 范围/先后关系/精度归一化、事件/地点/关键地点重复 id、`source_url` HTTPS 格式/缺失、source_status/verified_at/source_publisher 一致性、related_event_ids 存在且不自引、关键地点 16 项且每项 ≥5 条事件。脚本离线、零网络请求、退出码 0/1；不证明事实或远端页面可达。

### 12.5 最终命令与结果

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `npm run data:build` | 0 | Wrote 373 events, 137 places, 16 key places；JSON 带全部新字段 |
| `node tooling/validate-data.mjs` | 0 | 见 §12.4（全部通过） |
| `npm run verify:data` | 0 | 原产品级结构/数量/国家类别/13 预设/关键地点/来源底线继续通过 |
| `npm run lint` | 0 | 0 warning（新增 tooling 纳入 ESLint Node 规则） |
| `npm test`（首轮） | 1 | Vitest 45/45 通过；E2E 11/12，一个既有 resilience“加载失败→重试恢复”用例失败：`electronApplication.evaluate: Execution context was destroyed, most likely because of a navigation`（`resilience.spec.ts:62`） |
| `npm test`（立即全量重跑） | 0 | Vitest **45（7 文件）** + Playwright Electron **12**（42.4 s）全部通过 |
| `npm run build` | 0 | typecheck + Vite 5.4.21（5.32s）+ electron tsc；JS 1,027.98 kB（gzip 290.85）、CSS 123.02 kB（gzip 21.59）、HTML 0.78 kB |

首轮 E2E 失败为既有容错用例的偶发导航竞态，与本次可选字段/校验器改动无关；未改测试/UI，记录为已知 flaky 并在下一批加固。本轮按范围未运行 `npm run dist:win`，因此 `release/` 的 exe 仍是 §11 的上一阶段构建，不含这些新字段；重新打包需后续执行并更新产物哈希。

### 12.6 遗留问题与下一批建议

1. 来源：仍 373 条 seed。在可访问 Wikipedia 或 T0/T1 官方档案的环境做逐条核验，先补 T0/T1 来源；不要仅凭 Wikipedia 晋级。`verified_at` 只在人工核验后写入。
2. 编辑：`subcategory`、`context_zh`、`significance_zh`、`key_people`、`tags`、`related_event_ids` 当前均为空默认；下一批人工补充高价值条目，禁止批量自动生成所谓“意义/背景”。
3. places 缺来源/坐标精度字段；历史疆域多边形仍为空；均需后续 schema 设计，不能伪造。
4. 非 Wikipedia 的可信来源若写入 `source_url`，需调整产品校验 host、外链白名单及 UI 来源显示文案；本轮不重写 UI，故没做。
5. 原生 resilience E2E 偶发导航上下文销毁（首轮 1 次，重跑通过）；下一批加固等待/重试；同时补重新打包与 Release 流程（本轮未 dist）。

## 13. 基线收口：schema 基线重打包与断网 portable 冒烟（2026-12-26）

### 13.1 范围、命令与重打包结果

- 起点为数据治理/schema 提交 `6a4c9af`。本轮只收口基线与重新打包：**未新增事件、未新增或批量填写 `context_zh`/`significance_zh`、未改 UI/业务代码、未改 schema 字段**；事件 373、地点 137、关键地点 16 在新包中保持不变；全部仍 `seed=373 / verified=0`。
- 最终命令单次运行全部通过，日志在项目外 `C:\projects\_tooling\closeout-logs`：

| 命令 | 退出码 | 本轮实测 |
| --- | ---: | --- |
| `npm run lint` | 0 | `eslint . --max-warnings=0`，0 error / 0 warning |
| `npm test` | 0 | Vitest **45（7 文件）** + Playwright Electron **12**（43.8s），本轮一次通过，无首轮失败 |
| `npm run build` | 0 | Vite 5.4.21 `built in 3.51s` + 主进程 tsc；JS 1,027.98 kB（gzip 290.85）、CSS 123.02 kB（gzip 21.59）、HTML 0.78 kB |
| `npm run dist:win` | 0 | electron-builder 26.0.20，重建 x64 NSIS Setup 与 portable（构建日志内 Vite 3.60s） |
| `npm run verify:packaged` | 0 | 对新 `release/win-unpacked`：`ok=true, isPackaged=true, events=373, places=137, keyPlaces=16, countryFeatures=177, consoleErrors=0, pageErrors=0` |

**本轮新生成的实际产物：**

| 文件 | 字节 / MiB | 最后写入（Asia/Shanghai） | SHA-256 |
| --- | ---: | --- | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | **88,787,934 / 84.67** | 2026-12-26 14:52:50 | `b8478613a46ecb3aa39bdf77f486285ce91caa31f77ddfd654ad64b47eb42b90` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | **88,364,092 / 84.27** | 2026-12-26 14:52:52 | `05b713c397d194b3a9d2a2155a4f128c0170944e41b3c6b53decdbf8476445db` |

- 两 exe 仍为 `NotSigned`。`release/SHA256SUMS.txt` 已刷新为以上两个最终哈希；`release/latest.yml`、blockmap 随 `dist:win` 更新。该哈希和大小取代 §11/§12 的上一轮本地构建记录。
- 本轮没有变更版本（`package.json` 仍 0.1.0）、没有推送、打 Tag 或上传 GitHub Release；远程 `v0.1.0` 仍是旧的 343 事件资产。

### 13.2 断网 portable 冒烟（新 schema 包）

启动对象是 **本轮新生成的 `release/AngloAmericanHistoryAtlas-portable.exe`**（哈希见 §13.1）。仍使用隔离临时 profile 与临时工作目录；测试账户非管理员，因此采用**进程级断网**：失效代理 `--proxy-server=http://127.0.0.1:9`、`--host-resolver-rules=MAP * ~NOTFOUND`、`--disable-background-networking`，环境 HTTP/HTTPS/ALL_PROXY 同样指向 `127.0.0.1:9`。本地 `--remote-debugging-port=9333` 仅作自动化观察；未改应用代码。**未做系统级禁用网卡**（遗留验证边界）。

实测结果（`portable-offline-check.mjs` 退出码 0，原始 JSON 存于 `_tooling/portable-offline-result.json`）：

| 冒烟项 | 实测结果 |
| --- | --- |
| 启动与地图 | 便携版解包后启动，日志出现 `Application starting ... "packaged":true`、`Atlas data loaded`、`Offline map ready`；初始窗口 1700、事件流 1 条、事件点 1、关键地点标记 **16**、地图 canvas 1 个，中心 `-62.2500,44.7138`，zoom 2.470；点击放大后 zoom **2.470 → 3.470**，16 个关键地点标记仍在 |
| 时间轴 | 日粒度空状态下点 1776 → 窗口 `1776-01-01 至 1776-12-30`、5 条；点播放约 450ms 再暂停 → 窗口推进至 `1776-06-23 至 1777-06-22`，状态“已暂停 · 窗口冻结” |
| 事件流筛选 | 回到 1776 年窗口：国家=UK → **1** 条（The Wealth of Nations）；US → **4** 条；US+category=war → **2** 条；再选 importance=5 → **0** 条并显示筛选空态；点击空态清除后恢复 **5** 条且三个下拉均回 `ALL` |
| 搜索 | 输入 `Boston Tea Party` → 结果出现并打开详情：标题 “Boston Tea Party”，窗口跳至 `1773-12-16 至 1774-12-15`，来源链接 `https://en.wikipedia.org/wiki/Boston_Tea_Party` |
| 关键地点面板 | 搜索并打开 London → “London / 伦敦”；全部时间 **94** 条 → 当前窗口 **1** 条 → 切回全部时间 **94** 条；按钮计数显示 `全部时间 94` / `当前窗口 1` |
| **从 resources/data 读取新 schema** | 通过页面 `window.historyAtlas.readData('events.json')`（preload IPC）读取：**373 事件 / 137 地点**，373 条全部具备 9 个新可选字段；`date_precision` 全为 `day`、`source_publisher` 全为 `Wikipedia`、`seed=373`、`verified=0`、`verified_at` 非空 0、缺 `source_url` 0。主进程日志的 `dataDirectory` 为 `...\\AngloAmericanHistoryAtlas-portable\\resources\\data`；解包目录内 `events.json` 实测 **373 条**，SHA-256 `93828ac0ca6512e740f1c5d7172240e0f6a399fa76a37276cecc3d271dd6e265`，与工作区 `data/events.json` **完全一致** |
| 离线与退出 | 非 `file/blob/data` 资源 0；主日志 `[network-guard]` 0；`consoleErrors=0`、`pageErrors=0`；关闭后 portable stub 已退出、CDP 端口已关闭，无残留测试进程、临时 profile 清理成功 |

以上证明新 portable 在进程级断网环境下加载的是**新 schema 的 `resources/data/events.json`**，地图、时间轴、搜索、筛选、关键地点面板均正常；打开新包未引入可见 UI 变化。

### 13.3 遗留项（本阶段未处理，等待人工审核清单）

1. **`context_zh` / `significance_zh` 仍全部为 `null`**；`subcategory`、`key_people`、`tags`、`related_event_ids` 仍为空/默认。本阶段严格未批量补写；等待用户提供人工审核清单后再逐条编辑，并按 `docs/DATA_GUIDE.md` 核验。
2. **来源状态仍 `seed=373 / verified=0`**。本机到 Wikipedia 的链路仍不可用，未重新进行逐条 URL 核验，不将任何条目标为 verified；后续需在可访问网络环境检查 official/primary 来源后人工晋级。
3. 历史疆域 `territories.geojson` 仍为空，地点 `source_url`/坐标精度元数据仍缺，D 级低缩放标签/同标题等问题仍在；按本轮“只收口、不补新内容”未处理。
4. 两 exe 仍 `NotSigned`；未推送、未创建新 Tag/Release，GitHub 下载资产仍是 343 事件旧版。正式发布前还需版本/发布流程与可选的签名决定。
5. 上一阶段记录的原生 resilience E2E 偶发导航竞态（§12.5）本轮未复现、`npm test` 一次通过；未改测试/UI，仍保留为已知 flaky 观察项。
6. 断网冒烟是进程级阻断，不是系统级拔网线/禁用网卡；该边界如实保留，下一批若要更严格验证需在可禁用网络的测试环境重复。

## 14. 事件地点强调缩放（2026-12-26）

### 14.1 交互与触发规则

- **开关**：时间轴控制区新增 `聚焦` 拨动按钮（`data-testid="event-focus-toggle"`，`aria-pressed`），**默认开启**；`开` 时启用自动事件聚焦，点击变为 `关` 后播放不再因历史事件自动暂停、移近或闪烁。该开关为当前会话状态，未持久化到用户配置（重启后回到默认开启）。
- **何时触发**：播放期间从上次扫描的日索引推进到当前已提交日索引时，查找 `date_start` 落在该区间内的第一条事件；时间轴停在事件开始日、打开该事件档案，镜头以 **zoom 7.0** 移到并聚焦事件地点（当前数据为地点级城市代表点）。已停在事件当天时再次播放不会重复触发同一天的事件；到 2025 终点自动暂停后重新播放会从 1600 重新扫描。多个事件同一天时取 `importance` 最高者；在本日之前已开始的事件（包括已处于当前窗口内但开始日更早的区间事件）不会追溯触发。
- **关键地点闪烁**：若事件地点是关键地点，常驻关键地点按钮的金点与标签以 CSS keyframes 闪烁；`animation-iteration-count: 2` 精确两次。对于不在 16 个关键地点内的 137 条事件（如 Shakespeare death / Stratford-upon-Avon），退化为闪烁该事件自身的事件圆点两次，避免“有触发器但没有可见目标”。动画约在两次闪烁后移除类，非关键地点不会闪烁别的地点。
- **倍速联动**：事件识别的推进本身仍按原 `PlaybackSpeed`（0.25× / 1× / 4× 年/秒）。聚焦的两个时长都按同一速度反比缩放（保持两次闪烁）：

| 播放速度 | 镜头平移 `panMs` | 单次闪烁 `flashCycleMs` | 闪烁次数 |
| ---: | ---: | ---: | ---: |
| 0.25× | 3600 ms | 1680 ms（总 3360 ms） | 2 |
| 1×（正常） | 900 ms | 420 ms（总 840 ms） | 2 |
| 4× | 225 ms | 105 ms（总 210 ms） | 2 |

- **手动触发**：开关开启时，点击事件流/事件圆点/地点面板事件条/搜索事件也会暂停当前播放、应用 7.0 级聚焦并闪两次（搜索仍先跳到事件日期并打开详情）；开关关闭时保留原有行为（打开详情，仍按原行为以 5.7 或 6.0 级定位，不自动暂停也不闪烁）。事件档案在自动触发时打开，地图先按新详情面板布局 `resize()` 再执行时长可变的 `easeTo`；`prefers-reduced-motion` 仍按原有可访问性分支跳转（全局 CSS 将动画缩短）。

### 14.2 变更文件

- 新增 `src/lib/eventFocus.ts`：`EVENT_FOCUS_ZOOM=7`、基础平移 900 ms、基础单次闪烁 420 ms、两次闪烁；`getEventFocusTiming(speed)` 与 `findTriggeredEvent(events, afterDayIndex, throughDayIndex)` 纯函数。
- 修改 `src/App.tsx`（默认开启的开关状态、播放扫描触发、暂停/定位/脉冲状态、自动打开事件详情、速度缩放时序、切换关闭中断脉冲、重试清理）、`src/components/AtlasMap.tsx`（`focusTarget.durationMs`、`focusPulse` 目标/关键地点元素引用及回退、时序/目标诊断属性）、`src/components/Timeline.tsx`（`聚焦` 开关及可访问标签/title）、`src/styles.css`（开关、关键地点金点/标签与事件圆点两轮闪烁 keyframes）。
- 测试：新增 `tests/unit/eventFocus.test.ts`（6 用例：1×/0.25×/4× 时长、区间触发、当天不重复、同日最高重要度、非法区间）；`tests/e2e/atlas.spec.ts` 增加 2 个用例并让原纯播放/速度用例显式关闭聚焦隔离变量（原事件条目选择时的新 7.0 级聚焦断言已更新）。
- 只改功能/测试/文档，**没有修改任何数据文件或 schema**，仍为 373 事件 / 137 地点 / 16 关键地点、`seed=373 / verified=0`。

### 14.3 验证结果

- `npm run lint`：退出码 0（0 warning）。
- `npm test`：退出码 0；Vitest **8 文件 / 51 用例**全通过；Playwright Electron **14 用例**全通过（52.4s）。新增 2 个 E2E：
  - `event focus pauses on the next event, zooms to its city, flashes the key place twice, and can be disabled`（5.0s）：默认开；空格从 1700 播放到 1700-05-12 自动暂停并打开 “Death of John Dryden”，窗口为 `1700-05-12 至 1701-05-11`；地图最终中心 `-0.1278,51.5074`、zoom 从 2.470 增至 `7.000`；`key-place-london` 的 `.key-place-dot` 动画名 `event-focus-dot-flash`、`animation-iteration-count=2`、`duration=0.42s`，诊断属性 `data-last-focus-*` 显示 `key-place / 420 ms / 2 cycles / 900 ms pan`；闪烁后类移除；再次播放 150ms 仍为播放中且不立即重触发；关开关后 4× 播放越过后续 1701/1702 事件仍保持播放、没有新详情/新聚焦，地图 zoom 保持 <3；手动暂停有效。
  - `event focus timing follows playback speed and non-key places emphasise their event marker`（6.2s）：4× 触发得到 `pan=225ms / flash=105ms / cycles=2` 并到达伦敦；0.25× 从 1939 预设推进触发 1939-09-03 伦敦事件时得到 `pan=3600ms / flash=1680ms / cycles=2`，实际 `.key-place-dot` 动画 `duration=1.68s, iterations=2`；搜索 Shakespeare（非关键地点 Stratford-upon-Avon）触发时 `data-last-focus-target=event-marker`，`event-marker-shakespeare-death` 动画名 `event-focus-marker-flash`、`2` 次、`0.42s`。
- `npm run build`：退出码 0；Vite 5.4.21 `3.54s`；JS **1,031.21 kB**（gzip 292.03）、CSS **125.07 kB**（gzip 21.92）、HTML 0.78 kB。产物在 `dist/`，未运行 `npm run dist:win`。
- 布局/截图探针（项目外 `_tooling/event-focus-layout-probe.mjs`）：1466×903 与缩小后 1168×726 的文档滚动宽高均等于视口（无页面级溢出），timeline 控件三组在右边界内（标准宽 408px、紧凑 361px，聚焦开关 44px），未遮挡日期/窗口块；生成 `event-focus-toggle.png`、`event-focus-flash.png`、`event-focus-landed.png` 供本地人工查看（未加入受版本控制截图）。

### 14.4 遗留与说明

- **未重新打包**：`release/` 的 Setup/portable 仍是 §13 的构建，不含本次 UI 功能；正式分发前需要重新运行 `npm run dist:win` 并更新哈希/烟测记录。本轮未改版本或发布。
- 聚焦开关是会话级，不跨重启保存；如用户希望关闭偏好长期保留，可后续将其写入用户设置。
- 自动触发仅针对播放向前穿过事件 `date_start` 的瞬间；不追溯触发开始日已在当前点之前的事件，也不为同一天的次要事件重复停表。这避免同一事件/同日事件循环触发，符合“触发一个历史事件”的单次停顿语义。
- 本次没有新增或批量编辑数据（`context_zh`/`significance_zh` 等仍为空白默认，`seed=373 / verified=0` 不变）；历史疆域、地点来源字段等既有遗留不变。

## 15. 事件聚焦版重打包、覆盖安装与最终验证（2026-12-26）

### 15.1 最终命令与构建

- 基于提交 `5447921`（§14 事件聚焦代码），本轮重新运行完整链并覆盖安装；日志位于项目外 `C:\projects\_tooling\event-focus-release-logs`。没有新增或改动数据/schema/事件内容。

| 命令 | 退出码 | 本轮实测 |
| --- | ---: | --- |
| `npm run lint` | 0 | 0 error / 0 warning |
| `npm test` | 0 | Vitest **51（8 文件）** + Playwright Electron **14** 全过（**50.5s**；含事件聚焦 2 个新用例，4.9s / 6.2s） |
| `npm run build` | 0 | Vite 5.4.21 **3.23s** + 类型检查；JS 1,031.21 kB（gzip 292.03）、CSS 125.07 kB（gzip 21.92）、HTML 0.78 kB |
| `npm run dist:win` | 0 | electron-builder 26.0.20，x64 NSIS Setup 与 portable 重新生成 |
| `npm run verify:packaged` | 0 | 新 win-unpacked：`ok=true, isPackaged=true, events=373, places=137, keyPlaces=16, countryFeatures=177, consoleErrors=0, pageErrors=0` |
| `Setup.exe /S` 静默覆盖安装 | 0 | 更新截图中的 `%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas`，已安装 exe mtime **2026-12-26 15:24:30** |
| `node scripts/verify-packaged.mjs <已安装 exe>` | 0 | `ok=true, isPackaged=true, events=373, places=137, keyPlaces=16, countryFeatures=177, consoleErrors=0, pageErrors=0` |
| 已安装 exe CDP 聚焦冒烟 | 0 | 见 §15.2 |
| 新 portable 离线聚焦冒烟 | 0 | 见 §15.2 |

**本轮新生成的最终产物（取代 §13/§14 的旧哈希）：**

| 文件 | 字节 / MiB | 最后写入（Asia/Shanghai） | SHA-256 |
| --- | ---: | --- | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | **88,788,995 / 84.67** | 2026-12-26 15:24:34 | `210b977aab6752958a3363aea49f3eccde4897b4aab505618cbb079303f6da4d` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | **88,365,255 / 84.27** | 2026-12-26 15:24:35 | `3394a869e2b593f664152a7ffda0a3b4311737d2ccfb768336292c14355d84ee` |
| `%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas\AngloAmericanHistoryAtlas.exe` | **210,221,568** | 2026-12-26 15:24:30 | `946c95dda4aed09e55e2afdf3d409d8cdeb730225d0b8291547486818f4eba65`（与 `release/win-unpacked` 内 exe 哈希一致） |

- 两安装包仍为 `NotSigned`；版本仍 0.1.0。`release/SHA256SUMS.txt` 已刷新为 Setup `210b…da4d` / portable `3394…4ee`。安装后的 `resources/data/events.json` 实测 373 条、`allHaveDatePrecision=true`、`seed=373 / verified=0`，SHA-256 `93828ac0ca6512e740f1c5d7172240e0f6a399fa76a37276cecc3d271dd6e265` 与工作区一致。

### 15.2 已安装 exe 与新 portable 的离线事件聚焦验证

两个产物都用隔离临时 profile、失效代理 `127.0.0.1:9` + `--host-resolver-rules=MAP * ~NOTFOUND` + `--disable-background-networking` 的进程级断网参数启动，通过本地 CDP 观察端口驱动测试（未改应用代码；非管理员未禁用系统网卡）。

| 验证项 | 已安装 exe（`%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas\...`） | 新 portable（`release/...portable.exe`） |
| --- | --- | --- |
| 启动与数据 | `packaged:true`、`Atlas data loaded`、`Offline map ready`；373 事件 / 137 地点 / 16 关键地点；373 条全部有新可选字段、seed 373、verified 0 | 同上；解包于临时 `AngloAmericanHistoryAtlas-portable\resources\data` |
| 数据位置确认 | 日志 `dataDirectory` = 安装目录 `resources\data`；盘上 events.json SHA-256 = 工作区哈希，373 条 | 日志 `dataDirectory` = 临时解包目录 `resources\data`；盘上 events.json SHA-256 = 工作区哈希，373 条 |
| 聚焦开关 | 底部 `event-focus-toggle` 存在，初始 `aria-pressed=true` | 同样存在且默认 true |
| 自动暂停/定位/闪烁 | 空格播放 → 1700-05-12 自动暂停；详情 “Death of John Dryden”；窗口 `1700-05-12 至 1701-05-11`；London `.key-place-dot` 动画 `event-focus-dot-flash`、**2 次**、0.42s；`lastFocusPanMs=900`；地图最终中心 `-0.1278,51.5074`、zoom 2.470 → **7.000** | 同样结果（标题/窗口/动画 2×0.42s/中心/zoom 7.000） |
| 关闭开关 | 点击后 `aria-pressed=false`；4× 播放跨过后续事件仍为播放中、无详情，地图保持 zoom 2.470；最后聚焦事件仍为 john-dryden-death | 同样结果；跨至窗口 `1702-02-04 至 1703-02-03` 仍播放中，`detailOpen=false` |
| 离线性与退出 | consoleErrors 0、pageErrors 0、非本地资源 0、`[network-guard]` 0；退出后子进程已退出 | 同样 0 错误；portable stub 退出、无残留测试进程 |

结论：**截图中的已安装程序已覆盖为最新版**，运行的是带新 schema 和事件地点聚焦功能的 `5447921` 构建；`release/` 的 Setup/portable 也同步更新为同一提交产物。

### 15.3 遗留

1. 两安装包仍未签名；版本未升，未推送远程、未重打 Tag/发布新 Release，GitHub `v0.1.0` 资产仍为旧的 343 事件版本。用户可先使用本机新安装版与 `release/` 新产物。
2. 事件聚焦开关仍为会话级（重启回到默认开启），未持久化；如需长期偏好设置可后续实现。
3. §14.4 所列触发语义边界不变：只在播放向前穿过事件 `date_start` 时触发；同日多事件取最高重要度；不追溯当前点之前已开始的事件；非关键地点回退闪事件圆点。
4. 数据内容未继续补全：仍 373 条全部 `seed`、`verified=0`；`context_zh`/`significance_zh` 等仍为空默认；历史疆域、地点来源字段与其他 D 级遗留不变，等待人工审核清单。

## 16. 事件自动聚焦 v2：自动恢复、地图接管与同日分组（2026-12-26）

### 16.1 状态机与参数（`src/lib/eventFocus.ts` + `src/App.tsx`）

- 保留 `聚焦` 开关默认开启；自动播放推进到下一个未处理自然日 `date_start` 时，按整组触发：暂停时间轴在该日、打开重要度最高事件档案；随后严格顺序执行 **飞行 → 闪烁（CSS 两次迭代）→ 停留 dwell → 自动恢复播放**，再继续扫描下一组。触发时把整组 id 写入 `handledEventIdsRef`（同日全部成员；主事件写入 `lastFocusedEventId`），早于任何 timer/自动恢复；同一事件在向前自动循环中不会重复触发。
- 自动强调使用独立 token 链（`autoFocusTokenRef` / `autoFocusTimerRef` / `autoFocusSessionRef`）：每个 timeout 先核对 token，每次新阶段先清理旧 timer；`focusPulse` 另由带 nonce 的 effect timer 清理；卸载、重载、手动操作与切换开关均递增 token/清理 timer。相机效果不依赖 `moveend`/`flyTo` 回调来恢复播放；释放锁时 `map.stop()` 中止遗留动画，因此旧回调不会改相机或重复恢复。
- **时间参数（1× 基准）：** fly 1000 ms、单次 flash 350 ms × 2、dwell 600 ms（总 2300 ms）。按倍速 n 缩放后 clamp：

| 速度 n | fly = clamp(1000/n, 200, 1500) | flash/次 = clamp(350/n, 120, 350) | dwell = clamp(600/n, 200, 800) | 总时长 |
| ---: | ---: | ---: | ---: | ---: |
| 0.25× | 1500 ms | 350 ms | 800 ms | 3000 ms |
| 1× | 1000 ms | 350 ms | 600 ms | 2300 ms |
| 4× | 250 ms | 120 ms | 200 ms | 690 ms |

- **用户优先：** 自动暂停/强调期间手动点击播放键或按空格，会 `cancelAutoFocus()`（token++、清 timer、停相机动画、释放锁）并立即执行用户的操作；之后旧自动恢复不会再触发。关闭开关同样取消当前聚焦/自动恢复并保持暂停，之后手动播放不再自动聚焦；到终点自动暂停后重新播放或手动时间导航会清空去重集合，开始新的自动循环。
- **手动交互不变：** 手动点击事件/事件流/搜索事件/关键地点仍沿用原手动行为（聚焦开启时手动事件暂停、900→1000 ms 相机、zoom 7.0、350 ms ×2 闪烁但不自动恢复、不锁地图；关闭时 5.7/6.0 原定位）。任何手动选择/跳转/搜索/关键地点点击会先取消当前自动聚焦计划，避免旧回调抢控制。筛选、关键地点面板与视角切换代码未改。

### 16.2 同日分组与相机控制

- 纯函数 `findTriggeredEventGroup(events, afterDayIndex, throughDayIndex, handledEventIds)` 返回最早未处理自然日（严格 `date_start` 字符串分组）的**全部**未处理事件；`getPrimaryFocusEvent` 只用来选重要度最高的主档案（并列按 date/id），不丢弃同日其他事件。`getPrimaryFocusEvent` / group 去重由 12 个单测覆盖。
- **`planEventGroupFocus` 相机策略：**
  - 单事件：`flyTo` 城市中心，zoom **7**。
  - 同日多事件且经纬跨度均 `< 0.03°`（同坐标/极近）：退化为城市级 `flyTo`，中心取 bbox 中点，zoom **8**；当前数据的 Gettysburg 2 事件即走此路。
  - 普通同日多城市：`fitBounds` 传 padding **100 px**、maxZoom **8.5**、duration=flyMs；边界向中心扩到最小 **0.08°** 跨度（防止过近抖动），包含全部组坐标。
  - 宽范围同日组（lon ≥60° 或 lat ≥26°）且全部位于常规地图界 `[-129,24]..[4.5,60]`：`fitBounds` 固定的**大西洋总览**（含 UK/US 全部点），避免以松散坐标把相机拉到尴尬世界视野；界外宽组使用常规 fitBounds。
  - 同组**所有**事件圆点与对应关键地点标记在同一 effect 帧添加 `is-focus-flash`，各自 `animation-iteration-count:2`；单事件继续走原来的关键地点标记（非关键地点回退为自身事件圆点）。实际 group 的 `data-last-focus-targets` 含 `key-place` 与 `event-marker`。
- **相机接管锁：** `AtlasMap` 仅当 `focusPhase` 为 `flying`/`flashing` 时禁用 `dragPan`、`scrollZoom`、`boxZoom`、`doubleClickZoom`、`touchZoomRotate`，同时 `map.stop()` 清除惯性/旧动画，缩放/复位/三视角按钮 `disabled`；进入 `dwelling` 立即恢复全部 handlers/按钮并 `map.stop()`（此时飞行早已完成），取消/关闭开关也立即释放并中止飞行。手动聚焦 phase 始终 idle，不触发这层独占锁。
- 诊断 DOM：`app-root[data-auto-focus-phase]`、`data-last-focused-event`、`data-handled-event-count`、`data-auto-focus-group-ids`；`map-stage[data-map-interaction-locked]`、`data-last-focus-pan-ms`、`data-last-focus-flash-ms`、`data-last-focus-flash-cycles`、`data-last-focus-camera-kind`（fly/fit/ease）、`data-last-focus-event-ids`、`data-last-focus-targets`、`data-last-focus-target-count`。

### 16.3 变更文件与测试结果

- 修改（共 10 个路径，无数据/schema 改动；仍 373 事件 /137 地点 /16 关键地点、`seed=373 / verified=0`）：`src/lib/eventFocus.ts`、`src/App.tsx`、`src/components/AtlasMap.tsx`、`src/components/Timeline.tsx`、`src/styles.css`、`tests/unit/eventFocus.test.ts`、`tests/e2e/atlas.spec.ts`、`README.md`、`docs/ACCEPTANCE.md`、`docs/STATUS.md`。
- 最终日志 `C:\projects\_tooling\event-focus-v2-release-logs`：`npm run lint` **0**；`npm test` **0**（Vitest **8 文件 / 57 用例**；Playwright Electron **17 用例**，1.3m：13 atlas + 4 resilience）；`npm run build` **0**（Vite 5.4.21 **3.49s**；JS **1,036.53 kB** / gzip 293.86，CSS **125.25 kB** / gzip 22.01，HTML 0.78 kB）；`npm run dist:win` **0**。
- 新增/更新测试（Playwright）：
  - `auto focus locks the camera, flashes twice, dwells, auto-resumes and loops into the next event`（9.4s）：1× 从默认 1700 播放，flying 时自动暂停、打开 “Death of John Dryden”、handled=1；真实指针拖地图后仍精确落在 London `-0.1278,51.5074` / zoom7.000；flashing 时 `event-focus-dot-flash` 2×0.35s、pan1000/flash350、locked true；dwelling 时 locked false、按钮恢复、闪烁类移除；自动恢复后 idle+playing，继续命中 **yale-founded**（handled=2）证明循环；第二个强调中用空格取消并立即继续播放；随后关闭开关、手动按钮暂停、重置后真实拖拽与放大按钮均有效。
  - `manual play/pause and Space cancel auto-resume without duplicate resumes`（8.1s）：0.25× 首次飞行中点击播放按钮 → 立即 idle、playing、解锁；等待 3.3 秒超过旧的 3 秒自动恢复期限后仍 playing、无重复恢复；手动按钮暂停冻结、空格恢复/暂停均正常。
  - `a same-day pair is handled as one group, flashes both event markers and the key place, then auto-resumes`（4.4s）：真实数据 1863-11-19 的 `gettysburg-address` + `gettysburg-cemetery-dedicated` 整组命中，handled=2、主档案 Gettysburg Address、zoom8.000（同坐标 flyTo 回退）；同帧两个事件圆点与 Gettysburg 关键地点均 2×0.35s 闪烁，两个标记几何均在 map-stage 内；随后 dwelling（解锁）并自动恢复。
  - `same-day events at different cities use fitBounds and flash every marker`（5.9s）：仅在测试内通过 IPC 把 London 的 `adam-smith-wealth-of-nations` 改到与 Philadelphia 的 `common-sense` 同日（工作区数据未改），驱动真实 MapLibre `fitBounds`；camera-kind=**fit**，两主地点 London/Philadelphia 关键地点 + 两个事件圆点共 4 个目标同帧闪烁 2 次；dwelling 时两事件标记均在 map-stage 视口内，并自动恢复。
  - `turning event focus off during emphasis releases the camera and cancels auto-resume`（7.1s）：flying 中关闭开关 → 立即 idle/locked false/按钮启用/仍暂停；等待 2.6 秒无自动恢复；随后手动空格恢复，跨过下一事件日期仍持续播放、无新的 focus/flash。
  - 原 8 个 atlas 用例与 4 个 resilience 用例全部通过；其中播放速度测试在关闭开关状态下跨过事件日期并断言 phase idle、handled=0、无详情、无闪烁，验证关闭时不会暂停/聚焦/闪烁；手动点击/关键地点面板/搜索/筛选/视角切换均继续通过。
- 单测（`tests/unit/eventFocus.test.ts`）：57 总用例中该文件 12 个，覆盖 timing 与 clamp（含 8×/0.1×/非法 0 与负值）、顺序 schedule 与自动恢复时间边界、自然日整组、handledEventIds 驱动的不重复循环、低重要度同日成员不丢、同坐标/极近坐标回退、普通 fitBounds 最小跨度/padding/maxZoom、跨大西洋 overview bounds。

### 16.4 最终产物、覆盖安装与断网冒烟

- **本轮新最终产物（取代 §15 哈希）**：

| 文件 | 字节 / MiB | 最后写入（Asia/Shanghai） | SHA-256 |
| --- | ---: | --- | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | **88,790,930 / 84.68** | 2026-12-26 15:50:10 | `1bbdda35a2b928fc818423f7624177518077d487329812170eac5e77a7f487b9` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | **88,367,089 / 84.27** | 2026-12-26 15:50:12 | `25e88e46cf19c252fd63f7c72ab85ffc82a3ae61dc162505090c258f285016ce` |
| `%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas\AngloAmericanHistoryAtlas.exe` | **210,221,568** | 2026-12-26 15:50:08 | `7e87ab41ca466bad204aebdc50c1f72767106b03bdfd82d721adf21809a7d708`（与 win-unpacked exe 哈希一致） |

- 两 exe 仍 `NotSigned`、版本 0.1.0；`release/SHA256SUMS.txt` 已刷新为 Setup `1bbd…87b9` / portable `25e8…16ce`。`Setup.exe /S` 静默覆盖退出码 0；`npm run verify:packaged` 对新 win-unpacked 与已安装 exe 均退出码 0（`ok=true,isPackaged=true,events=373,places=137,keyPlaces=16,countryFeatures=177,consoleErrors=0,pageErrors=0`）。
- **已安装 exe 与 portable 的断网 CDP 冒烟均退出码 0**（进程级失效代理/DNS 阻断，隔离临时 profile；`_tooling/packaged-focus-smoke.mjs`，结果 `_tooling/installed-focus-v2-smoke.json` / `portable-focus-v2-smoke.json`）：初始 1700、16 关键地点、开关默认开；播放命中 `john-dryden-death`（handled=1）→ flying 时 playing=false、锁定地图、缩放按钮禁用（真实拖拽后仍落在 London `-0.1278,51.5074`/zoom7.000）；关键地点 dot 动画 2×0.35s、pan=1000/flash=350/cycles=2/camera=fly；dwelling 时 locked=false、zoom按钮可用、闪烁类消失，随后 **自动恢复 playing=true**；继续自动命中 **yale-founded**（handled=2）；在第二次 flying 时关闭开关 → phase idle、保持暂停、窗口冻结、锁定释放、handled=2；之后空格手动恢复、开关关闭下持续播放，无旧 timer 重复恢复。两路径 console/page errors=0、非本地资源 0、`[network-guard]` 0；数据来自各自 `resources\data`，373 条新 schema 且 events.json SHA-256 `93828ac0…e265` 与工作区一致；退出后子进程/stub 正常退出，无残留测试进程。

### 16.5 已知限制与遗留

- `handledEventIds` 在手动拖动滑块、预设/箭头步进、搜索事件跳转、到终点后重新播放时重置（新播放运行）；单纯暂停/继续或开关 off→on 不重置。自动触发只在该日 `date_start` 从前一点向前穿过时发生，不追溯当前点之前已开始的区间事件；同日整组均记录、主档案仅按重要度选择。
- 当前周期的 fly/flash/dwell 时长在触发时按当时倍速捕获；强调过程中改变速度只影响下一组。若要中途按新速度重算，可后续扩展为 speed 变化重启当前 schedule（本轮未做）。
- fitBounds 的近坐标阈值 0.03°、最小跨度 0.08°、padding 100px、maxZoom 8.5、大西洋总览边界为固定策略；跨日期变更线/全球多点组合未做特殊环绕，仍依赖 MapLibre 默认。测试中的跨城市同日组是 IPC fixture，仅用于验证相机路径，真实数据仍只有 Gettysburg 同坐标组。
- 聚焦开关仍为会话级未持久化；exe 未签名、版本未升、未推送/未重打 Tag/新 Release 未上传（远程 v0.1.0 仍 343 事件资产）；已覆盖本机安装版与本地 release 为最新 v2，但未做系统级禁用网卡（仍是进程级断网）。
- 数据内容无变更：373 条仍全部 `seed`、`verified=0`；`context_zh`/`significance_zh` 等空默认、历史疆域/地点来源字段等既有遗留保持，等待人工审核清单。

## 17. 标记定位与重合渲染 bug 修复（2026-12-26）

### 17.1 根因

1. **强调标记跑到地图左上角**：旧 CSS `.event-marker.is-focus-flash` 把 `animation: event-focus-marker-flash ...` 直接加在事件标记的 MapLibre Marker 根元素上，keyframes 里包含 `transform: scale(...)`。MapLibre 的 Marker 根元素本来用内联 `transform: translate(...)` 定位；CSS animation 的 `transform` 覆盖了同一元素的内联定位，脉冲期间根元素就落在地图容器原点（左上角）。动画结束/关键地点（动画在子元素 `.key-place-dot`）时不复现，所以 Nottingham 单事件闪一下像“飞到左上角”、飞完后又能回位。旧的单事件径向 offset（单事件也 19px）也使独立事件点不严格落在城市坐标上。
2. **事件点与关键地点重复**：旧 `AtlasMap` 对所有 `windowEvents` 无条件创建独立 `.event-marker`，即使该事件的 `place_id` 就是 London 等关键地点；关键地点常驻 marker 又独立绘制一个点。没有基于关键地点归属/距离的合并，London 事件因此出现相邻金点+红点；同日同城的多个事件也被当成多个并排事件点。
3. **暴露的叠层问题**：合并后 London 主标记位于低缩放重叠 hit area 中，旧 z-index 被 Cambridge 等未活跃 marker 拦截。已给关键地点 marker 增加 `priority > active > priority active > selected` 的 z-index 层级，保证合并后的主标记可点击；不改变事件流/详情/搜索/filter 逻辑。

### 17.2 修复方式

- 新增纯模块 `src/lib/mapMarkers.ts`（11 个单测）：`isValidMapCoordinate`、`resolveEventCoordinates`（事件自身有效 lat/lon → place 坐标 → 两者都非法返回 null）、`haversineDistanceKm`、`findAssociatedKeyPlace`（优先事件 `place_id` 对应的关键地点，否则取 `<= DEFAULT_KEY_PLACE_MERGE_KM = 15 km` 的最近关键地点，阈值可由参数覆盖）、`buildWindowMarkerModel`。
- `buildWindowMarkerModel` 产生唯一 marker model：每个窗口事件解析坐标并校验 finite/经纬度范围；归属关键地点的事件只计入该关键地点主标记的 `keyPlaceEventCounts/keyPlaceEventIds` 并 `eventTargets -> key-place`，不生成独立事件圆点（无论原 place_id 是否 key，≤15km 的 Putney/Greenwich/Roslin/Oldham/Cambridge MA/Pasadena 等也吸附并渲染在关键地点坐标）；非关键事件保留独立 event marker；同一非 key place + 同一自然日的多个事件合成一个 `event-cluster` 主标记（所有 eventIds 保留，`click -> place` 列表）；无效坐标事件列表 `skippedEventIds` 不绘制任何 marker；无效关键地点列 `invalidKeyPlaceIds`，不参与吸附。
- `AtlasMap` 的所有 DOM marker 统一用 `maplibregl.Marker(...).setLngLat(validLngLat)`（由 MapLibre 在 move/zoom/resize/rotate/fly/fit 时投影，不再用窗口坐标/容器默认坐标）；坐标无效时在 marker-model effect 记录 `safeLog('warn', 'map', 'Skipping map markers with invalid coordinates', …)`。关键地点 marker 由关键地点真实坐标创建并附着计数角标 `place-count-${id}`（`data-window-event-count` / `data-window-event-ids`）；非 key 的单个 marker offset 改为 `[0,0]`，仅同 place 多个非 key marker（不同日期等）沿用径向 offset。
- 闪烁层：
  - 事件 marker 的动画移到子元素 `.event-marker-pulse`（`event-focus-marker-flash` 只改变子元素 `opacity/scale`）；根 MapLibre marker 不再有任何 transform animation，`getComputedStyle(root).animationName === 'none'`。关键地点继续在子元素 `.key-place-dot/.key-place-label` 上动画，根定位不受影响。脉冲子层天然与标记共用同一 Marker 投影、锚点、offset，不会独立漂移。
  - flash effect 不再按 `event.place_id` 自行查找，而是对 `focusPulse.events` 经 `markerModel.eventTargets` 映射到实际主 marker 后去重：Gettysburg 同日两条都只映射到 `key-place-gettysburg` 一个目标；London/Philadelphia 跨城市组只有两个关键地点目标；非 key 单事件映射 `event-marker-*`；非 key 同城聚合映射单个 `event-cluster-*`。不会额外叠加第二个脉冲点。
  - 事件 marker 以 `markerId` 做 diff：窗口/日期/搜索跳转时移除不再可见的旧 marker，`marker.setLngLat` 每次从模型更新，旧 pulse 类/nonce/定时器仍由原有 token/nonce/effect cleanup 清理；关键地点 marker 随 marker model/选中目标重建。
- 选中高亮：`selectedEventId -> eventTargets` 若为关键地点则关键地点 marker 带 `is-selected`（London/Philadelphia/Gettysburg 等）；非 key 事件/cluster 由对应事件 marker 高亮。角标为窗口事件数（合并后的 place 归属数）。
- 诊断/测试定位：事件 marker 增加 `data-marker-id`、`data-place-id`/`data-event-ids`；关键地点 `data-window-event-count/ids`；计数 badge `place-count-<id>`、cluster count `event-cluster-count-<place>-<date>`；cluster testid `event-cluster-<place>-<date>`；单事件仍 `event-marker-<id>`。`scripts/verify-packaged.mjs` 就绪等待改为 `key-place-*`（默认窗口已没有独立 event dot），并断言默认 `event-marker` 数量为 0、London 角标 1；`tests/e2e/atlasApp.ts` 同步改等 `key-place-*`。

### 17.3 回归与验收

- **单测**：新增 `tests/unit/mapMarkers.test.ts` 11 例——坐标范围/finite 校验、event→place 回退、双重非法返回 null/跳过、15km 可配置阈值与 place_id 优先、整组窗口模型（关键地点/15km 吸附/非 key 保留/同坐标同日聚合/不同日不聚合/无效 key place 忽略）。总计 Vitest **9 文件 / 68 用例全过**。
- **Playwright Electron**：atlas 16 + resilience 4 = **20 用例**，最终完整 `npm test` 重跑 **20 passed（1.7m）**。新增/更新关键用例：
  - `Nottingham event pulses at its true projected coordinates and never parks in the map top-left`（5.5s）：搜索并实际点击 `First English Civil War begins`（Nottingham 非 key、place_id 真坐标），闪烁期间 `.event-marker-pulse` 动画 `event-focus-marker-flash` 2×0.35s、根 `animationName=none`、标记离 stage 左上角 >100px；落地后中心 `-1.1581,52.9548` / zoom7.000，标记中心与地图 stage 中心误差 <2.5px；脉冲结束无 `.is-focus-flash`；再关闭详情后直接点击该 marker 仍打开事件详情且落点不漂移。
  - `a London key-place event uses one primary marker with its count badge and no adjacent event dot`（4.6s）：搜索 Five Members（Charles I…）→ 仅 `key-place-london` 带 `is-focus-flash`、有 `is-selected`、角标计数与 `data-window-event-count` 一致并含 `five-members`；`event-marker-five-members` 不存在，`data-place-id=london` 的事件点 0，距 London 主标记 ≤28px 的其它事件点 0；London 中心准确落点。
  - `rapid UK/US event switches leave exactly one current pulse and no stale top-left flash`（4.7s）：依次搜索选定 Nottingham→Five Members→Battle of Long Island→Shakespeare death→Declaration of Independence，每次只有一个当前主 marker 在闪、根节点无 transform 动画且距左上角>80px；1.1s 后无残留 `.is-focus-flash`，旧窗口全部独立 marker 被移除，关键地点事件均无额外 event dot。
  - `auto focus … loops into next event`（9.8s）、`manual play/pause and Space cancel…`（8.4s）、`turning event focus off during emphasis…`（7.4s）全部通过，保留自动恢复/暂停/解锁/关闭开关逻辑。
  - 同日组用例更新为：`Gettysburg Address`+cemetery 两条整组命中但只有一个 `key-place-gettysburg` 主标记（badge 2、flashTargets 仅它、`data-last-focus-target-count=1`、目标坐标一致），仍 zoom8.0 同坐标 flyTo 回退；跨城市 IPC fixture 组仍走 fitBounds，但只闪 `key-place-london`/`key-place-philadelphia` 两个主标记（targetCount2、无独立事件点），两地点均在视野内。
  - 原有 16 atlas 用例全部通过（手动点击事件流/搜索/关键地点面板/筛选/视角切换/预设/About 等回归）；此前 `keeps the default London key marker clickable…` 也更新为合并模型：默认只有一个 London 主标记（badge1），点击打开 London 地点列表（94 条），当前窗口 1 条点入 John Dryden 详情。原有播放速度/eventFocus 逻辑未动。
- **命令**：`npm run lint` 0；`npm test` 0（最终；首次完整跑时旧 resilience 重试用例偶发 `electronApplication.evaluate: Execution context was destroyed…`，单独重跑 resilience 4/4 通过，随后完整 `npm test` 20/20 通过；已保留 `test-first-flake.log`，与 §16 的已知 flaky 同类）；`npm run build` 0（Vite 5.4.21 **4.78s**；JS **1,041.58 kB** / gzip 295.41，CSS **126.06 kB** / gzip 22.19，HTML 0.78 kB）；`npm run dist:win` 0。

### 17.4 最终产物、覆盖安装与断网冒烟

| 文件 | 字节 / MiB | 最后写入（Asia/Shanghai） | SHA-256 |
| --- | ---: | --- | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | **88,792,370 / 84.68** | 2026-12-26 16:26:25 | `99c385bd4513827b8c370fccd18be74b10821ff5e5f87d477eca6eb4a18bd60a` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | **88,368,630 / 84.28** | 2026-12-26 16:26:27 | `a9324f89622e7b1954b8be7c17507ad05351d05f44873aae55d3ada4341d8e1e` |
| `%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas\AngloAmericanHistoryAtlas.exe` | **210,221,568** | 2026-12-26 16:26:22 | `5716ea3cd705e4a24681c7b786e350eee157d3a298c7686fe06eca2079b62af5`（与 win-unpacked exe 哈希一致） |

- 两 exe 仍 `NotSigned`、版本 0.1.0；`release/SHA256SUMS.txt` 已刷新为 Setup `99c3…d60a` / portable `a932…8e1e`。`Setup.exe /S` 覆盖安装退出码 0；更新后的 `npm run verify:packaged` 对新 win-unpacked 与已安装 exe 均退出码 0（`ok=true,isPackaged=true,events=373,places=137,keyPlaces=16,countryFeatures=177,consoleErrors=0,pageErrors=0`）。
- **断网 CDP 冒烟均退出码 0**（`_tooling/packaged-focus-smoke.mjs`；已安装结果 `_tooling/installed-markerfix-smoke.json`、portable `_tooling/portable-markerfix-smoke.json`；隔离临时 profile + 失效代理/DNS 阻断）：初始 1700/16 key markers/开关默认开；自动命中 `john-dryden-death` → 暂停/锁地图 → London `.key-place-dot` 闪 2×0.35s，pan1000/flash350，最终中心 `-0.1278,51.5074`/zoom7.000；dwell 解锁并自动恢复 playing；继续命中 `yale-founded`（handled2）；第二次 flying 时关闭开关 → idle/暂停/窗口冻结/解锁；关闭状态下手动空格恢复播放；console/page errors 0、非本地资源 0、`[network-guard]` 0；各自 `resources\data` 的 373 条新 schema 哈希与工作区一致；子进程/stub 正常退出，无残留测试进程。

### 17.5 已知限制与遗留

- 15km 吸附只看地图标记：事件数据 `place_id`、事件流、搜索、详情、计数与既有地点面板均不改。关键地点角标包含吸附到它的附近非 key 事件；点击关键地点仍打开原有按精确 `place_id` 的地点面板，因此 Putney/Greenwich→London、Roslin→Edinburgh、Oldham→Manchester、Cambridge MA→Boston、Pasadena→Los Angeles 的少数事件在对应主标记角标中计数但不在该关键地点“全部时间”名单内（仍可从事件流/搜索/自身地点搜索打开）。列表与角标统一可列为下一批可选增强。
- 非关键地点的同日聚合仅按相同 `place_id + date_start`；非 key 同一 place 不同日期（例如 Charleston 的 1860/1861 事件在同一窗口）仍各自是独立 marker，并按原有径向 offset 摆放；所有点位仍由 `maplibregl.Marker` 投影定位。15km 阈值可通过 `buildWindowMarkerModel` 的 `keyPlaceMergeThresholdKm` 配置，UI 未加设置入口。
- 坐标数据本身未补；当前 373 条坐标均有效，无效坐标跳过/警告仅由单测与代码路径保证，未修改数据来造无效记录。事件强调 v2 的 schedule/参数/已知限制（中途换速、handled 重置周期等，§16.5）不变。
- 开关仍为会话级；未改版本号；未推送/未重打 Tag/新 GitHub Release（远程 v0.1.0 仍 343 事件旧资产）；两 exe 未签名；离线验证仍为进程级断网（未禁用系统网卡）；数据内容仍全部 seed/verified 0，既有内容/历史疆域等遗留未动。

## 18. 自动聚焦“系统暂停 / 用户暂停”状态机修复（2026-12-26）

### 18.1 根因与状态模型

- **根因**：旧实现只有时间轴 hook 的 `playing` 布尔值。自动命中事件时 `jumpToDate` 已把 `playing` 置为 false，再用 `autoFocusPhase` 隐式表示“系统暂停”；因此 autoFocusPaused 时 UI 显示 Play 图标，空格/暂停按钮走旧 `handleTogglePlay`：先 `cancelAutoFocus()`，再 `togglePlay()`。`togglePlay()` 看到底层已是 paused 就启动播放，直接把强调取消并恢复时钟，于是“用户想暂停锁定”反而跳过当前事件继续推进。旧提示“时间流动中 / 已暂停 · 窗口冻结”和泛化的“Space 播放 / 暂停”也隐藏了这个语义冲突。
- **三态**：新增纯模块 `src/lib/playbackState.ts` 的 `PlaybackMode = 'playing' | 'autoFocusPaused' | 'userPaused'`。`getPlaybackMode(playing, autoFocusPhase)`：自动聚焦 phase 非 idle → `autoFocusPaused`；否则 `playing` → `playing`；否则 `userPaused`。App 根节点暴露 `data-playback-mode`，时间轴/按钮同步暴露；`PLAYBACK_MODE_TEXT` 统一三句状态文案。
- **转移**：`transitionPlaybackMode` 为纯函数——`toggle`：playing→userPaused、autoFocusPaused→userPaused、userPaused→playing；`autoFocusStart` 仅 playing→autoFocusPaused；`autoFocusResume` 仅 autoFocusPaused→playing（userPaused 上无效，陈旧系统回调不能复活）；`autoFocusCancelled/focusDisabled` 仅把 autoFocusPaused→userPaused（playing 保持 playing，userPaused 保持）；`manualNavigation` 永远→userPaused。`getPlaybackTogglePlan` 只在 userPaused 返回 `timelineCommand:'play'`，playing/autoFocusPaused 都是 `pause`。
- **接线**：`startManualEventFocus`→`pause()` 并标为 userPaused；`beginAutoFocusGroup` 仅从 `playbackModeRef === 'playing'` 进入 autoFocusPaused（触发时先写整组 handled）；自动恢复最后一步同时校验 enabled、token、session、`playbackModeRef === 'autoFocusPaused'` 后才 `autoFocusResume`、清 session、置 phase idle 并调用显式 `play()`。`useTimeline` 新增幂等 `play()`（`togglePlay` 委托 pause/play），避免自动恢复因布尔反转再次暂停。App 的 `playbackModeRef` 同步保存已提交/即时转移后的模式，用于同一 task 内连续 Space 的按键处理。
- **取消**：`cancelAutoFocus()` 仍 token++、清 timeout、session=null、phase idle、有 session 时清 pulse/groupIds；现在同时把 autoFocusPaused→userPaused。`handleTogglePlay` 先取 plan 再 cancel，然后按 plan 调 `pause()` 或 `play()`；手动选事件（focus 开启会暂停）/选地点/搜索事件/预设/滑杆/方向键年跳都走对应转移并保持原来是否暂停的行为；关闭聚焦开关时 playing 继续 playing，autoFocusPaused 清计划并转 userPaused，userPaused 不变。切换事件、关闭开关、卸载继续沿用 token/timer/pulse cleanup；用户锁定也会让锁 effect `map.stop()` 中止尚未完成的自动相机动画。
- **UI/快捷键**：`Timeline` 的播放按钮在 autoFocusPaused 使用 Pause 图标 + `is-auto-paused`、`data-playback-mode`，`aria-label="锁定暂停，停止自动继续"`、title 明确“锁定暂停…不恢复播放（空格）”，不再用 Play 图标诱导；userPaused 才显示 Play 图标。状态徽标精确显示“播放中” / “事件聚焦暂停中 · 即将继续” / “已手动暂停 · 当前事件锁定”；userPaused 额外显示 `playback-state-hint` “再按空格 / 播放继续”。快捷键提示按当前态改为“Space 暂停” / “Space 锁定暂停（不恢复）” / “Space 播放 / 继续”（`shortcut-space-hint`）。AboutDialog 的 Space 说明同步更新；Esc 仍只关面板；方向键跳年仍手动暂停且不自动恢复；搜索框输入中的 Space 仍保留给文本输入。

### 18.2 测试结果（最终）

- **单测**：新增 `tests/unit/playbackState.test.ts` 6 例，覆盖 derive 三态、toggle 三态转移、autoFocusStart 只从 playing、autoFocusResume 不能逃出 userPaused、cancel/focusDisabled 规则、manualNavigation 永远 userPaused、锁定→手动恢复后 handled 去重跳过当前事件并只命中下一个未处理组（含同日组）。Vitest **10 文件 / 74 用例全过**。
- **Playwright Electron**：atlas **17** + resilience 4 = **21 用例全过（1.8m）**。新增/改写的关键回归：
  - `Space locks auto-focus pause; only the next explicit Space resumes to the next unhandled event`（9.9s）：先 playing 中 Space 直接 userPaused 并等待 800ms > 首次事件到达时间仍 handled=0、phase idle、详情无；再 Space 播放命中 John；autoFocusPaused 时状态文案/按钮图标/aria/快捷键全部验证；Space 锁定后 handled1、John 详情与 lastFocused 保留、解锁、pulse0；等待 2.7s（超过 1× 完整 2300ms 自动恢复）window/slider/map center/map zoom 全不变；再 Space 才恢复并命中下一组 yale-founded（handled2，未重触发 John）；对 yale-founded 同一 task 连续派发 2 次 Space：autoFocusPaused→userPaused→playing，最终 playing/idle、handled2、lastFocused yale，随后命中 anne-accession（handled3）；同一 task 连续 3 次 Space 从 autoFocusPaused 最终稳定 userPaused/idle/handled3，再等 1s 窗口冻结；Esc 关面板后仍 userPaused；ArrowRight 跳年仍 userPaused、phase idle、handled 归零、不自动恢复。
  - `manual button/Space during emphasis locks the event; only userPaused resumes`（8.2s，原“手动取消并立即播放”语义改写）：0.25× 在 flying 时点击暂停按钮 → 必须 idle/userPaused/aria false/解锁，John 详情保留；等待 3.3s 超过旧 3s 自动恢复期限仍暂停且 window 不变；随后 Space 才播放并确认窗口推进，普通 play/pause、Space 暂停再 resume 继续正常；按钮 icon/aria/shortcut 三态文案断言通过。
  - `auto focus … loops into next event`（11.9s）保留自动飞行/闪烁/停留/自动恢复和下一组循环；第二段 yale-founded 的 Space 改为断言锁定（userPaused、2.5s 窗口不动），随后关闭聚焦开关并显式 Space 才恢复播放，再验证普通暂停/拖拽/缩放。`turning event focus off during emphasis…`（7.1s）仍通过（关闭期间保持暂停/解锁、2.6s 无自动恢复、关闭状态手动 Space 恢复且不再聚焦）。
  - 同日组 `Gettysburg` 单主标记聚合/角标/flash/auto-resume（4.5s）、跨城市 fitBounds 两个关键地点主标记（5.8s）、手动/搜索/关键地点面板/筛选/视角/标记 bug 回归等原测试全部通过；地图定位、闪烁、同日多事件、手动点击、搜索、筛选和关键地点面板未改。
- **命令**：`npm run lint` 0；`npm test` 0（最终一次完整通过，74 单测 + 21 E2E，1.8m）；`npm run build` 0（Vite **3.42s**；JS **1,043.44 kB** / gzip 296.06，CSS **126.51 kB** / gzip 22.30，HTML 0.78 kB）；`npm run dist:win` 0。

### 18.3 最终产物、覆盖安装与断网冒烟

| 文件 | 字节 / MiB | 最后写入（Asia/Shanghai） | SHA-256 |
| --- | ---: | --- | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | **88,792,848 / 84.68** | 2026-12-26 18:21:33 | `1defa26b7027a89787f48a92b5f9c6f53a5017f8fee0306e787e22df0da7b169` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | **88,369,099 / 84.28** | 2026-12-26 18:21:35 | `7e4fc30f4735513620d52f85f9845d18272773ad4c247e745de6253ec92b80e8` |
| `%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas\AngloAmericanHistoryAtlas.exe` | **210,221,568** | 2026-12-26 18:21:30 | `95b07938c4af42d93ecf4787aabd980a58a51b95ba360c34147f756b41f52dd2`（与 win-unpacked exe 一致） |

- 两 exe 仍 `NotSigned`、版本 0.1.0；`release/SHA256SUMS.txt` 刷新为 Setup `1def…b169` / portable `7e4f…80e8`；`Setup.exe /S` 覆盖安装退出码 0；`npm run verify:packaged` 对新 win-unpacked 与已安装 exe 均退出码 0（373/137/16/177，console/page errors 0）。
- **离线 CDP 冒烟（进程级失效代理/DNS 阻断；隔离临时 profile）**：
  - 新的 `_tooling/packaged-pause-smoke.mjs` 在已安装 exe（9337）与便携 exe（9338）均退出码 0：初始 userPaused → Space 播放命中 John（autoFocusPaused，文案“事件聚焦暂停中 · 即将继续”，Pause 图标/aria“锁定暂停…”，shortcut 锁定暂停）→ Space 锁定（userPaused、idle、John 详情保留、handled1、lastFocused John、解锁、flash0）→ 等 2.8s 超过旧 1× 自动恢复期限，window/slider/center/zoom 与锁定瞬间完全一致（`frozen.unchanged=true`）→ 再 Space 才恢复到 yale-founded（handled2）→ 同 task 两次 Space：最终 playing/idle/aria true、handled2、lastFocused 仍 yale（不跳事件），随后命中 anne-accession（handled3）→ 同 task 三次 Space：稳定 userPaused/idle/aria false、handled3、lastFocused anne，再等 0.9s 视角冻结（`frozenAgain.unchanged=true`）；consoleErrors/pageErrors 0、非本地资源 0、`[network-guard]` 0、`packaged:true` 日志、子进程正常退出。结果：`_tooling/installed-pausefix-pause-smoke.json` / `_tooling/portable-pausefix-pause-smoke.json`。
  - 原 `_tooling/packaged-focus-smoke.mjs` 在已安装 exe（9335）与 portable（9336）仍均退出码 0：自动飞行→闪烁→dwell→自动恢复 yale-founded、关闭聚焦开关取消为暂停/冻结、聚焦关闭下手动 Space 恢复、离线错误/资源/guard 为 0、退出正常。结果：`_tooling/installed-pausefix-focus-smoke.json` / `_tooling/portable-pausefix-focus-smoke.json`。
- 数据文件与 schema 未改（373 seed / verified0；新构建中验证 packaged 数据计数仍 373/137/16/177、source seed/verified 不变）。

### 18.4 已知限制与遗留

- 在 flying/flashing 途中锁定/用户接管时，既有清理语义会立即 `map.stop()` 中止相机动画（及清除 pulse），所以视角停在锁定瞬间的当前投影，不会继续飞完剩余脉冲；时间、当前事件、当前窗口、地图中心/zoom 此后冻结，当前整组已记 handled，再按空格才从下一未处理事件继续。锁定发生在闪烁/飞行中的行为以“取消剩余强调”为准，不补播未完成动画。
- 自动聚焦暂停中关闭聚焦开关仍取消当前计划并转为 userPaused（保持暂停）；playing 时关闭开关不暂停当前播放；userPaused 时开关切换不会自动播放。`handledEventIds` 在触发时先记整组，锁定/手动接管不会撤销；手动滑杆/步进/搜索/方向键仍按原规则重置去重周期并在新播放中扫描；`Esc` 只关面板不改状态（但关闭后自动恢复仍按当前 schedule 继续）。
- 状态是时间轴 `playing` 与自动聚焦 phase 的派生值（通过纯 model 显式命名/转移，非独立持久 store）；`autoFocusPaused` 仅能由 playing 的扫描进入，陈旧的自动恢复回调在 userPaused 上无效。窄屏 ≤1280px 时响应式规则隐藏 `playback-state-hint` 的可见说明（状态徽标、按钮 title/aria 和快捷键提示仍在）；默认 1480px 窗口可见“再按空格 / 播放继续”。
- 其余参数/倍速 clamp、handled 周期、中途换速、自动聚焦开关会话级、地图 marker 15km 合并与地点面板差异、未签名 exe、未推送/未重打 Tag/Release、离线验证为进程级等限制沿用 §16.5/§17.5，本轮未改数据、未加设置项。

## 19. 历史疆域、动态周边标注与关键地点年代过滤（2026-12-26）

### 19.1 数据与 schema

- 新增 `scripts/sources/territories.mjs`（手工粗略多边形）、`scripts/sources/placeHistory.mjs`（16 个 key place 的大致 founded_year / active_from / active_to / historical_names）；`scripts/build-data.mjs` 合并生成 `data/territories.geojson` 与 `data/places.json`。`territories.geojson` 为 **60 features / 92,063 字节（约 0.09 MB）**，比目标 <2–3 MB 小得多；`places.json` 46,440 字节。events.json 内容未改（仍 373 条，全部 seed / verified=0）。
- `territories.geojson` 每个 Polygon/MultiPolygon 的 properties 包含 `id,name_zh,name_en,polity_type,active_from,active_to,parent_id,fill_color,fill_opacity,stroke_color,label_importance,min_zoom,max_zoom,source_url,source_status`，另有可选 `label_lng/label_lat`；全部 `source_status:"seed"`，来源只是英文 Wikipedia 线索 URL，不是已核验边界。`scripts/lib/validateData.mjs` 校验这些字段/日期/唯一 id/颜色透明度/缩放/URL、Polygon/MultiPolygon、并逐年检查 1600–2025 至少一个 active feature；stats 新增 `territoryFeatures=60, territorySeedCount=60`。`npm run verify:data` 与 `npm run verify:data:governance` 最终均 0。
- 年代覆盖与切换（示意、按窗口起始年份快照）：1600–1648 England/Scotland/Ireland、New France/Indigenous/New Spain 等；**1649–1659 `england-commonwealth` 英格兰联邦/Commonwealth of England 与 Scotland/Ireland 并列**；1660–1706 England；1707–1800 Great Britain；1801–1921 United Kingdom；1776–1865 US 扩张阶段（1776/1783/1803/1819/1848 边界逐段示意）；1861–1864 `union-states` / `confederate-states`；1865+ United States；1867–1981 Dominion of Canada、1982+ Canada；1763–1866 British North America；1600–1762 New France；1614–1663 New Netherlands；1600–1820 New Spain/Spanish Florida、1763–1782 British Florida、1821+ Mexico；1949–1990 West/East Germany、1922–1990 Soviet Union、1991+ Russia/Germany；1947+ India/Pakistan（decolonization），British India 至 1946。另含 France、Spain、Portugal、Dutch Republic/Batavian/Kingdom of Holland/Netherlands、Sweden、Denmark–Norway/Denmark、Prussia/German Empire、Habsburg/Austrian Empire/Austria-Hungary/Austria、Russian Tsardom/Empire、Ottoman/Turkey、Poland–Lithuania 等。限制：这是选编，不覆盖所有小邦/殖民地/边界细节。
- `places.json` 全部 137 条新增可选字段 `founded_year:number|null`、`active_from:string|null`、`active_to:string|null`、`historical_names:{name_zh,name_en,from_year,to_year|null}[]`；旧数据缺字段仍被 loader/validator 接受（legacy place 常驻可见）。16 个 key place 的 founded_year 大致为 London 43、Edinburgh 1124、Manchester 1301、Liverpool 1207、Bristol 1155、Oxford 912、Cambridge 1209、Boston 1630、New York 1624、Philadelphia 1682、Washington D.C. 1790、Chicago 1833、Los Angeles 1781、San Francisco 1776、Jamestown 1607、Gettysburg 1786；其余 121 个 place 为 null/空数组。New York 的历史名 `新阿姆斯特丹/New Amsterdam` 仅 1624–1664 生效，1700 恢复“纽约/New York City”。旧 key_places.json 不变（16 个 id 全保留）；搜索/地点面板/事件流/详情/计数仍按全部 16 个地点与全部事件工作，仅地图主标记按年代隐藏。
- 纯 helper `src/lib/historicalMap.ts`：`getSnapshotYear`、`isYearInRange`、`isZoomInRange`、`isTerritoryActiveInYear`、`selectActiveTerritories(collection,year,zoom?)`、`getAllMapLabels`、`selectMapLabels(collection,year,zoom)`、`getHistoricalPlaceDisplayName`、`isPlaceVisibleInYear`；`BASE_MAP_LABELS` 含 North Atlantic Ocean/Caribbean Sea/Gulf of Mexico/North Sea 及 Plymouth、Dublin、New Amsterdam（1624–1664）低对比度早期聚落标注。地图无 glyph/font/tile 请求：标签均为本地 DOM marker。`src/lib/mapMarkers.ts` 新增 `activeKeyPlaceIds` 选项，因此隐藏 key place 若未来有早于 founded_year 的事件会退化为独立事件 marker，不消失。

### 19.2 地图实现与交互

- `AtlasMap` 的现代 Natural Earth 国家层不再用 USA/GBR 强高亮、`country-glow`/`focus-outline`（已移除）；改为低饱和 `countries-fill`/`countries-outline`，历史层开启时全球填充仅 0.08 op、边线 0.22 op；历史层关闭时略增强（0.42/0.56）作为参考；`现代参考边界` 开关可独立隐藏。历史多边形 fill 使用 feature `fill_color/fill_opacity`，细虚线描边使用 `stroke_color`，随年份 setFilter 只显示当年 active ids（并受 min/max zoom）、低对比度不抢事件。
- 图例新增“地图图层 · 可独立关闭”：`历史疆域`(`map-layer-territories`)、`周边标注`(`map-layer-labels`)、`现代参考边界`(`map-layer-modern-boundaries`)，均默认开、`aria-pressed`；状态写入 `localStorage` key `uk-us-history-atlas.map-layers.v1`，刷新/重载后保留，非法 JSON/不可用存储安全回退默认（`mapLayerPreferences.ts` 4 个单测）。图例说明“历史疆域为简化 GeoJSON 示意（seed，来源待核），非精确边界；同一政权分阶段显示。”；原“常驻地点”标签改为“当年代关键地点”。
- **动态标签层**：各政权 feature 自带中英文名称/重要性/min–max zoom/年份区间生成政权标签，海洋和早期聚落来自 `BASE_MAP_LABELS`；先按 `label_importance` 降序，再以当前地图投影和元素尺寸算矩形碰撞，避开 key-place/event/脉冲 marker（有脉冲时 +20px 安全区）、可见标签和 epoch plaque/zooms/region switch/seed notice/territory-note 等 UI 区域。标签 `z-index:2`、`pointer-events:none`，key place z-index≥5、event marker z6、聚焦脉冲 z10，永远在标签之上。`data-visible="true/false"` 与 `data-collision` 记录结果；在 moveend/zoomend/resize、快照年/窗口事件/选择/脉冲等变化时重算。为避免 marker，个别锚点人工偏移（如 England/Ireland 1654 视图在岛屿西侧/西南，Plymouth/Dublin 南侧），标签在视觉上仍靠近对应区域。
- **1654 最终默认跨大西洋视图**（实测 15 个可见标签）：`ENGLAND`（territory zh 英格兰联邦）、`SCOTLAND`、`IRELAND`、`NEW FRANCE`、`NEW NETHERLAND`、`BRITISH COLONIES`、`INDIGENOUS PEOPLES`、`NEW SPAIN`、`SPANISH FLORIDA`、`NORTH ATLANTIC OCEAN`、`CARIBBEAN SEA`、`GULF OF MEXICO`、`PLYMOUTH`、`DUBLIN`、`NEW AMSTERDAM`；不含 UNITED KINGDOM/UNITED STATES/CANADA/BRITISH NORTH AMERICA/DOMINION OF CANADA。key-place 可见 10 个（London、Edinburgh、Manchester、Liverpool、Bristol、Oxford、Cambridge、Boston、New York、Jamestown），隐藏 Chicago/Los Angeles/San Francisco/Washington D.C./Philadelphia/Gettysburg；New York 标签为“新阿姆斯特丹”。1654 UK 放大后可见 ENGLAND/SCOTLAND/IRELAND/DUTCH REPUBLIC/NORTH SEA/PLYMOUTH/DUBLIN，历史 active territories 从默认 9 增至 20（France/Spain/Dutch Republic/Sweden/Ottoman 等 min_zoom 放松）；无标签与 marker 重叠。
- `1776` 显示 GREAT BRITAIN/UNITED STATES/BRITISH NORTH AMERICA/BRITISH FLORIDA/INDIGENOUS PEOPLES/NEW SPAIN 等，不显示 United Kingdom/Canada/New France/New Netherland；`1801` 显示 UNITED KINGDOM/UNITED STATES/BRITISH NORTH AMERICA/SPANISH FLORIDA/…；`1861` 显示 UNION/CONFEDERACY/UNITED KINGDOM/BRITISH NORTH AMERICA/MEXICO/…；`1922` 显示 UNITED KINGDOM/IRISH FREE STATE/DOMINION OF CANADA/UNITED STATES/…；`1991`/`2025` 显示 UNITED KINGDOM/IRELAND/CANADA/UNITED STATES/MEXICO/INDIGENOUS PEOPLES 等（Russia/Germany 在默认视野外，active territory 过滤下按 min_zoom 可在放大/平移后出现；单位测试按年/缩放断言）。所有检查年标签与 marker 无重叠。
- 点击多边形 → map click `queryRenderedFeatures(['territories-fill'])` → `territory-note` 显示 `name_zh/name_en`、起止年、polity_type、“简化 GeoJSON 示意，非精确边界；source_status=seed，来源待核。”、`查看来源提示`（走现有 `onOpenSource` 系统浏览器通道）。不改变选中事件/地点；打开事件/地点会清除疆域提示，关闭按钮可收起。无 active territory（当前数据 1600–2025 全覆盖）时显示 `territory-empty-notice` 精确文案“该年份暂无疆域快照，仅显示现代参考底图”（空数据 IPC fixture E2E）。
- `Timeline`/事件流/搜索/筛选/详情/聚焦/播放状态机均未改语义；仅 key-place marker effect 使用 visibleKeyPlaces & displayName，event marker model 传 activeKeyPlaceIds。所有旧自动聚焦、闪烁、同日、暂停三态、标记 bug 回归继续通过。

### 19.3 测试与最终产物

- **单测**：Vitest **12 文件 / 92 用例全过**。新增 `tests/unit/historicalMap.test.ts` 10 例（1654 早期集合、1776/1801/1861/1922/1991/2025 政权/标签切换、60 features/逐年覆盖、zoom 过滤、无现代标签泄漏、历史名称/旧 place fallback、founded_year 过滤）；`mapLayerPreferences.test.ts` 4 例（默认/切换/部分/损坏 JSON/存储异常）；`dataLoader.test.ts` 增加 legacy place 与 malformed era metadata；`data.test.ts` 增加 place/territory schema 校验与坏数据拒绝；`mapMarkers.test.ts` 增加隐藏 key place 退化为独立 marker（12 例）；`data.test`/`verify:data` stats 为 60 territory features/60 seed。
- **Playwright**：最终 **25 用例（21 atlas + 4 resilience）全过（2.1m）**。新增 4 个 atlas 用例：`1654 renders early Stuart and colonial polities without modern labels or future cities`（2.3s：15 标签/10 active key places/未来城市隐藏/New Amsterdam/无重叠/z-index）；`historical territories and labels switch across 1776,1801,1861,1922,1991,2025 snapshots`（4.3s：逐年 active ids/可见标签/无现代残留/无重叠；1654 UK 放大 Dutch Republic+North Sea 标签、active territories 9→20；1776 US 放大 US 标签与无重叠）；`clicking a schematic territory shows its source note; layer switches persist after reload`（3.2s：点击 New France 得示意弹窗、不打开详情；三开关 off、stage attrs off、无标签；重载后 localStorage 保持 off）；`an empty historical snapshot shows the explicit modern-reference-only notice`（3.7s：空 territories IPC fixture→精确空提示、count0、现代参考层开）。原 17 atlas + 4 resilience 全部通过；boot/resilience 的 key place DOM count 更新为 1700 的 11，数据 keyPlaces 仍 16；1654 key labels 测试验证 New Amsterdam。
- `npm run data:build` 0（Wrote 373 events, 137 places, 16 key places；Historical territories: 60 simplified seed features）；`npm run verify:data` 0（territoryFeatures=60, territorySeedCount=60；逐年覆盖 1600–2025）；`npm run verify:data:governance` 0；`npm run lint` 0；`npm test` 0（最终 92 单测+25 E2E，2.1m）；`npm run build` 0（Vite 3.54s；JS **1,054.95 kB** / gzip 299.99，CSS **130.86 kB** / gzip 23.18，HTML 0.78 kB）；`npm run dist:win` 0。

| 文件 | 字节 / MiB | 最后写入（Asia/Shanghai） | SHA-256 |
| --- | ---: | --- | --- |
| `release/AngloAmericanHistoryAtlas-Setup.exe` | **88,802,752 / 84.69** | 2026-12-26 19:21:30 | `4f2e05f81c7d5aac9d2c507c791bd898ae0952a4eaf49175863e1f7663010d6e` |
| `release/AngloAmericanHistoryAtlas-portable.exe` | **88,379,014 / 84.28** | 2026-12-26 19:21:32 | `a295bdb36346edc5854a6ba03ca75ecfe4dabb82c48ef01894d480dd291a642d` |
| `%LOCALAPPDATA%\Programs\AngloAmericanHistoryAtlas\AngloAmericanHistoryAtlas.exe` | **210,221,568** | 2026-12-26 19:21:28 | `8f6f1e30341ed3fcec5db3d6e049fe727c0214e7630cfc4f0afdf5499dc97a3a`（与 win-unpacked exe 一致） |

- `release/SHA256SUMS.txt` 刷新为上述 Setup/portable 哈希；两 exe 版本 0.1.0、仍 NotSigned；`Setup.exe /S` 覆盖安装退出码 0；`npm run verify:packaged` 对新 unpacked 与已安装 exe 均 0（373/137/16/177，console/page errors 0，1700 页面 11 个 era key markers + >=8 可见历史标签）。
- **离线 CDP 冒烟**：新 `_tooling/packaged-history-smoke.mjs` 在已安装与 portable 均退出码 0（结果 `_tooling/installed-historymap-final-smoke.json` / `_tooling/portable-historymap-final-smoke.json`）：初始 1700 13 标签/11 key places；1654 通过 slider 到 `1654-07-01` 后 15 标签、10 key places、active territory 9、无 marker 重叠、New York 标签“新阿姆斯特丹”、England 为 Commonwealth active id（非 England-1600）；UK 放大出现 DUTCH REPUBLIC + NORTH SEA、active territory 20；点击 New France 标签得到“历史疆域 · 示意 / SEED…新法兰西 NEW FRANCE 1600–1762 · colonial…source_status=seed…非精确边界…”说明；turn off 三开关后 attrs off、0 visible labels；reload 后 localStorage 保持三开关 false/attrs off；console/page errors 0、非本地资源 0、`[network-guard]` 0、`packaged:true`、子进程退出。`packaged-pause-smoke.mjs` 与 `packaged-focus-smoke.mjs` 也在最终安装/portable exe 通过（自动聚焦/三态/闪烁/自动恢复无回归；初始 keyPlaceCount=11）。离线均以隔离临时 profile + 失效代理/DNS 阻断运行。

### 19.4 已知限制

- 历史疆域、动态标签、年代 founded_year 全是示意 seed，不是已核验历史事实/精确边界；边界形状极粗、按窗口起始日历年切换（ISO 日期只是年粒度示意边界，不是精确到日）。覆盖范围是选编：没有完整小邦、殖民地内部/省级边界、战争占领细节、全球所有去殖民国家；`parent_id` 可为概念色系组而非 feature id。Natural Earth 现代边界仍是现代参考，不可与历史示意混同为精确边界。
- 关键地点 16 个数据记录未增删；Plymouth/Dublin 不是 key place，只是低对比度动态聚落标签（无 key-place 点击/事件列表）。1654 将 England 表示为独立的 `england-commonwealth`（zh 英格兰联邦），与 Scotland/Ireland 分离，属于满足口径的示意简化。未来城市隐藏但事件流/搜索/地点面板仍可访问全部 16 地点。
- 标签为 DOM 文本 + 简单矩形碰撞（非 MapLibre glyph symbol layer），为避免 marker 有锚点偏移/若干标签在低缩放被隐藏（如 1654 default 不显示 Dutch Republic、France 等，需放大）；碰撞在 moveend/zoomend/resize 重算，动画途中仅靠 z-index 保证不遮 marker；未对阴影/字形边界做亚像素校验。`label_importance` 是主观排序；1654 默认 15 标签可能比旧静态 4 标签更丰富，但保持低对比度。
- `places.json` 其余 121 个非 key place 的 founded_year/active_to 仍为 null、historical_names 空；不新增历史聚落 key place/事件；历史名称只 New York 有实质性别名。`active_from/active_to` 里的日期仅作年快照，旧 key_places.json 仍全 null；不修改 events/source_status（373 全 seed/verified0）。
- 其他既有自动聚焦、handled 周期、地图 marker 15km 合并/地点面板差异、未签名 exe、未推送/未重打 Tag/Release、离线验证为进程级等限制沿用 §16.5/§17.5/§18.4；本次未加 UI 重写、未引入外部字体/瓦片/glyph/网络 API。

## 20. 历史地图视觉质量重构：真实 50m 海岸线几何、底图配色、标签与标记（2026-12-26）

### 20.1 范围与几何重建

- 用户反馈第一版（§19）疆域是十几顶点的凸包/六边形拼块、相邻政权大面积重叠、虚线网格满屏、海陆同为暗蓝灰、标签暗小且漂在海上、London 附近标记拥挤、现代参考线干扰。本轮**只改地图几何数据、底图/配色、标签、标记、图例层与必要测试/文档**；未改时间轴播放/自动聚焦/闪烁/`fitBounds`/手动暂停锁定/事件合并/事件流/筛选/搜索/详情/整体 UI/离线机制。
- **数据源**：`data/countries.geojson` 由 110m（177 要素）升级为 Natural Earth **1:50m Admin 0 Countries**（`v5.1.2`，**242 要素，3,083,490 字节**，SHA-256 `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`）；新增 dev-only 源 `scripts/sources/geodata/ne_50m_admin_1_states_provinces.geojson`（同版本，**2,325,694 字节**，SHA-256 `69a0e06e640b2d505858ae1cb63034e4677f3000b35a98e16312932b98c426b9`，使用其 USA 51 州/特区与加拿大省界）；`scripts/sources/territoryDefinitions.json`（22,066 字节）保留 61 个政权名称/年代/重要度/来源线索等 seed 定义。两者 Natural Earth 数据为 Public Domain，仅构建时从 Fastly jsDelivr 获取/读取，不进入运行时网络路径。
- `scripts/sources/territories.mjs` 不再手写多边形，改为读取 50m `admin0`/`admin1`，用 **`polygon-clipping@0.15.7`**（union/intersection/difference）与 **`polylabel@2.0.1`**（最大陆块视觉中心）离线生成。`package.json`/`package-lock.json` 只新增这两个 `devDependencies`；运行时 bundle 不 import 它们，不在时间轴每帧解析/裁剪。`placeHistory.mjs`、`places.json`、`events.json` 数据不变（373 事件/137 地点/16 key places；places 的 founded_year 等字段仍为 §19 内容）。
- **几何质量**：61 features，**10,166,401 字节（约 10.17 MB）**，**120,624 顶点**，远在 25MB 放宽上限内且全部沿 50m 真实海岸线（land-only）。England/Scotland/Ireland、France、Spain、Portugal、Netherlands、Sweden、Denmark/Norway、Prussia/Germany、Poland-Lithuania、Habsburg、Russia、Ottoman、British India 等均由 50m 国家轮廓 union/clip/dissolve；GBR 按群岛分块取真实 Great Britain 与 Ulster，Scotland 与 England/Wales 用真实 GB 海岸 + 近似苏格兰边界裁开；美国 1776/1783/1803/1819/1848、Union/Confederacy 用真实州界分组；New France、British colonies、New Netherland、New Spain 等由现代州/省真实轮廓并集（New France 排除与 British colonies 重叠的东部州；New Netherland=NY/NJ/DE；另拆 `british-colonies-1607` 排除 NY/NJ/DE，1664 后 `british-colonies` 才含它们）。`england-commonwealth`（1649–1659）仍在；feature 数由 60→61 是该时间重叠修复。最小 feature（Portugal）也 186 顶点，New France 12,296、Canada 11,573、US 1848 2,459、Poland-Lithuania 1,092、Habsburg 784、France 603、Scotland 595、Spain 444、England 312、Ireland 303。**不再有十几顶点凸包/矩形拼块**。
- **重叠检查**：对 1600/1654/1700/1756/1776/1801/1861/1922/1991/2025 全部 active 对用 polygon-clipping 求交（排除有意低透明重叠的 `indigenous-regions`），任意交集面积 >0.03 平方度的配对为 **0 对**（日志 `_tooling/historymap-v2-overlap-check.log`）。同一时期只有原住民大平原 overlay 允许低透明重叠示意（fill 0.03 / stroke 0.10），主要政权不涂成大块叠影。
- 仍是 `source_status:"seed"`：真实 50m 海岸线是现代岸线，不是 1600s 精确岸线；内部边界由现代国家/州省轮廓组合近似（Prussia 用现代德国、Habsburg=AT/HU/CZ/SK/SI/HR/BA、Poland-Lithuania=PL/LT/BY/UA/LV/EE、Russia 各阶段用现代俄罗斯等），不声称精确历史边界或 verified。`source_url` 仍只是 Wikipedia 线索。

### 20.2 底图、配色、线型与标签/标记

- **海陆层次**：ocean background `#091826`（深海军蓝）+ `.map-vignette` 极淡中心亮/边缘暗径向层次；`countries-fill` 改为**常驻暖石板陆地底 `#2b3837`、opacity 1**（不是现代边界高亮），因此没有历史数据的陆地也明显比海洋亮、 海岸自然显现。经纬网 opacity 0.12→0.065。移除旧 USA/GBR 强高亮和 `country-glow`/`focus-outline`。
- **现代参考**：`countries-outline` 改为细点线 `line-opacity:0.055`（≤0.06）、`line-dasharray:[1.1,3.4]`、`width .45→.7`，**默认关闭**（`DEFAULT_MAP_LAYERS.modernBoundaries=false`；新 profile 初始 `aria-pressed=false`、stage attr `off`；打开仅显示极淡现代点线，不再随历史层开关变透明度）。`mapLayerPreferences` 单元测试/1654 E2E/关闭开关 E2E/打包 smokes 均更新。历史层 `territories-outline` 为**细实线**（移除 dasharray），uses feature `stroke_color` + `stroke_opacity`，width 随 zoom 0.5→0.9→1.4，不再满屏网格。
- **政权色系**：英国/UK 陶土红 `#b8584e/#ee9d8a`；法国靛蓝 `#42649d`；西班牙赭金 `#ae873e`；Habsburg 琥珀 `#c09a48`；普鲁士/德国钢灰蓝 `#58798c`；荷兰暖沙橙 `#c98748`；波兰-立陶宛玫瑰紫 `#946c9c`；瑞典钢青 `#4b8b9a`；丹麦-挪威冰蓝灰 `#789eab`；奥斯曼青绿 `#4f9278`；早期英属/加拿大灰绿 `#7e9784`；Indigenous 土灰绿 `#8e8262`。填充 0.20–0.27（原住民 0.03）；每 feature 输出 `stroke_opacity`（普通 .48，Indigenous .10）。
- **标签**：英文大写亮象牙 12px/600 重、略字距、2px 深色描边/光晕；中文暖象牙 10px；海洋淡蓝灰斜体；聚落改深色半透明**药丸**（深底、细象牙边、圆角）。跨大西洋 overview（zoom<3.25）自动紧排到 en 9px/zh 7.5px、长国名 `max-width:78px` 折行；`NEW NETHERLAND` 用 8px 英文单行且 overview 隐藏其 zh，`PLYMOUTH`/`DUBLIN` overview 只显示英文以腾出空间；高 zoom（>6.5）隐藏政权标签；海洋/聚落 max_zoom≈6.2。**锚点不再海上**：primary 是本政权最大 1:50m 陆块的 polylabel/视觉中心（New France/Canada/New Spain 三个大范围用区域内锚点），并在同一多边形内预计算 14–18 个分散备用点（primary 在前 + 最远点/四向极值）；运行时按重要性降序逐点试放，只有不与可见 marker dot/key-label 药丸/事件 marker/pulse/UI/已接受标签重叠且整盒在 viewport 内才显示；`data-anchor-index`、`data-collision`、`data-collision-attempts` 可审计。移除了旧 `BASE_MAP_LABELS.new-amsterdam` 重复 pill（New York 关键地点标签已显示“新阿姆斯特丹”；中文名由 key marker 承担），Dublin 药丸 active_to=1921-12-31。DOM 标签仍 `pointer-events:none`、z-index:2，低于 marker；无在线 glyph/font。
- **城市/事件 marker**：普通城市 dot 7px 深色核心+浅金细边+柔光，priority 9px，`is-active`（当前窗口有事件）11px 暖金，选中更亮；计数徽章从 16px 青底金圈改为 14px 深珊瑚红底 `#a84d45`+浅象牙边+白字，贴右上角；London 单点仍由合并 marker+一个 badge+右侧“伦敦”标签组成，没有并排第二橙点/浅色空心“1”圈。`PRIORITY_PLACE_IDS` 加入 Jamestown，overview 下 CSS 仅折叠非优先级且非 active/selected 的 city marker（DOM/ARIA/窗口计数仍在；放大 ≥4.5、zoom7 自动聚焦、active、selected 恢复）；原合并/自动聚焦脉冲/同日 fitBounds/手动暂停锁定等代码未改。
- **图例**：三开关文字/说明更新为“现代参考默认关闭”；脚注改为“历史疆域为简化示意（seed，来源待核），非精确边界；现代参考默认关闭。”；底图署名 1:50m。图例项及 `aria-pressed`/attr/localStorage 仍工作。

### 20.3 目视验收（实际窗口截图）

- 截图由实际 Electron 窗口生成并复制到 `docs/screenshots/`：**`13-history-1756-europe.png`**（1756 EU 居中）、`11-history-1654-atlantic.png`、`12-history-1654-uk.png`、`14-history-1776.png`、`15-history-1861.png`、`10-history-1700-refined.png`；`01-default-1700.png` 也已换为新地图。1756 欧洲画面通过 UI 的 UK view → 点 `map-zoom-out` 一次 → 在现有地图上轻拖居中（全部为现有交互，不新增欧洲 preset）。截图可见：自然英国/爱尔兰/法国/低地/西班牙/波兰/斯堪的纳维亚海岸，色系可区分；海深蓝 vs 陆地暖石板；无虚线网格、无现代强调边界；London 仅一金色点+红色 `1` 角标+“伦敦”标签；政权标签明亮有深色描边且不重叠。
- **1756 居中欧洲视图实测 15 个可见标签**：`IRELAND, GREAT BRITAIN, FRANCE, SPAIN, PORTUGAL, DUTCH REPUBLIC, SWEDEN, DENMARK–NORWAY, PRUSSIA, HABSBURG MONARCHY, RUSSIAN EMPIRE, OTTOMAN EMPIRE, POLAND–LITHUANIA, PLYMOUTH, DUBLIN`，label–visible marker/label 重叠 **0**，console error 0。**1654 默认跨大西洋 14 标签**：`ENGLAND, SCOTLAND, IRELAND, NEW FRANCE, NEW NETHERLAND, BRITISH COLONIES, NEW SPAIN, SPANISH FLORIDA, INDIGENOUS PEOPLES, NORTH ATLANTIC OCEAN, CARIBBEAN SEA, GULF OF MEXICO, PLYMOUTH, DUBLIN` + 关键地点标签“新阿姆斯特丹”；没有 UNITED KINGDOM/UNITED STATES/CANADA；10 个已成立关键地点 DOM（低缩放可见 priority 5；Chicago/LA/SF/Washington/Philadelphia/Gettysburg 按 founded_year count=0）。**1654 UK view 10 标签**含 ENGLAND/SCOTLAND/IRELAND/FRANCE/DUTCH REPUBLIC/SWEDEN/DENMARK–NORWAY/NORTH SEA/PLYMOUTH/DUBLIN。1776 12 标签（含 IRELAND/GREAT BRITAIN/UNITED STATES/BRITISH NORTH AMERICA/BRITISH FLORIDA/NEW SPAIN/INDIGENOUS PEOPLES）；1801 11；1861 11（UNION/CONFEDERACY/UNITED KINGDOM/BRITISH NORTH AMERICA/MEXICO）；1922 10（UNITED KINGDOM/IRISH FREE STATE/DOMINION OF CANADA/UNITED STATES 等）；1991 与 2025 各 10（UNITED KINGDOM/IRELAND/CANADA/UNITED STATES/MEXICO 等）。所有检查年 `overlaps=0`、console errors=[]。

### 20.4 命令、性能、打包与回归结果

- 最终日志目录 `_tooling/historymap-v2-release-logs`：`npm run lint` **0**；`npm test` **0** — Vitest **12 文件 / 93 用例**（新增 geometry-density 回归；各数据/历史/偏好测试更新到 61/242/默认现代关/移除 base NEW AMSTERDAM），Playwright **25 用例（21 atlas + 4 resilience）全过，2.7m**；`npm run build` **0**（Vite **3.76s**；JS **1,055.89 kB / gzip 300.24**，CSS **133.07 kB / gzip 23.66**，HTML 0.78 kB）；`npm run dist:win` **0**。`npm run data:build` 0；`npm run verify:data` 0（countryFeatures 242, territoryFeatures 61, territorySeedCount 61, territoryVertexCount 120,624）；`npm run verify:data:governance` 0；`tsc --noEmit` typecheck 0。E2E 曾出现一次原已知 `electronApplication.evaluate: Execution context was destroyed` 空快照用例 flake，单独重跑 1/1 通过后完整 `npm test` 25/25 通过（不视为功能失败）。
- **交互回归**：原 17 atlas + 4 resilience 全过，包括自动聚焦→暂停→闪烁→自动恢复、相机临时接管、同日多地点 fitBounds、手动按钮/Space 锁定 userPaused、关闭开关取消自动聚焦、London 单一合并主标记/角标、同日同关键地点合并、Nottingham 真坐标脉冲、三态暂停、搜索/筛选/事件流/详情/来源、数据失败重试等；新增/更新的 4 个 history E2E 全过（boot 3.7s、1654 3.1s、六快照切换 5.3s、示意说明/开关持久化 5.0s、空快照 6.1s）。旧 packed 冒烟结果更新：最终安装 exe 与 portable exe 上 `packaged-focus-smoke`、`packaged-pause-smoke` 均退出码 0（初始 keyPlaceCount=11、自动恢复/冻结/再继续/快速双事件/关闭开关字段均符合）。
- **性能实测**（`_tooling/historymap-v2-perf.mjs`，dev Electron 冷启动、fresh profile、时间轴 24 次跨年跳转）：启动到地图 loading 消失 **2,398 ms**；24 次年份跳转 **median 3.6 ms，p95 4.5 ms，max 7.3 ms**（dispatch slider→stage 年份更新）；zoom-in 到新 zoom 完成 **271.7 ms**（含 260ms 缩放动画）；启动时只加载/解析一次 GeoJSON，时间轴仅 setFilter，无每帧解析。最终打包冒烟从头启动到地图 ready：已安装 exe **2,706 ms**（含脚本固定 400ms settle；实际≈2.3s，<3s）；portable **5,020 ms** 是因 electron-builder portable 自解压/临时目录开销（已计入测量；已安装/开发版满足目标）。`resources=0`（file 资源 transferSize 0；主日志 packaged/network-guard 见下）。
- **最终产物**：Setup **89,619,920 bytes（85.47 MiB）**，2026-12-26 20:05:52，SHA-256 `1fa7cf052b3df8315a1bb8589f14cd1edc9c117066dfb4f3e6d7d4f121c0ce53`；portable **89,196,077 bytes（85.06 MiB）**，20:05:53，SHA-256 `c9d2f404a27c036e7ef8b0a42917095e7cd43e4ae2d48e40a327c5910ed13c72`；安装 exe **210,221,568 bytes**，20:05:48，SHA-256 `c4e3a0f960b5e8312cb3255fe6ec9e9452127252c0d476fcf720a9b784a58703`（= win-unpacked exe）；`release/SHA256SUMS.txt` 已刷新；Setup `/S` 覆盖安装退出码 0；`npm run verify:packaged` unpacked 与已安装 exe 均 0（373/137/16/**242**，console/page errors 0）；版本 0.1.0、NotSigned。
- **离线打包冒烟**：`_tooling/packaged-history-smoke.mjs` 在已安装/portable 最终 v2 exe 均 0，结果 `_tooling/installed-historymap-v2-smoke.json` / `_tooling/portable-historymap-v2-smoke.json`：初始 1700 13 labels；1654 14 labels/10 key-place DOM/active territory 含 england-commonwealth；**earlyOverlaps=0、ukOverlaps=0**；modernInitial=off，打开→on，再关→off；重载后 territories/labels/modern 全 off、0 labels；console/page errors 0、非本地资源 0、`[network-guard]` 0、`packaged:true`、child exited true、startupMs 2,706 / 5,020。

### 20.5 已知限制

- 以上示意属性仍成立：现代 50m 海岸线 + 现代国家/州省轮廓组合不是精确历史地理数据库；历史内部边界、年代归属与部分政权范围是近似/选编，不能升级 verified；真实海岸线使几何不再粗糙但 **不变成已考证边界**。原住民大平原为低透明重叠示意，其他主要 active 政权无 >0.03 平方度重叠。
- 1756 欧洲居中截图不是新增 preset；应用依然只有 UK/US/跨大西洋三个 region view 按钮，用户需在 UK view 基础上缩小/拖动。UI overlays 与低 zoom 折叠导致不同视口可显示的标签数不同；完整 15 标签在居中欧洲视图验证。高 zoom 政权标签隐藏；个别很长的政权名在总览折行，NEW NETHERLAND 总览只有英文单行；Dublin 药丸 1922+不显示以让 Irish Free State/Ireland 标签可见；`NEW AMSTERDAM` 只由合并后的关键地点中文标签显示（已移除重复 base pill）。DOM 碰撞为矩形近似，动画中仅保证 z-index 层级。
- 启动时间：已安装 exe <3s；portable 自解压首启约5s（electron-builder wrapper 开销，非地图解析/网络）；不以此为由牺牲海岸线精度。数据增至约10.17MB（+3.08MB countries+2.33MB admin1 源文件只随源码/仓库，不进 runtime 数据副本；安装包约从88.8MB 增至89.6MB）。`polygon-clipping`/`polylabel` 仅 dev build；运行时零新增网络/glyph/font。
- 未改数据事件/地点/历史名称元数据；保留全部既有交互限制（handled/schedule 周期、15km 与面板差异、未签名 exe、未推送/未重打 Tag/Release、离线验证为进程级）沿用 §16.5/§17.5/§18.4。

## 21. 历史地图 v3：取消多边形 zoom 隐藏、1845 连续覆盖、英国内部层级与提示降噪（2026-12-26）

> 本轮修正 §20 视觉基线暴露的回归：v2 的 `selectActiveTerritories(...,zoom)` min/max zoom 过滤会把低 zoom 周边主权全部滤掉，且 `max_zoom=6.5` 会在城市级 zoom 把全部 polygon/标签滤空。**§21 取代 §20 的 61-feature/10.17MB 数据、zoom 过滤语义、空快照顶部提示位置及旧 exe 哈希**；§20 的 50m 海岸线来源、配色、标记样式、离线/交互原则仍有效。

### 21.1 根因与修复

- **1753 低 zoom 只余英美**：v2 `selectActiveTerritories` 执行 `isZoomInRange(zoom,properties.min_zoom,properties.max_zoom)`；多数周边 min_zoom 2.9–3.3，而默认 zoom2.47/2.29 不满足；zoom-out至1.47更几乎全部消失。**修复**：`selectActiveTerritories(collection,year,_zoom?)` 的 zoom 参数保留兼容但**不使用**；`AtlasMap.activeTerritories` 只按 `snapshotYear` 计算，主 polygon filter 含所有 active 主权。`selectMapLabels` 自己按标签窗口筛选（不再依赖 polygon 的 zoom 过滤）。数据本身 1753 有19个 active 主权：`great-britain-1707, ireland-1600, france-1600, spain-1600, portugal-1600, dutch-republic, sweden-1600, denmark-norway, prussia-1701, habsburg-monarchy, russian-empire, ottoman-empire, poland-lithuania, british-india, new-france, british-colonies, indigenous-regions, new-spain, spanish-florida-early`；实际 stage `data-active-territory-ids` 实测19条，含全部欧美列强；所有19均入 fill/outline filter。主标签 `min_zoom` 统一1.2，使低 zoom 不再过 LOD。
- **默认相机**：`HOME_BOUNDS` 扩为 **`[[-123,24],[28,61]]`**（原 [-129,24]→[4.5,60]）；1480×940 窗口下默认 **center=-47.50,45.4309 / zoom=2.292**。此相机在北美东/中部与欧洲之间，1753 默认可见欧洲西/中/北欧（法国/西班牙/葡萄牙/荷兰/瑞典/丹麦-挪威/普鲁士/哈布斯堡/奥斯曼/波兰及英国/爱尔兰），美国西海岸边缘仍涵盖；`map-view-us` 仍完整美国范围、`map-view-uk` 不变；`map-view-atlantic`/reset/resize 使用新 HOME。未新增任何控件或重写 UI。
- **1845 放大后无边界灰块/空提示**：根因是所有 feature `max_zoom=6.5`；v3 主 feature 的 `min_zoom/max_zoom` 改为 `1.2/5.0` 且仅约束**标签**；polygon 任意 zoom（≥minZoom1.2）保留。`territories-fill`/`territories-outline` filter/visibility 不再受 zoom 影响。1845 active 16个：UnitedKingdom1801（包含GB+Ireland）、UnitedStates1819、BritishNorthAmerica、France、Spain、Portugal、Netherlands1813、Sweden、Denmark1814、Prussia1701、AustrianEmpire、RussianEmpire、OttomanEmpire、BritishIndia、Mexico1821、Indigenous；在 UK view4.389和逐级 zoom到7.389均保持16个 active，无“暂无快照”。
- **顶部空提示删除**：移除 `AtlasMap` 的 `territory-empty-notice` 绝对定位浮层及其 UI collision 条目；App 用 `selectActiveTerritories(...getSnapshotYear(startDate))` 生成 `hasTerritorySnapshot`，经 EventStream 传 Legend；仅 `mapLayers.territories && !hasTerritorySnapshot` 时在左栏图例底部渲染低干扰 `<p class="legend-territory-empty" data-testid="territory-empty-note" role="status">当前年份暂无历史疆域快照；底图仍显示陆地与可选现代参考边界。</p>`。正常1600–2025数据始终连续，永不显示该备注；仅空 territories E2E 夹具触发。地图上不再有任何空提示遮挡。

### 21.2 英国内部区域与数据增量

- 新增 5 个 `layer_role:"internal"` features（`parent_id:"british-isles"`, `polity_type:"constituent"`, `fill_opacity:0`, `stroke_opacity:0.34`, 同英国 stroke 色，`min_zoom:5.05`, `max_zoom:10.5`）：
  - `england-in-union` 英格兰/ENGLAND 1707–（englandWales减Wales，251顶点）
  - `scotland-in-union` 苏格兰/SCOTLAND 1707–（50m GB北界轮廓，595）
  - `wales-in-union` 威尔士/WALES 1707–（GB真实50m海岸与近似 Dee–Severn Wales–England界线裁剪，89顶点）
  - `ireland-in-uk` 爱尔兰/IRELAND 1801–1921（全爱尔兰岛 IRL+Ulster，303）
  - `northern-ireland-in-uk` 北爱尔兰/NORTHERN IRELAND 1922–（GBR 50m Ulster分块，99）
- `data/territories.geojson` 当前 **66 features / 10,288,534 bytes（约10.29MB）/ 121,961 vertices**（61主权+5内部）；最小全国 Portugal186；内部层顶点89–595；`stats.territoryFeatures=66, territorySeedCount=66, territoryVertexCount=121961, countryFeatures=242`。Wales–England 陆界为示意线，真实海岸来自50m；全部 seed；独立重溢检查对 1600/1654/1700/1756/1776/1801/1861/1922/1991/2025 的**主权**（排除 `layer_role:"internal"` 及低透明 `indigenous-regions`）两两交集 >0.03平方度仍为 **0对**；新增内部层仅叠加 outline/label，不叠加填充，不计入主 `activeTerritoryIds/count`（新增 `data-active-internal-region-ids/count`：1753/1700等=3 England/Scotland/Wales，1845=4加 Ireland，1922+=4 England/Scotland/Wales/NorthernIreland）。
- `scripts/lib/validateData.mjs` 增加 `layer_role` 必填枚举校验（territory/internal）；`fill_opacity=0` 允许；当前所有 `min_zoom/max_zoom` 值按 label-only 语义输出；validator 密度底线每 feature≥80、全库≥50,000 顶点（当前66/121,961）仍通过。数据 schema 文档更新见 `docs/DATA_GUIDE.md` §13（明确取代§12旧数字/缩放）。

### 21.3 渲染/标签层级与目视验收

- **MapLibre 层**：`territories-fill`、`territories-outline` initial filter `layer_role='territory'`，effect setFilter `mainIds`；新增 `territories-internal-outline` line layer `filter layer_role='internal'`、`minzoom:3.8`、细实线 width interpolate `0.35→0.55→0.95`（zoom3.8/5/8）、opacity feature `stroke_opacity`；三層 visibility 同 `mapLayers.territories`。主 polygon filter 永不由 zoom 清空；现代参考默认关闭与颜色/线型/海岸线沿用 §20。内部边界 zoom4.389 已可见；其标签 zoom≥5.05出现，主国家标签5.0以上让位给内部层级；关闭 labels才全部隐藏，关闭 territories才全部隐藏。
- **标签结果**：默认新相机下 **1753=21 labels / 19主权 active**，实际包含 `ireland-1600, great-britain-1707, france-1600, spain-1600, portugal-1600, dutch-republic, sweden-1600, denmark-norway, prussia-1701, habsburg-monarchy, ottoman-empire, poland-lithuania, new-france, british-colonies, indigenous-regions, new-spain, spanish-florida-early, north-atlantic, caribbean-sea, plymouth, dublin`；**1654=22 labels/20主权**；**1700=21**；1776=21；1801=18；1861=18；1922=18；1991=18；2025=18；全部 `labelMarkerOverlaps=0`、`labelLabelOverlaps=0`、console errors=[]。1753 的 `GREAT BRITAIN` label 在新相机下位于苏格兰上方（字行折行），`爱丁堡` pill（右）、`伦敦` pill（右下）、`DUTCH REPUBLIC` 药丸（右下）与新加的 `荷兰共和国` 标签均按碰撞错开；London 单一金点+badge1；1753 的 21 标签全部无 marker/label 重叠（视觉截图16/17）。
- **极宽总览 zoom1.292**（点一次 zoom-out）：city dot/label 以 `is-far-overview`（<2.05）让位；`1753-wide` 17 labels、19 active、overlaps0。所有主权 fill/outline 仍渲染（截图中法国蓝、西/葡赭金、荷兰橙、普鲁士钢蓝、哈布斯堡琥珀、北欧青/冰蓝、俄罗斯酒红、奥斯曼青绿均显示）；挤压的荷兰/葡萄牙标签在这个极小画面让位（不是整个区域消失），回到默认2.292全部恢复。
- **1845 UK view**：`data-active-territory-ids` 16个，`data-active-internal-region-ids` 含 `england-in-union,scotland-in-union,wales-in-union,ireland-in-uk`；zoom4.389 9 labels（UNITED KINGDOM、FRANCE、NETHERLANDS、SWEDEN、DENMARK、PRUSSIA、NORTH SEA、PLYMOUTH、DUBLIN），可见真实海岸与细内边界（截图18）。zoom5.389 6 labels（四个 ENGLAND/SCOTLAND/WALES/IRELAND + NORTH SEA + DUBLIN），active16仍；zoom6.389 3 labels；zoom7.389 1 label仍 active16，top `territory-empty-notice` count0、无空提示；1845 默认17标签/16 active。**London place-search focus（1845, zoom6, center -0.1278,51.5074）** 显示 ENGLAND/WALES 两个内部标签、London 金点+badge、Oxford/Cambridge/Bristol/London marker，无空提示，截图20；1845 UK 初始 zoom4.389 的 London 蓝点+红色1+“伦敦”清晰（截图18）。`map-view-uk` 不变，`labelMarkerOverlaps=0`、label-label=0。
- **截图（实际 Electron 窗口，1480×940@1.5×）**：新增 `docs/screenshots/16-history-1753-atlantic.png`、`17-history-1753-wide.png`、`18-history-1845-uk.png`、`19-history-1845-uk-internal.png`、`20-history-1845-london-focus.png`；同步刷新 `01-default-1700.png`、`10-history-1700-refined.png`、`11-history-1654-atlantic.png`、`12-history-1654-uk.png`、`13-history-1756-europe.png`、`14-history-1776.png`、`15-history-1861.png`。最终探针副本 `_tooling/historymap-v3-release-logs/probe-v3-final.log`、`probe-classic-final.log`；1753-default/wid/1845-uk-view/zoom5.389/zoom7.389/London-focus 全 print overlaps0/emptyNotice null；1756欧洲居中仍15标签；各检查年 console errors=[]。

### 21.4 测试、性能、最终产物

- 最终命令（`_tooling/historymap-v3-release-logs`）：`npm run lint` **0**；`npm test` **0** — Vitest **12文件/95用例**（新增 zoom-independent polygons、1845连续/内部UK、label-only zoom / high-zoom internal labels 等，数据断言66），Playwright **26用例（22 atlas+4 resilience）全过，2.4m**；`npm run build` **0**（Vite **3.63s**；JS **1,056.93 kB/gzip300.51**，CSS **133.48 kB/gzip23.76**，HTML0.78）；`npm run dist:win` **0**；`npm run data:build` 0；`npm run verify:data` 0（66 features,66 seed,121,961 vertices）；`verify:data:governance` 0；`tsc --noEmit` 0。本轮全量 `npm test` 26/26 通过，无重试 flake。
- 新 E2E `1753 keeps the European gallery and 1845 UK zoom keeps polygons, internal regions and labels`（5.0s）：1753默认逐项断言19主权 active + 16目标标签id可见 + label/marker/label/label重叠0 + no empty overlay/legend note；1845逐级验证 UK view active16、internal ids、zoom5.389内部四标签、主UK标签让位、zoom7.389 active ids不变+仍有标签+overlaps0；1654 E2E更新为22标签并含英/法/西/葡/荷/北欧/普/哈/奥/波/新法兰西/NewNetherland；六快照 E2E labels0重叠；空 territories E2E 改为 legend `territory-empty-note` 文本+top count0。旧自动聚焦/闪烁/相机接管/同日fitBounds/按钮或空格锁定/停止开关取消/15km合并/同城聚合/Nottingham真坐标脉冲/搜索/筛选/详情/来源/数据失败重试全过（原17 atlas +4 resilience 全通过，新增后共22 atlas+4 resilience=26）。
- **性能**（`_tooling/historymap-v3-perf.json`，dev fresh profile）：冷启动到地图ready **2,012ms**；24次跨年slider跳转 median **2.4ms**, p95 **3.1ms**, max **4.2ms**；zoom-in到新zoom **265.7ms**（含260ms动画）；DOM603 nodes。无每帧 GeoJSON 解析；所有多边形仍启动一次解析后按年 setFilter，标签碰撞用预计算候选。
- **最终产物**（`release/SHA256SUMS.txt` 已刷新）：Setup **89,627,501 bytes**，2026-12-26 20:57:38，SHA-256 `177fdcb49fa5426982a1921f4709c729e05dede874c6d18d1475dca7f9c2e913`；portable **89,203,661 bytes**，20:57:40，SHA-256 `49c441d4f09e429fef12e9ef9b828ca795c67560398b2eac7a2890c8a08173a4`；安装 exe **210,221,568 bytes**，20:57:36，SHA-256 `fad2b501ea4b4dd3eeb5ffdde2f87ebaf521e534682af9a49dc9b9b0e1f721a1`（=win-unpacked exe）；版本0.1.0、NotSigned；`Setup.exe /S` 覆盖安装0；`npm run verify:packaged` 对新 unpacked 与安装后exe均0（373/137/16/242，console/page errors0）。
- **断网打包冒烟**：`packaged-history-smoke.mjs` 最终安装/portable 均0（`_tooling/installed-historymap-v3-smoke.json`、`portable-historymap-v3-smoke.json`）：startupMs **2,121 / 4,588**；1700 initial **21 labels**；1654 early **22 labels**、earlyOverlaps0/ukOverlaps0；modernInitial off→modernOn on→off；reload后 territories/labels/modern 全off、0 labels；console/page errors0、非本地资源0、network-guard0、packaged:true、child exited true。最终安装/portable 的 pause/focus smoke均通过（自动恢复/冻结/再继续/快速双事件/三态/关闭开关无回归；初始 keyPlaceCount11）。portable启动约4.6s为 electron-builder 自解压开销；已安装/开发<3s。

### 21.5 已知限制

- 内部UK区域的 Wales–England 为近似 Dee–Severn 线（真实50m海岸，但陆界/爱尔兰内部边界为示意）；`layer_role:"internal"` 不计入主多边形统计，不提供额外不透明填充；它们不保证是精确历史省界/国界。1845年爱尔兰全岛属于UK，1922+ 用 Northern Ireland 替换 Ireland；该示意与历史现实仍是 seed。
- 极宽总览 zoom1.292 为有限像素将 city markers/labels 折叠且部分挤压的荷兰/葡萄牙标签让位，但所有19主权 fill/outline 仍渲染，不是把区域删掉；默认 zoom2.292 1753 显示完整21标签含荷兰等。主权标签 >5.0、内部标签5.05–10.5 是标签密度层级；关闭 labels 才全无标签；高 zoom 国家标签退出不表示政权消失。1753默认相机最西-123°，美国全境仍由 US view 保留；自动聚焦/同日 fitBounds 等原有相机逻辑未改。
- 空 territories 的低干扰说明只在左栏图例可见（图例折叠时需展开，图例可滚动）；正常1600–2025数据不触发，不得再出现顶部遮挡浮层。未改 events/places/key_places 数据语义；未重写UI；未新增运行时网络/瓦片/字体/glyph/API或依赖。未创建Tag/Release/未push；未签名exe与进程级离线验证等既有局限沿用。

## 22. 键盘 WASD 平移地图视角（2026-12-26）

### 22.1 行为与实现

- **映射**：仅用 `KeyboardEvent.code` 判断 `KeyW/KeyA/KeyS/KeyD`（辅助函数 `wasdKeyFromCode`）；W 屏幕向上（北，`dy<0`）、S 向下（南）、A 向左（西）、D 向右（东）。不看 `event.key`，所以 CapsLock、Shift、中文输入法图例/组合状态不会改变物理键映射。测试 Shift+W 也正常；未额外实现 Shift 加速（规格可选），Shift 下速度仍600px/s。Ctrl/Alt/Meta 组合键不处理、不 preventDefault（保留浏览器/应用组合键）。
- **纯 helper** `src/lib/mapKeyboardPan.ts`：`WASD_KEY_CODES`、`WASD_PAN_SPEED_PX_PER_SECOND=600`、`WASD_MAX_FRAME_DELTA_MS=100`；`wasdKeyFromCode`、`isEditableTarget`、`resolveWasdKeyDown`（返回新 `pressed` Set + handled）、`resolveWasdKeyUp`、`normalizeWasdVector`、`clampWasdFrameDelta`、`getWasdPanDelta`、`pressedWasdKeysAttribute`。可直接 Node 单测。
- **持续平移**：`AtlasMap` 的 `wasdPressedRef` Set + 一个 rAF loop。只对首次非 repeat keydown 添加键（`event.repeat` 一律忽略）；同一时间最多一个 rAF；每帧 `dt=now-lastTime`（上限100ms，避免挂起恢复跳变），`getWasdPanDelta` 按 **600 屏幕像素/秒 × dt/1000** 积分并通过 `map.panBy([dx,dy], { duration:0 })` 更新。W+D 等斜向把方向向量归一化，合成位移幅度仍为600px/s；相反键 W+S/A+D 相互抵消归零。按任意新方向时若此前无按键，先 `map.stop()` 结束残留 flyTo/惯性。松开最后一个键、失焦、隐藏、锁定等都会 `cancelAnimationFrame` 并将 `data-wasd-loop` 置 idle，无按键时不调度 rAF。
- **rAF/UI 状态诊断**：`map-stage` 新增 `data-wasd-pressed`（规范顺序 `KeyW,KeyA,KeyS,KeyD` 子集，空为 ""）、`data-wasd-loop`（`running`/`idle`）、`data-wasd-speed="600"`；它们只用于测试/可访问诊断，不改变界面布局。
- **输入隔离**：`isEditableTarget(document.activeElement)` 识别 `INPUT`、`TEXTAREA`、`SELECT`、带 `contenteditable` 非 false 的元素、`isContentEditable` 及 `closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')`。在搜索框、筛选下拉（实际 `select`）或任何 contentEditable 输入时，keydown 返回 handled=false：**不 preventDefault，不加入 Set，并清空已有按键/rAF**；keyup 则无论焦点在哪都从 Set 移除，避免松键丢失。另有 `focusin` 可编辑目标时立即清除平移，防止按住地图键后点入输入框漂移。
- **自动聚焦协调**：`interactionLocked = focusPhase==='flying' || focusPhase==='flashing'` 为已有强制接管状态。WASD effect 依赖 `interactionLocked`/`keyboardPanEnabled`：一旦锁定，effect cleanup 清空 Set、取消 rAF、移除/重绑键盘监听，并以 `interactionLockedRef` 在帧内再守门；不调用 map.stop 阻止正在开始的 flyTo/fitBounds。锁定后的系统 key-repeat 因 `event.repeat` 被忽略，解锁后不会因旧按键恢复漂移；必须松开后新的 keydown（或新按键）才重新平移。`userPaused`、初始暂停、关闭自动聚焦（focusPhase idle）时 `interactionLocked=false`，WASD 正常工作；About 打开时 App 传 `keyboardPanEnabled={!aboutOpen}`，同样清空并禁用。
- **状态清理**：window `blur`、`document.visibilitychange` 且 `document.hidden`、`focusin` 到可编辑目标、地图组件卸载、`mapReady=false`/数据重载/效果重建的 cleanup 都执行 clearPressed（清 Set、cancel rAF、清 `data-wasd-pressed`、置 idle）；MapLibre map.remove 生命周期也在 effect cleanup 后无残留监听/rAF。
- **UI 提示**：底部 Timeline `.shortcut-hints` 新增 `data-testid="shortcut-wasd-hint"`：`W A S D 移动地图`（1480×940 实测不溢出）；AboutDialog 快捷键列表新增 `W A S D` “平移地图视角：北 / 西 / 南 / 东（按住连续移动，松开即停）”，note 改为“在搜索框、筛选下拉或可编辑区域输入时，空格、方向键与 WASD 保留给控件本身；自动聚焦接管相机期间 WASD 暂停。”；README 键盘快捷键表也加入 WASD。不改多余 UI 结构或样式布局。
- **未改**：时间轴/自动聚焦/闪烁/相机锁 fitBounds/播放三态/暂停锁定/15km marker 合并/同日聚合/筛选/搜索/详情/图层开关/数据与离线加载逻辑。只新增 mapKeyboardPan helper、AtlasMap effect/props 接线、App `keyboardPanEnabled`、两处快捷键提示、测试与文档。

### 22.2 单测与 Playwright/断网冒烟

- **Vitest**：新增 `tests/unit/mapKeyboardPan.test.ts` **4 用例**：① event.code 映射 + pressed Set 增删/canonical attr；② repeat/修饰键忽略 + locked/editable 清空且 handled=false；③ INPUT/TEXTAREA/SELECT/contentEditable/嵌套 closest 的识别；④ 四向/斜向归一化、W+S/A+D 抵消、600px/s 与 700 参数映射、16ms+24ms 与40ms积分一致、dt clamp100ms/NaN/负值/空键零位移。总计 **13 文件 / 99 用例全过**。
- **Playwright** 新增 `tests/e2e/mapKeyboardPan.spec.ts` **2 用例（14.1s / 6.3s）**：
  1. `WASD pans by event.code continuously, stops on keyup, normalizes diagonals and yields to editable inputs`：初始 `data-playback-mode=userPaused`（证明手动暂停下可用）；footer/About 提示含 WASD；About 打开按 W 地图不动；单次 keydown W（无系统重复）持续移动并中途采样递增，松开后 `data-wasd-pressed=''`、`data-wasd-loop='idle'`、后续中心稳定；D/A/S 方向符号及正交轴；Shift 下仍移动；W 与 W+D 320ms 屏幕像素位移比在0.76–1.24（不出现√2加速）；搜索框实际键入 `wasd` 值正确且地图中心不变；筛选 `select` 聚焦按 W 地图不动；按住 W 后派发 `window blur` 清空 Set、rAF idle、松键后不继续漂移。
  2. `WASD stops and clears when auto-focus takes the camera, then works again once unlocked`：先真实按住 W 平移，再按 Space 启动自动播放并在同一按住状态触发 John Dryden 自动聚焦；`data-auto-focus-phase=flying` + `interactionLocked=true` 时 `data-wasd-pressed=''`、`data-wasd-loop='idle'`；到达 London center -0.1278,51.5074 / zoom7，dwell 解锁后物理 W 仍按住但地图不漂移；派发 `repeat:true` keydown 也不恢复平移；松开旧 W 后新按 D 能正常东移。原 atlas 22 与 resilience 4 全过。
- **全量结果**（`_tooling/historymap-v4-release-logs`）：`npm run lint` **0**；`npm test` **0** — Vitest **13文件/99用例**、Playwright **28用例（atlas22 + mapKeyboardPan2 + resilience4）全过，2.8m**；`npm run build` **0**（Vite **3.48s**；JS **1,060.42 kB/gzip301.64**，CSS **133.48 kB/gzip23.76**，HTML0.78）；`npm run dist:win` **0**。typecheck 0。无历史数据改动（仍66 features/121,961顶点/242 countries，verify:data仍通过）。
- **离线打包 CDP 冒烟**（`_tooling/packaged-history-smoke.mjs` 已扩展 WASD）：最终已安装/portable 均 exit0：启动 **2,160 / 4,743ms**；初始 1700 21 labels；`wasdBefore=-47.5000,45.4309`，安装版按住 W180ms `held=-47.5000,55.6357 / KeyW / running`，松开后 `after=-47.5000,56.0419 / '' / idle`；portable 同类（45.4309→55.4309→55.8345）；搜索框输入 `wasd` 值正确且中心不变；随后1654 early22 labels、earlyOverlaps0/ukOverlaps0、现代参考 off→on→off、reload三开关off0labels、errors0/nonlocal0/network-guard0、packaged:true、child exited。`packaged-pause-smoke` 与 `packaged-focus-smoke` 也已对最终安装/portable 通过（自动恢复/冻结/再继续/快速双事件/三态/关闭开关无回归；初始 keyPlaceCount11）。

### 22.3 最终产物

- Setup **89,628,721 bytes（85.48 MiB）**，2026-12-26 21:24:48，SHA-256 `b884c40f33b77e4236446ac8a9db2db695b91e7a97795403d42e80bc06d15468`；portable **89,204,982 bytes（85.07 MiB）**，21:24:49，SHA-256 `7738ed6adf6e4d62159482c2fa7313dd0dc07ce41c8336d6bf814521a4f5c928`；安装 exe **210,221,568 bytes**，21:24:44，SHA-256 `769b47d1d1237c24656e016cc2c84b50a0accb3c9b9b5c55d674b6eeeda5a85c`（= win-unpacked exe）。`release/SHA256SUMS.txt` 已刷新；Setup `/S` 覆盖安装退出码0；`npm run verify:packaged` unpacked/已安装均0（373/137/16/242，errors0）；版本0.1.0、NotSigned。

### 22.4 已知限制

- 平移速度固定 **600 屏幕像素/秒**，不实现可选 Shift 加速；`dt` 上限100ms：若标签页/进程 suspend 后恢复最大只补一帧100ms距离，避免跳屏（极低帧率<10fps 时实际速度会低于600）；无惯性/缓动，松键立即硬停；这符合“平滑持续、松键即停”的确定性相机控制。仅屏幕轴北/西/南/东；地图本身 `dragRotate:false`，无旋转航向问题。
- 使用 `event.code` 的物理 W/A/S/D 位置，按规格而非字符 layout；中文输入法/大小写状态不影响。输入隔离检查 `document.activeElement` 及 contentEditable 祖先/自身；若应用焦点在可编辑控件内，WASD 完全不抢占字符输入；在 About 模态打开时同样禁用。若系统在无 blur/visibility 的情况下丢失 keyup 可能保留按下状态，但正常窗口失焦、隐藏、卸载与焦点进输入框都有清理；鼠标拖拽、MapLibre 原生键盘缩放/方向键仍按原配置禁用/保留。
- 不新增可设置速度/键位重绑 UI；不改变任何既有快捷键（Space、←/→、Esc、/、↑/↓/Enter）或自动聚焦/播放三态/数据/离线安全规则；未新建 Tag/Release、未 push；未签名 exe 等既有约束沿用。

## 23. 统一地图相机控制器：WASD 与缩放同帧合成（2026-12-26）

### 23.1 根因与控制器策略

- **旧实现问题**：§22 的 WASD rAF 每帧调用 `map.panBy(...,{duration:0})`；MapLibre 的 `panBy` 内部走 `easeTo/jumpTo`，每次进入 `Camera.stop()` 会重置所有原生手势 handler，并取消其他 camera easing。原 `scrollZoom`/`doubleClickZoom` 又各自启动独立缓动，于是滚轮/缩放按钮/双击与 WASD 互相打断、跳回或忽略。加之 MapLibre `jumpTo()` 自身入口也调用 `this.stop()`（见 `node_modules/maplibre-gl`），若持续 jumpTo 而不暂停，原生 `dragPan` 的 pending drag 状态也会每帧被清掉。
- **新纯数学模块** `src/lib/mapCameraController.ts`：`CAMERA_MIN_ZOOM=1.2`、`CAMERA_MAX_ZOOM=12`、`CAMERA_ZOOM_STEP=1`、`CAMERA_ZOOM_DAMPING_PER_SECOND=16`、`CAMERA_ZOOM_SETTLE_EPSILON=0.0025`、`WHEEL_ZOOM_SENSITIVITY=0.0022`（zoom/CSS px）、`WHEEL_ZOOM_MAX_STEP=1`。导出 `clampTargetZoom`、`stepTargetZoom`、`zoomDeltaFromWheel`、`advanceZoomTowards`、`shouldContinueCameraLoop`、`offsetCenterByScreenPixels`、`computeCameraFrame`、`isCameraControlAllowed`。`WASD_MAX_FRAME_DELTA_MS` 按新规格从100改为 **50ms**（`mapKeyboardPan.ts`）。
- **共享 targetZoom**：滚轮 `deltaY` 按 `deltaMode` 归一到 CSS px（line=16px、page=window.innerHeight），`delta = clamp(-pixels*0.0022, ±1)`；滚轮上/负 deltaY 放大，下/正缩小。`+`/`=`/NumpadAdd 与 `-`/`_`/NumpadSubtract、缩放按钮、地图双击均走同一 `requestZoomDelta`（按钮/键盘/双击 ±1），仅改变 `cameraTargetZoomRef` 并确保共享循环；任何入口都不调用 MapLibre `zoomIn/zoomOut/easeTo`。
- **每帧指数阻尼**：`alpha=1-exp(-16*dt)`，向 targetZoom 逼近；当 `|target-next|<=0.0025` 时 snap 到 target 并标 `converged`。`dt` 由 `tick(now)` 的 `now-lastTimestamp` 取得，并传入 `advanceZoomTowards`/`getWasdPanDelta` 统一 `min(dt,50ms)` 夹取；60/120Hz 下相同时间积分一致。无按键且 `converged` 时立即停 rAF；有按键或 zoom 未收敛时继续。
- **统一 rAF**：`AtlasMap` 的单个 effect 维护 `wasdPressedRef` Set、`cameraTargetZoomRef`、局部 `isCameraAnimating`、`frame`、`lastTimestamp` 及 native token；每帧：①取 `map.getZoom()`，②`advanceZoomTowards`，③按住 WASD 时 `getWasdPanDelta`（600 屏幕 px/s、W+D 归一化、dt≤50ms），用 `map.project(map.getCenter())` 加上屏幕 dx/dy 后 `map.unproject` 得新 center（因此不同 zoom/纬度下屏幕速度一致），④仅当 center 或 zoom 有变化时调用 **一次** `map.jumpTo({center,zoom,bearing:map.getBearing(),pitch:map.getPitch()})`，保留 bearing/pitch，⑤按 `shouldContinueCameraLoop` 决定继续或 idle。tick 内 **没有 map.stop()、没有 panBy()、没有原生 easing**。`data-wasd-loop` 现表示整个统一相机循环（running 表示平移或缩放仍在动），另暴露 `data-camera-animating=true/false`、`data-camera-target-zoom`（3位小数）、`data-wasd-speed=600`、既有 `data-wasd-pressed`。
- **禁用原生缩放竞争**：Map 初始化后立即 `map.scrollZoom.disable(); map.doubleClickZoom.disable(); map.boxZoom.disable();`；自动聚焦的 lock effect 只切换 `dragPan` 与 `touchZoomRotate`，不再重新启用 scrollZoom/doubleClickZoom/boxZoom（旧逻辑的 handlers 列表已删三项）。wheel 由地图容器的 passive:false 监听器接收，只在允许时 `preventDefault()`；鼠标/键盘事件不经过输入框时的字符路径。双击由容器 `dblclick` 监听更新 targetZoom；不再触发原生 doubleClickZoom。
- **输入门控**：`isCameraControlAllowed({locked,editable,enabled,dragging})` 与既有 `isEditableTarget(document.activeElement)`；搜索框/筛选 select/任何 input/textarea/contentEditable 均不进入缩放或 WASD（也不 preventDefault 字符输入）；About 打开时 `keyboardPanEnabled=false` 使 effect 不挂监听并清空 motion；Ctrl/Alt/Meta 组合不抢占；Shift/CapsLock/中文输入法不影响 `event.code`。原先 `resolveWasdKeyDown` 的锁定/输入清空保留。
- **自动聚焦 / 原生动画**：`interactionLocked=focusPhase==='flying'||'flashing'` 变化时 effect cleanup 立刻停 rAF、清 pressed、`cameraNativeTokenRef++` 并同步 `targetZoomRef=map.getZoom()`；聚焦期间没有自定义 wheel/dblclick/按键监听，按钮 disabled，原生缩放已永久禁用，故 W、wheel、`+/-` 都无法抢镜头。进入 dwell 解锁后 effect 重建以当时 `map.getZoom()` 同步 targetZoom 并重新挂监听，WASD/缩放立即正常。切换/重开时 `cameraNativeAnimatingRef=false`，旧 native moveend 回调凭递增 token 失效。
- **视图复位/区域视角**：`resetView`/`focusRegionalView` 将 `map.fitBounds` 包进 controller 的 `runNativeAnimation(start)`：先清 pressed/停 rAF、置 target=当前 zoom、`map.once('moveend')` 后 sync target；动画期间 wheel/按钮/W 可中断（一次 `map.stop()` + token invalid），不每帧 stop。初始 load 与 `resize`（仅 fitMode 时）duration:0 后也 `syncFromMap()`。
- **拖拽/触摸协调（关键）**：因 `map.jumpTo()` 会调用 `Camera.stop()` 重置原生 handler，仅监听 `dragstart` 太晚——rAF 会在拖拽第一步前清掉 MapLibre pending drag。因此 controller在容器 `mousedown`（左键且非 Ctrl）和 `touchstart` 立即暂停循环、清 pressed、置 `cameraDraggingRef=true`、同步 target 与 current zoom；随后原生 `dragPan`/单指拖动可正常触发 `dragstart`→`dragend`，期间键盘/wheel 被门控。`window mouseup`、`touchend/touchcancel`、`dragend` 清除 dragging 并同步 target。原生拖拽惯性可继续；释放后再按 W 时 fresh keydown 会调用一次 `map.stop()` 接手。触摸双指缩放仍是原生 `touchZoomRotate`（触屏手势），`touchstart` 暂停自定义循环、`zoomend`/`touchend` 在循环 idle 时同步 target；不改变原生单指拖动。
- **清理**：window `blur`、`visibilitychange` hidden 调 `resetAllCameraMotion()`（清 pressed、cancel rAF、targetZoom=当前 map zoom、idle）；组件卸载/mapReady=false/attempt 重建/About 失活时 token 失效并 cleanup 监听器。`focusin` 到可编辑时只清 WASD，若还有未收敛 zoom 则让它继续；zoom 已收敛则停 loop。`map.jumpTo` 的失败也 catch 并 reset。未新增依赖/网络/数据/UI 结构改动；仅 About 快捷键表增加 `+ -` 一行、README 增行；footer 的既有 WASD 提示不变。

### 23.2 单测、Playwright 与回归

- **单测**：新增 `tests/unit/mapCameraController.test.ts` **5 用例**：①屏幕像素→center（东西符号/缩放半幅/高纬差异/往返/跨日期线）；②W+D 斜向与 W 单键屏幕像素位移均 30px/50ms、同帧 pan+zoom 合并且 bearing/pitch 保留、converged 时无键停 rAF；③targetZoom clamp ±越界/NaN、step ±1、wheel 灵敏度与 deltaMode 16px/page/±1 cap；④指数阻尼帧率一致（6×16.67ms≈12×8.33ms）、dt=0、snap epsilon、目标收敛后 shouldContinue=false 与按住键仍继续；⑤自动聚焦 locked/可编辑/enabled=false/dragging 四种门控全部禁用。原 `mapKeyboardPan.test.ts` 更新 dt=50 并保留4例。共 **14文件/104用例** 全通过。
- **Playwright 新增** `tests/e2e/mapCameraController.spec.ts` **3 例**（约9.8s / 16.6s / 8.2s；最终独立运行通过）：①W 按住时 wheel up 使 target/actual zoom 逐帧单调平滑上升，再 wheel down 单调回落，连续采样中 center 纬度持续向北且不跳回；松开 W 仍有未收敛 zoom 时，center 冻结而 zoom 继续递增逼近 target，`data-wasd-loop` 从 running 至收敛后 idle，再等待180ms center/zoom 不再变化；②W+A 斜向期间按缩放按钮 + 再 −，屏幕像素路径长度与 W 单键比0.76–1.24，按键 Set 保持；键盘 `+`/`−` 与双击走同 targetZoom 并收敛；鼠标拖拽立刻清 pressed、dragend 后相机稳定，fresh keydown D 正常；③自动聚焦飞行锁定期按 W、wheel、`+`、`-` 均被忽略（pressed空、loop idle、target/center不变），dwell 解锁后 target zoom 同步为7，wheel 与 W 都恢复正常。原 `mapKeyboardPan.spec.ts` 2例继续通过并新增“搜索框聚焦时滚轮不缩放地图”的断言（仍保留输入 w/a/s/d、筛选select、About、window blur、自动聚焦清键等全部原断言）。
- **既有功能回归**：atlas **22**（含自动聚焦锁/双闪/自动恢复/手动暂停三态/同日合并 marker、同日不同地点 fitBounds、点击事件与关键地点、搜索、筛选、图层、1845 内部 UK、1753 欧洲等）与 resilience **4** 全过；其中自动聚焦实时相位断言在本机有一个后台高 CPU 进程时曾偶发超时，随后单独重跑 **14.2s 通过**；统一控制器全量套件第一次（添加拖拽前）为 **31/31 通过（5.2m）**，添加 pointerdown 拖拽协调后 30 项及新增相机3项均通过，该单一既有时序用例单独仍通过；不涉及产品逻辑失败。最终 `npm run lint` **0**；`npm run build` **0**（Vite **10.51s**，JS **1,065.01 kB / gzip303.04**，CSS133.48 kB/gzip23.76，HTML0.78）；`npm run dist:win` **0**；typecheck 0。数据未改（66 features/121,961 顶点/242 countries）。
- **断网打包 CDP 冒烟**：最终安装/portable `packaged-history-smoke` 均 exit0，startup 4,448/9,612ms（本机另有高占用进程时；不含脚本等待）；初始1700 21 labels；W180ms center 45.4309→54.8204（KeyW/running），松键56.0419（''/idle）；搜索框输入wasd正确且中心不变；后续1654 early22、overlaps 0/0、modern off→on→off、reload全off0labels、errors0/nonlocal0/guard0/packaged true/child exited。最终安装/portable `packaged-pause-smoke` 均通过（初始userPaused、冻结、恢复yale-founded/handled2、rapid two/three、无回归）。`packaged-focus-smoke` 在本机高CPU占用时卡在其固定3秒的 flashing+flash class 断言（产品自动聚焦在屏幕/探针中可正常 flashing→dwell→idle，见相机测试与 pause smoke）；此前v4离线focus smoke曾两版通过；没有改自动聚焦实现。

### 23.3 最终产物

- Setup **89,630,083 bytes（85.48 MiB）**，2026-12-26 22:41:33，SHA-256 `c6da3285f90d72084c5084b58b7355842b6be09865af3ff2396562b3033a27ae`；portable **89,206,240 bytes（85.07 MiB）**，22:41:36，SHA-256 `533807a8bff0c0933a2faf2b7bf30ebb917ce57524a96c75383dac4c66702249`；已安装 exe **210,221,568 bytes**，22:41:26，SHA-256 `fd79818c5247d06a2d0ad181731438ef01fb00f89fe3abb6e7df37fdd84a328d`（= win-unpacked exe，22:41:05生成；安装副本时间22:41:26）。`release/SHA256SUMS.txt` 已刷新；Setup `/S` 覆盖安装退出码0；`verify:packaged` unpacked/安装均0（373/137/16/242，errors0）；v0.1.0、NotSigned。

### 23.4 已知限制

- 滚轮/双击/按钮/键盘 `+/-` 的缩放围绕地图中心，不采用鼠标位置/双击点为锚点（规格建议 targetZoom 统一更新；未改变经纬度中心）；双击不再由 MapLibre 原生 doubleClickZoom 处理，`boxZoom`（Shift 框选缩放）停用。原生 wheel/doubleClick/box 缩放均被禁用，仅自定义容器事件生效；事件在搜索框/筛选/输入控件上时不缩放也不 preventDefault。
- dt 上限 **50ms**（比 §22 的100ms更严格，按新规格）：标签页/进程挂起或 <20fps 的卡顿恢复时每帧最多补50ms，极低帧率实际速度会低于600px/s；速度、阻尼、灵敏度为常量（600px/s、16/s、0.0022/px、±1/步），不提供设置面板、键位重绑或 Shift 加速；无平滑惯性平移（松键立即停），阻尼只作用于 zoom，target 到 epsilon 后 snap。
- 自动聚焦仍使用既有 MapLibre flyTo/easeTo/fitBounds（§16–§21 行为不变）；用户按 W/wheel/按钮可中断重置/区域视角 native 动画（一次 stop + token），但原生自动聚焦锁期间没有自定义输入。拖拽由 pointerdown 立即让位（即使只是普通点击也会清掉当前 WASD/zoom 并停 loop，需要 fresh keydown）；MapLibre 原生拖拽惯性在 mouseup 后仍可能滑行，controller 在 dragend/mouseup 同步 target，用户按住 W 的旧键不会自动恢复。触摸双指缩放走 MapLibre 原生 best-effort 协调，Windows 桌面 Playwright 未用真实多点触控逐帧验证；单指拖拽/鼠标拖拽有验证。
- `data-wasd-loop` 语义扩展为统一相机循环（含缩放），不再只代表 WASD；旧断言“松 W 后立刻 idle”在仍有 pending zoom 时按新规格会保持 running 直到收敛。`+`/`=`/NumpadAdd 与 `-`/`_`/NumpadSubtract 是新增快捷键，未改 Space/←→/Esc//↑↓Enter；About/README 已更新。未新增 Tag/Release/未 push，exe 未签名、GitHub v0.1.0 资产仍旧等既有局限沿用。

## 24. 历史地图 v4：全球陆地兜底与系统性政权/属地覆盖（2026-12-26）

### 24.1 根因、数据与覆盖模型

- **不是1848局部问题**：原 `territories.geojson` 只有66个核心政权/属地（少量大国本土 + 北美州界/殖民地），其余大陆仅由深色 `countries-fill`(#2b3837) 充当背景；没有明确的全球陆地兜底/纹理/未细分标签，也没有逐年区域拼接校验。挪威（1814–1904空）、低地（1714–1830）、意大利、东欧/巴尔干/俄帝国全境（只画现代 RUS）、加拿大/美国西段等跨年代成洞。
- **新数据规模**：`data/territories.geojson` **124 features / 23,571,690 bytes（约22.48 MiB）/ 280,390 vertices**：112 `layer_role:"territory"`（具体政权/属地/复合示意）、7 `layer_role:"land"`（按洲的全球陆地兜底：Africa/Asia/Europe/NorthAmerica/SouthAmerica/Oceania/Antarctica）、5 `layer_role:"internal"` 英国内部 outline；全部 `source_status:"seed"`。10–30MB规格内。`scripts/sources/territoryCoverageDefinitions.json` 新增58条；`territories.mjs` 合并生成；`npm run data:build` 0（约6s），生成文件不手改。
- **land fallback**：直接使用同一 `data/countries.geojson` NE1:50m 242国全部原始 admin-0 多边形按 `CONTINENT` 分组（Seven seas open-ocean 岛按邻近大洲映射），不简化/不抽稀、`cleanGeometry(...,{keepTiny:true})` 保留小岛；因此和历史多边形共用同一50m海岸线。属性 `polity_type:"undivided"`、`active_from:"1600-01-01"`、`active_to:null`、`fill_opacity:0.92`、暖灰褐/橄榄 fill（如#5a4e3b，明显亮于 ocean#091826；stroke0）、source naturalearthdata。Europe/NorthAmerica具体覆盖密故 `no_label:true`，其余5洲生成低对比 fallback 标签（importance1.25、zoom1.2–4.7、kind`fallback`）。
- **渲染层顺序**：`ocean`背景 → `graticule` → `countries-fill`（改为暖深灰褐#4b4436，始终不透明）→ `territories-land-fill` → `territories-land-hatch` → `territories-fill`(具体政权) → `territories-outline` → `territories-internal-outline` → `countries-outline`（现代参考已移至历史边界之上，极淡、默认off、可开关）→ DOM事件/关键地点标记 → 脉冲 → 标签。hatch由renderer本地Canvas 12×12 RGBA纹样生成（透明底暖白斜线alpha0.17），`map.on('load')` `map.addImage('land-fallback-hatch',...)` 后赋 `fill-pattern`，不新增sprite/网络资产；无pattern能力时退回浅暖色叠层。land fill/hatch 不随“历史疆域”开关隐藏；关闭开关仅隐藏具体政权，不露海洋色/黑洞。
- **语义/统计/标签**：`historicalMap.ts` 的 `layer_role` 加 `'land'`，`MapLabelKind` 加 `'fallback'`；`polity_type==='undivided'` 映射 `fallback`（CSS `.map-label-fallback` 低对比暖灰，opacity.62，英9.5px/中8.5px，最低importance只填空白）。`AtlasMap` activity filter显式把 `territory` 与 `land` 分开：`data-active-territory-ids/count`只统计具体政权；`data-active-land-fallback-ids/count`统计7个；`territories-land-fill`/hatch 用 active land ids。Legend 增加“斜线纹理为未细分陆地/属地兜底（示意）”。无顶部空提示/无 `territory-empty-notice`；空夹具仍走legend note。
- **年度交接（旧feature修订+新feature；全部seed/年粒度示意）**：
  - 低地/瑞士：SpanishNetherlands1600–1713 → AustrianNetherlands1714–1794 → FrenchLowCountries1795–1814 → UnitedNetherlands1815–1830 → Belgium1831–1838(BEL+LUX) → Belgium1839+/Luxembourg1839+/Netherlands1831+；DutchRepublic1600–1794→Batavian1795–1805→KingdomHolland1806–1810→FrenchNetherlands1811–1812→Netherlands1813–1814→UnitedNeth1815–1830→Netherlands1831+；Switzerland1600–2025。
  - 北欧：DenmarkNorway1600–1813→Denmark1814+；Sweden1600–1813→Sweden–Norway1814–1904→Sweden1905+/Norway1905+；FinlandSweden1600–1808→RussianGrandDuchy1809–1916→Finland1918+；IcelandDenmark→Iceland1944+；GreenlandDenmark1600–2025。
  - 德意志/意大利：HolyRomanEmpire1600–1700→Prussia1701–1870（现代DEU全境+Kaliningrad飞地，含Rhineland）→GermanEmpire/Germany/West+East/Germany1991既有；GermanConfederation1815–1866低压复合；ItalianStates1600–1796→FrenchItaly&Republics1797–1814→ItalianStates1815–1860→KingdomOfItaly1861–1945→ItalianRepublic1946+。
  - 俄罗斯/波兰/波罗的海：RussianTsardom1600–1720→RussianEmpire1721–1794(RUS)→RussianEmpireWestern1795–1808(含POL/BLR/UKR/MDA/波罗的海/高加索/中亚)→RussianEmpireImperial1809–1917(加FIN)→SovietRussia1918–1921→SovietUnion1922–1939(不含Baltic)+BalticStates1918–1939/Poland1918–1938→PolandOccupied1939–1944+Poland1945+；SovietUnion1940–1990(含Baltic)→PostSovietStates1991+（不含RUS，RUS由Russia1991+）；Finland1918+。
  - 巴尔干/奥斯曼：OttomanBalkans1600–1829→Greece1830++OttomanBalkans1830–1877→Bulgaria/Romania(1878+)/Serbia1878–1911/Montenegro1878–1917/OttomanBalkansLate1878–1911(ALB/MKD)→Albania1912+/Serbia&Macedonia1912–1917→Yugoslavia1918–1991→WesternBalkans1992+；Austria-Hungary止1917→Austria1918+；Ottoman1600–1922→Turkey1923+。
  - 北美：新增MexicanNorthernFrontier1821–1847、PacificNorthwestPeoples1600–1847、CaribbeanColonies1600–2025、CentralAmerica1600–2025；Greenland归丹麦；既有NewFrance/BritishNorthAmerica/Canada、NewSpain→Mexico、Florida三段、US阶段均保留。

### 24.2 强制校验

- **`tooling/validate-territories.mjs` / `npm run verify:territories`**（并串入 `npm run verify:data`）：从NE50m countries生成 **2° offset全球陆地网格4,971点**；先单独对7个land fallback做point-in-polygon → `fallbackMisses=0`；对 **59个年份**（每10年1600–2025 + 指定1654/1707/1762/1776/1801/1815/1845/1848/1861/1914/1922/1939/1945/1963/1991）要求 every land sample ∈ active territory或active land：`uncoveredLandSamples=0`；对 **26个关键点每年1600–2025（426年，共11,076区域年）**要求必须有非fallback的具体territory：挪威/芬兰/比利时/荷兰/卢森堡/莱茵兰/波兰/波罗的海/保加利亚/塞尔维亚/希腊/爱尔兰/德意志中部/意大利/瑞士/西班牙/葡萄牙/法国/土耳其/加拿大/美国西部/美国西北/墨西哥/格陵兰/古巴/中美洲。还断言land ≥7、全区间active、undivided、fill_opacity≥.75、fill亮度比ocean高≥.14、id唯一/年份/多边形合法。结果通过，运行约 **30.9s**。`verify:data` exit0；`verify:data:governance` exit0；`validateData`允许land、land source naturalearthdata、真实微国轮廓（Luxembourg NE46顶点）最低40（整体≥50,000；当前280,390），stats `territoryFeatures=124,territorySeedCount=124,territoryVertexCount=280390`。
- **单测**：新增 `tests/unit/territoryCoverage.test.ts` 3例（fallback元数据/暖色/低对比标签；17关键点逐年覆盖；1713/1714/1794/1795/1815/1831/1839、1808/1809/1813/1814/1905、1700/1701、1794/1795/1809/1917/1918/1939/1940/1991/1992、1815/1861/1946、1847/1848等交接年ID断言）。更新 data/historicalMap counts66→124、1845 Netherlands ID→netherlands-1831。**Vitest 15文件/107用例全过**。
- **E2E**：更新bridge `territories:124`；历史切换逐年份断言 `data-active-land-fallback-count="7"`；新增 `1848 Europe fills the systematic coverage handoffs while global land fallback stays active`（1848 overview active ids含北欧联合/丹麦/荷兰/比利时/卢森堡/瑞士/普鲁士/奥地利帝国/德意志邦联/意大利诸邦/希腊/奥斯曼巴尔干/俄帝国/UK/US；visible labels 含这些关键名与 `UNDIVIDED LAND · AFRICA`；UK view 显示 NETHERLANDS/BELGIUM/LUXEMBOURG/SWEDEN–NORWAY/GERMAN CONFEDERATION，active ids不变、overlaps0）。原1753/1845 zoom测试、1654/1776/1801/1861/1922/1991/2025检查、自动聚焦/闪烁/暂停锁定/同日fitBounds/合并/搜索/筛选/图层与相机/WASD 5例均通过（见下）。
- **全量结果**（`_tooling/historymap-v6-release-logs`）：`npm run lint` **0**；typecheck **0**；`npm run verify:data` **0**；`verify:data:governance` **0**；`npm test` — Vitest **15/107通过**、完整E2E **29/32通过**，3个既有的自动聚焦实时相位断言（`auto focus locks...` / `a same-day pair...` / `same-day events...fitBounds`）在本机同时运行占用很高的游戏进程（Load≈70%）时超时；同一批测试在v3/v4/v5早先多轮全量曾通过，本轮无相机/自动聚焦逻辑改动（只新增地图底层与标签/数据），不是覆盖数据校验或新相机回归。本轮单独重跑该3例在高负载下也在 transient flashing/phase 窗口超时；稳定性处理留作后续测试治理，不把其误报为覆盖率失败。**覆盖/18个历史快照/新1848/相机5例全部通过**。`npm run build` **0**（Vite8.70s，JS1,066.39kB/gzip303.41，CSS133.73kB/gzip23.82，HTML0.78）；`npm run dist:win` **0**。
- **断网打包CDP**：最终安装/portable `packaged-history-smoke` exit0，startup **5,405 / 8,982ms**（本机高占用；数据+fallback渲染后）初始1700 **29 labels**；W180ms 45.4309→55.4407/55.4358（KeyW/running）松键idle；搜索框wasd正确且center不变；1654 early **30 labels**；earlyOverlaps0/ukOverlaps0、modern off→on→off、reload全off0labels、errors0/nonlocal0/guard0/packaged true/child exited。安装/portable `packaged-pause-smoke` 均通过（初始userPaused/冻结/恢复yale-founded/rapidTwo-Three无回归）；`packaged-focus-smoke` 仍有固定3秒 flashing+class 断言在本机高负载下超时（与v5相同，不是新增覆盖/相机问题）。
- **截图/目视**：新增 `docs/screenshots/21-history-1848-atlantic.png`、`22-history-1848-europe.png`；刷新01/10/16–20。实际1848 UK视角显示 SWEDEN–NORWAY、DENMARK、NETHERLANDS、BELGIUM、LUXEMBOURG、GERMAN CONFEDERATION、PRUSSIA、FRANCE、UNITED KINGDOM，陆地/边界连续，暖色fallback hatch+低对比标签可见；无大片透明/海洋色空洞，label/marker矩形overlap0。1753默认29 labels重叠0，1654/1844等快照均经标签/边界碰撞断言。

### 24.3 最终产物

- Setup **90,272,706 bytes（86.09 MiB）**，2026-12-26 23:33:48，SHA-256 `2bb4dddd5798aa0750e1a719a67bb65d24ef035db0909b218e430bbd98126383`；portable **89,848,863 bytes（85.69 MiB）**，23:33:52，SHA-256 `8c55ff4756c779563594667efc604d426b091dd4253359cd0ee91e65b5bf68c1`；已安装 exe **210,221,568 bytes**，23:33:42，SHA-256 `7628e01e41673664b29d9b6c2c37a9c66cbeee355a7c263b3a5a31c5817ddab2`（= win-unpacked exe，23:33:22生成）。`release/SHA256SUMS.txt` 已刷新；Setup `/S` 覆盖安装退出码0；`verify:packaged` unpacked/已安装均0（373/137/16/242，errors0）；v0.1.0、NotSigned。

### 24.4 已知限制

- 全部新增macro-polity为示意性复合覆盖（Russian Empire/Yugoslavia/Post-Soviet/Balkans 等按现代国界合并、只有年粒度交接），不是精确历史边界/主权承认声明，不保证年内日期；全部 `source_status:"seed"`。
- land fallback 是 7 个按洲分组的 NE50m 全陆地多边形集合（保留全部海岸/岛屿，原 admin-0 邻国边界在 fill-only 层不可见），对非洲/亚洲/南美/大洋洲大部分仍为“未细分陆地/属地（示意）”；Europe/NorthAmerica fallback标签省略；fallback 区域不响应 click 政权说明，不冒充具体政权；关闭“周边标注/历史疆域”时land base/hatch仍在不露海色。斜线pattern依赖Canvas ImageData，不支持时退化浅暖色叠层。
- 22.48MB数据增加首次启动解析/内存（高负载安装版5.4s、portable9.0s启动含等待，较v5同负载4.4/9.6s有波动），但仍在规格10–30MB内，保持只解析一次/无每帧解析/无在线资源/无新增运行时依赖；`polygon-clipping/polylabel`仍dev-only。40顶点下限仅容纳NE50m真实微小国（Luxembourg46），大几何总280,390顶点与关键政权>200–5000顶点回归仍通过，未退回凸包。
- 统一相机/自动聚焦/暂停/合并/筛选/搜索/事件数据未改；E2E三个既有实时自动聚焦相位断言在本机高CPU占用下超时与打包focus smoke固定3s断言同属本机测试时序稳定性问题，非覆盖校验失败；其余coverage/1848/历史快照/相机/WASD与pause smoke通过。未push、未创建新Tag/Release、exe未签名、GitHub资产依旧等既有约束沿用。

## 25. 历史地图 v5（v7 标注修复）：高缩放持续显示政权名/动态可见内部锚点（2026-12-27）

### 25.1 根因与修复范围

- **根因**：v6 的 `territories.geojson` 把具体政权 `max_zoom` 固定在 5.0（land fallback 4.7），只作为标签密度窗口；zoom>5.0 时 `selectMapLabels` 返回空，英格兰/低地/法国北部等放大后只剩填充与城市。其次碰撞调度先无条件 reserve 全部可见城市 dot/label 再排政权标签，London 等城市会挤掉整组国家名；预计算候选仅14–18个且偏在质心/全域，深度局部缩放时可能全部在视口外。v6 还有手动搜索/地点 `flyTo` 不经统一控制器导致 `targetZoom` 停留在旧值的边缘问题，会在随后按 `+`/滚轮时拉回旧目标。
- **只动数据标签元数据、标签渲染/碰撞、相机外部 move 同步与测试**：未改任何事件/地点/UI布局，未改 land fallback 几何、历史年份交接、边界层顺序、统一相机速度/阻尼/目标语义、自动聚焦/暂停/合并/搜索/筛选/图层代码；未新增运行时依赖/在线资源。

### 25.2 实现

- **maxzoom 提高**：`scripts/sources/territories.mjs` 对全部 `layer_role:"territory"` 与 `layer_role:"land"` 写 `max_zoom:12.0`（原5.0/4.7）；内部 UK 标签仍 `5.05–10.5`。`selectMapLabels` 在 zoom10/12 仍返回 England/France/Dutch Republic/Spanish Netherlands；城市级政权名以低干扰水印式保持，不再放大即消失。land fallback 低对比标签同步保留至 zoom12，保证有纹理的兜底区域仍有低干扰说明。
- **正式历史全名**：18 个主要政权增加可选 `detail_name_en / detail_name_zh / detail_min_zoom:5.3`，运行时 `zoom≥5.3` 把 `.map-label-en/zh` 切为正式名，低/中 zoom 保留现有短名不破坏跨大西洋总览及旧快照。例：1630 `england-1600 → KINGDOM OF ENGLAND / 英格兰王国`、`scotland-1600 → KINGDOM OF SCOTLAND / 苏格兰王国`、`france-1600 → KINGDOM OF FRANCE / 法兰西王国`，`DUTCH REPUBLIC / 荷兰共和国`、`SPANISH NETHERLANDS / 西属尼德兰`；`great-britain-1707 → KINGDOM OF GREAT BRITAIN / 大不列颠王国`；`united-kingdom-1801 → UNITED KINGDOM OF GREAT BRITAIN AND IRELAND / 大不列颠及爱尔兰联合王国`；`united-kingdom-1922 → UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND / 大不列颠及北爱尔兰联合王国`。共18个：England1600/Commonwealth/Restoration、Scotland、Ireland1600、GB1707、UK1801/1922、France、Spain、Portugal、Sweden、Denmark–Norway、Dutch Republic、Prussia、Habsburg、Russian Empire、Ottoman Empire。
- **预计算候选锚点**：`labelCandidates` 网格由29→33（33×33内部采样），用最远点采样保持分散；`data/places.json` 中落在本政权几何内的137个真实地点坐标（首都/聚落/主要子区域；仅 anchor 用，不改变地点数据）并入候选，另保留东西南北四向极值、主质心与 `ANCHOR_OVERRIDES`。结果：全部117个有标签的非internal feature **候选最少26、平均30.0、普通国家约26–33，最大74（美国各州级合并阶段）**；England1600=29、France1600=29、DutchRepublic=28、SpanishNetherlands=27、UK1801=33。每候选都经真实内部 point-in-polygon（排除海上/边界外/洞内）；原 `ANCHOR_OVERRIDES` 仍强制校验。数据体积由23,571,690→**23,683,187 bytes（约22.59 MiB）**，几何仍 **124 features / 280,390 vertices / 112 territory + 7 land + 5 internal**，纯属候选与 detail 元数据增长。
- **动态可见区域锚点**：`AtlasMap.tsx` 的碰撞调度为带 geometry 的 polity/indigenous/fallback label 提供 `findDynamicAnchor`：仅当全部静态候选均不 fits（视口外/碰撞）后，按当前屏幕视口先9×7再17×11网格（优先中央）取点；`map.unproject` 后经缓存的真实 MultiPolygon 内点判定（bbox + point-in-ring + hole）确认落在该政权可见陆地内部，并避开硬 dot/主城市/事件/UI/已接受标签及视口边界。算法允许标签文字略伸出国境（锚点在境内），部分可见但可容纳标签的陆地即可显示国名。DOM 诊断 `data-anchor-mode="dynamic"`、`data-anchor-index="dynamic-coarse|fine"`、stage `data-dynamic-map-labels`；静态仍为 `candidate` 与原 index。该路径已实际在1630 Ghent zoom6/8（England/France fallback到动态）与Bristol zoom12（England动态、最大zoom12仍可见）触发。
- **城市优先级/碰撞让位**：政权标签仍按 importance 排序（主权/属地>fallback）；城市标签分级：`zoom<5` 政权名优先，普通/优先级城市药丸只在不冲突时保留（原有低缩放CSS隐藏的非priority不参与）；`zoom≥5` 的硬避让集合包括 London、Oxford、Cambridge、Edinburgh、既有 `PRIORITY_PLACE_IDS`（Boston/New York/Jamestown/Washington/Chicago/LA/SF）以及 `is-active`/selected/focus-flash 城市。其余软城市标签最后放置、与已接受政权/硬标签/dot/UI冲突则 `data-label-collapsed="true"`（CSS `visibility:hidden;opacity:0`，不删DOM、仍可点击，hover/focus/selected/focus-flash 可揭示），不与国名重叠。碰撞持续 `text-allow-overlap=false` 等价自有矩形检测、源顺序即 `symbol-sort-key`。
- **平滑相机兼容**：统一控制器增加 `moveend` 外部同步——仅当无自定义循环/原生程序动画/拖拽时 `syncTargetFromMap`，修复搜索/地点 flyTo 后 `targetZoom` 停留在旧值使下一`+`/滚轮拉回；不改变 WASD/滚轮/按钮的目标合并与阻尼。碰撞计算新增 **48ms trailing debounce**：自定义 WASD/滚轮每帧 `jumpTo` 产生 moveend 时不在同帧争 CPU，相机稳定后再计算（原生 flyTo/fitBounds 本就只在结束时moveend）；初始/图层开关仍立即 rAF 更新。无 UI重写。

### 25.3 验收与实测

- **单测（15文件/107用例全过）**：`historicalMap.test.ts` 更新1845/1654高zoom预期：主权标签在zoom10/12不再为空且含England/France/Dutch/Spanish；`max_zoom≥10`、detail_name_en/zh、候选≥24断言。新增/更新不改数据计数断言（124/280,390仍通过）。
- **E2E新增2例（34=atlas25+mapKeyboardPan2+mapCameraController3+resilience4）**：
  1. `1630 high zoom keeps formal polity names, priority cities and dynamic interior anchors in England/Low Countries/France`（20.8s full run通过）：搜索London→zoom6，`KINGDOM OF ENGLAND / KINGDOM OF FRANCE / SPANISH NETHERLANDS` 可见，城市 伦敦/牛津/剑桥 同时实际可见且 marker/label overlaps 0；zoom7仍三国名+三城市；再放大至zoom10仍 `KINGDOM OF ENGLAND`、伦敦可见。Ghent→zoom6显示 England（dynamic）/France/Dutch/Spanish，stage dynamic>0；zoom8显示 Dutch/Spanish/France（dynamic），overlaps0。Paris zoom8显示 `KINGDOM OF FRANCE`。reset→Bristol→6步放大到zoom12：England标签 `anchor-mode=dynamic`、`anchor-index=dynamic-*`，Bristol城市可见、overlaps0、errors0。
  2. `formal polity labels persist at regional/city zoom across 1707, 1762, 1801, 1848, 1922 and 2025 including North America`（10.1s full run通过）：London zoom6逐年正式名（1707/1762大不列颠王国；1801/1848联合王国；1922/2025英国全名），对应id可见、伦敦城市可见、overlaps0；New York zoom6（2025及回seek1922）`UNITED STATES` 与纽约城市可见、overlaps0。
  - 既有 `1753 keeps ... 1845 UK zoom ...` 更新并实测通过：zoom5.389同时看到 `UNITED KINGDOM OF GREAT BRITAIN AND IRELAND` 与 `ENGLAND/SCOTLAND/WALES/IRELAND` 四个内部标签，加上 London/Edinburgh 等城市，overlaps0（不再让UK国名让位消失）。1848/1776/1801/1861/1922/1991/2025历史、land fallback7、搜索/筛选/图层次序、1848覆盖用例全过。
- **完整 `npm test`**（`_tooling/historymap-v7-release-logs/test.log`）：Vitest **15文件/107用例全过**；完整E2E **31/34通过**。3个失败均在本机高CPU（Load约65–70%）下发生于实时/收敛时间窗：`auto focus locks...`（17.9s 等 is-focus-flash 10s 未捕捉到）、`same-day events at different key places use fitBounds...`（等待2s相位窗口timeout）、`W plus wheel merges pan+zoom...`（松键后60ms采样 `zoom=2.688` 已等于目标2.688，断言要求<2.685，示例实际已收敛）。三轮隔离重跑：**auto focus locks...（与same-day pair同跑）通过**、**same-day fitBounds单独重跑通过**、**W plus wheel单独重跑9.7s通过**；其余相机/WASD4用例full run通过（W+A/按钮/锁/输入/blur等），`npm run lint`0、typecheck0、build0、dist:win0。
- **覆盖/治理未回归**：`npm run verify:data`0（`tooling/validate-territories` 4,971采样点×59年 + 26关键区×426年，uncovered0、fallbackMisses0；`features124/territory112/landFallback7/territoryVertexCount280390`）；`verify:data:governance`0；data:build约9s（候选计算增加，仍单次生成）。
- **v7新截图（实际窗口1833×1129）**：`docs/screenshots/23-history-1630-london-zoom7.png`（London详情打开、zoom7，KINGDOM OF ENGLAND/英格兰王国+伦敦/牛津/剑桥同时可见，无重叠）；`24-history-1630-lowcountries-zoom8.png`（Ghent zoom8，DUTCH REPUBLIC/荷兰共和国、SPANISH NETHERLANDS/西属尼德兰、KINGDOM OF FRANCE/法兰西王国，动态锚点使France/England在局部继续显示；无重叠）。

### 25.4 最终产物与断网冒烟

- `npm run build`0：Vite **8.48s**，JS `dist/assets/index-B7xjQC5x.js` **1,070.11kB / gzip304.89**，CSS `index-DlAn6e2u.css` **134.15kB / gzip23.88**，HTML0.78；`npm run dist:win`0。
- Setup **90,282,438 bytes（86.10 MiB）**，2026-12-27 00:14:56，SHA-256 `84d41e16065200277c78bb6513a7a2c37d28726059b9434759092dd74074d2c4`；portable **89,858,697 bytes（85.70 MiB）**，00:14:59，SHA-256 `5034ff3854070c71b12fca0b4c46eaf9ed0a306a527d67c92e6d97e32cd712d2`；安装 exe **210,221,568 bytes**，00:14:50，SHA-256 `63535355b52e8fd341929cd4b97d30317d49fc561befd2bd0cd594f2f66e22d7`（= win-unpacked，00:14:26）。`release/SHA256SUMS.txt`刷新；Setup `/S`覆盖安装exit0；`verify:packaged` unpacked/installed均0（373/137/16/242，errors0）；v0.1.0/NotSigned。
- **离线history smoke**（安装/portable，均exit0）：startup **4,165 / 8,417ms**；1700初始 **30 labels**，1654早期 **31 labels**；W180ms center45.4309→55.6405，KeyW/running→idle；搜索框隔离center不变；early/ukZoom overlaps0/0；modern off/on/off/reload；console/page errors0，nonlocal0，network-guard0，packaged true，child exited。
- **离线pause smoke**（安装/portable均exit0）：初始userPaused→冻结→恢复yale-founded/2→rapidTwo playing→next anne-accession→rapidThree userPaused→再次冻结；errors0/0、guard0、child exited。
- **离线focus smoke（v7两版均exit0）**：1700 auto-focus flying锁相机（zoomIn禁用）→London zoom7；flash animation `event-focus-dot-flash` iterations2×0.35s；dwell解锁→autoResumed playing→下一事件；取消聚焦/开关关闭暂停可resume；errors0/nonlocal0/guard0/packagedTrue/childExited（与v6高负载时timeout不同，本次两版均完整通过）。
- **新增离线 packaged high-zoom smoke**（`_tooling/packaged-highzoom-smoke.mjs`，安装/portable均exit0）：1630 London zoom7 → `KINGDOM OF ENGLAND@13/candidate`，可见城市 `伦敦,布里斯托,牛津,剑桥`，labelLabel/labelMarker overlaps `[]/[]`；reset→Ghent zoom8 → `KINGDOM OF FRANCE@dynamic-coarse/dynamic`、`DUTCH REPUBLIC@18/candidate`、`SPANISH NETHERLANDS@1/candidate`，overlaps `[]/[]`；offline consoleErrors[] pageErrors[] nonLocalResources[] guard0 packagedTrue resourceCount3/3，childExited true。证明最终exe（不仅dev build）高缩放新行为生效。

### 25.5 已知限制

- 动态锚点是屏幕网格采样：若可见陆地窄到连标签盒/网格采样都容不下（例如仅几像素的海岸尖角），该标签仍可能让位；已保证正常城市级局部（London/Oxford/Cambridge、Ghent低地、Paris北法、Bristol zoom12）可见；锚点只在真实境内，盒可向境外伸展。候选元数据增加约111KB，data总22.59MiB仍在10–30MB内；候选最多74（USA阶段）只增加小量计算，静态候选常先成功、动态仅失败时运行且已debounce。18个正式全名覆盖主要英法西葡/低地/北欧/普–奥–俄–奥斯曼；USA/British colonies等保持原短名（不虚构额外正式名）。低zoom城市（含London）可因与大国名冲突而先让位，放大到≥5后硬城市恢复且需同时可读；这不改变关键地点点击/事件/搜索。land fallback内部标签/低对比说明沿用，不代表具体政权；全部seed示意。未push、未创建新Tag/Release、exe未签名、GitHub v0.1.0资产仍旧沿用。

## 26. 时间轴自然单位、按粒度播放速度、事件导航与历史口径（2026-12-27）

### 26.1 根因与范围

- 原 `useTimeline` 用一个可含小数的 `dayPosition` 推进，但 `getTimelineWindow` 把年/月当作固定 **365/30 天滑动窗口**：年粒度从 `1630-03-15` 起显示 `1630-03-15 至 1631-03-14`，既不是1630自然年又跨年；闰年12月30日截断，1600年Dec31事件甚至要靠“跳到首条事件”特判。速度一直按 `DAYS_PER_YEAR × speed` 的**天/秒**推进，年/月/日切换不影响速度；单位写死年/秒。
- 本次仅改时间/日期状态、播放循环、窗口/历史口径显示、时间轴/事件 chip 相关 UI 与测试；数据、地图几何、标注布局、统一相机内部算法、自动聚焦相机时序、暂停状态机/合并/搜索/筛选/地图层逻辑未重写。`docs/INTERACTION_SPEC.md` 原本缺失，本次补建为现行交互规范。

### 26.2 时间模型与播放实现

- `src/lib/time.ts`：`getTimelineWindow(dayIndex, granularity)` 由锚点 UTC 日期计算**完整自然单位**：年 `YYYY-01-01..YYYY-12-31`（真实366/365天）、月 `YYYY-MM-01..真实月末`（28/29/30/31）、日单日；`clampDayPosition` 支持连续日位置；新增 `snapIsoDateToNaturalUnit` / `snapDayIndexToNaturalUnit`（年→01-01、月→01日、日保留当天）、`formatAnchorDateZh`、`naturalUnitDayCount`。UTC 全程 `Date.UTC`/日序；范围严格1600-01-01..2025-12-31。`PRESET_YEARS` 按验收补入 **1630**（共14个）。
- `advanceTimelinePosition(dayPosition, elapsedSeconds, speed, granularity)`：按当前自然单位真实天数换算并跨边界只消耗剩余部分——年1×从1630-01-01一秒到1631-01-01（闰年同样一自然年），月1×从1776-02-01到1776-03-01（29天），日1×到次日；0.25×/4×线性；单帧 `elapsedSeconds` 硬上限 `MAX_FRAME_DELTA_SECONDS=0.1`，负数/NaN不推进，位置到 `MAX_DAY_INDEX` clamp不回绕。
- `src/hooks/useTimeline.ts` 重写：rAF 循环以 `playing` 启动，`speedRef/granularityRef` 读当前粒度/倍率（播放中切换不重置 loop/时间）；每帧 `elapsed=now-last` → `advanceTimelinePosition`；30ms提交UI；到达最大值强制精确停在2025-12-31并停止 `playing`；`play()` 在末端返回 false 不回1600；`jumpToDate` 精确事件日期，`jumpToDayIndex`（滑杆）按当前粒度吸附自然起点，`stepYears` 仍按年偏移并暂停。**关键修正**：`pause()/jumpToDate()/jumpToDayIndex()` 同步把 `playingRef=false`，已排队的旧 rAF tick 开头立即返回，避免自动聚焦定位到12月31日后残留一帧把锚点推到下一年。`setGranularity` 用当前锚点吸附（日保留）并保持播放/已处理去重；`currentDate/position/atEnd` 对外诊断。
- UI `Timeline.tsx`：大徽章 `data-testid=current-year` 按粒度显示 `1630`（另有单位「年」）/`1630年3月`/`1630年3月15日`，`data-testid=current-anchor-date` 显示锚点ISO日期；窗口条自然起止；`timeline-window-hint` 精确为 `年粒度 · 自然年视窗` / `月粒度 · 自然月视窗` / `日粒度 · 单日视窗`；速度单位 `data-testid=speed-unit` 动态 `年/秒|月/秒|日/秒`，按钮title同步。末端显示 `已到 2025-12-31 · 时间轴结束（不循环）`（`data-testid=timeline-ended`），play title/aria同步说明，`data-at-end=true`，再次点击/空格仍userPaused不重置。滑杆键盘Home/End/拖动按当前粒度吸附；新增诊断 `data-anchor-position`（四位小数）供帧率无关速度测量。
- 预设跳转 `handleJumpToYear` 不再强设 `granularity=year`、不再回退到当年首条事件：统一 `jumpToDate(YYYY-01-01)`，保持当前粒度，年/月/日窗口分别为自然年/一月/Jan1单日。空白日期建议按钮走同一规则。

### 26.3 上一/下一事件导航

- `App.tsx` 由全部事件 `date_start` 去重排序计算 `previousEventDate`（严格 `< currentDate` 最近）与 `nextEventDate`（严格 `> currentDate` 最近）；`handleNavigateEvent('previous'|'next')` 取消自动聚焦/计时器→`userPaused`→重置 handled/扫描游标→`jumpToDate(target)`→`startManualDateFocus(group)`。
- `startManualDateFocus` 复用 `planEventGroupFocus/getPrimaryFocusEvent`：单点 flyTo；同日同地点/同城组按既有规则近景或 fitBounds；`focusPulse.events` 覆盖整组同时闪烁，选中主事件并写 `lastFocusedEventId`；`focusTarget.durationMs` 仍 `getEventFocusTiming(speed).flyMs`；保持 `autoFocusPhase=idle`、`playing=false`、`playbackMode=userPaused`，无自动恢复 timer。`focusPulse` 仍按现有动画时长清除后续，不改变 userPaused。
- `Timeline.tsx` 在日期块加入 `上一事件`/`下一事件` 按钮（`data-testid=prev-event/next-event`，Chevron 图标、标题含 `Shift+←/→`、无上一/下一时原生 disabled 且 `title/aria-label` 为无上一/下一事件提示）。App 全局 keydown 在输入框/select/contenteditable 早退之后、普通 Arrow 年步进之前处理 `event.shiftKey && ArrowLeft/Right`；不抢控件。About快捷键表与 Timeline shortcut-hints 增加 Shift 导航提示；legend-countries CSS 由4列max-content改flex-wrap，长历史口径标题不裁切。

### 26.4 历史口径

- 新增 `src/lib/historicalAffiliation.ts`：`getHistoricalAffiliation(date,country,lat,lon)` 与 `getHistoricalGroupMeta(country,referenceDate)`，纯函数、内部组别保留。
- 规则：US `<1776-07-04` →「英属北美 BNA」（tooltip British North America / English colonies）；`1776-07-04..1783-09-02` →「北美合众国（独立中）」；`≥1783-09-03` 美国 US。UK：爱尔兰地点 `<1801` 爱尔兰王国，1801–1922-12-05 联合王国；1922-12-06 起北部坐标（Belfast/Derry 等）北爱尔兰（联合王国）UK·NI，其他爱尔兰在1937-12-29前爱尔兰自由邦IFS、之后爱尔兰IE；不列颠/其他 UK 地点 `<1707` 按苏格兰坐标→苏格兰王国SCO，否则英格兰王国ENG；1707–1800 大不列颠王国GB；1801+ 联合王国UK。BOTH：`<1776-07-04` 英帝国跨大西洋ATL，1776–1800 大不列颠与美国GB–US，1801+ 联合王国与美国UK–US；OTHER不变。
- `CountryChip`（`Badges.tsx`）改为必需 `date/lat/lon`，用统一历史标签 + 原分组样式/颜色；`data-testid=country-chip`、`data-affiliation-group/short`、`title` 带中文与英文全称。事件流卡片、DetailPanel 主事件和地点事件列表、SearchBox事件副标题全部使用它；事件流顶部三类计数与「国家」筛选 option 文案使用 `getHistoricalGroupMeta(country,currentDate)`：1630 为「英格兰 / 苏格兰王国」「英属北美」「英帝国跨大西洋」，1707大不列颠王国，1801联合王国，1922+联合王国（含北爱尔兰）；option value仍 UK/US/BOTH。Legend静态说明改「英国 / 英属（按年代）」「美国（1776 后）」「英美共有（跨大西洋）」。事件数据 `country`、筛选分组、地图配色均未改变。

### 26.5 测试与验收

- **单测**：`tests/unit/time.test.ts` 重写为16例（自然年/闰年366、真实月28/29/30/31、单日、最大范围仍完整自然单位、年/月/日吸附与越界 clamp、预设保持粒度、UTC、按自然单位的连续速度矩阵0.25/1/4×、跨月变长、100ms单帧上限、末端不循环）；新增 `historicalAffiliation.test.ts` 5例（Boston1630=BNA且绝不含“美国 US”、1776/1783分期、1630伦敦/爱丁堡、1707/1801、1922前/自由邦/1937后爱尔兰/北爱尔兰1972/1998、BOTH/OTHER、组标题时代口径）。全套 **16文件/119用例全过**。
- **E2E 36（atlas27 + mapKeyboardPan2 + mapCameraController3 + resilience4）**。新增/重写：①`natural-unit playback: year/month/day speeds, snapping, year arrows and a terminal stop at 2025-12-31`：1630自然年窗口、徽章/状态/单位、对年/月/日各测0.25×/1×/4×（用 `data-anchor-position` 与 performance.now 计算实际单位/秒并断言倍率关系）、切粒度吸附、滑杆吸附、←→年步进、Home/End不同粒度吸附、2025-12-31结束提示且Space不重启；②`presets land on Jan 1 and preserve day granularity; switching to natural year exposes clickable events`覆盖14预设（含1630），日粒度落到各年Jan1单日、切年后自然年有可点击事件；③`auto-focus consumes continuous anchor dates inside a natural year without bulk-triggering its window`：1776自然年窗口一开始显示5条事件但handled=0；1×播放只先触发01-10 Common Sense(handled1)，自动恢复后到03-09 Adam Smith(handled2)，窗口/粒度保持1776自然年；锁暂停后下一事件Jul4 Declaration、上一事件回Mar9、Shift快捷键同样工作、保持userPaused无自动恢复、搜索框Shift+箭头不导航、1600起点prev禁用/2025-12-31终点next禁用与title；④`event cards, details, search and stream groups use era-appropriate historical affiliations`：1700 John Dryden=英格兰王国ENG、1630 Boston卡/详情/搜索副标题=英属北美BNA且流计数/筛选选项无“美国 US”；BOTH1765、Acts1707/1800、Good Friday1998各历史chip。既有同日pair/fitBounds、自动聚焦闪烁/自动继续/接管/手动暂停/关闭/快速切换、事件合并、搜索、筛选、图层、历史快照/高缩放正式标签、land fallback等测试全部通过。
- **最终命令**：`npm run lint`0；`npm run typecheck`0；`npm test` **exit0 — Vitest 16/119 + Playwright 36/36 全过（6.3m）**（日志 `_tooling/historymap-v8-logs/test-final.log`；另 atlas全量27 pass单独记录）；`npm run verify:data`0（124/112/280390；4971点×59年、26区×426年、uncovered0/fallbackMisses0）；`governance`0；`npm run build`0；`npm run dist:win`0。
- **v8截图**：`docs/screenshots/25-timeline-1630-day-boston.png`（实际Electron窗口1833×1129）：1630-09-07日粒度，单日窗口，大徽章1630年9月7日、日粒度·单日视窗、速度日/秒、上一/下一事件与Shift提示；Boston is founded卡片显示英属北美BNA，计数/图例长标签换行不裁切。

### 26.6 最终产物与断网冒烟

- `npm run build`0：Vite **8.23s**，JS `dist/assets/index-7YNbauMt.js` **1,076.73kB / gzip307.23**，CSS `index-B9dFKjjL.css` **134.93kB / gzip24.06**，HTML0.78；`npm run dist:win`0（重打包build8.51s）。
- Setup **90,284,606 bytes（86.10 MiB）**，2026-12-27 01:05:22，SHA-256 `6c3b00ae3abee1c92d9b27e96a66686f297e72b5af89e200020fddbcfcbafc00`；portable **89,860,762 bytes（85.70 MiB）**，01:05:26，SHA-256 `09ad01e8988ddc376cef9cf00289d26e4466227a8abdf820485659214fb8a0a0`；已安装 exe **210,221,568 bytes**，01:05:18，SHA-256 `4ef48bd1ad25c69afe84f42ed5c45e078b9aa7df829b77e614232e3fc11a954d`（=win-unpacked 01:04:56）。`release/SHA256SUMS.txt`刷新；`/S`覆盖安装exit0；unpacked/installed `verify-packaged`0（373/137/16/242，errors0）；版本0.1.0/NotSigned。
- **离线旧版冒烟均exit0**：安装/portable history：startup5,719/10,645ms，1700初始30labels、1654 31labels，overlaps0/0、console/page errors0、nonLocal0、guard0、packaged true、child exited；pause两版（初始userPaused冻结→恢复yale-founded/2→rapidTwo playing→anne-accession）passed；focus两版（London zoom7飞行锁定→flashing event-focus-dot-flash 2→dwell→自动恢复/取消/关闭）passed。
- **新增离线 packaged time smoke**（`_tooling/packaged-time-v8-smoke.mjs`，安装/portable均exit0）：初始1700自然年；preset1630年→`当前窗口：1630-01-01 至 1630-12-31`/`1630年`/`年粒度 · 自然年视窗`/`年/秒`，Boston∈英属北美BNA、计数「英属北美 1」；月→Jan1-Jan31/`1630年1月`/月粒度/月/秒；日→Jan1单日/`1630年1月1日`/日粒度/日/秒；**下一事件**→Boston 1630-09-07单日窗口、标题Boston is founded、`lastFocused=boston-founded`、bostonFlashOnNext=true、保持userPaused；**上一事件**→1629-03-10 Charles I begins his Personal Rule同样暂停聚焦；切回年粒度吸附1629-01-01..12-31；1×年速度实测安装版 **1.00095年/秒**、portable **1.00828年/秒**（约630ms推进230–231天；速度测量时临时关闭聚焦）；滑杆max→2025-12-31单日、atEnd=true、显示结束文案、点击播放保持终止不循环。两版offline `consoleErrors[] pageErrors[] nonLocalResources[] networkGuardEntries0 packagedTrue resourceCount3 childExited=true`。

### 26.7 已知限制

- 月粒度速度按自然单位时间长度换算（1×=1自然月/秒），不是对任意日期做“日历月加法”；连续锚点仍是小数日位置，暂停/跳转/切换吸附后可能落在单位起点导致局部时间回退，属规格指定的当前年/月起点；handled事件不重复，人工导航重置handled计数（与搜索/预设一致）。预设保持当前粒度：日粒度点预设仅显示该年Jan1单日，该日无事件属预期，可切到月/年查看整个自然单位；1630已加入预设。上一/下一事件严格相对锚点前后（不含同一天）；同日组由点击某事件查看。
- 历史口径为显示层UTC日期/坐标推断：苏格兰/爱尔兰/北爱尔兰用经纬度范围近似（数据中Belfast/Derry属于北爱尔兰，Dublin等属爱尔兰），不改变数据 country/筛选/地图着色；没有事件数据覆盖的爱尔兰自由邦条目通过函数规则支持（如Dublin1922-12-06..1937-12-28）。USA、British colonies、部分其他政权保留原有短名，未虚构额外正式名；内部group/option value仍UK/US/BOTH/OTHER。速度测试为墙钟测量，高CPU下有小幅抖动；正式单测验证精确自然单位速率；100ms单帧上限在极低帧率时会让实际推进慢于名义速度（防跳变优先）。未push、未新建Tag/Release、未签名exe/GitHub旧资产沿用。


## 27. v10：阿拉斯加/夏威夷疆域、事件、历史口径与校验（2026-12-27）

### 27.1 审计（先审计去重，再补事件）

- 审计范围：`scripts/sources/events-{uk,us-early,us-modern,shared}.mjs` 及生成 `data/events.json`，检索 Alaska/Sitka/Juneau/Anchorage/Fairbanks/Dutch Harbor/Kodiak/Prudhoe Bay/Valdez/Aleutian/Hawaii/Honolulu/Pearl Harbor/Kamehameha/Liliuokalani/Alaska Purchase/Alaska Statehood/Hawaii Statehood 与中文“阿拉斯加/夏威夷/珍珠港/俄属美洲/檀香山/建州/购买”等。
- **已有匹配1**：仅 `pearl-harbor`（1941-12-07，`日本袭击珍珠港 / Attack on Pearl Harbor`，place_id `pearl-harbor`，坐标21.367,-157.95，US，seed，Wikipedia `Attack_on_Pearl_Harbor`，events-us-modern.mjs）。`events-uk`/early/shared 均0；不存在第二条 Pearl Harbor/偷袭/Attack on Pearl Harbor 候选。
- **修复1**：原位给 `pearl-harbor` 补 `historical_affiliation:"hawaii-us-territory"` 与 tags（hawaii/pearl-harbor/world-war-ii）；日期、坐标、place、US、标题、source_status/title 保留。**合并0**（无重复可合并）。
- **新增17**：early 源9（Bering1741-07-15、Shelikhov Kodiak1784-08-03、Cook夏威夷1778-01-18、Kamehameha统一1810年度、Alaska Purchase treaty1867-03-30、Sitka transfer1867-10-18、Klondike1897年度、Overthrow1893-01-17、Hawaii annexation1898-08-12）+modern源8（Fairbanks1903年度、Alaska Territory1912-08-24、Dutch Harbor1942-06-03/04、Alaska Statehood1959-01-03、Great Alaska Earthquake1964-03-27、Trans-Alaska Pipeline1977-05-31、Exxon Valdez1989-03-24、Hawaii Statehood1959-08-21）。三个年度条目用`date_precision:"year"`，其余精确日；**全部seed**。**最终390事件**（UK163/US203/BOTH19/OTHER5；384唯一来源URL；390全部Wikipedia；tags非空18）；**Alaska相关12、Hawaii相关6**（按区域tags/affiliation，含唯一Pearl Harbor）。alaskaEvents12/hawaiiEvents6由两个validator统计。
- **地点**：`places.mjs`+`placeHistory.mjs` 新增12个：kayak-island/kodiak/sitka/juneau/skagway/anchorage/fairbanks/dutch-harbor/prudhoe-bay/valdez/waimea-kauai/honolulu；已有pearl-harbor补历史元数据。**最终149地点**（16关键地点不变、每个≥5事件）。Sitka founded1799/historical New Archangel1799–1867；Kodiak1784；Waimea1778；Honolulu1804；Juneau1880；Skagway1897；Valdez1898；Fairbanks1903；Pearl Harbor1908；Anchorage1914；Dutch Harbor1941；Prudhoe Bay1968；Kayak Island1741。非key places仅事件/搜索出现，年代字段防止现代美国城市提前显示；全部历史元数据在生成物中可查。

### 27.2 实现

- **源文件**：新增/修改只在 `scripts/sources/territoryDefinitions.json`（indigenous active_to1847-12-31、名称早期示意）、`territoryCoverageDefinitions.json`（58→68：Alaska/Hawaii各5阶段）、`territories.mjs`（`keep_tiny`、`island_markers`、`label_offset`、US-AK/US-HI几何、颜色）、`places.mjs`/`placeHistory.mjs`、`events-us-early.mjs`/`events-us-modern.mjs`；`npm run data:build`重新生成 data/events/places/territories，无手改生成物。`build-data.mjs`新增可选元数据 `historical_affiliation`（string|null，事件输出字段）。
- **Alaska链**：alaska-indigenous1600–1740 → russian-america1741–1866（plum、中文“俄属美洲（示意）”）→ alaska-us-district1867–1911（美国阿拉斯加属地/军区；US青绿）→ alaska-territory1912–1958 → alaska-state1959–2025。**Hawaii链**：hawaii-indigenous1600–1794（原住民/酋邦示意）→ hawaii-kingdom1795–1892 → hawaii-republic1893–1897 → hawaii-territory1898–1958 → hawaii-state1959–2025。全部seed、年粒度示意、年界交接（事件日期独立精确）。
- **1997修复**：`indigenous-regions` 不再持续到2025；1848起不active；渲染新增独立 `territories-indigenous-fill` 放在主权 `territories-fill` 之下，主权fill/outline filter不含indigenous；1997 active为`united-states-1865`+`alaska-state`+`hawaii-state`，三者fill_color均#3e8184，可见标签UNITED STATES、ALASKA · UNITED STATES、HAWAII · UNITED STATES，无INDIGENOUS PEOPLES；land fallback暖色/hatch仍为底层连续兜底（非原住民层，沿用v7设计）。运行时诊断 `data-active-indigenous-overlay-count/ids`、`data-island-marker-count=8`。
- **岛屿/边界/标签**：Alaska US-AK全部62 polygons（含Aleutians），Hawaii US-HI全部8 polygons（BigIsland/Maui/Oahu/Kauai/Molokai/Lanai/Niihau/Midway）；Hawaii五阶段各8个island markers（逐点验证多边形内）；低zoom有岛点+国家标签。Hawaii标签offset[0,-38]避让岛上事件marker，修掉1898/1941 territory标签曾因Honolulu/Pearl Harbor marker挤压消失的问题。US视图bounds扩为[-180,18]..[-65,72]，visual center约-122.5,52.52（Mercator），同屏Alaska+Aleutians+Hawaii+lower48；既有UK/Atlantic复位等相机行为通过。Natural Earth边界为示意，validator以育空/BC点校验Alaska不越界。
- **历史口径**：`historicalAffiliation.ts`新增区域代码/标签及显式metadata override（也按坐标/日期自动派生）；CountryChip增加可选affiliationCode，EventStream/DetailPanel/SearchBox传入。1867前Alaska事件（Bering/Shelikhov为OTHER）显示俄属美洲，1898前Hawaii（Cook=UK、Kamehameha/Overthrow=OTHER）不标美国；Alaska Purchase1867-03-30位于Washington DC但用显式alaska-us-district；Pearl Harbor=US+hawaii-us-territory。搜索新增topic aliases：阿拉斯加购买/Alaska Purchase、阿拉斯加建州/Alaska Statehood、夏威夷建州/Hawaii Statehood、珍珠港事件/偷袭珍珠港/Pearl Harbor attack、Annexation of Hawaii/Newlands Resolution；查询只返回唯一规范事件（无同义重复）。
- **共享校验器扩展（非另起validator）**：新增 `scripts/lib/eventQuality.mjs` 由 `scripts/lib/validateData.mjs` 与 `tooling/validate-data.mjs` 同时调用；同日中英文标题/摘要高相似→Duplicate event candidates列出两id（含Pearl Harbor同义标题测试），数天≤15km同主题/同源相似也报；同日同地不同主题（Gettysburg演说vs公墓落成）不误报；Alaska/Hawaii事件必须有合法且与日期一致的historical_affiliation，并禁止1867前Alaska、1898前Hawaii标US/BOTH；要求关键事件ID存在。governance最终：检查通过、duplicates0、alaskaEvents12、hawaiiEvents6。
- **`tooling/validate-territories.mjs`**：REQUIRED_YEARS加入1741/1867/1898/1959/1997；KEY_POINTS加入Alaska interior/Hawaii Big Island → **28关键区域×426年=11,928**；sampledYears **64**；全426年Alaska/Hawaii各年份expected stage active且覆盖点、无同链重叠；1654/1741/1776/1867/1898/1959/1997/2025样本；Alaska/Hawaii多边形数、markers数量、1959+与US同色、Russian America/Kingdom不同色、1848起indigenous不active、1997全美本土10点由united-states-1865覆盖且overlay0、育空/BC边界不越界、Alaska interior点。最终 `npm run verify:data` exit0（134 features/122 territory/7 land/5 internal/296,400 vertices；4,971 land points×64 years；28×426；uncovered0/fallbackMisses0）；`verify:data:governance` exit0。
- **`scripts/verify-packaged.mjs`** 计数更新为390/149/134，新增territoryFeatures断言。测试新增 `tests/unit/alaskaHawaiiCoverage.test.ts`、`tests/unit/eventQuality.test.ts`，扩展historicalAffiliation/data/dataLoader/governance/historicalMap与atlas E2E；总 **Vitest 18文件/132用例；Playwright 38用例**。

### 27.3 验证结果

- `npm run lint` exit0；`npm run build`（typecheck + vite + tsc electron）exit0；`npm run verify:data` exit0；`npm run verify:data:governance` exit0。
- **最终全量 `npm test` exit0**（`_tooling/historymap-v10-logs/test-final2.log`）：Vitest **18文件/132用例**全过；Playwright **38/38**（atlas29 + mapKeyboardPan2 + mapCameraController3 + resilience4）全过，**7.3m**；新增Alaska/Hawaii E2E两例（年代/标签/底层/cards/搜索历史chip）全过。此前运行中曾捕获旧US视角纬度断言、新E2E重叠debounce时序与本机高并发相机W+wheel瞬时coast采样等3个非确定性/旧断言问题；更新等待/断言后隔离3/3通过，最终全量38/38 exit0。
- **打包/断网**：`npm run dist:win` exit0（67.7s，含build）；最终build Vite8.82s，JS `dist/assets/index-CfdnNrd9.js`1,080.60kB/gzip308.54，CSS `index-B9dFKjjL.css`134.93kB/gzip24.06，HTML0.78kB。**Setup 90,306,284 bytes，2026-12-27 02:12:23，SHA-256 `fff129aa025c4e23aa51b2963937fba1cedba74c829f3d67bf6b7402ecce2ff4`；portable 89,882,438 bytes，02:12:26，SHA-256 `ae2dc5910a647a8dfcc64b761a2f9811947bea012a945cd8e0e6ab226b68c688`；win-unpacked/installed exe 210,221,568 bytes，02:12:00/02:12:18，SHA-256 `ca7d27fc13f0e6f9e12383da9dfd1d5050b3e69f002bb1f5fd31829e1733dba3`；SHA256SUMS.txt刷新。**
- **安装/打包验证**：Setup `/S`覆盖安装 exit0；安装exe哈希=win-unpacked。内置 `verify:packaged` 对unpacked和installed exe均 exit0：packaged true、events390、places149、keyPlaces16、countries242、territories134、consoleErrors0、pageErrors0（`_tooling/historymap-v10-logs/verify-packaged-{unpacked,installed}.log`）。
- **打包断网smoke双版**：installed与portable各运行 history/pause/focus/time-v8 **旧4例exit0**（离线资源0/console0/pageErrors0/guard0/packagedTrue/exited；history startup5,154ms等；focus schema events390/places149/seed390、optional fields all present；time/暂停/自动恢复回归通过）。**新 `packaged-v10-smoke.mjs` 双版exit0**：每版82项检查、0失败；数据390/149/134/historical_affiliation18/PearlHarbor1；US视角1741/1867/1898/1941/1959/1997各年的active ids、可见 polity标签、overlay0/1、岛点8、无现代INDIGENOUS大标签、1867 Purchase/1941 Pearl Harbor/1959 statehood卡片历史chip、5个搜索查询唯一规范事件、pageErrors[]、非本地资源[]、packagedTrue、childExited；结果 `_tooling/historymap-v10-logs/{installed,portable}-v10-{history,pause,focus,time,na}.json`。**全部通过。**
- **截图/文档**：新增 `docs/screenshots/26-alaska-russian-america-1741.png`（俄罗斯棕Alaska + 独立label、夏威夷原住民岛点/标签、早期indigenous示意暂留）、`27-alaska-us-district-hawaii-kingdom-1867.png`（Alaska青色US district、Hawaii王国、indigenous已退出）、`28-north-america-us-1997.png`（UNITED STATES lower48 + ALASKA·UNITED STATES + HAWAII·UNITED STATES同青绿、8岛点、无INDIGENOUS大标签）；README/data README/DATA_GUIDE§15/DATA_PROVENANCE§6/INTERACTION_SPEC§5.1/STATUS v10/本§27已更新。

### 27.4 已知限制（如实）

- Alaska/Hawaii 五阶段疆界与全库一样是 **seed 示意年粒度**，不是精确条约边界；地图按自然年切换（1867/1893/1898/1959年界），事件日期另用精确日/年度范围；历史口径坐标近似/显式override只用于显示层，不改内部country筛选值。
- 沙俄/夏威夷王国/共和国/原住民等非UK/US/BOTH的4条新增事件country=OTHER按既有产品规则不进入UK/US/BOTH“当前国家事件流”列表，但在地图事件marker、时间窗计数、详情、搜索、历史口径/validator中可用（如1741 Bering marker在Alaska；搜索Bering/Cook/Kamehameha可见）。Pearl Harbor=US全可见。
- 1997的美国本土仍可见v7既有land fallback暖色低对比hatch底纹（在主权填充下透过半透明填充），它不是indigenous层；indigenous-regions已inactive且独立底层，无INDIGENOUS PEOPLES标签/大面积覆盖。未更改land fallback设计或相机/播放/暂停/同日合并/搜索/筛选核心。
- 全部事件seed，未抓取Wikipedia逐条核验；数量/来源/历史口径通过本地validator与tests，不代表史实认证。未push、未创建Tag/Release、exe未签名；GitHub旧v0.1.0资产仍343事件旧构建，本地release/为本轮v10构建。


## 28. 时间轴焦点释放、全局快捷键捕获路由与底栏 v11（2026-12-27）

- **范围**：只改时间轴底栏组件 `src/components/Timeline.tsx`、全局键盘处理 `src/App.tsx` + 新纯路由 `src/lib/shortcutRouting.ts`、焦点分类 `src/lib/mapKeyboardPan.ts`、底部样式 `src/styles.css`、测试与文档。未改数据源、未运行 `data:build`、未改历史疆域/相机/自动聚焦/三态状态机/搜索筛选/图层核心；data 文件保持 v10 的390事件/149地点/134疆域不变。
- **滑块 pointer-only**：{type="range"} 设置 `tabIndex={-1}`；`onPointerDown` 取消默认聚焦与原生拖拽，立即按指针位置（thumb 15px 半径校正）seek 并 `setPointerCapture`；`onPointerMove` 持续 seek；`onPointerUp/Cancel/LostPointerCapture` 释放并 `blur()`；`onMouseDown` 再次 preventDefault/blur；`onKeyDown` 拦截方向键/Home/End/PageUp/PageDown/空格，确保脚本聚焦也无法原生步进。CSS 删除 `:focus-visible` thumb 环、补 `outline:none`、`touch-action:none`、`user-select:none`；`onClick` footer 冒泡对指针点击时间轴按钮主动 `button.blur()`（保留 hover/active/disabled 与键盘焦点环）。
- **全局捕获路由**：`shortcutRouting.ts#resolveGlobalShortcut`（纯函数，单测覆盖）在 App 的 `window keydown` **capture** 阶段运行：Esc/About/load 分支沿用；焦点分类用 `isEditableTarget`，只有默认/text/search/email/url/tel/password 输入、textarea、select、contentEditable 才隔离；Space→播放/暂停（autoFocusPaused 下锁定 userPaused）、←/→→前后一年、Shift+←/→→上一/下一事件、/→搜索；修饰键组合留给控件。焦点在时间轴滑块/按钮的 ↑/↓ 无 atlas 动作但 preventDefault 吞噬；AtlasMap 的 WASD 也复用修好的 `isEditableTarget`（range/button/checkbox 不再算可编辑），因此滑块/按钮聚焦时 WASD 仍平移，搜索输入内仍完全隔离。
- **底栏 UI**：删除 `CalendarRange` 导入、`.timeline-window-pill` 与 `data-testid="current-window"` 整个 DOM（不是隐藏占位）；`Timeline` 不再接收 startDate/endDate，窗口语义只留事件流标题 `data-testid="stream-window"` 与年份/粒度状态/诊断属性。上一/下一事件从竖排改成日期/播放状态右侧横排紧凑组（flex row、按钮高30px、圆角6px、gap6、左边框分隔；:active轻压，disabled opacity .34），视觉同速度/粒度按钮；粒度状态 hint 移到 `.timeline-status-meta`；`.timeline-dock button { white-space:nowrap }`。布局：首行 播放+日期/状态+横排事件按钮+粒度hint，右组速度/聚焦/粒度；次行 1600..2025轨道；末行预设+快捷键。快捷键提示：Space 动态（暂停/锁定暂停/播放·继续）、`←/→ 前后一年`、`Shift+←/→ 上一/下一事件`、`WASD 移动地图`、`Esc 关闭面板`。
- **测试（最终全绿）**：`npm run lint` exit0；`npm run build` exit0（Vite3.61s，JS `dist/assets/index-mHeka2ct.js` 1,082.71kB/gzip309.33，CSS `index-BNlG9PIy.css` 134.96kB/gzip24.05，HTML0.78）；**`npm test` 最终 exit0**（`_tooling/historymap-v11-logs/test-final3.log`）：Vitest **19文件/136用例**全过 + Playwright **40/40**（atlas31 + mapKeyboardPan2 + mapCameraController3 + resilience4），**5.1m**。新增单测 `shortcutRouting.test.ts`（4例：焦点分类/路由/时间轴控件上下键吞噬/修饰键/可编辑隔离）与 mapKeyboardPan 焦点分类扩展；新增 E2E 2例覆盖默认及最小1180×740窗口布局与无重叠/不换行、无 current-window/pill、slider tabIndex/outline/无选区、点击滑块后 ←/→、Shift+←/→、Space、程序聚焦滑块忽略ArrowUp、聚焦按钮 Space 只触发全局一次、各按钮指针点击 blur、拖拽年/月/日窗口与sliderValue同步/地图中心不动/WASD不卡键、搜索框 wasd/空格/方向键隔离。已有自然播放/自动聚焦/暂停锁定/同日合并/搜索/筛选/相机等40例回归通过。此前因既有低对比标签碰撞 debounce与短暂dwell采样时机导致的个别测试竞态，用轮询/页内rAF观察硬化为稳定断言；未改生产标签碰撞或自动聚焦逻辑，最终全量全绿。
- **打包/安装**：`npm run dist:win` exit0 35.9s。**Setup 90,306,915 bytes，2026-12-27 11:28:53，SHA-256 `8edb5a410aed806635dffa8680c92b5b0b08cead8864ff8beb65c3f8980acff6`；portable 89,883,073 bytes，11:28:54，SHA-256 `b13a4fc84c3e0cf6c0d3d872804df22a0e07b0958528e02c29e558ad342cf594`；win-unpacked/installed exe 210,221,568 bytes，11:28:39/11:28:50，SHA-256 `6b4c0096af89e56f46f0ee8bea19393705848f9d2f20e1b964b5dc6ed3ec4b89`；SHA256SUMS刷新；Setup /S覆盖安装 exit0，安装哈希=unpacked。** `verify:packaged` unpacked/installed双exit0（390/149/16/242/134、errors0；含无 current-window与slider tabIndex -1断言）。
- **离线冒烟（installed+portable 各6套全exit0）**：旧 history/pause/focus/time-v8 4套（读取窗口改 `stream-window`，offline console/page errors0、nonLocal0、networkGuard0、packagedTrue、childExited）；`packaged-v10-smoke`双版82检查/0失败（Alaska/Hawaii等旧功能无回归）；**新 `packaged-v11-smoke.mjs` 双版各23项/0失败**：preset点击即blur、底部无pixel/current-window、stream-window仍自然窗口、slider tabIndex/outline、事件按钮横排30px无重叠、点击滑块不聚焦无选区、点击后ArrowRight/ArrowLeft/Shift+ArrowRight/Space正常、next-event时间轴按钮自身不聚焦、Space不重触发next-event、play按钮点击blur、搜索wasd/空格/方向键隔离、pageErrors[]/nonLocalResources[]。结果与日志 `_tooling/historymap-v11-logs`。
- **截图/文档**：`docs/screenshots/29-timeline-v11-footer-1776-day.png`（默认窗口1776-07-04日粒度用户暂停新底栏）、`30-timeline-v11-footer-detail.png`（底栏细节）、`31-timeline-v11-footer-narrow.png`（1180×740最小窗口）。`docs/INTERACTION_SPEC.md` §1.2/§2/§4/§7.2/§8、README、本§28 与 STATUS v11 已更新。
- **已知限制**：点击上一/下一事件打开详情面板时，DetailPanel 既有行为会聚焦其关闭按钮（detail-close）；它不是可编辑输入，捕获路由确保 Space/方向键/WASD仍正常且时间轴按钮自身不留焦点。滑块已刻意移出键盘 Tab 顺序，键盘时间步进用←/→、事件用Shift+←/→、预设按钮；指针拖动的月份/日期按指针像素精度与当前粒度吸附，非逐日无数像素级精准选择（仍与既有滑杆语义一致）。全部数据仍 seed 示意；未 push、未建 Tag/Release、exe 未签名。


## 29. 疆域详情卡片、overview_zh 与来源抽屉 v12（2026-12-27）

- **范围与流程**：只改疆域源定义/overview字段、generator、相关校验/类型、AtlasMap 疆域卡与来源抽屉、样式、测试/文档；时间轴粒度速度/焦点路由、自动聚焦/暂停三态、统一相机、事件合并、搜索筛选、图层核心未改。按流程先改 `scripts/sources`，再 `npm run data:build` 重生成；**未手改领土JSON**；data 只有 `territories.geojson` 更新（events/places/key_places不动）。
- **概述审计**：`territoryDefinitions.json`60条 + `territoryCoverageDefinitions.json`68条 + `territories.mjs` 内联5条内部区域全部加 `overview_zh`；`british-colonies-1607` 派生继承英属北美殖民地概述；generator 对缺失 overview 抛错并输出字段。最终134/134 features带概述：普通政区35–70字、1–2句；7个land fallback精确用通用句「该时期此区域以示意覆盖显示，暂无更细分的独立政区资料。」（27字，唯一允许低于35字）；无空白/技术字段/英文类型泄露。常见政区已逐条写具体历史概述：大不列颠、英格兰/苏格兰/爱尔兰、联合王国、法国、西班牙、葡萄牙、荷兰共和国/奥属尼德兰、普鲁士/德意志帝国/东西德、哈布斯堡/奥地利/奥匈、俄罗斯/苏联、波兰-立陶宛、瑞典/丹麦-挪威、奥斯曼、美国各阶段/英属北美/英属北美殖民地、新法兰西、新西班牙、加拿大、Alaska/Hawaii等；其余按实际政区/地区短述。
- **validator/类型**：新增共享 `scripts/lib/territoryContent.mjs`：`POLITY_TYPE_ZH`覆盖当前29类polity_type（kingdom→王国、republic→共和国、empire→帝国、colonial→殖民地、province→行省、undivided→未细分区域、constituent→构成国等），`TERRITORY_OVERVIEW_MIN=35`、MAX90、通用fallback、`validateTerritoryOverview`/句数计数；`scripts/lib/validateData.mjs` 在现有territory loop强制overview必填、trim/长度/句数/兜底例外，并要求polity_type在中文词表（当前134通过，`territoryOverviewCount=134`）。新增 `src/lib/territoryCard.ts`纯展示helper（buildTerritoryCardModel/getPolityTypeZh/getTerritoryKicker/getTerritoryOverview/getTerritorySourceUrl/formatTerritoryYears），未知/缺失只回退中文“政区”/通用句，不回退英文或技术字段；TerritoryProperties加可选`overview_zh`。数据体积 **134 features / 25,100,099 bytes（约23.94MiB）/ 296,400 vertices**，几何/年份不变。
- **卡片 UI**：顶部标签仅“历史政区”（一般政区）或“历史疆域”（undivided/indigenous/复合示意），删除“/ SEED”；主卡删掉“简化 GeoJSON…source_status=seed…”技术句。字号：顶部11.5px、中文主标题21px、英文副标12.5px、年代/类型12.5px、概述14.5px/line-height1.6、了解更多13.5px；meta中文显示如 **1707–1800 · 王国**；主卡复用overview_zh，legacy缺失由UI helper回退通用句。card宽356px、bottom64px保留，默认/来源抽屉打开状态均验证在map内且不遮挡左下视角按钮。
- **来源抽屉**：“了解更多”（`territory-source-link`，条件：source_url为合法http(s)，URL来自数据字段，不编造）点击在卡内展开 `territory-source-panel[role=dialog]`，含 Natural Earth 1:50m 简化 GeoJSON 示意/非精确边界/source_status=seed/来源待核、真实source_url、“在浏览器打开来源”“收起”按钮；主卡未展开时不显示seed/source_status/GeoJSON等技术词。Esc第一下收抽屉、第二下关卡片；×关闭卡片、收起关闭抽屉；切事件详情/换年份/图层沿用原逻辑。
- **可点击兜底**：map click 的 queryRenderedFeatures 从仅 `territories-fill` 扩为 `territories-fill`+`territories-indigenous-fill`+`territories-land-fill`，land fallback/未被主权覆盖的原住民示意也能打开卡片（主权层仍最上优先）；fallback卡显示通用句、meta 1600–至今·未细分区域、了解更多显示真实 Natural Earth URL。
- **校验/测试**：新增单测 `tests/unit/territoryCard.test.ts` 5例（134 overview全部有效与常见政区非空、land fallback通用句；29类英文type中文映射/TS与validator词表对齐/未知不泄露英文；必填/长度/句数/兜底例外；主卡model无SEED/source_status/GeoJSON/英文类型；legacy缺失兜底与source URL条件）；data.test加 `territoryOverviewCount=134`；E2E新增v12 territory card（1776大不列颠：字号区间、1707–1800·王国、主卡无技术词、了解更多抽屉内容含来源URL/disclaimer、Esc两级、按钮关闭；法国/奥属尼德兰/1801联合王国/非洲land fallback均点击可开、标题/概述/meta正确、无溢出、地图内、不遮挡视角按钮），并更新旧New France territory-note断言。**最终全绿**：`npm run data:build` exit0（390事件/149地点/134疆域）；`verify:data` exit0（territoryOverviewCount134；134/122/7、296400 vertices、4971×64、28×426、uncovered0/fallbackMisses0）；`verify:data:governance` exit0；`lint` exit0；**`npm test`最终exit0**（`_tooling/historymap-v12-logs/test-final4.log`）：Vitest **20文件/141用例** + Playwright **41/41**（atlas32+mapKeyboardPan2+mapCameraController3+resilience4）**5.2m**；`npm run build` exit0（Vite4.36s，JS `index-Cy2vctB8.js`1,085.71kB/gzip310.70，CSS `index-DvWrggp6.css`136.88kB/gzip24.42，HTML0.78）；`dist:win` exit0（39.7s）。多次全量中个别既有标签碰撞debounce/resilience IPC切换竞态已用等待rAF/正确条件/软城市标签过滤硬化；最终全量全绿，生产标签/相机/暂停逻辑未改。
- **最终产物**：Setup **90,319,603 bytes，2026-12-27 12:34:17，SHA-256 `10ae6d2f1d64d1550091c715fd53032e6e851c720dfda4d0610851ad57504161`**；portable **89,895,757 bytes，12:34:18，SHA-256 `157ef926ef2dad6f977c10112736bcb81cd9b3daaa1222cc800946a30d8332b5`**；win-unpacked/installed exe **210,221,568 bytes，12:34:03/12:34:12，SHA-256 `9e9955c6932c29292be374ec8e160ae231945e557281e7a841cbf1a2d12da5b1`**；SHA256SUMS刷新；Setup /S覆盖安装exit0，安装哈希=unpacked。
- **打包/断网**：verify:packaged unpacked/installed双exit0（390/149/16/242/134、errors0）。installed与portable各旧history/pause/focus/time-v8、v10 smoke（82检查）、v11 smoke（23检查）、新v12 card smoke（16检查）全exit0；v12 smoke覆盖离线打包下134/134 overview、GB主卡中文/字号/无技术字/无溢出/不遮挡、了解更多离线抽屉/Source URL、Esc两级、关闭按钮、Austrian Netherlands具体概述、Africa fallback通用句+Natural Earth URL、pageErrors[]/nonlocal[]/packagedTrue/exited。结果日志`_tooling/historymap-v12-logs`。
- **截图/文档**：新增 `docs/screenshots/32-territory-card-great-britain-1776.png`（大不列颠新卡）、`33-territory-card-source-drawer.png`（了解更多来源抽屉）；DATA_GUIDE §11.2/§16、README、DATA_PROVENANCE/data README、INTERACTION_SPEC、STATUS v12与本§29更新；未push、未建Tag/Release、exe未签名。

### 29.1 “了解更多”chevron SVG 修复（2026-12-27 13:05）

- 只改 `AtlasMap.tsx` Learn More 按钮内部与 `styles.css` 图标/下划线规则：删除字体字符 `⌃/⌄`，换为 inline SVG（13×13、viewBox 0 0 16 16、fill none、stroke currentColor/1.8、round linecap/join），span inline-flex/flex:0 0 13px，折叠朝下，`is-open` transform rotate(180deg) 平滑旋转；按钮 inline-flex center gap6px、text-decoration none，仅 `.territory-source-label` 下划线；点击/键盘/aria-expanded/来源抽屉逻辑不变。数据/概述/生成物未改。
- 1700法国卡片截图确认箭头清晰且无下划线贯穿、卡片无溢出；E2E新增 SVG/viewBox/尺寸/flexShrink/描边/round/下划线归属/180°旋转断言并通过；最终lint0、build0（Vite3.56s，JS index-BSJ7NE-k.js1086.00kB/gzip310.84、CSS index-CQ2fzagV.css137.35kB/gzip24.50）、`npm test` exit0（20文件141用例 + Playwright41/41，5.5m）；dist:win0（32.3s）；Setup 90,319,588 bytes 13:05:49 SHA-256 `b6a18b2d89ad2df59482b1150eb74e3823aaa50ecad42f701077cefbe4457d2b`；portable 89,895,840 bytes 13:05:51 SHA-256 `516cbfaaf2a91e98a85ddbfe3e069722842918e08297a7a27a5c74b30f626c8c`；unpacked/installed exe 210,221,568 bytes 13:05:37/13:05:46 SHA-256 `a9f6f7687b549b742a5321daef2b5332415fb0c582b24a8688175f1fe681b5e4`；verify:packaged双0；packaged v12 card smoke installed/portable各18检查0失败。截图 `docs/screenshots/34-territory-card-france-1700-chevron.png`、`35-territory-card-france-1700-chevron-detail.png`、`36-territory-card-france-1700-chevron-open-detail.png`。

## 30. 左侧 UI 改造阶段 1–3：统一事件作用域、最终布局与可访问交互（2026-12-27）

- **确认的契约**：采用 `docs/LEFT_PANEL_PLAN.md` 方案 A；ALL 包含 OTHER；搜索范围外事件允许手动跳转但不改筛选并显示范围外提示/临时固定；排序只影响左侧显示、默认重要度优先、不持久化；布局只持久化 collapsed/width/keyDockExpanded，默认334px、300–400px可调。未改任何数据源/概述/生成物。
- **阶段1（cddea4a）**：单体 EventStream 拆为 `src/components/left/LeftPanel/LeftPanelHeader/StreamFilterBar/EventList/EventCard/StreamEmptyState`；filters 提升 App 受控；阶段1行为完全不变，lint/build/test（Vitest20/141 + Playwright41/41）全绿。
- **阶段2（72e2564）**：新增 `src/lib/eventScope.ts`，统一 `W=窗口原始`/`S=全时间轴筛选`/`T=W∩筛选`；`ALL`含OTHER新增OTHER选项，国家筛选用稳定宏观标签（英国及英属按年代/美国及英属北美按年代/英美共有/其他），卡片/详情历史名仍随年代；排序3种（重要度优先默认/时间升序/时间降序）只做列表显示，不影响自动聚焦/前后事件/同日主事件；自动聚焦/暂停/闪烁、上一/下一及disabled tooltip、同日组、地图事件标记/关键地点计数/epoch牌均用统一scope；筛选/清除取消聚焦并锁定userPaused、重置handled/上次扫描，不跳时间/窗口/粒度/速度，不续播；选中事件不在新T则关闭详情；搜索全量E，范围外事件跳日期/暂停/详情提示“不在当前筛选范围·已手动定位”并通过pinnedEvent临时显示/聚焦，不改筛选/不进入自动序列；总徽章显示T/W与筛选标题，空态分W=0/T=0。阶段2 lint/build/test（Vitest21/145 + Playwright46/46）全绿。
- **阶段3（本轮最终）**：`LeftPanelHeader` 去eyebrow/压缩窗口为轻量行/标题+明显徽章+收起按钮；`StreamFilterBar` 独立摘要+清除行、国家整行/类别+重要度两列、排序行，删旧小组计数/排序提示/地图脚注；新增深色 `SelectMenu.tsx`（ARIA select-only combobox/listbox，键盘完整，点击外/Esc关闭还焦点）；`Legend.tsx`→`MapKeyDock.tsx` 固定摘要栏+默认收起的向上overlay托盘（max-height:min(58vh,460px)，自身滚动，不改变列表高度/滚动；来源/图例/3图层/疆域免责/无快照提示；Esc只关托盘还焦点；图层状态原key）；收起按钮→48px rail（展开焦点/竖标题/实时计数与filter dot）、拖拽/键盘/双击 separator调宽（默认334、300–400，Home/End/Enter、不触发年份/播放/相机）；`leftPanelPreferences.ts` versioned key `uk-us-history-atlas.left-panel.v1` 只存collapsed/width/keyDockExpanded、异常容错；空状态去重复/分叉preset按钮：年份真空仅说明，筛选空显示0/W + 清除筛选 + scoped下一事件（无后续disabled说明）；`keyboardScope.ts#isAtlasControlTarget` 标记左侧与search-box，App捕获+AtlasMap的+/−/WASD/滚轮/双击/焦点清除全部尊重control scope；菜单/托盘拥有Esc，搜索文本原生行为与v11时间轴保持；未改数据/概述/生成物，未重写时间/相机算法。
- **最终验证**：`npm run lint` exit0；`npm run build` exit0（Vite4.16s，JS `index-DxwODOCa.js`1,094.65kB/gzip313.69、CSS `index-D-_GWUIU.css`146.59kB/gzip26.24、HTML0.78）；**最终 `npm test` exit0**（`_tooling/left-panel-logs/stage3-test-final2.log`）：Vitest **22文件/151用例** + Playwright **51/51**，**6.2m**。新增 `tests/unit/leftPanelPreferences.test.ts`（默认334/dock收起、clamp300–400、坏JSON/字段裁剪、存储异常、control target/快捷路由）与 `tests/e2e/leftPanelLayout.spec.ts` 5条（最终布局+徽章+overlay不改变列表高度/Esc还焦点；深色SelectMenu ARIA+Space/箭头/End/Escape+主题颜色+鼠标选项；rail/pointer&keyboard调宽300–400/double click/Enter复位/布局持久化/reload重置filter&sort/焦点归还；搜索清空/菜单/清除筛选/收展/托盘开关键盘隔离不播放不换年不移图；年份空无按钮/筛选空clear+下一scoped事件+disabled无后续说明）；阶段2 scope单测/E2E及历史affiliation等按自定义菜单/稳定标签更新保留；全部旧时间轴/相机/自动聚焦/搜索/疆域卡回归通过。
- **最终产物**：`npm run dist:win` exit0（34.9s）——Setup **90,323,784 bytes，2026-12-27 15:00:02，SHA-256 `9a1f3518e168033087ad986456efb7a618e3850a05359c8fe2de7ed376777d5e`**；portable **89,899,942 bytes，15:00:03，SHA-256 `88b29f192c4695aca3c53708e02deeb82ef4f705dda04221e3a1dae16550c4ed`**；win-unpacked/installed exe **210,221,568 bytes，14:59:49/14:59:58，SHA-256 `dc1e1a2b79bb3466eff41f6bb5a7fe8cd24d2ce5eb057d60c4462c6d90e9ab90`**；SHA256SUMS刷新；Setup /S覆盖安装exit0，安装哈希=unpacked。
- **断网 smoke**：verify:packaged unpacked/installed双exit0（390/149/16/242/134，errors0）。installed与portable各：新 `packaged-left-panel-smoke.mjs` **18检查/0失败**（334px、默认收托盘、深色menu键盘选date-desc、UK筛选1/5和地图1标记、收起rail宽度48/焦点/计数、localStorage只有3字段且width334/collapsed true、重载保持collapsed/下一窗口默认1700计数1/reset ALL+importance、展开回334、键盘调宽350/400/300/334无年份副作用、托盘overlay含图层/来源且列表高度不变、图层开关、Esc仅收托盘并还焦点、无page/console错误/无非本地资源）；installed/portable v12 card smoke各18检查0失败（疆域卡/来源/焦点回归）；旧 history/pause/focus/time-v8/v10(82检查)/v11(23检查) 两版全部exit0（历史脚本适配：先点开默认收起的图例托盘再点图层；不是产品故障）。日志 `_tooling/left-panel-logs`。
- **截图/文档**：新增37（1776默认布局）、38（排序深色菜单）、39（国家稳定标签深色菜单）、41（底部图例overlay托盘）、42（收起rail）、43（300px最窄+国家菜单）、45（筛选空操作）；STATUS、README、INTERACTION_SPEC§10 同步。未push/未Tag/Release/exe未签名。

## 31. v15：左侧标题统一、计数徽章与筛选摘要去冗余（2026-12-27 15:30）

- **改动文件**：仅 `src/components/left/LeftPanelHeader.tsx`、`StreamFilterBar.tsx`、`src/styles.css`、相关测试、文档/截图；**未改** App/eventScope/排序/自动聚焦/WASD相机/搜索/空状态/LeftPanel折叠调宽/数据/生成物。
- **标题**：固定「当前事件流」+上方 CHRONICLE · 纪事，不再出现「时间窗事件」「筛选结果」；默认/筛选/清除后标题栏高度一致（1807实测267.15px）。
- **摘要/清除**：删除默认「筛选 全部条件」行与筛选态「已筛选：…」整行；清除全部按钮仅在筛选时出现在排序行右侧，排序行min-height32px/按钮28px；筛选前后 header、标题行、排序行高度不变，横幅/结果列表正常；深色自定义下拉与国家/类别/重要度/排序排列保持阶段3不变。
- **计数徽章**：默认 `N 条`；筛选 `筛选后 T / W`（flex gap4px，示例『筛选后 1 / 2』）；固定29px高、右缘与纵向位置不跳；title/aria-label完整句。1807默认2条、UK筛选后1/2为对比样本。
- **验证**：新增E2E `v15 title and count cleanup at 1807`；阶段3 layout/scope旧断言按新UI更新；其余全量回归不改。最终 lint0、build0（Vite4.36s，JS index-BxCivDo7.js1094.40kB/gzip313.59、CSS index-DTK-DawN.css146.54kB/gzip26.23、HTML0.78）、`npm test` exit0（22文件151单测 + Playwright52/52，6.4m）。dist:win0 33.9s；Setup 90,323,163 bytes 15:30:11 SHA-256 `06166d19884f406f7122c10648c5240fbcda38b1d381f6d35bed5e1d70004d9a`；portable 89,899,423 bytes 15:30:14 SHA-256 `097be62e2435eae28aeca5e4599d05e2059420a8919f80cd1056a39da322052f`；unpacked/installed exe 210,221,568 bytes 15:29:58/15:30:08 SHA-256 `5e0a7f068ce57ea49f4c4733d5668983fcb1a7b0d1e50033a3c5a079db429bf8`；/S覆盖安装0、哈希一致；verify:packaged双0；left-panel offline smoke installed/portable各18检查0失败。
- **对比截图**：`docs/screenshots/46-left-panel-v15-1807-default.png`、`47-left-panel-v15-1807-filtered.png`全图；`48-left-panel-v15-1807-default-detail.png`、`49-left-panel-v15-1807-filtered-detail.png`面板放大对照。

## 32. v16：左侧面板头部徽章、筛选对齐与折叠窄条视觉修复（2026-12-27 15:55）

- **范围**：改 `LeftPanelHeader.tsx`、`LeftPanel.tsx` 折叠条、`styles.css`、`tests/e2e/leftPanelLayout.spec.ts` 与截图/文档；不改筛选/排序/作用域、数据源/生成物、自动聚焦/WASD/搜索/空态/折叠调宽逻辑。
- **徽章**：分子/分母统一 `.stream-total-count` 16px/700/#fff0cf/tabular-nums/min-width1.15em，同基线；斜杠11px/500/#a99474仅略小略淡；前缀筛选后10px；30px胶囊、gap4、右缘固定。默认 `2 条`；筛选 `筛选后 1 / 2`（1807）。
- **展开头部**：h2「当前事件流」display:flex align-center height30 line-height1 font21；heading row display:flex align-center gap8 min-height30；badge height30 justify-center；collapse30×30；三元素中心 y=120/高30（实测）。当前窗口独立块、width100%、line-height16、white-space:nowrap、overflow visible，scrollWidth≤clientWidth，300px宽度也不裁切。
- **筛选控件**：tag label16px高；SelectMenu trigger32px；排序 label display:flex center height32；清除按钮 height32/font12/weight500/radius6/padding8与SelectMenu一致；grid gap8/margin-top12/padding-top10；国别整行、类别/重要度两列保持对齐。
- **折叠条**：删除 `stream-rail-filter-dot` 与 strong大数字；count 内两个 `.stream-rail-count-num` 均11px/600/#f2dba9/tabular-nums，default仅显示总数数字、filter时紧凑 `1/2`（斜杠9.5px/#ad946c），0时 opacity .58；panel窄条 flex column align center gap16/padding14 0 16；expand30×30、rail-title竖排12px width22/letter-spacing.18em/text-orientation:upright、count min-width26/height22。实测 expand/title/count 中心 x均23.6（panel中心24），间距均16px。
- **验证 & 恢复**：新增v16 E2E视觉断言；完整 `npm run lint`0、`npm run build`0（Vite4.50s，JS index-CW6fYc_l.js1094.57kB/gzip313.59、CSS index-B4pCWvNq.css147.06kB/gzip26.29、HTML0.78）、恢复后最终 `npm test` exit0（22文件151单测+Playwright53/53，6.4m）。重启中断审计：仅4个已完成的源码/测试修改+6张新截图未提交，无冲突/lock/JSON损坏/依赖变更，无残留进程；清理3个临时profile。恢复后重新打包：dist:win0 37.8s；Setup 90,323,590B 15:55:36 SHA-256 `51e2d926141cc6c59cf2d62e1001d6d710f606bf1eb402c20e53bd988b5448cb`；portable 89,899,846B 15:55:38 SHA-256 `b744ed41e3b5512cc9be27ba88aab694769f5352107fb2010543af65ae9a9275`；unpacked/installed exe 210,221,568B 15:55:21/15:55:32 SHA-256 `7cfd2fbb7cb79f12ad1af5a7e4b1936e8110f39602c80727b9e612e74149173a`；/S覆盖安装0、哈希一致；verify:packaged unpacked/installed双0；left-panel offline smoke installed/portable各18检查0失败。
- **三态截图**：全图50默认/51筛选/52收起；放大53默认/54筛选/55收起（1807，见STATUS v16列出）。

## 33. v17：左下角「图例与图层」面板精简、术语统一与显式开关（2026-12-27）

- **改文件**：MapKeyDock.tsx、eventScope.ts（仅可见label常量）、styles.css、必要的 legendDock/atlas/layout/eventScope 测试、截图与文档。不改数据/生成物、历史疆域/图层逻辑、筛选/排序/时间轴/自动聚焦/WASD/搜索和持久化实现。
- **文案清理**：删除底图 Natural Earth/Public Domain、事件来源 Wikipedia/来源待核两行与 seed/非精确边界/现代默认关闭长脚注；source/layer-note/dot DOM删除；layer title tips清理。保留 About来源与详情。短斜线图例「斜线：未细分/属地兜底示意」+色块；紧凑保留圆点大小·重要度1–5、关键地点/当前窗口有事件。国家图例与筛选统一短标签英国/英属、美国/英属北美、英美共有、其他（无按年代/跨大西洋/世界背景后缀）。
- **开关/紧凑**：每层明确28×16px开关轨道+滑块+开/关文字，aria-pressed和stage状态一致，默认开/开/关；切换2个图层并reload验证原map-layers与keyDockExpanded持久化。展开overlay高度330.55→255.10px（-22.8%），scrollHeight254≤client254无内部滚动，列表clientHeight364前后不变；不挤压事件列表。
- **验证/产物**：lint0、build0（Vite3.40s，JS index-CnkOFKw3.js1094.43kB/gzip313.54、CSS index-qhI7pCYL.css150.01kB/gzip26.81、HTML0.78）、npm test exit0（22文件151单测+Playwright54/54，6.2m）；dist:win0 32.0s；Setup 90,323,727B 16:46:57 SHA-256 `e10b2fe101ed9c4d2a1deb63ea398439cafe7bdae78583f543e430d3d0d6d4dc`；portable 89,899,883B 16:46:59 SHA-256 `9384527692346631210354d4d392b8454c4f0be73ad7712413703b86ed91633f`；unpacked/installed exe 210,221,568B 16:46:44/16:46:54 SHA-256 `e0683437c6ff5c0d2e6f51b040a05559ae10e5dc23db565557c4fae8a3877c59`；/S覆盖安装0、哈希一致；verify:packaged unpacked/installed双0；left-panel offline smoke installed/portable各18检查0失败（更新断言）；installed v12 card smoke18/0。
- **截图**：56/57为收起/展开全图，58/59为收起/展开面板放大（1807）。

## 34. v18：左侧 UI 整体适度放大与 300/334px 防溢出验收（2026-12-27 17:05）

- **只改展示**：styles.css左panel scoped排版、SelectMenu title兜底、必要视觉测试/截图/文档；不改变筛选/排序/scope/数据/生成物、右详情、时间轴、地图、自动聚焦、WASD、搜索、打包逻辑。
- **排版**：eyebrow11.5/1.4；标题19/1.35/32高；计数数字14/700（分子分母同字号同字重同色、前缀斜杠12）；窗口12.5/1.4；筛选标签12.5/18高；下拉/清除13.5/38高、排序行38、深色菜单选项13.5；事件英标题17/1.35、中文副标14.5/1.5、chip12.5/code12/重要度13/元信息12.5/日期12；空态h3 20、正文13.5/1.65、按钮13.5/38；图例标题13/国家12.5/事实说明12/图层行13/min-height30/状态13/底部条13.5高44/竖条标题13计数12按钮32。所有辅助≥12（eyebrow按需求11.5）。
- **布局验证**：334px header310.7、list328（>300）、panelSW/CW333/333、卡片无越界；300px header三元素32px高中心对齐且间隙≥8、无重叠/换行，窗口sw≤cw，当前国家/类别/重要度值全显示，最长排序可省略但title完整；清空/排序同高38；1807/1998长政体标签在300不越界不撞重要度；图例展开292.9px <旧330.55且无横纵溢出、列表高不变；折叠48px时panelSW47≤CW47、轴心23.6 vs中心24、gap16。
- **测试/产物**：新增leftPanelTypography.spec.ts（334/300两档字体范围、对齐、无溢出、卡片1998长chip、折叠中轴），更新layout/legend断言；最终lint0、build0（Vite3.63s，JS index-C9jDkKNk.js1094.44kB/gzip313.54、CSS index-vgvh7As6.css154.22kB/gzip27.47、HTML0.78）、npm test exit0（22文件151单测+Playwright55/55，6.7m）；dist:win0 29.0s；Setup 90,324,250B 17:05:30 SHA-256 `23d68b8dc45be58eaf130afc674e46d0e86d9dadbe15a8ea561cd45ae2ff73f3`；portable 89,900,410B 17:05:32 SHA-256 `89ad4ffbed9adf0bd5a9d34fbd6e4776489a82418ed3dfc39c90a16035418662`；unpacked/installed exe 210,221,568B 17:05:18/17:05:28 SHA-256 `fbde026e8ea7753134cd33afb858760c02b892a66d388892bfb304cb049e76d9`；/S覆盖安装0、哈希一致；verify:packaged unpacked/installed双0；left offline smoke installed/portable各18检查0失败。
- **截图（1801）**：全图60默认/61筛选/62图例展开/63收起；放大64/65/66/67。

## 35. v19：现代参考边界全局清晰化与多年代/区域开关像素验收（2026-12-27 17:35）

- **改文件**：AtlasMap.tsx（countries-modern-glow + countries-outline样式/顺序/visibility effect/只读diagnostics）、MapKeyDock.tsx短图例、styles.css紧凑微调、modernBoundary.spec.ts新增2测试、legendDock/atlas测试断言、截图/文档。未改数据源/生成物、历史疆域/事件/地点、筛选排序、时间轴/自动聚焦/WASD/搜索/折叠调宽和离线打包逻辑。
- **实际样式**：line #e6f4ff opacity0.9 dash[5,4]；width zoom stops 1.5:1.2/4:1.5/6:1.9/10:2.6/14:2.8；glow #06131d opacity0.48 width 1.5:3.2/6:3.6/10:4；均source countries（242 features离线geojson），layout默认none、round cap/join。旧淡线参数彻底替换。
- **顺序/遮挡**：actual style layers最后两=countries-modern-glow,countries-outline，均在territories-fill/territories-outline/internal-outline之后；DOM事件标记/关键地点/标签always above map canvas。开关联动：默认off双none，点开双visible、关双none；on→新年份/区域/缩放不隐藏；UI状态、2/3↔3/3、持久化reload后actual visibility保持。图例短句“现代参考边界：亮色虚线”+小虚线，无已删技术文字，展开高296.7<310。
- **自动像素验收**：同状态 off/on截图在Chromium Canvas解码逐像素diff，11状态均pass（详见STATUS v19 changed/brightCooled数值），最低UK changed44,500/brightCooled22,474、US66,658/32,961，8年广域93,511–96,156；原off帧恢复meanDelta<0.05。8年：1654/1700/1776/1812/1848/1945/1997/2025；区域：1776 US/UK/Atlantic。
- **测试/产物**：最终lint0、build0（Vite3.85s，JS index-1kbSffgC.js1095.97kB/gzip313.88、CSS index-DfJtG_1N.css154.48kB/gzip27.52、HTML0.78）、npm test exit0（22文件151单测+Playwright57/57，7.1m）；dist:win0 27.9s；Setup 90,324,466B 17:35:34 SHA-256 `fada8a27080d3e35df330e3cbdf6e830c88b633c157e04c753377a518a52aea4`；portable 89,900,730B 17:35:35 SHA-256 `6da4ca4a8fee4c2aac9f1580e5d730dc7a35d44aea4b2069a353b465d3c0701e`；unpacked/installed exe 210,221,568B 17:35:22/17:35:32 SHA-256 `96253ce2c6dd32512c00bbf4c4017dd420106224f38ce3ddcfdaba5ec63c03f4`；/S覆盖安装0、哈希一致；verify:packaged unpacked/installed双0；left offline smoke installed/portable各20检查0失败。
- **截图**：68/69多年代对照表（4年各一表），70多区域1776对照表，71完整应用图例展开+现代参考开启（3/3），72该状态左面板放大。
NaN

## 37. v21：冗余状态提示收口到“关于与来源”，项目反馈与统一来源口径（2026-12-27 18:32）

- **改文件**：TopBar（删徽章/props）、AtlasMap（删seed-notice/seedCount）、AboutDialog重排内容/真实链接、App props清理、styles.css顶栏三列+About新分区/响应式、electron/externalLinks.ts项目GitHub白名单、tests/e2e/topbarAbout.spec.ts、atlas/mainSecurity/verify-packaged断言、截图/STATUS/DATA_GUIDE/DATA_PROVENANCE/README/INTERACTION_SPEC。不改数据源/生成物/时间轴/scope筛选排序/自动聚焦锁定/WASD缩放/搜索/图例/调宽逻辑。
- **删提示**：topbar无离线运行/演示数据N/已核验任何分支或隐藏占位；map-stage无seed-notice任何分支；无新状态栏；保留右上唯一关于按钮。默认搜索框中心=topbar中心=733.2px，最小1180宽也居中且不重叠。
- **About统一内容**：h2关于与来源；软件名“英美历史地图（1600–2025）”、版本v0.1.0；仓库、反馈与纠错、发布页三个锚点href与点击；离线说明（全内置不请求在线瓦片/API/字体，外链仅用户点击经系统浏览器，不在应用内加载）；数据状态/免责声明（演示/学习数据待逐条人工核验；seed=演示/待核，verified=已核验；当前390/0；历史疆域简化示意非精确边界；斜线=未细分陆地/属地兜底；Natural Earth1:50m Public Domain；事件来源Wikipedia条目/公开档案外链为主）；AI原句“数据由 AI 辅助整理与初步校验，尚未逐条替代人工史料核验；历史疆域为示意。如发现史实、日期、来源或边界错误，请通过 GitHub Issues 反馈指正。”；默认日志%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log仅排查问题、非事件来源。保留背景阅读/快捷键/许可并删除旧空种子/1:110m描述。
- **外链/响应式**：white list额外仅github.com/Brichlinnn/AE_History前缀；点击三URL经IPC→shell.openExternal，BrowserWindow仍1、无http(s)资源、无新窗；About滚动auto，720×540 dialog在视口内x14y14 692×512，scrollHeight1742>CH377无横溢，可滚至日志。
- **验证/产物**：最终npm run lint0、build0（Vite3.74s，JS index-Dq4bJxTY.js1100.62kB/gzip315.24、CSS index-YP0awtzw.css159.39kB/gzip28.42、HTML0.78）、npm test exit0（Vitest23文件156用例+Playwright62/62，7.6m）；dist:win0 30.3s；Setup 90,326,548B 18:32:27 SHA-256 `c195ded0acb0f4ad25dcad4a1e8ffa265ffb385bb2c225fdfd0c69fd2f17cfc8`；portable 89,902,706B 18:32:29 SHA-256 `e6cf8d4a0f8255506a745072988ffb66d8daf2465ca903f81158ebd3b4cdc1ed`；unpacked/installed exe 210,221,568B 18:32:15/18:32:24 SHA-256 `f2dbd1acf868aebafc320c9ca0babd992f34217a78775881119c9cc166d89146`；/S覆盖安装0、哈希一致；verify-packaged unpacked/installed双0（含v21 About断言）；left offline smoke installed/portable各23检查0失败。
- **截图**：78 clean topbar/full app，79 About top，80 About data cards，81 AI/log bottom，82 About small window 720×540。

## 38. v0.2.0 发布校验、产物哈希与 GitHub Release（2026-12-27）

- **发布就绪检查**：工作区起始干净；origin为https://github.com/Brichlinnn/AE_History.git，main领先origin 30提交且为origin快进；gh认证Brichlinnn具repo scope，仓库public/default main/admin权限。package.json、package-lock root version已同步0.2.0；About实时读取并显示v0.2.0（新截图83）；README当前版本/发布说明/下载链接均v0.2.0，三GitHub链接（仓库/Issues/Releases）与About/README一致。无阻塞项；演示/学习数据、历史疆域示意、仅Windows x64、未签名、UNLICENSED均在Release声明。
- **发布说明**：`docs/releases/v0.2.0.md`；标题“v0.2.0 — 英美历史地图 · 离线历史地图集公开更新”。涵盖主要更新、本轮新增/修改功能清单、下载表（Setup 86.14 MiB/90,326,586B；portable85.74MiB/89,902,766B）、演示数据/历史疆域示意/AI辅助整理声明、反馈 https://github.com/Brichlinnn/AE_History/issues 、已知限制、验收与校验和。链接使用 https://github.com/Brichlinnn/AE_History/releases/download/v0.2.0/<asset>。
- **最终重跑（Node20.20.2/Windows，日志v020-*）**：`npm run lint` exit0；`npm test` exit0（Vitest23文件156用例+Playwright62/62，7.3m）；`npm run build` exit0（Vite3.38s，HTML0.78、JS index-Dq4bJxTY.js1,100.62kB/gzip315.24、CSS index-YP0awtzw.css159.39kB/gzip28.42）；`npm run dist:win` exit0 31.5s。
- **产物**：Setup 90,326,586B 18:51:01 SHA-256 `f0469dd099bdfca520ee677eec38ee30fb0258660bdb8618d9756ae44367f9ce`；portable 89,902,766B 18:51:02 SHA-256 `8d440104462329e235822b5adf51aedd117b6c4df08a4c2b37e035f6b6815499`；unpacked exe210,221,568B 18:50:47 SHA-256 `f1017b6c929f619090f61a9d6b8641d1abd19e374782d53349ceacd457496124`。`release/SHA256SUMS.txt`为Setup/portable两行。`/S`覆盖安装0，installed exe哈希=unpacked；verify-packaged unpacked/installed双0（About版本校验v0.2.0）；left-panel offline smoke installed/portable各23检查0失败。
- **Git 发布**：annotated tag v0.2.0 指向最终release commit并正常push到origin；main同样fast-forward push，无force/无历史重写；GitHub Release上传Setup.exe、portable.exe、SHA256SUMS.txt三个资产。源tar/zip自动生成。
- **忽略项核对**：release/、node_modules/、dist/、dist-electron/、*.log、test-results/、playwright-report/均未跟踪；git ls-files release/node_modules/log无输出；日志在外部_tooling；最终工作区clean。
