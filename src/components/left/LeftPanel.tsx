import { ChevronRight } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { StreamFilters } from '../../lib/filtering';
import { classifyStreamEmpty, type StreamSortMode } from '../../lib/eventScope';
import {
  LEFT_PANEL_DEFAULT_WIDTH,
  LEFT_PANEL_MAX_WIDTH,
  LEFT_PANEL_MIN_WIDTH,
  clampLeftPanelWidth,
  loadLeftPanelLayout,
  saveLeftPanelLayout,
} from '../../lib/leftPanelPreferences';
import type { MapLayerKey, MapLayerState } from '../../lib/mapLayerPreferences';
import type { HistoryEvent, Place } from '../../types/historyAtlas';
import { EventList } from './EventList';
import { LeftPanelHeader } from './LeftPanelHeader';
import { MapKeyDock } from './MapKeyDock';
import { StreamEmptyState } from './StreamEmptyState';
import { StreamFilterBar } from './StreamFilterBar';

export interface LeftPanelProps {
  events: HistoryEvent[];
  rawWindowCount: number;
  filters: StreamFilters;
  sortMode: StreamSortMode;
  onSortChange: (sortMode: StreamSortMode) => void;
  onFiltersChange: (filters: StreamFilters) => void;
  onClearFilters: () => void;
  windowStart: string;
  windowEnd: string;
  placeById: Map<string, Place>;
  selectedEventId: string | null;
  onSelectEvent: (event: HistoryEvent) => void;
  onNextEvent: () => void;
  canNextEvent: boolean;
  mapLayers: MapLayerState;
  onToggleMapLayer: (key: MapLayerKey) => void;
  hasTerritorySnapshot?: boolean;
}

const RESIZE_KEYBOARD_STEP = 16;

export function LeftPanel({
  events,
  rawWindowCount,
  filters,
  sortMode,
  onSortChange,
  onFiltersChange,
  onClearFilters,
  windowStart,
  windowEnd,
  placeById,
  selectedEventId,
  onSelectEvent,
  onNextEvent,
  canNextEvent,
  mapLayers,
  onToggleMapLayer,
  hasTerritorySnapshot = true,
}: LeftPanelProps): JSX.Element {
  const [layout, setLayout] = useState(() => loadLeftPanelLayout());
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const focusAfterToggleRef = useRef(false);
  const resizeDragRef = useRef<{ pointerId: number; startX: number; startWidth: number } | null>(null);
  const emptyKind = classifyStreamEmpty(rawWindowCount, events.length);
  const hasActiveFilters =
    filters.country !== 'ALL' || filters.category !== 'ALL' || filters.importance !== 'ALL';
  const countLabel = hasActiveFilters
    ? `当前窗口共 ${rawWindowCount} 条事件，筛选后 ${events.length} 条`
    : `当前窗口共 ${events.length} 条事件`;

  useEffect(() => {
    saveLeftPanelLayout(layout);
  }, [layout]);

  useEffect(() => {
    if (!focusAfterToggleRef.current) return;
    focusAfterToggleRef.current = false;
    (layout.collapsed ? expandButtonRef.current : collapseButtonRef.current)?.focus({ preventScroll: true });
  }, [layout.collapsed]);

  const toggleCollapsed = () => {
    focusAfterToggleRef.current = true;
    setLayout((current) => ({ ...current, collapsed: !current.collapsed }));
  };

  const setKeyDockExpanded = useCallback((expanded: boolean) => {
    setLayout((current) => ({ ...current, keyDockExpanded: expanded }));
  }, []);

  const setPanelWidth = (width: number) => {
    const next = clampLeftPanelWidth(width);
    setLayout((current) => (current.width === next ? current : { ...current, width: next }));
  };

  const handleResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (layout.collapsed) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeDragRef.current = { pointerId: event.pointerId, startX: event.clientX, startWidth: layout.width };
  };

  const handleResizePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = resizeDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setPanelWidth(drag.startWidth + event.clientX - drag.startX);
  };

  const endResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (resizeDragRef.current?.pointerId !== event.pointerId) return;
    resizeDragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleResizeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (event.key === 'ArrowLeft') next = layout.width - RESIZE_KEYBOARD_STEP;
    else if (event.key === 'ArrowRight') next = layout.width + RESIZE_KEYBOARD_STEP;
    else if (event.key === 'Home') next = LEFT_PANEL_MIN_WIDTH;
    else if (event.key === 'End') next = LEFT_PANEL_MAX_WIDTH;
    else if (event.key === 'Enter') next = LEFT_PANEL_DEFAULT_WIDTH;
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    setPanelWidth(next);
  };

  if (layout.collapsed) {
    return (
      <aside
        className="stream-panel is-collapsed"
        aria-label="当前国家事件流（已收起）"
        data-testid="stream-panel"
        data-panel-collapsed="true"
        data-atlas-keyboard-scope="control"
      >
        <button
          ref={expandButtonRef}
          type="button"
          className="stream-rail-expand"
          data-testid="stream-panel-expand"
          aria-label="展开事件流与筛选"
          aria-expanded={false}
          onClick={toggleCollapsed}
        >
          <ChevronRight size={17} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <div className="stream-rail-title" aria-hidden="true">
          事件流
        </div>
        <span
          className={`stream-rail-count ${hasActiveFilters ? 'is-filtered' : ''} ${events.length === 0 ? 'is-empty' : ''}`}
          data-testid="stream-total"
          aria-label={countLabel}
          title={countLabel}
        >
          <span className="stream-rail-count-num">{events.length}</span>
          {hasActiveFilters && (
            <>
              <span className="stream-rail-count-sep" aria-hidden="true">/</span>
              <span className="stream-rail-count-num">{rawWindowCount}</span>
            </>
          )}
        </span>
      </aside>
    );
  }

  return (
    <aside
      className="stream-panel"
      aria-label="当前事件流与筛选"
      data-testid="stream-panel"
      data-panel-collapsed="false"
      data-atlas-keyboard-scope="control"
      style={{ width: layout.width, flexBasis: layout.width }}
    >
      <div className="stream-header">
        <LeftPanelHeader
          windowStart={windowStart}
          windowEnd={windowEnd}
          filteredCount={events.length}
          totalCount={rawWindowCount}
          hasActiveFilters={hasActiveFilters}
          onCollapse={toggleCollapsed}
          collapseButtonRef={collapseButtonRef}
        />
        <StreamFilterBar
          filters={filters}
          sortMode={sortMode}
          onSortChange={onSortChange}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
        />
      </div>

      <div className="stream-scroll" data-testid="stream-scroll">
        {emptyKind === 'window-empty' ? (
          <StreamEmptyState kind="window" />
        ) : emptyKind === 'filter-empty' ? (
          <StreamEmptyState
            kind="filter"
            baseCount={rawWindowCount}
            onClearFilters={onClearFilters}
            onNextEvent={onNextEvent}
            canNextEvent={canNextEvent}
          />
        ) : (
          <EventList
            events={events}
            placeById={placeById}
            selectedEventId={selectedEventId}
            onSelectEvent={onSelectEvent}
          />
        )}
      </div>
      <div className="stream-legend-wrap">
        <MapKeyDock
          mapLayers={mapLayers}
          onToggleMapLayer={onToggleMapLayer}
          hasTerritorySnapshot={hasTerritorySnapshot}
          expanded={layout.keyDockExpanded}
          onExpandedChange={setKeyDockExpanded}
        />
      </div>
      <div
        className="stream-resize-handle"
        role="separator"
        aria-label="调整事件流面板宽度"
        aria-orientation="vertical"
        aria-valuemin={LEFT_PANEL_MIN_WIDTH}
        aria-valuemax={LEFT_PANEL_MAX_WIDTH}
        aria-valuenow={layout.width}
        tabIndex={0}
        data-testid="stream-resize-handle"
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
        onKeyDown={handleResizeKeyDown}
        onDoubleClick={() => setPanelWidth(LEFT_PANEL_DEFAULT_WIDTH)}
      />
    </aside>
  );
}
