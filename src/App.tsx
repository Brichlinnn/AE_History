import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutDialog } from './components/AboutDialog';
import { AtlasMap, type MapFocusPulse, type MapFocusTarget } from './components/AtlasMap';
import { BrandMark } from './components/BrandMark';
import { DetailPanel, type PlaceScope } from './components/DetailPanel';
import { EventStream } from './components/EventStream';
import { Timeline } from './components/Timeline';
import { TopBar } from './components/TopBar';
import { useTimeline } from './hooks/useTimeline';
import { loadBundledAtlasData } from './lib/data';
import {
  EVENT_FOCUS_DEFAULT_ENABLED,
  EVENT_FOCUS_ZOOM,
  findTriggeredEvent,
  getEventFocusTiming,
} from './lib/eventFocus';
import {
  getPlaceEventCounts,
  selectPlaceEvents,
  selectStreamEvents,
  selectWindowEvents,
} from './lib/filtering';
import { errorMessage, safeLog } from './lib/telemetry';
import { dateToDayIndex, getTimelineWindow, presetDateForYear } from './lib/time';
import type { AppInfo, AtlasData, HistoryEvent, Place } from './types/historyAtlas';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: AtlasData }
  | { status: 'error'; message: string };

type Selection =
  | { kind: 'event'; eventId: string }
  | { kind: 'place'; placeId: string }
  | null;

const EMPTY_EVENTS: HistoryEvent[] = [];
const EMPTY_PLACES: Place[] = [];

export default function App(): JSX.Element {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [reloadToken, setReloadToken] = useState(0);
  const [selection, setSelection] = useState<Selection>(null);
  const [placeScope, setPlaceScope] = useState<PlaceScope>('all');
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [eventFocusEnabled, setEventFocusEnabled] = useState(EVENT_FOCUS_DEFAULT_ENABLED);
  const [focusPulse, setFocusPulse] = useState<MapFocusPulse | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const focusNonceRef = useRef(0);
  const lastScannedDayRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const aboutOpenRef = useRef(aboutOpen);
  const selectionRef = useRef<Selection>(selection);
  const loadStatusRef = useRef<LoadState['status']>(loadState.status);
  const timeline = useTimeline();
  const {
    startDate,
    endDate,
    dayIndex,
    playing,
    speed,
    granularity,
    pause,
    togglePlay,
    jumpToDate,
    jumpToDayIndex,
    stepYears,
    setSpeed,
    setGranularity,
  } = timeline;

  aboutOpenRef.current = aboutOpen;
  selectionRef.current = selection;
  loadStatusRef.current = loadState.status;

  useEffect(() => {
    let cancelled = false;
    setLoadState({ status: 'loading' });
    loadBundledAtlasData()
      .then((data) => {
        if (cancelled) return;
        safeLog('info', 'data', 'Atlas data loaded', {
          events: data.events.length,
          places: data.places.length,
          keyPlaces: data.keyPlaces.length,
        });
        setLoadState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = errorMessage(error);
        safeLog('error', 'data', 'Failed to load atlas data', { message });
        setLoadState({ status: 'error', message });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  useEffect(() => {
    let active = true;
    const bridge = window.historyAtlas;
    if (!bridge || typeof bridge.getAppInfo !== 'function') return;
    bridge
      .getAppInfo()
      .then((info) => {
        if (active) setAppInfo(info);
      })
      .catch((error: unknown) => {
        safeLog('warn', 'app-info', 'Could not read application info', { message: errorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const data = loadState.status === 'ready' ? loadState.data : null;
  const events = data ? data.events : EMPTY_EVENTS;
  const places = data ? data.places : EMPTY_PLACES;

  const placeById = useMemo(() => new Map(places.map((place) => [place.id, place])), [places]);
  const eventById = useMemo(() => new Map(events.map((event) => [event.id, event])), [events]);
  const placeEventCounts = useMemo(() => getPlaceEventCounts(events), [events]);
  const windowEvents = useMemo(
    () => selectWindowEvents(events, startDate, endDate),
    [events, startDate, endDate],
  );
  const streamEvents = useMemo(
    () => selectStreamEvents(events, startDate, endDate),
    [events, startDate, endDate],
  );
  const highlightedPlaceIds = useMemo(
    () => new Set(windowEvents.map((event) => event.place_id)),
    [windowEvents],
  );

  const stats = useMemo(() => {
    let seedCount = 0;
    let verifiedCount = 0;
    let earliest: string | null = null;
    let latest: string | null = null;
    for (const event of events) {
      if (event.source_status === 'seed') seedCount += 1;
      else verifiedCount += 1;
      if (earliest === null || event.date_start < earliest) earliest = event.date_start;
      if (latest === null || event.date_start > latest) latest = event.date_start;
    }
    return { seedCount, verifiedCount, earliest, latest, totalEvents: events.length };
  }, [events]);

  const selectedEvent = selection?.kind === 'event' ? eventById.get(selection.eventId) ?? null : null;
  const selectedPlace = selection?.kind === 'place' ? placeById.get(selection.placeId) ?? null : null;
  const selectedEventPlace = selectedEvent ? placeById.get(selectedEvent.place_id) ?? null : null;
  const placeEventsAll = useMemo(
    () => (selectedPlace ? selectPlaceEvents(events, selectedPlace.id) : []),
    [events, selectedPlace],
  );
  const placeEventsInWindow = useMemo(
    () =>
      selectedPlace
        ? selectPlaceEvents(events, selectedPlace.id, { startDate, endDate })
        : [],
    [events, selectedPlace, startDate, endDate],
  );

  const moveMapTo = useCallback((lat: number, lon: number, zoom = 5.6, durationMs?: number) => {
    focusNonceRef.current += 1;
    const nonce = focusNonceRef.current;
    setFocusTarget({
      lat,
      lon,
      zoom,
      nonce,
      ...(durationMs === undefined ? {} : { durationMs }),
    });
    return nonce;
  }, []);

  const startEventFocus = useCallback(
    (event: HistoryEvent) => {
      pause();
      const timing = getEventFocusTiming(speed);
      const nonce = moveMapTo(event.lat, event.lon, EVENT_FOCUS_ZOOM, timing.panMs);
      setSelection({ kind: 'event', eventId: event.id });
      setFocusPulse({
        eventId: event.id,
        placeId: event.place_id,
        nonce,
        flashCycleMs: timing.flashCycleMs,
        cycles: timing.flashCycles,
      });
    },
    [moveMapTo, pause, speed],
  );

  const handleSelectEvent = useCallback(
    (event: HistoryEvent) => {
      if (eventFocusEnabled) {
        startEventFocus(event);
        return;
      }
      setSelection({ kind: 'event', eventId: event.id });
      moveMapTo(event.lat, event.lon, 5.7);
    },
    [eventFocusEnabled, moveMapTo, startEventFocus],
  );

  const handleSelectPlace = useCallback(
    (place: Place) => {
      setPlaceScope('all');
      setFocusPulse(null);
      setSelection({ kind: 'place', placeId: place.id });
      moveMapTo(place.lat, place.lon, 6);
    },
    [moveMapTo],
  );

  const handleSearchSelectEvent = useCallback(
    (event: HistoryEvent) => {
      jumpToDate(event.date_start);
      if (eventFocusEnabled) {
        startEventFocus(event);
        return;
      }
      setSelection({ kind: 'event', eventId: event.id });
      moveMapTo(event.lat, event.lon, 6);
    },
    [eventFocusEnabled, jumpToDate, moveMapTo, startEventFocus],
  );

  const handleJumpToYear = useCallback(
    (year: number) => {
      setGranularity('year');
      const yearStart = presetDateForYear(year);
      const yearWindow = getTimelineWindow(dateToDayIndex(yearStart), 'year');
      const hasEventInYearWindow = events.some(
        (event) =>
          event.date_start <= yearWindow.endDate &&
          (event.date_end ?? event.date_start) >= yearWindow.startDate,
      );
      if (hasEventInYearWindow) {
        jumpToDate(yearStart);
        return;
      }
      // A leap year's inclusive 365-day window ends on Dec 30. If that would
      // hide every event in the year (e.g. 1600), land on the year's first
      // dated event so preset years always lead to something clickable.
      const firstEventInYear = events
        .filter((event) => event.date_start.startsWith(`${year}-`))
        .sort((a, b) => {
          if (a.date_start !== b.date_start) return a.date_start < b.date_start ? -1 : 1;
          return b.importance - a.importance;
        })[0];
      jumpToDate(firstEventInYear?.date_start ?? yearStart);
    },
    [events, jumpToDate, setGranularity],
  );

  const handleTogglePlay = useCallback(() => {
    if (!playing) {
      lastScannedDayRef.current = eventFocusEnabled ? dayIndex : null;
    }
    togglePlay();
  }, [dayIndex, eventFocusEnabled, playing, togglePlay]);

  const handleEventFocusChange = useCallback(
    (enabled: boolean) => {
      setEventFocusEnabled(enabled);
      lastScannedDayRef.current = enabled && playing ? dayIndex : null;
      if (!enabled) setFocusPulse(null);
    },
    [dayIndex, playing],
  );

  useEffect(() => {
    if (!playing || !eventFocusEnabled) return;
    const previous = lastScannedDayRef.current;
    if (previous === null) {
      lastScannedDayRef.current = dayIndex;
      return;
    }
    if (dayIndex === previous) return;
    if (dayIndex < previous) {
      // Playback restarted from the end (position reset to 1600); rescan from here.
      lastScannedDayRef.current = dayIndex;
      return;
    }
    const triggered = findTriggeredEvent(events, previous, dayIndex);
    if (!triggered) {
      lastScannedDayRef.current = dayIndex;
      return;
    }
    lastScannedDayRef.current = dateToDayIndex(triggered.date_start);
    jumpToDate(triggered.date_start);
    startEventFocus(triggered);
  }, [dayIndex, eventFocusEnabled, events, jumpToDate, playing, startEventFocus]);

  useEffect(() => {
    if (!focusPulse) return;
    const timeout = window.setTimeout(() => {
      setFocusPulse((current) => (current?.nonce === focusPulse.nonce ? null : current));
    }, focusPulse.flashCycleMs * focusPulse.cycles + 80);
    return () => window.clearTimeout(timeout);
  }, [focusPulse]);

  const handleClosePanel = useCallback(() => setSelection(null), []);
  const handleOpenAbout = useCallback(() => setAboutOpen(true), []);
  const handleCloseAbout = useCallback(() => setAboutOpen(false), []);
  const handleOpenSource = useCallback(async (url: string): Promise<boolean> => {
    const bridge = window.historyAtlas;
    if (!bridge || typeof bridge.openExternal !== 'function') return false;
    try {
      const opened = await bridge.openExternal(url);
      if (!opened) safeLog('warn', 'external-link', 'Source URL was not opened', { url });
      return opened;
    } catch (error) {
      safeLog('warn', 'external-link', 'Source URL request failed', { message: errorMessage(error) });
      return false;
    }
  }, []);
  const handleRetryLoad = useCallback(() => {
    setSelection(null);
    setFocusPulse(null);
    lastScannedDayRef.current = null;
    setAboutOpen(false);
    setReloadToken((value) => value + 1);
  }, []);
  const handleRestartApp = useCallback(() => {
    try {
      window.historyAtlas?.restartApp();
    } catch (error) {
      safeLog('error', 'lifecycle', 'Restart request failed', { message: errorMessage(error) });
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.key === 'Escape') {
        if (aboutOpenRef.current) {
          setAboutOpen(false);
          return;
        }
        if (selectionRef.current) setSelection(null);
        return;
      }
      if (aboutOpenRef.current) return;
      if (loadStatusRef.current !== 'ready') return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const isTyping =
        target !== null && target.closest('input, textarea, select, [contenteditable="true"]') !== null;
      if (isTyping) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        handleTogglePlay();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        stepYears(event.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (event.key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTogglePlay, stepYears]);

  if (loadState.status === 'loading') {
    return (
      <main className="splash-screen" data-testid="loading-screen" role="status" aria-live="polite">
        <div className="splash-glow" aria-hidden="true" />
        <div className="splash-inner">
          <BrandMark size={70} />
          <div className="eyebrow splash-eyebrow">
            <span className="eyebrow-line" />
            ANGLO-AMERICAN HISTORICAL ATLAS
            <span className="eyebrow-line" />
          </div>
          <h1>英美历史地图</h1>
          <p className="splash-lede">正在展开离线地图与史料…</p>
          <div className="splash-loader" aria-hidden="true">
            <span />
          </div>
          <div className="splash-features">
            <span>Natural Earth 离线国界</span>
            <i aria-hidden="true" />
            <span>1600—2025 大西洋视角</span>
            <i aria-hidden="true" />
            <span>无需联网</span>
          </div>
        </div>
      </main>
    );
  }

  if (loadState.status === 'error') {
    return (
      <main className="fatal-screen" data-testid="error-screen" role="alert">
        <div className="fatal-glow" aria-hidden="true" />
        <section className="fatal-card">
          <div className="fatal-top">
            <BrandMark size={48} />
            <div className="eyebrow">
              <span className="eyebrow-line" />
              OFFLINE ARCHIVE · 启动诊断
            </div>
          </div>
          <div className="fatal-icon" aria-hidden="true">
            <AlertTriangle size={25} strokeWidth={1.6} />
          </div>
          <h1>离线史料加载失败</h1>
          <p className="fatal-lede">
            应用无法从安装包读取并校验内置数据。地图引擎尚未启动，你的系统与个人文件未受影响。
          </p>
          <div className="fatal-detail">
            <span>错误信息</span>
            <code>{loadState.message}</code>
          </div>
          <div className="fatal-actions">
            <button
              type="button"
              className="fatal-primary"
              data-testid="retry-load-button"
              onClick={handleRetryLoad}
            >
              <RotateCcw size={16} aria-hidden="true" />
              重新加载
            </button>
            <button
              type="button"
              className="fatal-secondary"
              data-testid="restart-app-button"
              onClick={handleRestartApp}
            >
              重新启动应用
            </button>
          </div>
          <div className="fatal-help">
            <p>如果问题持续，请检查安装是否完整，并查看诊断日志：</p>
            <code>%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log</code>
          </div>
        </section>
      </main>
    );
  }

  const hasPanel = selectedEvent !== null || selectedPlace !== null;

  return (
    <div className="app-shell" data-testid="app-root">
      <TopBar
        events={events}
        places={places}
        placeEventCounts={placeEventCounts}
        seedCount={stats.seedCount}
        verifiedCount={stats.verifiedCount}
        searchInputRef={searchInputRef}
        onSelectEvent={handleSearchSelectEvent}
        onSelectPlace={handleSelectPlace}
        onOpenAbout={handleOpenAbout}
      />

      <div className="workspace">
        <EventStream
          events={streamEvents}
          windowStart={startDate}
          windowEnd={endDate}
          placeById={placeById}
          selectedEventId={selectedEvent?.id ?? null}
          onSelectEvent={handleSelectEvent}
          onJumpToYear={handleJumpToYear}
        />
        <section className="stage-area" aria-label="地图与详情">
          <AtlasMap
            data={data as AtlasData}
            windowEvents={windowEvents}
            highlightedPlaceIds={highlightedPlaceIds}
            selectedEventId={selectedEvent?.id ?? null}
            selectedPlaceId={selectedPlace?.id ?? null}
            focusTarget={focusTarget}
            focusPulse={focusPulse}
            seedCount={stats.seedCount}
            displayStartDate={startDate}
            onSelectEvent={handleSelectEvent}
            onSelectPlace={handleSelectPlace}
          />
          {hasPanel && (
            <DetailPanel
              selectedEvent={selectedEvent}
              selectedPlace={selectedPlace}
              selectedEventPlace={selectedEventPlace}
              placeEventsAll={placeEventsAll}
              placeEventsInWindow={placeEventsInWindow}
              placeScope={placeScope}
              placeById={placeById}
              windowStart={startDate}
              windowEnd={endDate}
              onPlaceScopeChange={setPlaceScope}
              onSelectEvent={handleSelectEvent}
              onClose={handleClosePanel}
              onOpenSource={handleOpenSource}
            />
          )}
        </section>
      </div>

      <Timeline
        dayIndex={dayIndex}
        startDate={startDate}
        endDate={endDate}
        playing={playing}
        speed={speed}
        granularity={granularity}
        eventFocusEnabled={eventFocusEnabled}
        onTogglePlay={handleTogglePlay}
        onSeek={jumpToDayIndex}
        onSpeedChange={setSpeed}
        onGranularityChange={setGranularity}
        onJumpToYear={handleJumpToYear}
        onEventFocusChange={handleEventFocusChange}
      />

      <AboutDialog
        open={aboutOpen}
        appInfo={appInfo}
        stats={{
          totalEvents: stats.totalEvents,
          totalPlaces: places.length,
          keyPlaces: data ? data.keyPlaces.length : 0,
          seedCount: stats.seedCount,
          verifiedCount: stats.verifiedCount,
          earliest: stats.earliest,
          latest: stats.latest,
        }}
        onClose={handleCloseAbout}
        onOpenSource={handleOpenSource}
      />
    </div>
  );
}
