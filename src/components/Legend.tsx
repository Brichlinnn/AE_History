import { ChevronDown, ChevronUp, Layers3 } from 'lucide-react';
import { useState } from 'react';

export function Legend(): JSX.Element {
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
              英国
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-us" aria-hidden="true" />
              美国
            </span>
            <span className="legend-country">
              <span className="legend-event-dot country-both" aria-hidden="true" />
              英美共有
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
                常驻地点
              </span>
              <span className="legend-place-item">
                <span className="legend-place-key is-active" aria-hidden="true" />
                当前窗口有事件
              </span>
            </div>
          </div>
          <div className="legend-source">
            <span>底图：Natural Earth 1:110m · Public Domain</span>
            <span>事件来源：Wikipedia 条目链接（来源待核）</span>
          </div>
        </div>
      )}
    </section>
  );
}
