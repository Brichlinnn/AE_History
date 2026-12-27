import { useMemo } from 'react';
import { filterStreamEvents, type StreamFilters } from '../../lib/filtering';
import type { MapLayerKey, MapLayerState } from '../../lib/mapLayerPreferences';
import type { HistoryEvent, Place } from '../../types/historyAtlas';
import { Legend } from '../Legend';
import { EventList } from './EventList';
import { LeftPanelHeader } from './LeftPanelHeader';
import { StreamEmptyState } from './StreamEmptyState';
import { StreamFilterBar } from './StreamFilterBar';

export interface LeftPanelProps {
  events: HistoryEvent[];
  filters: StreamFilters;
  onFiltersChange: (filters: StreamFilters) => void;
  onClearFilters: () => void;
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

export function LeftPanel({
  events,
  filters,
  onFiltersChange,
  onClearFilters,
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
}: LeftPanelProps): JSX.Element {
  const filteredEvents = useMemo(() => filterStreamEvents(events, filters), [events, filters]);
  const ukCount = filteredEvents.filter((event) => event.country === 'UK').length;
  const usCount = filteredEvents.filter((event) => event.country === 'US').length;
  const bothCount = filteredEvents.filter((event) => event.country === 'BOTH').length;

  return (
    <aside className="stream-panel" aria-label="当前国家事件流">
      <div className="stream-header">
        <LeftPanelHeader
          currentDate={currentDate}
          windowStart={windowStart}
          windowEnd={windowEnd}
          filteredCount={filteredEvents.length}
          ukCount={ukCount}
          usCount={usCount}
          bothCount={bothCount}
        />
        <StreamFilterBar
          filters={filters}
          currentDate={currentDate}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
        />
      </div>

      <div className="stream-scroll">
        {events.length === 0 ? (
          <StreamEmptyState kind="window" onJumpToYear={onJumpToYear} />
        ) : filteredEvents.length === 0 ? (
          <StreamEmptyState
            kind="filter"
            baseCount={events.length}
            onJumpToYear={onJumpToYear}
            onClearFilters={onClearFilters}
          />
        ) : (
          <EventList
            events={filteredEvents}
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
