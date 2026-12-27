import { ChevronLeft } from 'lucide-react';
import type { RefObject } from 'react';

interface LeftPanelHeaderProps {
  windowStart: string;
  windowEnd: string;
  filteredCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onCollapse: () => void;
  collapseButtonRef: RefObject<HTMLButtonElement>;
}

export function LeftPanelHeader({
  windowStart,
  windowEnd,
  filteredCount,
  totalCount,
  hasActiveFilters,
  onCollapse,
  collapseButtonRef,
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
        <h2>当前事件流</h2>
        <span
          className={`stream-total ${hasActiveFilters ? 'is-filtered' : ''}`}
          data-testid="stream-total"
          title={countLabel}
          aria-label={countLabel}
        >
          {hasActiveFilters ? (
            <>
              <span className="stream-total-prefix">筛选后</span>{' '}
              <span className="stream-total-count">{filteredCount}</span>{' '}
              <span className="stream-total-sep" aria-hidden="true">
                /
              </span>{' '}
              <span className="stream-total-count">{totalCount}</span>
            </>
          ) : (
            <>
              <span className="stream-total-count">{filteredCount}</span>{' '}
              <span className="stream-total-unit">条</span>
            </>
          )}
        </span>
        <button
          ref={collapseButtonRef}
          type="button"
          className="left-panel-collapse"
          data-testid="stream-panel-collapse"
          aria-label="收起事件流侧栏"
          aria-expanded={true}
          title="收起事件流侧栏"
          onClick={onCollapse}
        >
          <ChevronLeft size={17} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <div className="stream-window" data-testid="stream-window">
        <span>
          当前窗口：{windowStart} 至 {windowEnd}
        </span>
      </div>
    </>
  );
}
