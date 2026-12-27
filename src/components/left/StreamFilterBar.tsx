import { CATEGORY_LABELS, importanceLabel } from '../../lib/format';
import type { StreamFilters } from '../../lib/filtering';
import {
  STREAM_COUNTRY_FILTER_OPTIONS,
  STREAM_SORT_OPTIONS,
  formatStreamFilterSummary,
  hasActiveStreamFilters,
  type StreamSortMode,
} from '../../lib/eventScope';
import type { EventCategory, HistoryEvent } from '../../types/historyAtlas';
import { SelectMenu } from './SelectMenu';

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS) as Array<[EventCategory, string]>;
const CATEGORY_MENU_OPTIONS = [
  { value: 'ALL' as const, label: '全部类别' },
  ...CATEGORY_OPTIONS.map(([value, label]) => ({ value, label })),
];
const IMPORTANCE_MENU_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'ALL', label: '全部重要度' },
  ...[5, 4, 3].map((value) => ({ value: String(value), label: `${value} · ${importanceLabel(value)}` })),
];

interface StreamFilterBarProps {
  filters: StreamFilters;
  sortMode: StreamSortMode;
  onSortChange: (sortMode: StreamSortMode) => void;
  onFiltersChange: (filters: StreamFilters) => void;
  onClearFilters: () => void;
}

export function StreamFilterBar({
  filters,
  sortMode,
  onSortChange,
  onFiltersChange,
  onClearFilters,
}: StreamFilterBarProps): JSX.Element {
  const hasActiveFilters = hasActiveStreamFilters(filters);
  const summary = formatStreamFilterSummary(filters);

  return (
    <>
      <div className={`stream-filter-toolbar ${hasActiveFilters ? 'has-active-filters' : ''}`}>
        <span className="stream-filter-toolbar-title">筛选</span>
        {hasActiveFilters ? (
          <>
            <span className="stream-filter-summary" data-testid="stream-filter-summary">
              已筛选：{summary}
            </span>
            <button
              type="button"
              className="stream-filter-clear"
              data-testid="stream-filter-clear"
              aria-label="清除全部事件筛选"
              onClick={onClearFilters}
            >
              清除全部
            </button>
          </>
        ) : (
          <span className="stream-filter-idle">全部条件</span>
        )}
      </div>
      <div className="stream-filters stream-filter-grid" data-testid="stream-filters" role="group" aria-label="筛选事件流">
        <div className="stream-filter-field is-country">
          <span className="stream-filter-label">国家</span>
          <SelectMenu
            value={filters.country}
            options={STREAM_COUNTRY_FILTER_OPTIONS}
            onChange={(country) => onFiltersChange({ ...filters, country })}
            ariaLabel="按国家筛选"
            testId="stream-filter-country"
          />
        </div>
        <div className="stream-filter-field">
          <span className="stream-filter-label">类别</span>
          <SelectMenu
            value={filters.category}
            options={CATEGORY_MENU_OPTIONS}
            onChange={(category) => onFiltersChange({ ...filters, category })}
            ariaLabel="按类别筛选"
            testId="stream-filter-category"
          />
        </div>
        <div className="stream-filter-field">
          <span className="stream-filter-label">重要度</span>
          <SelectMenu
            value={filters.importance === 'ALL' ? 'ALL' : String(filters.importance)}
            options={IMPORTANCE_MENU_OPTIONS}
            onChange={(importance) =>
              onFiltersChange({
                ...filters,
                importance: importance === 'ALL' ? 'ALL' : (Number(importance) as HistoryEvent['importance']),
              })
            }
            ariaLabel="按重要度筛选"
            testId="stream-filter-importance"
          />
        </div>
      </div>
      <div className="stream-sort-row">
        <span className="stream-sort-label">排序</span>
        <SelectMenu
          className="stream-sort-menu"
          value={sortMode}
          options={STREAM_SORT_OPTIONS}
          onChange={onSortChange}
          ariaLabel="事件排序"
          testId="stream-sort"
        />
      </div>
    </>
  );
}
