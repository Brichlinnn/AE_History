import { ChevronDown, ChevronUp, Layers3 } from 'lucide-react';
import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { STREAM_COUNTRY_FILTER_OPTIONS } from '../../lib/eventScope';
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
    hint: '显示历史疆域示意面',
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
    hint: '显示现代国界参考点线',
    swatch: 'modern',
    testId: 'map-layer-modern-boundaries',
  },
];

type LegendCountry = 'UK' | 'US' | 'BOTH' | 'OTHER';
const LEGEND_COUNTRIES: Array<{ code: LegendCountry; swatch: string }> = [
  { code: 'UK', swatch: 'uk' },
  { code: 'US', swatch: 'us' },
  { code: 'BOTH', swatch: 'both' },
  { code: 'OTHER', swatch: 'other' },
];

function countryLegendLabel(code: LegendCountry): string {
  return STREAM_COUNTRY_FILTER_OPTIONS.find((option) => option.value === code)?.label ?? code;
}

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
          图例与图层
        </span>
        <span className="legend-toggle-trailing">
          <span className="legend-toggle-meta" aria-label={`已开启 ${activeLayers} / ${LAYER_OPTIONS.length} 个图层`}>
            {activeLayers} / {LAYER_OPTIONS.length}
          </span>
          {expanded ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
        </span>
      </button>

      {expanded && (
        <div id="map-key-dock-panel" className="legend-body map-key-dock-panel" data-testid="map-key-dock-panel">
          <div className="legend-heading">事件标记</div>
          <div className="legend-countries" data-testid="legend-countries">
            {LEGEND_COUNTRIES.map((country) => (
              <span className="legend-country" key={country.code}>
                <span className={`legend-event-dot country-${country.swatch}`} aria-hidden="true" />
                {countryLegendLabel(country.code)}
              </span>
            ))}
          </div>
          <div className="legend-facts">
            <div className="legend-importance-row">
              <span>圆点大小 · 重要度</span>
              <span className="legend-sizes" aria-hidden="true">
                <span className="size-dot size-1" />
                <span className="size-dot size-3" />
                <span className="size-dot size-5" />
              </span>
              <span>1–5</span>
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
            <div className="legend-hatch-row" data-testid="legend-hatch-note">
              <span className="legend-hatch-swatch" aria-hidden="true" />
              <span>斜线：未细分/属地兜底示意</span>
            </div>
            <div className="legend-modern-row" data-testid="legend-modern-note">
              <span className="legend-modern-swatch" aria-hidden="true" />
              <span>现代参考边界：亮色虚线</span>
            </div>
          </div>
          <div className="legend-layer-section" data-testid="map-layer-section">
            <div className="legend-heading">地图图层</div>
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
                  <span className="legend-layer-name">{option.label}</span>
                  <span className="legend-layer-state" data-testid={`${option.testId}-state`}>
                    {mapLayers[option.key] ? '开' : '关'}
                  </span>
                  <span className="legend-layer-switch" aria-hidden="true">
                    <span className="legend-layer-knob" />
                  </span>
                </button>
              ))}
            </div>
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
