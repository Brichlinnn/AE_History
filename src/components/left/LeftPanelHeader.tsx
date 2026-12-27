import { CalendarRange } from 'lucide-react';

interface LeftPanelHeaderProps {
  windowStart: string;
  windowEnd: string;
  filteredCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
}

export function LeftPanelHeader({
  windowStart,
  windowEnd,
  filteredCount,
  totalCount,
  hasActiveFilters,
}: LeftPanelHeaderProps): JSX.Element {
  const countLabel = hasActiveFilters
    ? `当前窗口共 ${totalCount} 条事件，筛选后 ${filteredCount} 条`
    : `当前窗口共 ${filteredCount} 条事件`;

  return (
    <>
      <div className="eyebrow">
        <span className="eyebrow-line" />
        CHRONICLE · 纪事
      </div>
      <div className="stream-heading-row">
        <h2>{hasActiveFilters ? '筛选结果' : '时间窗事件'}</h2>
        <span
          className={`stream-total ${hasActiveFilters ? 'is-filtered' : ''}`}
          data-testid="stream-total"
          title={countLabel}
          aria-label={countLabel}
        >
          <strong>{filteredCount}</strong>
          {hasActiveFilters ? (
            <span className="stream-total-denom">/ {totalCount}</span>
          ) : (
            <span className="stream-total-unit">条</span>
          )}
        </span>
      </div>
      <div className="stream-window" data-testid="stream-window">
        <CalendarRange size={14} strokeWidth={1.8} aria-hidden="true" />
        <span>
          当前窗口：{windowStart} 至 {windowEnd}
        </span>
      </div>
    </>
  );
}
