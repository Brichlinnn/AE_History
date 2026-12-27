import { ListFilter } from 'lucide-react';
import { CATEGORY_LABELS, importanceLabel } from '../../lib/format';
import type { StreamFilters } from '../../lib/filtering';
import { getHistoricalGroupMeta } from '../../lib/historicalAffiliation';
import type { EventCategory, HistoryEvent } from '../../types/historyAtlas';

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS) as Array<[EventCategory, string]>;

interface StreamFilterBarProps {
  filters: StreamFilters;
  currentDate: string;
  onFiltersChange: (filters: StreamFilters) => void;
  onClearFilters: () => void;
}

export function StreamFilterBar({
  filters,
  currentDate,
  onFiltersChange,
  onClearFilters,
}: StreamFilterBarProps): JSX.Element {
  const ukMeta = getHistoricalGroupMeta('UK', currentDate);
  const usMeta = getHistoricalGroupMeta('US', currentDate);
  const bothMeta = getHistoricalGroupMeta('BOTH', currentDate);
  const hasActiveFilters =
    filters.country !== 'ALL' || filters.category !== 'ALL' || filters.importance !== 'ALL';

  return (
    <>
      <div className="stream-filters" data-testid="stream-filters" role="group" aria-label="筛选当前国家事件流">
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
            <option value="ALL">全部</option>
            <option value="UK">{ukMeta.label}（{ukMeta.shortEn}）</option>
            <option value="US">{usMeta.label}（{usMeta.shortEn}）</option>
            <option value="BOTH">{bothMeta.label}（{bothMeta.shortEn}）</option>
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
      <div className="stream-sort-note">
        <ListFilter size={12} strokeWidth={1.9} aria-hidden="true" />
        按重要度排序 · 点击条目飞往地点并打开详情
      </div>
    </>
  );
}
