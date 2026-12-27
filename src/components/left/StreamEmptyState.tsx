import { ChevronRight, Compass, ListFilter } from 'lucide-react';

interface StreamEmptyStateProps {
  kind: 'window' | 'filter';
  baseCount?: number;
  onClearFilters?: () => void;
  onNextEvent?: () => void;
  canNextEvent?: boolean;
}

export function StreamEmptyState({
  kind,
  baseCount = 0,
  onClearFilters,
  onNextEvent,
  canNextEvent = false,
}: StreamEmptyStateProps): JSX.Element {
  if (kind === 'filter') {
    return (
      <div className="stream-empty" data-testid="stream-filter-empty">
        <div className="empty-compass" aria-hidden="true">
          <ListFilter size={32} strokeWidth={1.35} />
        </div>
        <h3>当前筛选没有匹配事件</h3>
        <p>此时间窗共 {baseCount} 条事件，当前筛选后 0 条。可清除筛选查看全部，或跳到下一个符合条件的事件。</p>
        <div className="stream-empty-actions">
          <button
            type="button"
            className="stream-empty-primary"
            data-testid="stream-filter-clear-empty"
            onClick={onClearFilters}
          >
            清除筛选
          </button>
          {onNextEvent && (
            <button
              type="button"
              className="stream-empty-secondary"
              data-testid="stream-empty-next-event"
              disabled={!canNextEvent}
              onClick={onNextEvent}
              title={canNextEvent ? '跳到当前筛选下的下一个事件日期' : '当前筛选下之后没有更多事件'}
            >
              下一事件
              <ChevronRight size={14} strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}
        </div>
        {!canNextEvent && (
          <p className="stream-empty-hint" data-testid="stream-empty-no-next">
            当前筛选下之后没有更多事件。
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="stream-empty" data-testid="stream-empty">
      <div className="empty-compass" aria-hidden="true">
        <Compass size={34} strokeWidth={1.25} />
      </div>
      <h3>此时间窗暂无历史事件</h3>
      <p>历史记录并非每年都有。使用下方时间轴、年份预设或「下一事件」继续探索。</p>
    </div>
  );
}
