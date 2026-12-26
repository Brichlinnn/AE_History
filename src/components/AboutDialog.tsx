import { AlertTriangle, BookOpen, Database, ExternalLink, Keyboard, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { AppInfo } from '../types/historyAtlas';
import { BrandMark } from './BrandMark';

interface AboutStats {
  totalEvents: number;
  totalPlaces: number;
  keyPlaces: number;
  seedCount: number;
  verifiedCount: number;
  earliest: string | null;
  latest: string | null;
}

interface AboutDialogProps {
  open: boolean;
  appInfo: AppInfo | null;
  stats: AboutStats;
  onClose: () => void;
  onOpenSource: (url: string) => Promise<boolean>;
}

const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ['Space'], label: '暂停 / 继续时间流动；事件聚焦暂停时转为锁定当前事件，不自动继续' },
  { keys: ['←', '→'], label: '向前或向后跳转一年（自动暂停）' },
  { keys: ['Shift', '←', '→'], label: '上一事件 / 下一事件：跳到相邻事件日期、聚焦闪烁并保持暂停' },
  { keys: ['W', 'A', 'S', 'D'], label: '平移地图视角：北 / 西 / 南 / 东（按住连续移动，松开即停）' },
  { keys: ['+', '-'], label: '放大 / 缩小地图（与缩放按钮、滚轮、双击共用平滑相机缩放）' },
  { keys: ['Esc'], label: '关闭右侧详情面板；有对话框时先关闭对话框' },
  { keys: ['/'], label: '聚焦顶部搜索框' },
  { keys: ['↑', '↓', 'Enter'], label: '在搜索结果中选择并跳转' },
];

const MAGNA_CARTA_URL = 'https://en.wikipedia.org/wiki/Magna_Carta';

export function AboutDialog({ open, appInfo, stats, onClose, onOpenSource }: AboutDialogProps): JSX.Element | null {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      data-testid="about-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="about-dialog"
        data-testid="about-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
      >
        <div className="about-header">
          <div className="about-brand">
            <BrandMark size={46} />
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                COLOPHON · 版本与来源
              </div>
              <h2 id="about-title">关于这座地图</h2>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="about-close"
            data-testid="about-close"
            aria-label="关闭关于对话框"
            onClick={onClose}
          >
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="about-scroll">
          <p className="about-lede">
            <strong>英美历史地图</strong>是一部离线运行的桌面历史地图集。它把 1600—2025 年间的英美事件放在同一张
            大西洋视角的地图上：暂停时间，审视一个窗口里的历史切片；点击地点，沿着事件年表继续阅读。
          </p>

          <div className="about-stats" aria-label="数据概况">
            <div className="about-stat">
              <span className="about-stat-label">内置事件</span>
              <strong>{stats.totalEvents}</strong>
              <span className="about-stat-sub">
                {stats.earliest ?? '—'} — {stats.latest ?? '—'}
              </span>
            </div>
            <div className="about-stat">
              <span className="about-stat-label">地点 / 关键地点</span>
              <strong>
                {stats.totalPlaces}
                <small> / {stats.keyPlaces}</small>
              </strong>
              <span className="about-stat-sub">地点全部内置，离线可查</span>
            </div>
            <div className={`about-stat ${stats.seedCount > 0 ? 'is-seed' : 'is-verified'}`}>
              <span className="about-stat-label">演示数据 · 来源待核</span>
              <strong>{stats.seedCount}</strong>
              <span className="about-stat-sub">seed 状态条目</span>
            </div>
            <div className={`about-stat ${stats.verifiedCount > 0 ? 'is-verified' : ''}`}>
              <span className="about-stat-label">已核验</span>
              <strong>{stats.verifiedCount}</strong>
              <span className="about-stat-sub">verified 状态条目</span>
            </div>
          </div>

          <div className="about-callout">
            {stats.seedCount > 0 ? (
              <AlertTriangle size={17} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <ShieldCheck size={17} strokeWidth={1.8} aria-hidden="true" />
            )}
            <p>
              {stats.seedCount > 0
                ? '本安装包含演示数据，来源待核。事件日期、地点与中文表述尚未逐条对照引用的 Wikipedia 条目核验，请把它作为探索线索，而非学术引用依据。'
                : '本安装中的事件均已标记为已核验；仍建议在引用前核对原始来源。'}
            </p>
          </div>

          <section className="about-section about-background-reading" data-testid="background-reading">
            <h3>
              <BookOpen size={15} strokeWidth={1.8} aria-hidden="true" />
              背景阅读 · 时间轴之外
            </h3>
            <p>
              <strong>《大宪章》（1215）</strong>早于本应用 1600–2025 年的主时间轴，因此不伪装成带日期的地图事件；
              它作为英国宪政传统的前史放在这里阅读。它与时间轴中的《权利请愿书》（1628）及《1689年权利法案》前后相承。
            </p>
            <a
              className="about-background-link"
              data-testid="background-magna-carta"
              href={MAGNA_CARTA_URL}
              onClick={(event) => {
                event.preventDefault();
                void onOpenSource(MAGNA_CARTA_URL);
              }}
            >
              <span>
                <strong>Magna Carta</strong> · 大宪章（1215）— 公开背景条目
              </span>
              <ExternalLink size={15} strokeWidth={1.8} aria-hidden="true" />
            </a>
          </section>

          <div className="about-columns">
            <section className="about-section">
              <h3>
                <Database size={15} strokeWidth={1.8} aria-hidden="true" />
                数据与底图
              </h3>
              <p>
                <strong>底图：</strong>Natural Earth 1:110m Admin 0 Countries（v5.1.2，公有领域）。仅作现代国界地理参照，
                不代表历史疆界；历史疆域图层 <code>territories.geojson</code> 目前为空种子。
              </p>
              <p>
                <strong>事件：</strong>依据公开历史资料整理，每条记录保留英文标题与公开 Wikipedia 条目链接。
                详情面板的「史料来源」可点击，由系统默认浏览器打开；应用本身不请求来源页面。
              </p>
              <p>
                <strong>离线：</strong>地图样式、边界 GeoJSON、标记、界面与字体均来自安装包或系统本地；
                没有在线瓦片、在线字体、在线 API、遥测或 API Key。运行时网络请求会被主进程拦截。
              </p>
            </section>

            <section className="about-section">
              <h3>
                <Keyboard size={15} strokeWidth={1.8} aria-hidden="true" />
                键盘快捷键
              </h3>
              <dl className="shortcut-list">
                {SHORTCUTS.map((shortcut) => (
                  <div key={shortcut.label} className="shortcut-row">
                    <dt>
                      {shortcut.keys.map((key) => (
                        <kbd key={key}>{key}</kbd>
                      ))}
                    </dt>
                    <dd>{shortcut.label}</dd>
                  </div>
                ))}
              </dl>
              <p className="shortcut-note">
                在搜索框、筛选下拉或可编辑区域输入时，空格、方向键与 WASD 保留给控件本身；自动聚焦接管相机期间 WASD 暂停。
              </p>
            </section>
          </div>

          <section className="about-section about-runtime">
            <h3>
              <BookOpen size={15} strokeWidth={1.8} aria-hidden="true" />
              本机信息与许可
            </h3>
            <div className="runtime-grid">
              <span>版本</span>
              <code>
                {appInfo ? `${appInfo.version} · Electron ${appInfo.electron} · Chromium ${appInfo.chrome}` : '读取中…'}
              </code>
              <span>用户数据</span>
              <code>{appInfo?.userDataPath ?? '%APPDATA%\\AngloAmericanHistoryAtlas'}</code>
              <span>运行日志</span>
              <code>{appInfo?.logPath ?? '%APPDATA%\\AngloAmericanHistoryAtlas\\logs\\main.log'}</code>
            </div>
            <p className="license-line">
              第三方组件：Electron（MIT）、React（MIT）、MapLibre GL JS（BSD-3-Clause）、Lucide（ISC）。
              完整许可见安装目录及仓库的 <code>THIRD_PARTY_NOTICES.md</code>。
            </p>
          </section>
        </div>

        <div className="about-footer">
          <span>离线典藏 · 1600—2025</span>
          <button type="button" className="paper-action-button about-return" onClick={onClose}>
            返回地图
          </button>
        </div>
      </section>
    </div>
  );
}
