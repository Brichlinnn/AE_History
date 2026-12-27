import { ChevronDown, ChevronUp, Layers3 } from 'lucide-react';
import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { MapLayerKey, MapLayerState } from '../../lib/mapLayerPreferences';

interface MapKeyDockProps {
  mapLayers: MapLayerState;
  onToggleMapLayer: (key: MapLayerKey) => void;
  hasTerritorySnapshot?: boolean;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}

const LAYER_OPTIONS: Array<{
  key: MapLayerKey;
  label: string;
  hint: string;
  swatch: string;
  testId: string;
}> = [
  {
    key: 'territories',
    label: '历史疆域',
    hint: '低对比度简化多边形，seed 示意，非精确边界',
    swatch: 'territory',
    testId: 'map-layer-territories',
  },
  {
    key: 'labels',
    label: '周边标注',
    hint: '按年份与缩放显示的海洋、政权与早期聚落标签',
    swatch: 'labels',
    testId: 'map-layer-labels',
  },
  {
    key: 'modernBoundaries',
    label: '现代参考边界',
    hint: '默认关闭；开启后仅作为极淡细点线现代国界参考',
    swatch: 'modern',
    testId: 'map-layer-modern-boundaries',
  },
];

/**
 * Bottom map-key dock. The summary is always available; the expanded legend
 * is an upward overlay with its own scrolling so it never squeezes the event
 * list (and never changes the list's scroll position).
 */
export function MapKeyDock({
  mapLayers,
  onToggleMapLayer,
  hasTerritorySnapshot = true,
  expanded,
  onExpandedChange,
}: MapKeyDockProps): JSX.Element {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const activeLayers = LAYER_OPTIONS.filter((option) => mapLayers[option.key]).length;

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || !expanded) return;
    event.preventDefault();
    event.stopPropagation();
    onExpandedChange(false);
    toggleRef.current?.focus({ preventScroll: true });
  };

  return (
    <section
      className={`legend-card map-key-dock ${expanded ? 'is-expanded' : 'is-collapsed'}`}
      data-testid="legend"
      data-atlas-key-dock="true"
      data-atlas-key-dock-open={expanded ? 'true' : 'false'}
      aria-label="地图图例与图层"
      onKeyDown={handleKeyDown}
    >
      <button
        ref={toggleRef}
        type="button"
        className="legend-toggle"
        aria-expanded={expanded}
        aria-controls="map-key-dock-panel"
        onClick={() => onExpandedChange(!expanded)}
        data-testid="legend-toggle"
      >
        <span className="legend-toggle-title">
          <Layers3 size={14} strokeWidth={1.8} aria-hidden="true" />
          地图图例与图层
        </span>
        <span className="legend-toggle-trailing">
          <span className="legend-toggle-meta">{activeLayers} / {LAYER_OPTIONS.length} 开启</span>
          {expanded ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
        </span>
      </button>

      {expanded && (
        <div id="map-key-dock-panel" className="legend-body map-key-dock-panel" data-testid="map-key-dock-panel">
          <div className="legend-heading">事件标记 · 按国别</div>
          <div className="legend-countries">
            <span className="legend-country">
              <span className="legend-event-dot country-uk" aria-hidden="true" />
              英国 / 英属（按年代）
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-us" aria-hidden="true" />
              美国 / 英属北美（按年代）
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-both" aria-hidden="true" />
              英美共有（跨大西洋）
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-other" aria-hidden="true" />
              其他（世界背景）
            </span>
          </div>
          <div className="legend-facts">
            <div className="legend-importance-row">
              <span>圆点大小 · 重要度</span>
              <span className="legend-sizes" aria-hidden="true">
                <span className="size-dot size-1" />
                <span className="size-dot size-3" />
                <span className="size-dot size-5" />
              </span>
              <span>1 — 5</span>
            </div>
            <div className="legend-place-rows">
              <span className="legend-place-item">
                <span className="legend-place-key" aria-hidden="true" />
                当年代关键地点
              </span>
              <span className="legend-place-item">
                <span className="legend-place-key is-active" aria-hidden="true" />
                当前窗口有事件
              </span>
            </div>
          </div>
          <div className="legend-source">
            <span>底图：Natural Earth 1:50m · Public Domain</span>
            <span>事件来源：Wikipedia 条目链接（来源待核）</span>
          </div>
          <div className="legend-layer-section">
            <div className="legend-heading">地图图层 · 可独立关闭</div>
            <div className="legend-layer-toggles" role="group" aria-label="地图内容图层">
              {LAYER_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={`legend-layer-toggle ${mapLayers[option.key] ? 'is-on' : ''}`}
                  data-testid={option.testId}
                  aria-pressed={mapLayers[option.key]}
                  title={option.hint}
                  onClick={() => onToggleMapLayer(option.key)}
                >
                  <span className={`legend-layer-swatch legend-layer-swatch-${option.swatch}`} aria-hidden="true" />
                  <span>{option.label}</span>
                  <span className="legend-layer-dot" aria-hidden="true" />
                </button>
              ))}
            </div>
            <p className="legend-layer-note" data-testid="legend-territory-note">
              历史疆域为简化示意（seed，来源待核），非精确边界；斜线纹理为未细分陆地/属地兜底（示意）；现代参考默认关闭。
            </p>
            {mapLayers.territories && !hasTerritorySnapshot && (
              <p className="legend-territory-empty" data-testid="territory-empty-note" role="status">
                当前年份暂无历史疆域快照；底图仍显示陆地与可选现代参考边界。
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
