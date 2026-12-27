import { MousePointerClick } from 'lucide-react';
import type { HistoryEvent, Place } from '../../types/historyAtlas';
import { EventCard } from './EventCard';

interface EventListProps {
  events: HistoryEvent[];
  placeById: Map<string, Place>;
  selectedEventId: string | null;
  onSelectEvent: (event: HistoryEvent) => void;
}

export function EventList({ events, placeById, selectedEventId, onSelectEvent }: EventListProps): JSX.Element {
  return (
    <>
      <ol className="stream-list" data-testid="stream-list">
        {events.map((event) => (
          <li key={event.id}>
            <EventCard
              event={event}
              place={placeById.get(event.place_id)}
              isSelected={event.id === selectedEventId}
              onSelectEvent={onSelectEvent}
            />
          </li>
        ))}
      </ol>
      <div className="stream-footnote">
        <MousePointerClick size={12} strokeWidth={1.7} aria-hidden="true" />
        地图仅显示与当前窗口相交的事件
      </div>
    </>
  );
}
