# Third-Party Notices / 第三方组件声明

AngloAmericanHistoryAtlas（英美历史地图）的原创代码、界面设计和中文文案由本项目作者创作。
下列第三方组件随应用或安装包分发；其版权归各自作者所有，并按原许可证使用。
本应用不包含 GPL/AGPL 运行时库；构建与测试工具（Vite、TypeScript、ESLint、Vitest、Playwright、electron-builder、jsdom 等）只在开发/构建机器上使用，不随应用分发。

更新日期：2026-12-26

## 运行时与随包分发的主要组件

| 组件 | 版本 | 许可证 | 用途 |
| --- | --- | --- | --- |
| Electron | 38.8.6 | MIT | 桌面应用运行时（Chromium / Node.js 见 Electron 自带许可文件） |
| React / React DOM | 18.3.1 | MIT | 渲染进程界面 |
| MapLibre GL JS | 4.7.1 | BSD-3-Clause | 离线地图渲染（随 Vite 打包） |
| Lucide React | 0.468.0 | ISC | 界面图标（随 Vite 打包） |
| Natural Earth 1:50m Admin 0 Countries 与 Admin 1 States/Provinces | v5.1.2 | Public Domain | 内置离线海岸线/陆地底图、可选现代参考线及历史疆域几何的构建源（admin1 只使用 USA/CAN；构建时离线合并，运行时不联网） |

### 经 Vite 打包进渲染进程的 MapLibre / React 依赖闭包

以下包来自 `maplibre-gl@4.7.1` 与 `react@18.3.1` 的生产依赖闭包（部分 Node 专用包不会进入最终浏览器包）：

| 包 | 许可证 |
| --- | --- |
| @mapbox/geojson-rewind | ISC |
| @mapbox/jsonlint-lines-primitives | MIT（上游 jsonlint 为 MIT；该 npm 包元数据未填 license 字段） |
| @mapbox/point-geometry | ISC |
| @mapbox/tiny-sdf | BSD-2-Clause |
| @mapbox/unitbezier | BSD-2-Clause |
| @mapbox/vector-tile | BSD-3-Clause |
| @mapbox/whoots-js | ISC |
| @maplibre/maplibre-gl-style-spec | ISC |
| earcut | ISC |
| geojson-vt | ISC |
| get-stream | MIT |
| gl-matrix | MIT |
| global-prefix | MIT |
| ieee754 | BSD-3-Clause |
| ini | ISC |
| isexe | BlueOak-1.0.0 |
| json-stringify-pretty-compact | MIT |
| js-tokens、loose-envify、scheduler | MIT |
| kdbush | ISC |
| kind-of | MIT |
| minimist | MIT |
| murmurhash-js | MIT |
| pbf | BSD-3-Clause |
| potpack | ISC |
| protocol-buffers-schema | MIT |
| quickselect | ISC |
| resolve-protobuf-schema | MIT |
| rw | BSD-3-Clause |
| supercluster | ISC |
| tinyqueue | ISC |
| vt-pbf | MIT |
| which | ISC |

完整许可证文本随对应 npm 包保存在其 `LICENSE*` 文件中。Electron 分发包自带 `LICENSE.electron.txt` 与 Chromium 的 `LICENSES.chromium.html`。

仅用于 `npm run data:build` 离线生成历史疆域的 `polygon-clipping@0.15.7`（MIT）与 `polylabel@2.0.1`（ISC）是开发依赖，不打包进运行时，也不在时间轴/渲染进程中执行；其许可证同样保留在对应 npm 包中。

## MIT License

Copyright (c) respective authors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## ISC License

Copyright (c) respective authors

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

## BSD 2-Clause License

Copyright (c) respective authors

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## BSD 3-Clause License

Copyright (c) respective authors

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## BlueOak-1.0.0

The `isexe` package is used under the Blue Oak Model License 1.0.0. Its full text is available in `node_modules/isexe/LICENSE.md` and at <https://blueoakcouncil.org/license/1.0.0>.

## Data attribution

Natural Earth data is in the public domain. See <https://www.naturalearthdata.com/about/terms-of-use/>.
The historical event records are editorial seed data with Wikipedia article links; see `docs/DATA_PROVENANCE.md`.
