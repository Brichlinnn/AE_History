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

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS) as Array<[EventCategory, string]>;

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
      {hasActiveFilters && (
        <div className="stream-filter-summary" data-testid="stream-filter-summary">
          已筛选：{summary}
        </div>
      )}
      <div className="stream-filters" data-testid="stream-filters" role="group" aria-label="筛选当前事件流">
        <label className="stream-filter">
          <span>国家</span>
          <select
            data-testid="stream-filter-country"
            aria-label="按国家筛选"
            value={filters.country}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                country: event.target.value as StreamFilters['country'],
              })
            }
          >
            {STREAM_COUNTRY_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="stream-filter">
          <span>类别</span>
          <select
            data-testid="stream-filter-category"
            aria-label="按类别筛选"
            value={filters.category}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                category: event.target.value as StreamFilters['category'],
              })
            }
          >
            <option value="ALL">全部</option>
            {CATEGORY_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="stream-filter">
          <span>重要度</span>
          <select
            data-testid="stream-filter-importance"
            aria-label="按重要度筛选"
            value={filters.importance}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                importance:
                  event.target.value === 'ALL'
                    ? 'ALL'
                    : (Number(event.target.value) as HistoryEvent['importance']),
              })
            }
          >
            <option value="ALL">全部</option>
            {[5, 4, 3].map((value) => (
              <option key={value} value={value}>
                {value} · {importanceLabel(value)}
              </option>
            ))}
          </select>
        </label>
        {hasActiveFilters && (
          <button
            type="button"
            className="stream-filter-clear"
            data-testid="stream-filter-clear"
            onClick={onClearFilters}
          >
            清除
          </button>
        )}
      </div>
      <div className="stream-sort-row">
        <label className="stream-filter stream-sort-control">
          <span>排序</span>
          <select
            data-testid="stream-sort"
            aria-label="事件排序"
            value={sortMode}
            onChange={(event) => onSortChange(event.target.value as StreamSortMode)}
          >
            {STREAM_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  );
}
