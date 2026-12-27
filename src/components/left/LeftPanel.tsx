import type { StreamFilters } from '../../lib/filtering';
import { classifyStreamEmpty, type StreamSortMode } from '../../lib/eventScope';
import type { MapLayerKey, MapLayerState } from '../../lib/mapLayerPreferences';
import type { HistoryEvent, Place } from '../../types/historyAtlas';
import { Legend } from '../Legend';
import { EventList } from './EventList';
import { LeftPanelHeader } from './LeftPanelHeader';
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
  onJumpToYear: (year: number) => void;
  mapLayers: MapLayerState;
  onToggleMapLayer: (key: MapLayerKey) => void;
  hasTerritorySnapshot?: boolean;
}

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
  onJumpToYear,
  mapLayers,
  onToggleMapLayer,
  hasTerritorySnapshot = true,
}: LeftPanelProps): JSX.Element {
  const emptyKind = classifyStreamEmpty(rawWindowCount, events.length);

  return (
    <aside className="stream-panel" aria-label="当前国家事件流">
      <div className="stream-header">
        <LeftPanelHeader
          windowStart={windowStart}
          windowEnd={windowEnd}
          filteredCount={events.length}
          totalCount={rawWindowCount}
          hasActiveFilters={filters.country !== 'ALL' || filters.category !== 'ALL' || filters.importance !== 'ALL'}
        />
        <StreamFilterBar
          filters={filters}
          sortMode={sortMode}
          onSortChange={onSortChange}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
        />
      </div>

      <div className="stream-scroll">
        {emptyKind === 'window-empty' ? (
          <StreamEmptyState kind="window" onJumpToYear={onJumpToYear} />
        ) : emptyKind === 'filter-empty' ? (
          <StreamEmptyState
            kind="filter"
            baseCount={rawWindowCount}
            onJumpToYear={onJumpToYear}
            onClearFilters={onClearFilters}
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
        <Legend
          mapLayers={mapLayers}
          onToggleMapLayer={onToggleMapLayer}
          hasTerritorySnapshot={hasTerritorySnapshot}
        />
      </div>
    </aside>
  );
}
