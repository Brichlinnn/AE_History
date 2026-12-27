import {
  AlertTriangle,
  BookOpen,
  Database,
  ExternalLink,
  Info,
  Keyboard,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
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
const REPOSITORY_URL = 'https://github.com/Brichlinnn/AE_History';
const ISSUES_URL = `${REPOSITORY_URL}/issues`;
const RELEASES_URL = `${REPOSITORY_URL}/releases`;
const DEFAULT_LOG_PATH = '%APPDATA%\\AngloAmericanHistoryAtlas\\logs\\main.log';
const PROJECT_LINKS: Array<{ label: string; url: string; testId: string }> = [
  { label: '仓库', url: REPOSITORY_URL, testId: 'about-repo-link' },
  { label: '反馈与纠错', url: ISSUES_URL, testId: 'about-issues-link' },
  { label: '发布页', url: RELEASES_URL, testId: 'about-releases-link' },
];

export function AboutDialog({ open, appInfo, stats, onClose, onOpenSource }: AboutDialogProps): JSX.Element | null {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const version = appInfo?.version ? `v${appInfo.version.replace(/^v/, '')}` : '读取中…';
  const openExternal = (url: string) => {
    void onOpenSource(url);
  };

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
              <h2 id="about-title">关于与来源</h2>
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
            离线运行、数据状态与来源说明统一收在这里。
          </p>

          <section className="about-section about-software" data-testid="about-software">
            <h3>
              <Info size={15} strokeWidth={1.8} aria-hidden="true" />
              软件与版本
            </h3>
            <div className="about-software-row">
              <strong className="about-software-name">英美历史地图（1600–2025）</strong>
              <span className="about-version">
                版本：<strong data-testid="about-version">{version}</strong>
              </span>
            </div>
            <p className="about-version-note">
              版本号读取自应用 <code>package.json</code>，通过本机应用信息接口取得，不发起网络请求。
            </p>
            <div className="about-project-links" aria-label="项目与反馈链接">
              {PROJECT_LINKS.map((link) => (
                <a
                  key={link.url}
                  className="about-project-link"
                  data-testid={link.testId}
                  href={link.url}
                  onClick={(event) => {
                    event.preventDefault();
                    openExternal(link.url);
                  }}
                >
                  <span className="about-project-link-label">{link.label}</span>
                  <code>{link.url}</code>
                  <ExternalLink size={14} strokeWidth={1.8} aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>

          <section className="about-section about-offline" data-testid="about-offline">
            <h3>
              <WifiOff size={15} strokeWidth={1.8} aria-hidden="true" />
              离线运行说明
            </h3>
            <p>
              应用、地图底图、历史疆域、事件与地点数据均内置，不请求在线瓦片、在线 API 或在线字体；不需要联网即可启动与使用。
            </p>
            <p>
              外部链接仅在用户点击时调用系统默认浏览器打开，不在应用内加载在线页面。运行时网络请求会被主进程拦截。
            </p>
          </section>

          <section className="about-section about-data-status" data-testid="about-data">
            <h3>
              <Database size={15} strokeWidth={1.8} aria-hidden="true" />
              数据状态与免责声明
            </h3>
            <p>
              <strong>当前状态：</strong>当前为演示 / 学习数据，事件来源待逐条人工核验。数据标记：
              <code>seed</code> = 演示 / 待核，<code>verified</code> = 已核验。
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
              <div className={`about-stat ${stats.seedCount > 0 ? 'is-seed' : ''}`}>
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
            <p>
              <strong>历史疆域：</strong>为简化示意，非精确边界；斜线纹理为未细分陆地 / 属地兜底示意。
            </p>
            <p>
              <strong>底图：</strong>Natural Earth 1:50m（Public Domain）。
            </p>
            <p>
              <strong>事件来源：</strong>以 Wikipedia 条目及公开档案外链为主；详情面板保留可点击的史料来源链接。
            </p>
          </section>

          <section className="about-section about-ai-feedback" data-testid="about-ai-feedback">
            <h3>
              <ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true" />
              AI 辅助整理声明与反馈
            </h3>
            <div className="about-ai-statement" data-testid="about-ai-statement">
              <AlertTriangle size={17} strokeWidth={1.8} aria-hidden="true" />
              <p>
                数据由 AI 辅助整理与初步校验，尚未逐条替代人工史料核验；历史疆域为示意。如发现史实、日期、来源或边界错误，请通过 GitHub Issues 反馈指正。
              </p>
            </div>
          </section>

          <div className="about-columns">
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
                  openExternal(MAGNA_CARTA_URL);
                }}
              >
                <span>
                  <strong>Magna Carta</strong> · 大宪章（1215）— 公开背景条目
                </span>
                <ExternalLink size={15} strokeWidth={1.8} aria-hidden="true" />
              </a>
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

          <section className="about-section about-runtime" data-testid="about-runtime">
            <h3>
              <Info size={15} strokeWidth={1.8} aria-hidden="true" />
              日志位置与本机信息
            </h3>
            <p>
              <strong>默认日志位置：</strong><code>%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log</code>
              。该日志仅用于排查启动 / 运行问题，不是事件来源。
            </p>
            <div className="runtime-grid">
              <span>当前日志</span>
              <code data-testid="about-log-path">{appInfo?.logPath ?? DEFAULT_LOG_PATH}</code>
              <span>用户数据</span>
              <code>{appInfo?.userDataPath ?? '%APPDATA%\\AngloAmericanHistoryAtlas'}</code>
              <span>运行环境</span>
              <code>
                {appInfo ? `Electron ${appInfo.electron} · Chromium ${appInfo.chrome} · Node ${appInfo.node}` : '读取中…'}
              </code>
            </div>
            <p className="license-line">
              第三方组件：Electron（MIT）、React（MIT）、MapLibre GL JS（BSD-3-Clause）、Lucide（ISC）。
              完整许可见安装目录及仓库的 <code>THIRD_PARTY_NOTICES.md</code>。
            </p>
          </section>
        </div>

        <div className="about-footer">
          <span>英美历史地图 · 1600—2025</span>
          <button type="button" className="paper-action-button about-return" onClick={onClose}>
            返回地图
          </button>
        </div>
      </section>
    </div>
  );
}
