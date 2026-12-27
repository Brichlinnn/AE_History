import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ExternalLink,
  Landmark,
  MapPin,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { categoryLabel, formatCoords, formatEventDateRange } from '../lib/format';
import { dateToOrdinal, formatIsoDateZh } from '../lib/time';
import type { HistoryEvent, Place } from '../types/historyAtlas';
import { CountryChip, ImportanceMeter, SourceStatusChip } from './Badges';

export type PlaceScope = 'all' | 'window';

interface DetailPanelProps {
  selectedEvent: HistoryEvent | null;
  selectedPlace: Place | null;
  selectedEventPlace: Place | null;
  placeEventsAll: HistoryEvent[];
  placeEventsInWindow: HistoryEvent[];
  placeScope: PlaceScope;
  placeById: Map<string, Place>;
  windowStart: string;
  windowEnd: string;
  onPlaceScopeChange: (scope: PlaceScope) => void;
  onSelectEvent: (event: HistoryEvent) => void;
  onClose: () => void;
  onOpenSource: (url: string) => Promise<boolean>;
  eventOutsideScope?: boolean;
  onClearStreamFilters?: () => void;
}

function durationText(event: HistoryEvent): string {
  if (!event.date_end || event.date_end === event.date_start) return '单日事件';
  const days = dateToOrdinal(event.date_end) - dateToOrdinal(event.date_start) + 1;
  return `持续 ${days} 天（含首尾）`;
}

export function DetailPanel({
  selectedEvent,
  selectedPlace,
  selectedEventPlace,
  placeEventsAll,
  placeEventsInWindow,
  placeScope,
  placeById,
  windowStart,
  windowEnd,
  onPlaceScopeChange,
  onSelectEvent,
  onClose,
  onOpenSource,
  eventOutsideScope = false,
  onClearStreamFilters,
}: DetailPanelProps): JSX.Element | null {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [sourceState, setSourceState] = useState<'idle' | 'opening' | 'failed'>('idle');
  const panelKey = selectedEvent ? `event:${selectedEvent.id}` : selectedPlace ? `place:${selectedPlace.id}` : 'none';

  useEffect(() => {
    setSourceState('idle');
    if (panelKey !== 'none') closeButtonRef.current?.focus({ preventScroll: true });
  }, [panelKey]);

  if (!selectedEvent && !selectedPlace) return null;

  const handleSourceClick = async (event: ReactMouseEvent<HTMLAnchorElement>, url: string) => {
    event.preventDefault();
    if (sourceState === 'opening') return;
    setSourceState('opening');
    try {
      const opened = await onOpenSource(url);
      setSourceState(opened ? 'idle' : 'failed');
    } catch {
      setSourceState('failed');
    }
  };

  const visiblePlaceEvents = placeScope === 'all' ? placeEventsAll : placeEventsInWindow;
  const eyebrow = selectedEvent ? 'EVENT DOSSIER · 事件档案' : 'PLACE DOSSIER · 地点档案';

  return (
    <aside
      className="detail-panel"
      data-testid="detail-panel"
      aria-label={selectedEvent ? `事件详情：${selectedEvent.title_zh}` : `地点详情：${selectedPlace?.name_zh ?? ''}`}
    >
      <div className="detail-topline">
        <div className="eyebrow detail-eyebrow">
          <span className="eyebrow-line" />
          {eyebrow}
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          className="detail-close"
          data-testid="detail-close"
          aria-label="关闭详情面板（Esc）"
          title="关闭（Esc）"
          onClick={onClose}
        >
          <X size={19} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <div className="detail-scroll">
        {selectedEvent && eventOutsideScope && (
          <div className="detail-scope-notice" data-testid="event-scope-notice" role="status">
            <span>此事件不在当前筛选范围 · 已手动定位</span>
            {onClearStreamFilters && (
              <button type="button" data-testid="event-scope-clear-filters" onClick={onClearStreamFilters}>
                清除筛选
              </button>
            )}
          </div>
        )}
        {selectedEvent ? (
          <article className="detail-content" data-testid="event-detail">
            <div className="detail-tags">
              <span className="category-tag">
                <Tag size={12} strokeWidth={1.9} aria-hidden="true" />
                {categoryLabel(selectedEvent.category)}
              </span>
              <CountryChip
                country={selectedEvent.country}
                date={selectedEvent.date_start}
                lat={selectedEvent.lat}
                lon={selectedEvent.lon}
                affiliationCode={selectedEvent.historical_affiliation}
                size="md"
              />
            </div>

            <h2 className="detail-title-en" data-testid="detail-title-en">
              {selectedEvent.title_en}
            </h2>
            <p className="detail-title-zh" data-testid="detail-title-zh">
              {selectedEvent.title_zh}
            </p>
            <div className="detail-ornament" aria-hidden="true">
              <span />
              <i />
              <span />
            </div>
            <p className="detail-summary" data-testid="detail-summary">
              {selectedEvent.summary_zh}
            </p>

            <dl className="detail-facts">
              <div className="detail-fact">
                <dt>
                  <CalendarDays size={14} strokeWidth={1.8} aria-hidden="true" />
                  日期
                </dt>
                <dd>
                  <strong>{formatEventDateRange(selectedEvent)}</strong>
                  <span>
                    {formatIsoDateZh(selectedEvent.date_start)}
                    {selectedEvent.date_end && selectedEvent.date_end !== selectedEvent.date_start
                      ? ` 至 ${formatIsoDateZh(selectedEvent.date_end)}`
                      : ''}
                  </span>
                  <small>{durationText(selectedEvent)}</small>
                </dd>
              </div>
              <div className="detail-fact">
                <dt>
                  <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
                  地点
                </dt>
                <dd>
                  <strong>
                    {selectedEventPlace?.name_zh ?? selectedEvent.place_id}
                    <em>{selectedEventPlace?.name_en ?? ''}</em>
                  </strong>
                  <span>{formatCoords(selectedEvent.lat, selectedEvent.lon)}</span>
                </dd>
              </div>
              <div className="detail-fact">
                <dt>
                  <Tag size={14} strokeWidth={1.8} aria-hidden="true" />
                  类别
                </dt>
                <dd>
                  <strong>{categoryLabel(selectedEvent.category)}</strong>
                  <span>{selectedEvent.category}</span>
                </dd>
              </div>
              <div className="detail-fact">
                <dt>
                  <Star size={14} strokeWidth={1.8} aria-hidden="true" />
                  重要度
                </dt>
                <dd>
                  <ImportanceMeter value={selectedEvent.importance} showLabel tone="paper" />
                </dd>
              </div>
            </dl>

            <section className="detail-source-block" aria-label="史料来源">
              <div className="detail-source-heading">
                <span>
                  <BookOpen size={14} strokeWidth={1.8} aria-hidden="true" />
                  史料来源
                </span>
                <SourceStatusChip status={selectedEvent.source_status} />
              </div>
              <a
                className="source-link"
                data-testid="source-link"
                href={selectedEvent.source_url}
                onClick={(event) => void handleSourceClick(event, selectedEvent.source_url)}
                title="在系统默认浏览器中打开来源条目"
              >
                <span className="source-link-copy">
                  <span className="source-link-title">{selectedEvent.source_title}</span>
                  <span className="source-link-url">en.wikipedia.org · 公开条目链接</span>
                </span>
                <ExternalLink size={16} strokeWidth={1.8} aria-hidden="true" />
              </a>
              <p className="source-note">
                {selectedEvent.source_status === 'seed'
                  ? '演示数据：日期、地点与表述尚未逐条对照来源核验。点击链接将在系统浏览器中打开，应用本身保持离线。'
                  : '已核验：日期、地点与关键表述已逐条对照来源。点击链接将在系统浏览器中打开。'}
              </p>
              {sourceState === 'opening' && (
                <p className="source-feedback" role="status">
                  正在请求系统浏览器打开来源…
                </p>
              )}
              {sourceState === 'failed' && (
                <p className="source-feedback is-error" role="alert">
                  无法打开来源链接（链接可能不受信任或系统浏览器不可用）。离线查看时可直接记录下方条目名。
                </p>
              )}
            </section>

            <footer className="detail-footnote">
              <span className="footnote-mark" aria-hidden="true" />
              英美历史地图 · 离线史料档案
              <span className="footnote-sep" aria-hidden="true" />
              来源标识：{selectedEvent.source_status === 'seed' ? '演示数据 / seed' : '已核验 / verified'}
            </footer>
          </article>
        ) : (
          selectedPlace && (
            <section className="detail-content place-detail" data-testid="place-detail">
              <div className="detail-tags">
                <span className="category-tag landmark-tag">
                  <Landmark size={12} strokeWidth={1.9} aria-hidden="true" />
                  关键地点
                </span>
              </div>
              <h2 className="detail-title-en place-title" data-testid="place-title-en">
                {selectedPlace.name_en}
              </h2>
              <p className="detail-title-zh place-title-zh" data-testid="place-title-zh">
                {selectedPlace.name_zh}
              </p>
              <div className="place-location-line">
                <MapPin size={13} strokeWidth={1.9} aria-hidden="true" />
                {formatCoords(selectedPlace.lat, selectedPlace.lon)}
              </div>
              <div className="detail-ornament" aria-hidden="true">
                <span />
                <i />
                <span />
              </div>
              <p className="detail-summary place-lede">
                {selectedPlace.name_zh}是地图上常驻显示的关键地点，也是观察英美历史脉络的一处切片。这里共收录{' '}
                <strong>{placeEventsAll.length}</strong> 条事件；选择范围后，事件按时间由早到晚排列。
              </p>

              <div className="place-scope-block">
                <div className="place-scope-heading">
                  <span>事件范围</span>
                  <span className="scope-note">点击事件可展开完整档案</span>
                </div>
                <div className="place-scope-toggle" role="group" aria-label="地点事件范围">
                  <button
                    type="button"
                    data-testid="place-scope-all"
                    className={placeScope === 'all' ? 'is-active' : ''}
                    aria-pressed={placeScope === 'all'}
                    onClick={() => onPlaceScopeChange('all')}
                  >
                    全部时间
                    <span>{placeEventsAll.length}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="place-scope-current"
                    className={placeScope === 'window' ? 'is-active' : ''}
                    aria-pressed={placeScope === 'window'}
                    onClick={() => onPlaceScopeChange('window')}
                  >
                    当前窗口
                    <span>{placeEventsInWindow.length}</span>
                  </button>
                </div>
              </div>

              <div className="place-list-heading">
                <span>{placeScope === 'all' ? '完整年表' : '窗口内年表'}</span>
                <span>
                  {visiblePlaceEvents.length} 条 · 时间升序 <ArrowUpRight size={12} aria-hidden="true" />
                </span>
              </div>

              {visiblePlaceEvents.length === 0 ? (
                <div className="place-empty" data-testid="place-empty">
                  <div className="place-empty-icon" aria-hidden="true">
                    <CalendarDays size={23} strokeWidth={1.4} />
                  </div>
                  <strong>当前窗口内，这里没有事件</strong>
                  <span>
                    当前窗口：{windowStart} 至 {windowEnd}
                  </span>
                  <button type="button" className="paper-action-button" onClick={() => onPlaceScopeChange('all')}>
                    查看全部时间
                  </button>
                </div>
              ) : (
                <ol className="place-event-list" data-testid="place-event-list">
                  {visiblePlaceEvents.map((placeEvent) => {
                    const eventPlace = placeById.get(placeEvent.place_id);
                    return (
                      <li key={placeEvent.id}>
                        <button
                          type="button"
                          className="place-event-item"
                          data-testid="place-event-item"
                          data-event-id={placeEvent.id}
                          data-date={placeEvent.date_start}
                          onClick={() => onSelectEvent(placeEvent)}
                        >
                          <span className="place-event-date">{placeEvent.date_start}</span>
                          <span className="place-event-body">
                            <span className="place-event-en">{placeEvent.title_en}</span>
                            <span className="place-event-zh">{placeEvent.title_zh}</span>
                            <span className="place-event-meta">
                              <CountryChip
                                country={placeEvent.country}
                                date={placeEvent.date_start}
                                lat={placeEvent.lat}
                                lon={placeEvent.lon}
                                affiliationCode={placeEvent.historical_affiliation}
                              />
                              <span>{categoryLabel(placeEvent.category)}</span>
                              <span className="place-event-importance">重要度 {placeEvent.importance}</span>
                              {eventPlace?.key_place && <span>{eventPlace.name_zh}</span>}
                            </span>
                          </span>
                          <ChevronRight className="place-event-chevron" size={16} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}

              <footer className="detail-footnote place-footnote">
                <span className="footnote-mark" aria-hidden="true" />
                当前窗口：{windowStart} 至 {windowEnd} · 地点标记常驻显示，窗口内有事件时高亮
              </footer>
            </section>
          )
        )}
      </div>
    </aside>
  );
}
