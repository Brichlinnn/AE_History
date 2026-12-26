import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DAYS_PER_YEAR,
  DEFAULT_DAY_INDEX,
  MAX_DAY_INDEX,
  clampDayIndex,
  dateToDayIndex,
  dayIndexToDate,
  getTimelineWindow,
  shiftIsoDateByYears,
  type Granularity,
  type PlaybackSpeed,
} from '../lib/time';

export interface TimelineController {
  dayIndex: number;
  startDate: string;
  endDate: string;
  windowDays: number;
  playing: boolean;
  speed: PlaybackSpeed;
  granularity: Granularity;
  setSpeed: (speed: PlaybackSpeed) => void;
  setGranularity: (granularity: Granularity) => void;
  play: () => void;
  togglePlay: () => void;
  pause: () => void;
  jumpToDate: (date: string) => void;
  jumpToDayIndex: (dayIndex: number) => void;
  stepYears: (deltaYears: number) => void;
}

/**
 * Continuous playback is stored as a fractional day position. The visible
 * window is always computed from the committed day; pausing stops the clock
 * and therefore freezes the window on which all event filters depend.
 */
export function useTimeline(): TimelineController {
  const [dayPosition, setDayPosition] = useState(DEFAULT_DAY_INDEX);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [granularity, setGranularity] = useState<Granularity>('year');
  const positionRef = useRef(dayPosition);
  const playingRef = useRef(playing);

  const commitPosition = useCallback((nextPosition: number) => {
    const clamped = Math.min(MAX_DAY_INDEX, Math.max(0, nextPosition));
    positionRef.current = clamped;
    setDayPosition(clamped);
  }, []);

  const pause = useCallback(() => {
    if (!playingRef.current) {
      setDayPosition(positionRef.current);
      return;
    }
    playingRef.current = false;
    setDayPosition(positionRef.current);
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let animationFrame = 0;
    let lastTimestamp = performance.now();
    let lastCommit = lastTimestamp;
    const tick = (now: number) => {
      const elapsedSeconds = Math.min(Math.max((now - lastTimestamp) / 1000, 0), 0.2);
      lastTimestamp = now;
      const next = Math.min(MAX_DAY_INDEX, positionRef.current + elapsedSeconds * speed * DAYS_PER_YEAR);
      positionRef.current = next;
      const reachedEnd = next >= MAX_DAY_INDEX;
      if (reachedEnd || now - lastCommit >= 30) {
        lastCommit = now;
        setDayPosition(next);
      }
      if (reachedEnd) {
        playingRef.current = false;
        setPlaying(false);
        return;
      }
      animationFrame = requestAnimationFrame(tick);
    };
    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, [playing, speed]);

  const play = useCallback(() => {
    if (playingRef.current) return;
    if (positionRef.current >= MAX_DAY_INDEX - 0.001) {
      positionRef.current = 0;
      setDayPosition(0);
    } else {
      setDayPosition(positionRef.current);
    }
    playingRef.current = true;
    setPlaying(true);
  }, []);

  const togglePlay = useCallback(() => {
    if (playingRef.current) pause();
    else play();
  }, [pause, play]);

  const jumpToDate = useCallback(
    (date: string) => {
      playingRef.current = false;
      setPlaying(false);
      commitPosition(dateToDayIndex(date));
    },
    [commitPosition],
  );

  const jumpToDayIndex = useCallback(
    (dayIndex: number) => {
      playingRef.current = false;
      setPlaying(false);
      commitPosition(clampDayIndex(dayIndex));
    },
    [commitPosition],
  );

  const stepYears = useCallback(
    (deltaYears: number) => {
      playingRef.current = false;
      setPlaying(false);
      const currentStartIndex = clampDayIndex(Math.floor(positionRef.current + 1e-9));
      const shiftedDate = shiftIsoDateByYears(dayIndexToDate(currentStartIndex), deltaYears);
      commitPosition(dateToDayIndex(shiftedDate));
    },
    [commitPosition],
  );

  const dayIndex = clampDayIndex(Math.floor(dayPosition + 1e-9));
  const timelineWindow = useMemo(
    () => getTimelineWindow(dayIndex, granularity),
    [dayIndex, granularity],
  );

  return {
    dayIndex,
    startDate: timelineWindow.startDate,
    endDate: timelineWindow.endDate,
    windowDays: timelineWindow.windowDays,
    playing,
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
