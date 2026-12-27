import { CalendarRange } from 'lucide-react';
import { getHistoricalGroupMeta } from '../../lib/historicalAffiliation';

interface LeftPanelHeaderProps {
  currentDate: string;
  windowStart: string;
  windowEnd: string;
  filteredCount: number;
  ukCount: number;
  usCount: number;
  bothCount: number;
}

export function LeftPanelHeader({
  currentDate,
  windowStart,
  windowEnd,
  filteredCount,
  ukCount,
  usCount,
  bothCount,
}: LeftPanelHeaderProps): JSX.Element {
  const ukMeta = getHistoricalGroupMeta('UK', currentDate);
  const usMeta = getHistoricalGroupMeta('US', currentDate);
  const bothMeta = getHistoricalGroupMeta('BOTH', currentDate);

  return (
    <>
      <div className="eyebrow">
        <span className="eyebrow-line" />
        CHRONICLE · 纪事
      </div>
      <div className="stream-heading-row">
        <h2>当前国家事件流</h2>
        <span className="stream-total" title="当前窗口与筛选条件下的相关事件数">
          {filteredCount}
        </span>
      </div>
      <div className="stream-window" data-testid="stream-window">
        <CalendarRange size={14} strokeWidth={1.8} aria-hidden="true" />
        <span>
          当前窗口：{windowStart} 至 {windowEnd}
        </span>
      </div>
      <div className="stream-counts" data-testid="stream-counts">
        <span className="stream-count">
          <span className="count-dot uk" aria-hidden="true" />
          {ukMeta.label} <strong>{ukCount}</strong>
        </span>
        <span className="stream-count">
          <span className="count-dot us" aria-hidden="true" />
          {usMeta.label} <strong>{usCount}</strong>
        </span>
        <span className="stream-count">
          <span className="count-dot both" aria-hidden="true" />
          {bothMeta.label} <strong>{bothCount}</strong>
        </span>
      </div>
    </>
  );
}
