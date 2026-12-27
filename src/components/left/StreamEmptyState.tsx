import { Compass, ListFilter } from 'lucide-react';

const EMPTY_STATE_YEARS = [1600, 1776, 1863, 1940, 2001, 2025];

interface StreamEmptyStateProps {
  kind: 'window' | 'filter';
  baseCount?: number;
  onJumpToYear?: (year: number) => void;
  onClearFilters?: () => void;
}

export function StreamEmptyState({
  kind,
  baseCount = 0,
  onJumpToYear,
  onClearFilters,
}: StreamEmptyStateProps): JSX.Element {
  if (kind === 'filter') {
    return (
      <div className="stream-empty" data-testid="stream-filter-empty">
        <div className="empty-compass" aria-hidden="true">
          <ListFilter size={32} strokeWidth={1.35} />
        </div>
        <h3>当前筛选下没有匹配事件</h3>
        <p>当前时间窗口有 {baseCount} 条事件，但没有同时符合所选国家、类别与重要度的事件。</p>
        <button
          type="button"
          className="empty-year-button"
          data-testid="stream-filter-clear-empty"
          onClick={onClearFilters}
        >
          清除筛选
        </button>
      </div>
    );
  }

  return (
    <div className="stream-empty" data-testid="stream-empty">
      <div className="empty-compass" aria-hidden="true">
        <Compass size={34} strokeWidth={1.25} />
      </div>
      <h3>此时间窗口内暂无相关历史事件</h3>
      <p>历史并非每年都有记录。把时间拨到事件密集的年代，或拖动下方时间轴继续探索。</p>
      <div className="empty-suggestions">
        <span>试试跳转到</span>
        <div>
          {EMPTY_STATE_YEARS.map((year) => (
            <button
              key={year}
              type="button"
              className="empty-year-button"
              onClick={() => onJumpToYear?.(year)}
            >
              {year}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
