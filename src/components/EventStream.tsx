import {
  CalendarRange,
  ChevronRight,
  Compass,
  ListFilter,
  MapPin,
  MousePointerClick,
} from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_LABELS, categoryLabel, importanceLabel } from '../lib/format';
import { filterStreamEvents, type StreamFilters } from '../lib/filtering';
import { getHistoricalGroupMeta } from '../lib/historicalAffiliation';
import type { EventCategory, HistoryEvent, Place } from '../types/historyAtlas';
import type { MapLayerKey, MapLayerState } from '../lib/mapLayerPreferences';
import { CountryChip, ImportanceMeter } from './Badges';
import { Legend } from './Legend';

const EMPTY_STATE_YEARS = [1600, 1776, 1863, 1940, 2001, 2025];
const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS) as Array<[EventCategory, string]>;

interface EventStreamProps {
  events: HistoryEvent[];
  currentDate: string;
  windowStart: string;
  windowEnd: string;
  placeById: Map<string, Place>;
  selectedEventId: string | null;
  onSelectEvent: (event: HistoryEvent) => void;
  onJumpToYear: (year: number) => void;
  mapLayers: MapLayerState;
  onToggleMapLayer: (key: MapLayerKey) => void;
  hasTerritorySnapshot?: boolean;
}

export function EventStream({
  events,
  currentDate,
  windowStart,
  windowEnd,
  placeById,
  selectedEventId,
  onSelectEvent,
  onJumpToYear,
  mapLayers,
  onToggleMapLayer,
  hasTerritorySnapshot = true,
}: EventStreamProps): JSX.Element {
  const [filters, setFilters] = useState<StreamFilters>({
    country: 'ALL',
    category: 'ALL',
    importance: 'ALL',
  });
  const filteredEvents = filterStreamEvents(events, filters);
  const hasActiveFilters =
    filters.country !== 'ALL' || filters.category !== 'ALL' || filters.importance !== 'ALL';
  const resetFilters = () => setFilters({ country: 'ALL', category: 'ALL', importance: 'ALL' });
  const ukCount = filteredEvents.filter((event) => event.country === 'UK').length;
  const usCount = filteredEvents.filter((event) => event.country === 'US').length;
  const bothCount = filteredEvents.filter((event) => event.country === 'BOTH').length;
  const ukMeta = getHistoricalGroupMeta('UK', currentDate);
  const usMeta = getHistoricalGroupMeta('US', currentDate);
  const bothMeta = getHistoricalGroupMeta('BOTH', currentDate);

  return (
    <aside className="stream-panel" aria-label="当前国家事件流">
      <div className="stream-header">
        <div className="eyebrow">
          <span className="eyebrow-line" />
          CHRONICLE · 纪事
        </div>
        <div className="stream-heading-row">
          <h2>当前国家事件流</h2>
          <span className="stream-total" title="当前窗口与筛选条件下的相关事件数">
            {filteredEvents.length}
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
        <div className="stream-filters" data-testid="stream-filters" role="group" aria-label="筛选当前国家事件流">
          <label className="stream-filter">
            <span>国家</span>
            <select
              data-testid="stream-filter-country"
              aria-label="按国家筛选"
              value={filters.country}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  country: event.target.value as StreamFilters['country'],
                }))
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
                setFilters((current) => ({
                  ...current,
                  category: event.target.value as StreamFilters['category'],
                }))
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
                setFilters((current) => ({
                  ...current,
                  importance:
                    event.target.value === 'ALL'
                      ? 'ALL'
                      : (Number(event.target.value) as HistoryEvent['importance']),
                }))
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
              onClick={resetFilters}
            >
              清除
            </button>
          )}
        </div>
        <div className="stream-sort-note">
          <ListFilter size={12} strokeWidth={1.9} aria-hidden="true" />
          按重要度排序 · 点击条目飞往地点并打开详情
        </div>
      </div>

      <div className="stream-scroll">
        {events.length === 0 ? (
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
                    onClick={() => onJumpToYear(year)}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="stream-empty" data-testid="stream-filter-empty">
            <div className="empty-compass" aria-hidden="true">
              <ListFilter size={32} strokeWidth={1.35} />
            </div>
            <h3>当前筛选下没有匹配事件</h3>
            <p>当前时间窗口有 {events.length} 条事件，但没有同时符合所选国家、类别与重要度的事件。</p>
            <button
              type="button"
              className="empty-year-button"
              data-testid="stream-filter-clear-empty"
              onClick={resetFilters}
            >
              清除筛选
            </button>
          </div>
        ) : (
          <>
            <ol className="stream-list" data-testid="stream-list">
              {filteredEvents.map((event) => {
                const place = placeById.get(event.place_id);
                const isSelected = event.id === selectedEventId;
                return (
                  <li key={event.id}>
                    <button
                      type="button"
                      className={`stream-card ${isSelected ? 'is-selected' : ''}`}
                      data-testid="stream-item"
                      data-event-id={event.id}
                      data-importance={event.importance}
                      aria-label={`${event.title_zh}，${event.title_en}，${event.date_start}，${place?.name_zh ?? ''}，重要度 ${event.importance}`}
                      aria-pressed={isSelected}
                      onClick={() => onSelectEvent(event)}
                    >
                      <div className="stream-card-top">
                        <CountryChip
                          country={event.country}
                          date={event.date_start}
                          lat={event.lat}
                          lon={event.lon}
                          affiliationCode={event.historical_affiliation}
                        />
                        <span className="stream-importance">
                          <ImportanceMeter value={event.importance} />
                          <span className="stream-importance-num">{event.importance}</span>
                        </span>
                      </div>
                      <h3 className="stream-card-en">{event.title_en}</h3>
                      <p className="stream-card-zh">{event.title_zh}</p>
                      <div className="stream-card-meta">
                        <span className="meta-date">{event.date_start}</span>
                        <span className="meta-dot" aria-hidden="true" />
                        <span>{categoryLabel(event.category)}</span>
                        <span className="meta-place">
                          <MapPin size={11} strokeWidth={1.9} aria-hidden="true" />
                          {place?.name_zh ?? event.place_id}
                        </span>
                        <ChevronRight className="stream-card-chevron" size={15} aria-hidden="true" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="stream-footnote">
              <MousePointerClick size={12} strokeWidth={1.7} aria-hidden="true" />
              地图仅显示与当前窗口相交的事件
            </div>
          </>
        )}
      </div>
      <div className="stream-legend-wrap">
        <Legend
          mapLayers={mapLayers}
          onToggleMapLayer={onToggleMapLayer}
          hasTerritorySnapshot={hasTerritorySnapshot}
        />
      </div>
    </aside>
  );
}
