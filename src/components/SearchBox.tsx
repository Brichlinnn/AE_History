import {
  ArrowUpRight,
  CalendarDays,
  Landmark,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { searchAtlas } from '../lib/filtering';
import { getHistoricalAffiliation } from '../lib/historicalAffiliation';
import { parseSearchDate, type DateJumpTarget } from '../lib/searchDateJump';
import { GRANULARITY_HINTS } from '../lib/time';
import type { HistoryEvent, Place } from '../types/historyAtlas';

interface SearchBoxProps {
  events: HistoryEvent[];
  places: Place[];
  placeEventCounts: Map<string, number>;
  inputRef: RefObject<HTMLInputElement>;
  onSelectEvent: (event: HistoryEvent) => void;
  onSelectPlace: (place: Place) => void;
  onJumpToDate: (target: DateJumpTarget) => void;
}

interface FlatOption {
  optionId: string;
  kind: 'place' | 'event' | 'date';
  place?: Place;
  event?: HistoryEvent;
  dateJump?: DateJumpTarget;
}

export function SearchBox({
  events,
  places,
  placeEventCounts,
  inputRef,
  onSelectEvent,
  onSelectPlace,
  onJumpToDate,
}: SearchBoxProps): JSX.Element {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const results = useMemo(() => searchAtlas(query, events, places), [query, events, places]);
  const dateParse = useMemo(() => parseSearchDate(query), [query]);
  const dateJump = dateParse.kind === 'jump' ? dateParse : undefined;
  const flatOptions = useMemo<FlatOption[]>(
    () => [
      ...(dateJump
        ? [{ optionId: 'search-option-date', kind: 'date' as const, dateJump }]
        : []),
      ...results.places.map((place) => ({
        optionId: `search-option-place-${place.id}`,
        kind: 'place' as const,
        place,
      })),
      ...results.events.map((event) => ({
        optionId: `search-option-event-${event.id}`,
        kind: 'event' as const,
        event,
      })),
    ],
    [dateJump, results],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const hasQuery = query.trim().length > 0;
  const showPopover = open && hasQuery;
  const activeOption = showPopover ? flatOptions[activeIndex] : undefined;

  const closeAndReset = () => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
    inputRef.current?.blur();
  };

  const chooseOption = (option: FlatOption | undefined) => {
    if (!option) return;
    if (option.kind === 'place' && option.place) onSelectPlace(option.place);
    if (option.kind === 'event' && option.event) onSelectEvent(option.event);
    if (option.kind === 'date' && option.dateJump) onJumpToDate(option.dateJump);
    closeAndReset();
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (flatOptions.length === 0) return;
      event.preventDefault();
      if (!showPopover) {
        setOpen(true);
        setActiveIndex(0);
      } else {
        setActiveIndex((index) => (index + 1) % flatOptions.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      if (flatOptions.length === 0) return;
      event.preventDefault();
      if (!showPopover) {
        setOpen(true);
        setActiveIndex(flatOptions.length - 1);
      } else {
        setActiveIndex((index) => (index - 1 + flatOptions.length) % flatOptions.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      if (showPopover && flatOptions.length > 0) {
        event.preventDefault();
        chooseOption(flatOptions[activeIndex]);
      }
      return;
    }
    if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      // Deliberately bubble: the app-level Escape handler then closes an open panel/modal.
    }
  };

  let flatIndex = dateJump ? 1 : 0;

  return (
    <div className="search-box" ref={containerRef} data-atlas-keyboard-scope="control">
      <div className={`search-field ${showPopover ? 'is-open' : ''}`}>
        <Search size={17} strokeWidth={1.8} aria-hidden="true" />
        <input
          ref={inputRef}
          data-testid="search-input"
          className="search-input"
          type="text"
          value={query}
          placeholder="搜索地点/事件，或输入年份/日期（1776 / 1776-07-04）"
          aria-label="搜索地点、事件，或输入年份日期跳转"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showPopover}
          aria-controls={listboxId}
          aria-activedescendant={activeOption?.optionId}
          autoComplete="off"
          spellCheck={false}
          onFocus={() => setOpen(true)}
          onBlur={(event) => {
            if (!containerRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={handleInputKeyDown}
        />
        {hasQuery ? (
          <button
            type="button"
            className="search-clear"
            aria-label="清空搜索"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery('');
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            <X size={15} aria-hidden="true" />
          </button>
        ) : (
          <kbd className="search-kbd" aria-hidden="true">
            /
          </kbd>
        )}
      </div>

      {showPopover && (
        <div className="search-popover" id={listboxId} role="listbox" aria-label="搜索结果">
          {dateParse.kind === 'invalid' && (
            <div className="search-date-feedback" data-testid="search-date-feedback" role="status">
              <span className="search-option-icon date">
                <CalendarDays size={16} aria-hidden="true" />
              </span>
              <span className="search-date-feedback-copy">
                <strong>无法按日期跳转</strong>
                <span>
                  {dateParse.message} · 支持 YYYY / YYYY-MM / YYYY-MM-DD，或 1776年 / 1776年7月 / 1776年7月4日
                </span>
              </span>
            </div>
          )}
          {flatOptions.length === 0 ? (
            dateParse.kind === 'invalid' ? null : (
            <div className="search-empty" role="status">
              <div className="search-empty-icon">
                <Search size={20} aria-hidden="true" />
              </div>
              <strong>没有找到匹配的地点或事件标题</strong>
              <span>试试「London」「Boston Tea Party」或「七七爆炸案」</span>
            </div>
            )
          ) : (
            <>
              {dateJump && (
                <div className="search-group search-date-group" role="group" aria-label="时间跳转">
                  <div className="search-group-title">
                    <span>时间跳转</span>
                    <span className="search-group-count">按日期</span>
                  </div>
                  <button
                    id="search-option-date"
                    data-testid="search-date-jump"
                    type="button"
                    role="option"
                    aria-selected={activeIndex === 0}
                    tabIndex={-1}
                    className={`search-option search-date-option ${activeIndex === 0 ? 'is-active' : ''} ${dateJump.outOfRange ? 'is-out-of-range' : ''}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseMove={() => setActiveIndex(0)}
                    onClick={() => chooseOption(flatOptions[0])}
                  >
                    <span className="search-option-icon date">
                      <CalendarDays size={16} aria-hidden="true" />
                    </span>
                    <span className="search-option-copy">
                      <span className="search-option-title">
                        {dateJump.outOfRange
                          ? `超出范围 · 将跳转到 ${dateJump.label}`
                          : `跳转到 ${dateJump.label}`}
                      </span>
                      <span className="search-option-sub">
                        {dateJump.outOfRange
                          ? `有效范围 1600-01-01 至 2025-12-31 · 按输入精度对齐边界`
                          : `时间跳转 · ${GRANULARITY_HINTS[dateJump.granularity]}`}
                      </span>
                    </span>
                    <ArrowUpRight className="search-option-arrow" size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
              {results.places.length > 0 && (
                <div className="search-group" role="group" aria-label="地点">
                  <div className="search-group-title">
                    <span>地点</span>
                    <span className="search-group-count">{results.totalPlaces}</span>
                  </div>
                  {results.places.map((place) => {
                    const index = flatIndex;
                    flatIndex += 1;
                    const isActive = index === activeIndex;
                    return (
                      <button
                        key={`place-${place.id}`}
                        id={`search-option-place-${place.id}`}
                        data-testid={`search-result-place-${place.id}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        tabIndex={-1}
                        className={`search-option ${isActive ? 'is-active' : ''}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseMove={() => setActiveIndex(index)}
                        onClick={() => chooseOption({ optionId: '', kind: 'place', place })}
                      >
                        <span className="search-option-icon place">
                          {place.key_place ? (
                            <Landmark size={16} aria-hidden="true" />
                          ) : (
                            <MapPin size={16} aria-hidden="true" />
                          )}
                        </span>
                        <span className="search-option-copy">
                          <span className="search-option-title">
                            {place.name_zh}
                            <span className="search-option-en">{place.name_en}</span>
                          </span>
                          <span className="search-option-sub">
                            {place.key_place ? '关键地点' : '地点'} · 收录{' '}
                            {placeEventCounts.get(place.id) ?? 0} 条事件
                          </span>
                        </span>
                        <ArrowUpRight className="search-option-arrow" size={15} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}
              {results.events.length > 0 && (
                <div className="search-group" role="group" aria-label="事件">
                  <div className="search-group-title">
                    <span>事件</span>
                    <span className="search-group-count">{results.totalEvents}</span>
                  </div>
                  {results.events.map((event) => {
                    const index = flatIndex;
                    flatIndex += 1;
                    const isActive = index === activeIndex;
                    const historical = getHistoricalAffiliation(
                      event.date_start,
                      event.country,
                      event.lat,
                      event.lon,
                      event.historical_affiliation,
                    );
                    return (
                      <button
                        key={`event-${event.id}`}
                        id={`search-option-event-${event.id}`}
                        data-testid={`search-result-event-${event.id}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        tabIndex={-1}
                        className={`search-option ${isActive ? 'is-active' : ''}`}
                        onMouseDown={(eventObject) => eventObject.preventDefault()}
                        onMouseMove={() => setActiveIndex(index)}
                        onClick={() => chooseOption({ optionId: '', kind: 'event', event })}
                      >
                        <span className={`search-option-icon event country-${event.country.toLowerCase()}`}>
                          <CalendarDays size={16} aria-hidden="true" />
                        </span>
                        <span className="search-option-copy">
                          <span className="search-option-title">
                            {event.title_zh}
                            <span className="search-option-en">{event.title_en}</span>
                          </span>
                          <span className="search-option-sub">
                            {event.date_start} · {historical.label} · {historical.labelEn}
                          </span>
                        </span>
                        <ArrowUpRight className="search-option-arrow" size={15} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="search-footer">
                <span>
                  <kbd>↑</kbd>
                  <kbd>↓</kbd> 选择
                </span>
                <span>
                  <kbd>Enter</kbd> 跳转
                </span>
                <span>
                  <kbd>Esc</kbd> 关闭
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
