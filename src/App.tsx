import { AlertTriangle, CalendarDays, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutDialog } from './components/AboutDialog';
import { AtlasMap, type MapFocusPulse, type MapFocusTarget } from './components/AtlasMap';
import { BrandMark } from './components/BrandMark';
import { DetailPanel, type PlaceScope } from './components/DetailPanel';
import { LeftPanel } from './components/left/LeftPanel';
import { Timeline } from './components/Timeline';
import { TopBar } from './components/TopBar';
import { useTimeline } from './hooks/useTimeline';
import { loadBundledAtlasData } from './lib/data';
import {
  EVENT_FOCUS_DEFAULT_ENABLED,
  EVENT_FOCUS_SINGLE_ZOOM,
  findTriggeredEventGroup,
  getAutoFocusSchedule,
  getEventFocusTiming,
  getPrimaryFocusEvent,
  planEventGroupFocus,
} from './lib/eventFocus';
import type { AutoFocusPhase, EventFocusTiming } from './lib/eventFocus';
import {
  ALL_STREAM_FILTERS,
  getPlaceEventCounts,
  selectPlaceEvents,
  selectWindowEvents,
  type StreamFilters,
} from './lib/filtering';
import {
  DEFAULT_STREAM_SORT,
  getScopedEventDates,
  hasActiveStreamFilters,
  nextScopedEventDate,
  previousScopedEventDate,
  selectScopedEvents,
  selectScopedWindowEvents,
  sortStreamEvents,
  type StreamSortMode,
} from './lib/eventScope';
import {
  getPlaybackMode,
  getPlaybackTogglePlan,
  transitionPlaybackMode,
  type PlaybackMode,
} from './lib/playbackState';
import { getSnapshotYear, selectActiveTerritories, type TerritoryCollection } from './lib/historicalMap';
import {
  loadMapLayerState,
  saveMapLayerState,
  toggleMapLayer,
  type MapLayerKey,
  type MapLayerState,
} from './lib/mapLayerPreferences';
import { errorMessage, safeLog } from './lib/telemetry';
import { resolveGlobalShortcut } from './lib/shortcutRouting';
import { isAtlasControlTarget } from './lib/keyboardScope';
import type { DateJumpTarget } from './lib/searchDateJump';
import { dateToDayIndex, presetDateForYear } from './lib/time';
import type { AppInfo, AtlasData, HistoryEvent, Place } from './types/historyAtlas';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: AtlasData }
  | { status: 'error'; message: string };

type Selection =
  | { kind: 'event'; eventId: string }
  | { kind: 'place'; placeId: string }
  | null;

interface AutoFocusSession {
  token: number;
  timing: EventFocusTiming;
  eventIds: string[];
}

const EMPTY_EVENTS: HistoryEvent[] = [];
const EMPTY_PLACES: Place[] = [];

export default function App(): JSX.Element {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [reloadToken, setReloadToken] = useState(0);
  const [selection, setSelection] = useState<Selection>(null);
  const [placeScope, setPlaceScope] = useState<PlaceScope>('all');
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [eventFocusEnabled, setEventFocusEnabled] = useState(EVENT_FOCUS_DEFAULT_ENABLED);
  const [mapLayers, setMapLayers] = useState<MapLayerState>(() => loadMapLayerState());
  const [streamFilters, setStreamFilters] = useState<StreamFilters>(() => ({ ...ALL_STREAM_FILTERS }));
  const [streamSort, setStreamSort] = useState<StreamSortMode>(DEFAULT_STREAM_SORT);
  const [focusPulse, setFocusPulse] = useState<MapFocusPulse | null>(null);
  const [autoFocusPhase, setAutoFocusPhase] = useState<AutoFocusPhase>('idle');
  const [lastFocusedEventId, setLastFocusedEventId] = useState<string | null>(null);
  const [handledEventCount, setHandledEventCount] = useState(0);
  const [autoFocusGroupIds, setAutoFocusGroupIds] = useState<string[]>([]);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [searchJumpNotice, setSearchJumpNotice] = useState<string | null>(null);
  const [cameraAbortNonce, setCameraAbortNonce] = useState(0);
  const focusNonceRef = useRef(0);
  const lastScannedDayRef = useRef<number | null>(null);
  const autoFocusTokenRef = useRef(0);
  const autoFocusTimerRef = useRef<number | null>(null);
  const searchJumpNoticeTimerRef = useRef<number | null>(null);
  const autoFocusSessionRef = useRef<AutoFocusSession | null>(null);
  const handledEventIdsRef = useRef<Set<string>>(new Set());
  const eventFocusEnabledRef = useRef(eventFocusEnabled);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const aboutOpenRef = useRef(aboutOpen);
  const selectionRef = useRef<Selection>(selection);
  const loadStatusRef = useRef<LoadState['status']>(loadState.status);
  const timeline = useTimeline();
  const {
    startDate,
    endDate,
    dayIndex,
    position,
    currentDate,
    atEnd,
    playing,
    speed,
    granularity,
    pause,
    play,
    jumpToDate,
    jumpToDayIndex,
    stepYears,
    setSpeed,
    setGranularity,
  } = timeline;
  const playbackMode = getPlaybackMode(playing, autoFocusPhase);
  const playbackModeRef = useRef<PlaybackMode>(playbackMode);

  aboutOpenRef.current = aboutOpen;
  selectionRef.current = selection;
  loadStatusRef.current = loadState.status;
  eventFocusEnabledRef.current = eventFocusEnabled;
  playbackModeRef.current = playbackMode;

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
  const hasTerritorySnapshot = useMemo(
    () =>
      !data ||
      selectActiveTerritories(
        data.territories as unknown as TerritoryCollection,
        getSnapshotYear(startDate),
      ).length > 0,
    [data, startDate],
  );

  const placeById = useMemo(() => new Map(places.map((place) => [place.id, place])), [places]);
  const eventById = useMemo(() => new Map(events.map((event) => [event.id, event])), [events]);
  const placeEventCounts = useMemo(() => getPlaceEventCounts(events), [events]);
  const rawWindowEvents = useMemo(
    () => selectWindowEvents(events, startDate, endDate),
    [events, startDate, endDate],
  );
  const scopedEvents = useMemo(
    () => selectScopedEvents(events, streamFilters),
    [events, streamFilters],
  );
  const scopedWindowEvents = useMemo(
    () => selectScopedWindowEvents(events, streamFilters, startDate, endDate),
    [events, streamFilters, startDate, endDate],
  );
  const streamEvents = useMemo(
    () => sortStreamEvents(scopedWindowEvents, streamSort),
    [scopedWindowEvents, streamSort],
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
  const eventDates = useMemo(() => getScopedEventDates(events, streamFilters), [events, streamFilters]);
  const previousEventDate = useMemo(
    () => previousScopedEventDate(eventDates, currentDate),
    [currentDate, eventDates],
  );
  const nextEventDate = useMemo(
    () => nextScopedEventDate(eventDates, currentDate),
    [currentDate, eventDates],
  );

  const selectedEvent = selection?.kind === 'event' ? eventById.get(selection.eventId) ?? null : null;
  const selectedPlace = selection?.kind === 'place' ? placeById.get(selection.placeId) ?? null : null;
  const selectedEventPlace = selectedEvent ? placeById.get(selectedEvent.place_id) ?? null : null;
  const selectedEventInScopedWindow = Boolean(
    selectedEvent && scopedWindowEvents.some((event) => event.id === selectedEvent.id),
  );
  // A manual search/place-dossier selection outside the persistent filters is
  // allowed to remain visible as one pinned target; it never joins the scope,
  // counts, autoplay, or adjacent-event navigation.
  const pinnedEvent = selectedEvent && !selectedEventInScopedWindow ? selectedEvent : null;
  const streamHasActiveFilters = hasActiveStreamFilters(streamFilters);
  const selectedEventOutsideActiveFilters = Boolean(
    selectedEvent &&
      streamHasActiveFilters &&
      !scopedEvents.some((event) => event.id === selectedEvent.id),
  );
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

  useEffect(() => {
    saveMapLayerState(mapLayers);
  }, [mapLayers]);

  const handleToggleMapLayer = useCallback((key: MapLayerKey) => {
    setMapLayers((current) => toggleMapLayer(current, key));
  }, []);

  const clearAutoFocusTimer = useCallback(() => {
    if (autoFocusTimerRef.current !== null) {
      window.clearTimeout(autoFocusTimerRef.current);
      autoFocusTimerRef.current = null;
    }
  }, []);

  const cancelAutoFocus = useCallback(() => {
    autoFocusTokenRef.current += 1;
    clearAutoFocusTimer();
    const hadSession = autoFocusSessionRef.current !== null;
    autoFocusSessionRef.current = null;
    setAutoFocusPhase('idle');
    if (hadSession) {
      setFocusPulse(null);
      setAutoFocusGroupIds([]);
    }
    playbackModeRef.current = transitionPlaybackMode(playbackModeRef.current, 'autoFocusCancelled');
  }, [clearAutoFocusTimer]);

  const resetHandledEvents = useCallback(() => {
    handledEventIdsRef.current = new Set();
    setHandledEventCount(0);
    setAutoFocusGroupIds([]);
  }, []);

  const applyStreamFilters = useCallback(
    (nextFilters: StreamFilters) => {
      const unchanged =
        nextFilters.country === streamFilters.country &&
        nextFilters.category === streamFilters.category &&
        nextFilters.importance === streamFilters.importance;
      if (unchanged) return;
      // Scope changes are an explicit interruption: cancel any flight/flash
      // and lock playback in the user's hands. Only an explicit Play/Space may
      // resume under the new scope.
      cancelAutoFocus();
      playbackModeRef.current = 'userPaused';
      pause();
      setFocusPulse(null);
      resetHandledEvents();
      lastScannedDayRef.current = null;
      const nextVisible = selectScopedWindowEvents(events, nextFilters, startDate, endDate);
      setSelection((current) =>
        current?.kind === 'event' && !nextVisible.some((event) => event.id === current.eventId)
          ? null
          : current,
      );
      setStreamFilters(nextFilters);
    },
    [cancelAutoFocus, endDate, events, pause, resetHandledEvents, startDate, streamFilters],
  );

  const handleClearStreamFilters = useCallback(() => {
    applyStreamFilters({ ...ALL_STREAM_FILTERS });
  }, [applyStreamFilters]);

  const scheduleAutoFocusStep = useCallback(
    (token: number, delayMs: number, step: () => void) => {
      clearAutoFocusTimer();
      autoFocusTimerRef.current = window.setTimeout(() => {
        autoFocusTimerRef.current = null;
        if (autoFocusTokenRef.current !== token) return;
        step();
      }, Math.max(0, delayMs));
    },
    [clearAutoFocusTimer],
  );

  const beginAutoFocusGroup = useCallback(
    (group: HistoryEvent[]) => {
      if (playbackModeRef.current !== 'playing') return;
      const primary = getPrimaryFocusEvent(group);
      const plan = planEventGroupFocus(group);
      if (!primary || !plan) return;
      const nextMode = transitionPlaybackMode(playbackModeRef.current, 'autoFocusStart');
      if (nextMode !== 'autoFocusPaused') return;
      const orderedGroup = [primary, ...group.filter((event) => event.id !== primary.id)];
      const timing = getEventFocusTiming(speed);
      const [flyingPhase, flashingPhase, dwellingPhase] = getAutoFocusSchedule(timing).phases;
      const token = autoFocusTokenRef.current + 1;
      autoFocusTokenRef.current = token;
      clearAutoFocusTimer();
      autoFocusSessionRef.current = { token, timing, eventIds: orderedGroup.map((event) => event.id) };
      playbackModeRef.current = nextMode;

      // Record every member of the day before any flight/timer starts. This is
      // intentionally earlier than auto-resume: a cancelled emphasis is also
      // already handled and can never retrigger while sitting on its date.
      for (const event of orderedGroup) handledEventIdsRef.current.add(event.id);
      setHandledEventCount(handledEventIdsRef.current.size);
      setLastFocusedEventId(primary.id);
      setAutoFocusGroupIds(orderedGroup.map((event) => event.id));
      setAutoFocusPhase('flying');
      setFocusPulse(null);
      setSelection({ kind: 'event', eventId: primary.id });

      focusNonceRef.current += 1;
      const nonce = focusNonceRef.current;
      setFocusTarget({
        kind: plan.kind,
        lat: plan.lat,
        lon: plan.lon,
        ...(plan.zoom === undefined ? {} : { zoom: plan.zoom }),
        ...(plan.bounds === undefined ? {} : { bounds: plan.bounds }),
        ...(plan.padding === undefined ? {} : { padding: plan.padding }),
        ...(plan.maxZoom === undefined ? {} : { maxZoom: plan.maxZoom }),
        nonce,
        durationMs: timing.flyMs,
      });

      scheduleAutoFocusStep(token, flyingPhase.endsAtMs, () => {
        if (autoFocusSessionRef.current?.token !== token || playbackModeRef.current !== 'autoFocusPaused') return;
        setAutoFocusPhase('flashing');
        setFocusPulse({
          events: orderedGroup.map((event) => ({ eventId: event.id, placeId: event.place_id })),
          nonce,
          flashCycleMs: timing.flashCycleMs,
          cycles: timing.flashCycles,
        });
        scheduleAutoFocusStep(token, flashingPhase.endsAtMs - flashingPhase.startsAtMs, () => {
          if (autoFocusSessionRef.current?.token !== token || playbackModeRef.current !== 'autoFocusPaused') return;
          setAutoFocusPhase('dwelling');
          setFocusPulse(null);
          scheduleAutoFocusStep(token, dwellingPhase.endsAtMs - dwellingPhase.startsAtMs, () => {
            const session = autoFocusSessionRef.current;
            if (autoFocusTokenRef.current !== token || session?.token !== token) return;
            if (!eventFocusEnabledRef.current) return;
            if (playbackModeRef.current !== 'autoFocusPaused') return;
            const resumedMode = transitionPlaybackMode(playbackModeRef.current, 'autoFocusResume');
            if (resumedMode !== 'playing') return;
            autoFocusSessionRef.current = null;
            autoFocusTimerRef.current = null;
            playbackModeRef.current = resumedMode;
            setAutoFocusPhase('idle');
            // All event ids were recorded above, before any timer was armed.
            if (!play()) playbackModeRef.current = 'userPaused';
          });
        });
      });
    },
    [clearAutoFocusTimer, scheduleAutoFocusStep, speed, play],
  );

  const startManualEventFocus = useCallback(
    (event: HistoryEvent) => {
      pause();
      playbackModeRef.current = 'userPaused';
      const timing = getEventFocusTiming(speed);
      const nonce = moveMapTo(event.lat, event.lon, EVENT_FOCUS_SINGLE_ZOOM, timing.flyMs);
      setSelection({ kind: 'event', eventId: event.id });
      setFocusPulse({
        events: [{ eventId: event.id, placeId: event.place_id }],
        nonce,
        flashCycleMs: timing.flashCycleMs,
        cycles: timing.flashCycles,
      });
    },
    [moveMapTo, pause, speed],
  );

  const startManualDateFocus = useCallback(
    (group: HistoryEvent[]) => {
      pause();
      playbackModeRef.current = 'userPaused';
      const primary = getPrimaryFocusEvent(group);
      const plan = planEventGroupFocus(group);
      if (!primary || !plan) return;
      const orderedGroup = [primary, ...group.filter((event) => event.id !== primary.id)];
      const timing = getEventFocusTiming(speed);
      focusNonceRef.current += 1;
      const nonce = focusNonceRef.current;
      setAutoFocusPhase('idle');
      setAutoFocusGroupIds([]);
      setLastFocusedEventId(primary.id);
      setSelection({ kind: 'event', eventId: primary.id });
      setFocusTarget({
        kind: plan.kind,
        lat: plan.lat,
        lon: plan.lon,
        ...(plan.zoom === undefined ? {} : { zoom: plan.zoom }),
        ...(plan.bounds === undefined ? {} : { bounds: plan.bounds }),
        ...(plan.padding === undefined ? {} : { padding: plan.padding }),
        ...(plan.maxZoom === undefined ? {} : { maxZoom: plan.maxZoom }),
        nonce,
        durationMs: timing.flyMs,
      });
      if (eventFocusEnabled) {
        setFocusPulse({
          events: orderedGroup.map((event) => ({ eventId: event.id, placeId: event.place_id })),
          nonce,
          flashCycleMs: timing.flashCycleMs,
          cycles: timing.flashCycles,
        });
      } else {
        setFocusPulse(null);
      }
    },
    [eventFocusEnabled, pause, speed],
  );

  const handleSelectEvent = useCallback(
    (event: HistoryEvent) => {
      cancelAutoFocus();
      if (eventFocusEnabled) {
        startManualEventFocus(event);
        return;
      }
      setSelection({ kind: 'event', eventId: event.id });
      moveMapTo(event.lat, event.lon, 5.7);
    },
    [cancelAutoFocus, eventFocusEnabled, moveMapTo, startManualEventFocus],
  );

  const handleSelectPlace = useCallback(
    (place: Place) => {
      cancelAutoFocus();
      setPlaceScope('all');
      setFocusPulse(null);
      setSelection({ kind: 'place', placeId: place.id });
      moveMapTo(place.lat, place.lon, 6);
    },
    [cancelAutoFocus, moveMapTo],
  );

  const handleSearchSelectEvent = useCallback(
    (event: HistoryEvent) => {
      cancelAutoFocus();
      playbackModeRef.current = transitionPlaybackMode(playbackModeRef.current, 'manualNavigation');
      resetHandledEvents();
      jumpToDate(event.date_start);
      if (eventFocusEnabled) {
        startManualEventFocus(event);
        return;
      }
      setSelection({ kind: 'event', eventId: event.id });
      moveMapTo(event.lat, event.lon, 6);
    },
    [cancelAutoFocus, eventFocusEnabled, jumpToDate, moveMapTo, resetHandledEvents, startManualEventFocus],
  );

  const handleSearchDateJump = useCallback(
    (target: DateJumpTarget) => {
      // A pure time lookup owns only the timeline. Cancel any active focus
      // flight/emphasis, clear the previous selection and lock playback until
      // the user explicitly interacts again.
      cancelAutoFocus();
      playbackModeRef.current = 'userPaused';
      pause();
      resetHandledEvents();
      lastScannedDayRef.current = null;
      setFocusPulse(null);
      setFocusTarget(null);
      setLastFocusedEventId(null);
      setSelection(null);
      setCameraAbortNonce((value) => value + 1);
      setGranularity(target.granularity);
      jumpToDate(target.date);
      setSearchJumpNotice(`已跳转到 ${target.label}`);
      if (searchJumpNoticeTimerRef.current !== null) {
        window.clearTimeout(searchJumpNoticeTimerRef.current);
      }
      searchJumpNoticeTimerRef.current = window.setTimeout(() => {
        searchJumpNoticeTimerRef.current = null;
        setSearchJumpNotice(null);
      }, 3200);
    },
    [cancelAutoFocus, jumpToDate, pause, resetHandledEvents, setGranularity],
  );

  const handleJumpToYear = useCallback(
    (year: number) => {
      cancelAutoFocus();
      playbackModeRef.current = transitionPlaybackMode(playbackModeRef.current, 'manualNavigation');
      resetHandledEvents();
      lastScannedDayRef.current = null;
      const yearStart = presetDateForYear(year);
      // Presets always land on January 1 while preserving the chosen
      // granularity: year -> that natural year, month -> January, day -> Jan 1.
      jumpToDate(yearStart);
    },
    [cancelAutoFocus, jumpToDate, resetHandledEvents],
  );

  const handleTogglePlay = useCallback(() => {
    const plan = getPlaybackTogglePlan(playbackModeRef.current);
    cancelAutoFocus();
    playbackModeRef.current = plan.nextMode;
    if (plan.timelineCommand === 'play') {
      if (atEnd) {
        // End-of-range is terminal and never loops back to 1600.
        playbackModeRef.current = 'userPaused';
        return;
      }
      lastScannedDayRef.current = eventFocusEnabled ? dayIndex : null;
      play();
      return;
    }
    pause();
  }, [atEnd, cancelAutoFocus, dayIndex, eventFocusEnabled, pause, play]);

  const handleEventFocusChange = useCallback(
    (enabled: boolean) => {
      setEventFocusEnabled(enabled);
      if (!enabled) {
        cancelAutoFocus();
        setFocusPulse(null);
        lastScannedDayRef.current = null;
      } else {
        lastScannedDayRef.current = playbackModeRef.current === 'playing' ? dayIndex : null;
      }
    },
    [cancelAutoFocus, dayIndex],
  );

  const handleSeek = useCallback(
    (nextDayIndex: number) => {
      cancelAutoFocus();
      playbackModeRef.current = transitionPlaybackMode(playbackModeRef.current, 'manualNavigation');
      resetHandledEvents();
      lastScannedDayRef.current = null;
      jumpToDayIndex(nextDayIndex);
    },
    [cancelAutoFocus, jumpToDayIndex, resetHandledEvents],
  );

  const handleStepYear = useCallback(
    (deltaYears: number) => {
      cancelAutoFocus();
      playbackModeRef.current = transitionPlaybackMode(playbackModeRef.current, 'manualNavigation');
      resetHandledEvents();
      lastScannedDayRef.current = null;
      stepYears(deltaYears);
    },
    [cancelAutoFocus, resetHandledEvents, stepYears],
  );

  const handleNavigateEvent = useCallback(
    (direction: 'previous' | 'next') => {
      const targetDate = direction === 'previous' ? previousEventDate : nextEventDate;
      if (!targetDate) return;
      cancelAutoFocus();
      playbackModeRef.current = 'userPaused';
      resetHandledEvents();
      lastScannedDayRef.current = null;
      jumpToDate(targetDate);
      startManualDateFocus(scopedEvents.filter((event) => event.date_start === targetDate));
    },
    [
      cancelAutoFocus,
      jumpToDate,
      nextEventDate,
      previousEventDate,
      resetHandledEvents,
      scopedEvents,
      startManualDateFocus,
    ],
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
    const group = findTriggeredEventGroup(scopedEvents, previous, dayIndex, handledEventIdsRef.current);
    if (group.length === 0) {
      lastScannedDayRef.current = dayIndex;
      return;
    }
    lastScannedDayRef.current = dateToDayIndex(group[0].date_start);
    jumpToDate(group[0].date_start);
    beginAutoFocusGroup(group);
  }, [beginAutoFocusGroup, dayIndex, eventFocusEnabled, jumpToDate, playing, scopedEvents]);

  useEffect(() => {
    if (!focusPulse) return;
    const timeout = window.setTimeout(() => {
      setFocusPulse((current) => (current?.nonce === focusPulse.nonce ? null : current));
    }, focusPulse.flashCycleMs * focusPulse.cycles + 80);
    return () => window.clearTimeout(timeout);
  }, [focusPulse]);

  useEffect(
    () => () => {
      autoFocusTokenRef.current += 1;
      clearAutoFocusTimer();
      if (searchJumpNoticeTimerRef.current !== null) {
        window.clearTimeout(searchJumpNoticeTimerRef.current);
      }
      autoFocusSessionRef.current = null;
    },
    [clearAutoFocusTimer],
  );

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
    cancelAutoFocus();
    resetHandledEvents();
    setLastFocusedEventId(null);
    setSelection(null);
    setFocusPulse(null);
    lastScannedDayRef.current = null;
    setAboutOpen(false);
    setReloadToken((value) => value + 1);
  }, [cancelAutoFocus, resetHandledEvents]);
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
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const eventTarget = event.target instanceof Element ? event.target : null;
      // The focused element is authoritative (the capture listener may see a
      // window/body event target); fall back to event.target for synthetic
      // dispatch and initial focus before activeElement settles.
      const focusTarget = active && active !== document.body ? active : (eventTarget ?? active);
      const controlTarget = isAtlasControlTarget(focusTarget);
      if (event.key === 'Escape') {
        const controlOwnsEscape = Boolean(
          eventTarget?.closest(
            '[data-atlas-menu-open="true"], [data-atlas-keyboard-scope="control"][data-atlas-key-dock-open="true"]',
          ),
        );
        // An open SelectMenu or expanded key-dock handles Escape itself and
        // returns focus before the global detail/about Escape path may run.
        if (controlTarget && controlOwnsEscape) return;
        if (aboutOpenRef.current) {
          setAboutOpen(false);
          return;
        }
        if (selectionRef.current) setSelection(null);
        return;
      }
      if (aboutOpenRef.current) return;
      if (loadStatusRef.current !== 'ready') return;
      // Left-panel/search controls own Space, arrows and WASD; do not map
      // them to playback, year stepping, event navigation or camera movement.
      if (controlTarget) return;
      const route = resolveGlobalShortcut(event, focusTarget);
      if (route.preventDefault) event.preventDefault();
      switch (route.action) {
        case 'play-pause':
          handleTogglePlay();
          break;
        case 'previous-event':
        case 'next-event':
          handleNavigateEvent(route.action === 'previous-event' ? 'previous' : 'next');
          break;
        case 'previous-year':
        case 'next-year':
          handleStepYear(route.action === 'next-year' ? 1 : -1);
          break;
        case 'focus-search':
          searchInputRef.current?.focus();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleNavigateEvent, handleStepYear, handleTogglePlay]);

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
    <div
      className="app-shell"
      data-testid="app-root"
      data-playback-mode={playbackMode}
      data-auto-focus-phase={autoFocusPhase}
      data-last-focused-event={lastFocusedEventId ?? ''}
      data-handled-event-count={handledEventCount}
      data-auto-focus-group-ids={autoFocusGroupIds.join(',')}
    >
      <TopBar
        events={events}
        places={places}
        placeEventCounts={placeEventCounts}
        seedCount={stats.seedCount}
        verifiedCount={stats.verifiedCount}
        searchInputRef={searchInputRef}
        onSelectEvent={handleSearchSelectEvent}
        onSelectPlace={handleSelectPlace}
        onJumpToDate={handleSearchDateJump}
        onOpenAbout={handleOpenAbout}
      />
      {searchJumpNotice && (
        <div className="search-jump-toast" data-testid="search-jump-toast" role="status" aria-live="polite">
          <CalendarDays size={14} aria-hidden="true" />
          <span>{searchJumpNotice}</span>
        </div>
      )}

      <div className="workspace">
        <LeftPanel
          events={streamEvents}
          rawWindowCount={rawWindowEvents.length}
          filters={streamFilters}
          sortMode={streamSort}
          onSortChange={setStreamSort}
          onFiltersChange={applyStreamFilters}
          onClearFilters={handleClearStreamFilters}
          windowStart={startDate}
          windowEnd={endDate}
          placeById={placeById}
          selectedEventId={selectedEvent?.id ?? null}
          onSelectEvent={handleSelectEvent}
          onNextEvent={() => handleNavigateEvent('next')}
          canNextEvent={nextEventDate !== null}
          mapLayers={mapLayers}
          onToggleMapLayer={handleToggleMapLayer}
          hasTerritorySnapshot={hasTerritorySnapshot}
        />
        <section className="stage-area" aria-label="地图与详情">
          <AtlasMap
            data={data as AtlasData}
            windowEvents={scopedWindowEvents}
            pinnedEvent={pinnedEvent}
            selectedEventId={selectedEvent?.id ?? null}
            selectedPlaceId={selectedPlace?.id ?? null}
            focusTarget={focusTarget}
            focusPulse={focusPulse}
            focusPhase={autoFocusPhase}
            cameraAbortNonce={cameraAbortNonce}
            mapLayers={mapLayers}
            keyboardPanEnabled={!aboutOpen}
            seedCount={stats.seedCount}
            displayStartDate={startDate}
            onSelectEvent={handleSelectEvent}
            onSelectPlace={handleSelectPlace}
            onOpenSource={handleOpenSource}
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
              eventOutsideScope={selectedEventOutsideActiveFilters}
              onClearStreamFilters={handleClearStreamFilters}
            />
          )}
        </section>
      </div>

      <Timeline
        dayIndex={dayIndex}
        position={position}
        currentDate={currentDate}
        atEnd={atEnd}
        playbackMode={playbackMode}
        speed={speed}
        granularity={granularity}
        eventFocusEnabled={eventFocusEnabled}
        canPreviousEvent={previousEventDate !== null}
        canNextEvent={nextEventDate !== null}
        eventScopeFiltered={streamHasActiveFilters}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onSpeedChange={setSpeed}
        onGranularityChange={setGranularity}
        onJumpToYear={handleJumpToYear}
        onPreviousEvent={() => handleNavigateEvent('previous')}
        onNextEvent={() => handleNavigateEvent('next')}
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
