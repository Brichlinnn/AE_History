import { Info } from 'lucide-react';
import type { RefObject } from 'react';
import type { DateJumpTarget } from '../lib/searchDateJump';
import type { HistoryEvent, Place } from '../types/historyAtlas';
import { BrandMark } from './BrandMark';
import { SearchBox } from './SearchBox';

interface TopBarProps {
  events: HistoryEvent[];
  places: Place[];
  placeEventCounts: Map<string, number>;
  searchInputRef: RefObject<HTMLInputElement>;
  onSelectEvent: (event: HistoryEvent) => void;
  onSelectPlace: (place: Place) => void;
  onJumpToDate: (target: DateJumpTarget) => void;
  onOpenAbout: () => void;
}

export function TopBar({
  events,
  places,
  placeEventCounts,
  searchInputRef,
  onSelectEvent,
  onSelectPlace,
  onJumpToDate,
  onOpenAbout,
}: TopBarProps): JSX.Element {
  return (
    <header className="topbar">
      <div className="brand" aria-label="英美历史地图 Anglo-American History Atlas">
        <BrandMark size={43} />
        <div className="brand-copy">
          <div className="brand-title-row">
            <h1>英美历史地图</h1>
            <span className="brand-edition">1600—2025</span>
          </div>
          <p>ANGLO-AMERICAN HISTORICAL ATLAS</p>
        </div>
      </div>

      <SearchBox
        events={events}
        places={places}
        placeEventCounts={placeEventCounts}
        inputRef={searchInputRef}
        onSelectEvent={onSelectEvent}
        onSelectPlace={onSelectPlace}
        onJumpToDate={onJumpToDate}
      />

      <div className="topbar-actions">
        <button
          type="button"
          className="about-button"
          data-testid="about-button"
          onClick={onOpenAbout}
          aria-label="打开关于与数据来源"
        >
          <Info size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>关于与来源</span>
        </button>
      </div>
    </header>
  );
}
