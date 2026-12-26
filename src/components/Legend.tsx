import { ChevronDown, ChevronUp, Layers3 } from 'lucide-react';
import { useState } from 'react';
import type { MapLayerKey, MapLayerState } from '../lib/mapLayerPreferences';

interface LegendProps {
  mapLayers: MapLayerState;
  onToggleMapLayer: (key: MapLayerKey) => void;
  hasTerritorySnapshot?: boolean;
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

export function Legend({ mapLayers, onToggleMapLayer, hasTerritorySnapshot = true }: LegendProps): JSX.Element {
  const [expanded, setExpanded] = useState(() => window.innerHeight >= 820);

  return (
    <section className={`legend-card ${expanded ? 'is-expanded' : 'is-collapsed'}`} data-testid="legend" aria-label="地图图例">
      <button
        type="button"
        className="legend-toggle"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
        data-testid="legend-toggle"
      >
        <span className="legend-toggle-title">
          <Layers3 size={14} strokeWidth={1.8} aria-hidden="true" />
          图例
        </span>
        {expanded ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
      </button>

      {expanded && (
        <div className="legend-body">
          <div className="legend-heading">事件标记 · 按国别</div>
          <div className="legend-countries">
            <span className="legend-country">
              <span className="legend-event-dot country-uk" aria-hidden="true" />
              英国 / 英属（按年代）
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-us" aria-hidden="true" />
              美国（1776 后）
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-both" aria-hidden="true" />
              英美共有（跨大西洋）
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-other" aria-hidden="true" />
              其他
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
