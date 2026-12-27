import { ChevronRight, MapPin } from 'lucide-react';
import { categoryLabel } from '../../lib/format';
import type { HistoryEvent, Place } from '../../types/historyAtlas';
import { CountryChip, ImportanceMeter } from '../Badges';

interface EventCardProps {
  event: HistoryEvent;
  place: Place | undefined;
  isSelected: boolean;
  onSelectEvent: (event: HistoryEvent) => void;
}

export function EventCard({ event, place, isSelected, onSelectEvent }: EventCardProps): JSX.Element {
  return (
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
  );
}
