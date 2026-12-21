import {
  CalendarRange,
  ChevronRight,
  Compass,
  ListFilter,
  MapPin,
  MousePointerClick,
} from 'lucide-react';
import { categoryLabel } from '../lib/format';
import type { HistoryEvent, Place } from '../types/historyAtlas';
import { CountryChip, ImportanceMeter } from './Badges';
import { Legend } from './Legend';

const EMPTY_STATE_YEARS = [1600, 1776, 1863, 1940, 2001, 2025];

interface EventStreamProps {
  events: HistoryEvent[];
  windowStart: string;
  windowEnd: string;
  placeById: Map<string, Place>;
  selectedEventId: string | null;
  onSelectEvent: (event: HistoryEvent) => void;
  onJumpToYear: (year: number) => void;
}

export function EventStream({
  events,
  windowStart,
  windowEnd,
  placeById,
  selectedEventId,
  onSelectEvent,
  onJumpToYear,
}: EventStreamProps): JSX.Element {
  const ukCount = events.filter((event) => event.country === 'UK').length;
  const usCount = events.filter((event) => event.country === 'US').length;
  const bothCount = events.filter((event) => event.country === 'BOTH').length;

  return (
    <aside className="stream-panel" aria-label="当前国家事件流">
      <div className="stream-header">
        <div className="eyebrow">
          <span className="eyebrow-line" />
          CHRONICLE · 纪事
        </div>
        <div className="stream-heading-row">
          <h2>当前国家事件流</h2>
          <span className="stream-total" title="当前窗口内英国、美国及英美共有事件数">
            {events.length}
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
            英国 <strong>{ukCount}</strong>
          </span>
          <span className="stream-count">
            <span className="count-dot us" aria-hidden="true" />
            美国 <strong>{usCount}</strong>
          </span>
          <span className="stream-count">
            <span className="count-dot both" aria-hidden="true" />
            英美共有 <strong>{bothCount}</strong>
          </span>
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
            <h3>此时间窗口内暂无英美事件</h3>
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
        ) : (
          <>
            <ol className="stream-list" data-testid="stream-list">
              {events.map((event) => {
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
                        <CountryChip country={event.country} />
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
        <Legend />
      </div>
    </aside>
  );
}
