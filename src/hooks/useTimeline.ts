import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_DAY_INDEX,
  MAX_DAY_INDEX,
  advanceTimelinePosition,
  clampDayIndex,
  clampDayPosition,
  dateToDayIndex,
  dayIndexToDate,
  getTimelineWindow,
  shiftIsoDateByYears,
  snapDayIndexToNaturalUnit,
  snapIsoDateToNaturalUnit,
  type Granularity,
  type PlaybackSpeed,
} from '../lib/time';

export interface TimelineController {
  dayIndex: number;
  /** Continuous UTC day position (fractional day); diagnostic + speed tests. */
  position: number;
  /** UTC anchor date (YYYY-MM-DD) of the natural window; fractional progress is internal. */
  currentDate: string;
  startDate: string;
  endDate: string;
  windowDays: number;
  playing: boolean;
  atEnd: boolean;
  speed: PlaybackSpeed;
  granularity: Granularity;
  setSpeed: (speed: PlaybackSpeed) => void;
  setGranularity: (granularity: Granularity) => void;
  play: () => boolean;
  togglePlay: () => void;
  pause: () => void;
  jumpToDate: (date: string) => void;
  /** Slider seek: snaps the requested day to the current natural-unit start. */
  jumpToDayIndex: (dayIndex: number) => void;
  stepYears: (deltaYears: number) => void;
}

/**
 * Playback is a continuous UTC day position. The displayed natural unit
 * (year/month/day) is derived from its floor date; the window only changes
 * when that anchor crosses a natural boundary. Pausing leaves the anchor
 * untouched and freezes the window (and therefore all event filters).
 */
export function useTimeline(): TimelineController {
  const [dayPosition, setDayPosition] = useState(DEFAULT_DAY_INDEX);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeedState] = useState<PlaybackSpeed>(1);
  const [granularity, setGranularityState] = useState<Granularity>('year');
  const positionRef = useRef(dayPosition);
  const playingRef = useRef(playing);
  const speedRef = useRef<PlaybackSpeed>(speed);
  const granularityRef = useRef<Granularity>(granularity);

  const commitPosition = useCallback((nextPosition: number) => {
    const clamped = clampDayPosition(nextPosition);
    positionRef.current = clamped;
    setDayPosition(clamped);
  }, []);

  const setSpeed = useCallback((nextSpeed: PlaybackSpeed) => {
    speedRef.current = nextSpeed;
    setSpeedState(nextSpeed);
  }, []);

  // Granularity is both the visible natural window and the playback speed
  // unit. Switching snaps the *anchor* to the start of the chosen unit while
  // keeping playback running (unless the caller explicitly paused it).
  const setGranularity = useCallback((nextGranularity: Granularity) => {
    if (nextGranularity === granularityRef.current) return;
    granularityRef.current = nextGranularity;
    setGranularityState(nextGranularity);
    const anchorIndex = clampDayIndex(Math.floor(positionRef.current + 1e-9));
    const snappedDate = snapIsoDateToNaturalUnit(
      dayIndexToDate(anchorIndex),
      nextGranularity,
    );
    const snappedPosition = dateToDayIndex(snappedDate);
    positionRef.current = snappedPosition;
    setDayPosition(snappedPosition);
  }, []);

  const pause = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    setDayPosition(positionRef.current);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let animationFrame = 0;
    let lastTimestamp = performance.now();
    let lastCommit = lastTimestamp;
    const tick = (now: number) => {
      // pause()/jumpToDate()/jumpToDayIndex() flip this ref synchronously; a
      // frame already queued from the previous React render must not advance
      // the anchor after the user paused or an auto-focus snap occurred.
      if (!playingRef.current) return;
      // advanceTimelinePosition caps this delta at 100ms, so background-tab
      // throttling, window blur or a slow frame can never accumulate a jump.
      const elapsedSeconds = Math.max((now - lastTimestamp) / 1000, 0);
      lastTimestamp = now;
      const next = advanceTimelinePosition(
        positionRef.current,
        elapsedSeconds,
        speedRef.current,
        granularityRef.current,
      );
      positionRef.current = next;
      const reachedEnd = next >= MAX_DAY_INDEX - 1e-9;
      if (reachedEnd || now - lastCommit >= 30) {
        lastCommit = now;
        setDayPosition(next);
      }
      if (reachedEnd) {
        // End-of-range is terminal: stay at 2025-12-31 for the ending notice;
        // the next explicit play attempt at the end is a no-op (never wraps).
        positionRef.current = MAX_DAY_INDEX;
        playingRef.current = false;
        setDayPosition(MAX_DAY_INDEX);
        setPlaying(false);
        return;
      }
      animationFrame = requestAnimationFrame(tick);
    };
    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
    // Speed and granularity are read through refs so changing them while
    // playing continues the same loop without a time jump or reset.
  }, [playing]);

  const play = useCallback((): boolean => {
    if (playingRef.current) return true;
    const current = clampDayPosition(positionRef.current);
    if (current >= MAX_DAY_INDEX - 1e-9) {
      positionRef.current = MAX_DAY_INDEX;
      playingRef.current = false;
      setDayPosition(MAX_DAY_INDEX);
      setPlaying(false);
      return false;
    }
    positionRef.current = current;
    setDayPosition(current);
    playingRef.current = true;
    setPlaying(true);
    return true;
  }, []);

  const togglePlay = useCallback(() => {
    if (playingRef.current) pause();
    else play();
  }, [pause, play]);

  const jumpToDate = useCallback(
    (date: string) => {
      playingRef.current = false;
      setPlaying(false);
      // Event/navigation jumps use the exact date; the natural window is
      // computed around it for the current granularity.
      commitPosition(dateToDayIndex(date));
    },
    [commitPosition],
  );

  const jumpToDayIndex = useCallback(
    (dayIndex: number) => {
      playingRef.current = false;
      setPlaying(false);
      commitPosition(snapDayIndexToNaturalUnit(clampDayIndex(dayIndex), granularityRef.current));
    },
    [commitPosition],
  );

  const stepYears = useCallback(
    (deltaYears: number) => {
      playingRef.current = false;
      setPlaying(false);
      const anchor = clampDayIndex(Math.floor(positionRef.current + 1e-9));
      const shiftedDate = shiftIsoDateByYears(dayIndexToDate(anchor), deltaYears);
      commitPosition(dateToDayIndex(shiftedDate));
    },
    [commitPosition],
  );

  const dayIndex = clampDayIndex(Math.floor(dayPosition + 1e-9));
  const timelineWindow = useMemo(
    () => getTimelineWindow(dayIndex, granularity),
    [dayIndex, granularity],
  );
  const currentDate = dayIndexToDate(dayIndex);

  return {
    dayIndex,
    position: dayPosition,
    currentDate,
    startDate: timelineWindow.startDate,
    endDate: timelineWindow.endDate,
    windowDays: timelineWindow.windowDays,
    playing,
    atEnd: dayIndex >= MAX_DAY_INDEX,
    speed,
    granularity,
    setSpeed,
    setGranularity,
    play,
    togglePlay,
    pause,
    jumpToDate,
    jumpToDayIndex,
    stepYears,
  };
}
