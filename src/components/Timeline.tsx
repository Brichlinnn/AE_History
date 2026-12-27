import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import {
  useRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  GRANULARITY_HINTS,
  GRANULARITY_OPTIONS,
  GRANULARITY_UNIT_LABELS,
  MAX_DAY_INDEX,
  PRESET_YEARS,
  SPEED_OPTIONS,
  formatAnchorDateZh,
  type Granularity,
  type PlaybackSpeed,
} from '../lib/time';
import { PLAYBACK_MODE_TEXT, type PlaybackMode } from '../lib/playbackState';

const SLIDER_THUMB_RADIUS_PX = 7.5;

interface TimelineProps {
  dayIndex: number;
  position: number;
  currentDate: string;
  atEnd: boolean;
  playbackMode: PlaybackMode;
  speed: PlaybackSpeed;
  granularity: Granularity;
  eventFocusEnabled: boolean;
  canPreviousEvent: boolean;
  canNextEvent: boolean;
  eventScopeFiltered?: boolean;
  onTogglePlay: () => void;
  onSeek: (dayIndex: number) => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onGranularityChange: (granularity: Granularity) => void;
  onJumpToYear: (year: number) => void;
  onPreviousEvent: () => void;
  onNextEvent: () => void;
  onEventFocusChange: (enabled: boolean) => void;
}

export function Timeline({
  dayIndex,
  position,
  currentDate,
  atEnd,
  playbackMode,
  speed,
  granularity,
  eventFocusEnabled,
  canPreviousEvent,
  canNextEvent,
  eventScopeFiltered = false,
  onTogglePlay,
  onSeek,
  onSpeedChange,
  onGranularityChange,
  onJumpToYear,
  onPreviousEvent,
  onNextEvent,
  onEventFocusChange,
}: TimelineProps): JSX.Element {
  const anchorLabel = formatAnchorDateZh(currentDate, granularity);
  const progress = Math.min(100, Math.max(0, (dayIndex / MAX_DAY_INDEX) * 100));
  const currentYear = currentDate.slice(0, 4);
  const speedUnit = GRANULARITY_UNIT_LABELS[granularity];
  const granularityHint = GRANULARITY_HINTS[granularity];
  const sliderStyle = { '--progress': `${progress}%` } as CSSProperties;
  const playing = playbackMode === 'playing';
  const autoFocusPaused = playbackMode === 'autoFocusPaused';
  const userPaused = playbackMode === 'userPaused';
  const playButtonLabel = atEnd
    ? '时间轴已到 2025-12-31，播放已停止'
    : playing
      ? '暂停时间'
      : autoFocusPaused
        ? '锁定暂停，停止自动继续'
        : '播放时间';
  const playButtonTitle = atEnd
    ? '已到 2025-12-31，时间轴结束（不循环）；可拖动或跳转到较早日期'
    : playing
      ? '暂停（空格）'
      : autoFocusPaused
        ? '锁定暂停：停止自动继续并保持当前事件，不恢复播放（空格）'
        : '播放（空格）';
  const spaceHint = playing ? '暂停' : autoFocusPaused ? '锁定暂停（不恢复）' : '播放 / 继续';
  const previousTitle = canPreviousEvent
    ? '上一事件（Shift+←）：跳到上一个事件日期、聚焦闪烁并保持暂停'
    : eventScopeFiltered
      ? '当前筛选下没有上一事件（Shift+←）'
      : '没有上一事件（Shift+←）';
  const nextTitle = canNextEvent
    ? '下一事件（Shift+→）：跳到下一个事件日期、聚焦闪烁并保持暂停'
    : eventScopeFiltered
      ? '当前筛选下没有下一事件（Shift+→）'
      : '没有下一事件（Shift+→）';
  const sliderRef = useRef<HTMLInputElement>(null);
  const activePointerId = useRef<number | null>(null);

  const blurPointerActivatedButton = (event: ReactMouseEvent<HTMLElement>) => {
    if (event.detail <= 0 || !(event.target instanceof Element)) return;
    const button = event.target.closest('button');
    if (button && event.currentTarget.contains(button)) button.blur();
  };

  const seekFromSliderPointer = (clientX: number) => {
    const slider = sliderRef.current;
    if (!slider) return;
    const rect = slider.getBoundingClientRect();
    if (rect.width <= 0) return;
    const inset = Math.min(SLIDER_THUMB_RADIUS_PX, rect.width / 2);
    const usableWidth = Math.max(1, rect.width - inset * 2);
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left - inset) / usableWidth));
    onSeek(Math.round(ratio * MAX_DAY_INDEX));
  };

  const handleSliderPointerDown = (event: ReactPointerEvent<HTMLInputElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    // Pointer-only scrubber: cancel native focus and native range drag, then
    // implement click/drag targeting ourselves with pointer capture.
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const slider = event.currentTarget;
    activePointerId.current = event.pointerId;
    try {
      slider.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort; Chromium supports it on range inputs.
    }
    seekFromSliderPointer(event.clientX);
  };

  const handleSliderPointerMove = (event: ReactPointerEvent<HTMLInputElement>) => {
    if (activePointerId.current !== event.pointerId) return;
    event.preventDefault();
    seekFromSliderPointer(event.clientX);
  };

  const finishSliderPointer = (event: ReactPointerEvent<HTMLInputElement>) => {
    if (activePointerId.current !== event.pointerId) return;
    activePointerId.current = null;
    const slider = event.currentTarget;
    try {
      if (slider.hasPointerCapture(event.pointerId)) slider.releasePointerCapture(event.pointerId);
    } catch {
      // Already released by pointercancel/lostpointercapture.
    }
    slider.blur();
  };

  const handleSliderLostPointerCapture = (event: ReactPointerEvent<HTMLInputElement>) => {
    if (activePointerId.current !== event.pointerId) return;
    activePointerId.current = null;
    event.currentTarget.blur();
  };

  const preventSliderMouseFocus = (event: ReactMouseEvent<HTMLInputElement>) => {
    event.preventDefault();
    event.currentTarget.blur();
  };

  const handleSliderKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    // The capture router handles the real atlas shortcuts. Keep the native
    // range from stepping itself even if a script focuses it programmatically.
    if (
      event.code === 'Space' ||
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', ' ', 'Spacebar'].includes(
        event.key,
      )
    ) {
      event.preventDefault();
    }
  };

  return (
    <footer
      className="timeline-dock"
      aria-label="时间轴控制台"
      data-playback-mode={playbackMode}
      data-granularity={granularity}
      data-at-end={atEnd ? 'true' : 'false'}
      data-anchor-date={currentDate}
      data-anchor-position={position.toFixed(4)}
      onClick={blurPointerActivatedButton}
    >
      <div className="timeline-top">
        <div className="timeline-date-block">
          <button
            type="button"
            data-testid="play-toggle"
            data-playback-mode={playbackMode}
            className={`play-button ${playing ? 'is-playing' : ''} ${autoFocusPaused ? 'is-auto-paused' : ''}`}
            aria-label={playButtonLabel}
            aria-pressed={playing}
            title={playButtonTitle}
            onClick={onTogglePlay}
          >
            {playing || autoFocusPaused ? (
              <Pause size={22} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            ) : (
              <Play className="play-icon" size={23} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            )}
          </button>
          <div className="date-readout" aria-live="off">
            <div className="date-main" data-testid="current-anchor" data-anchor-date={currentDate}>
              <span
                className={`date-year ${granularity !== 'year' ? 'is-natural-unit' : ''}`}
                data-testid="current-year"
              >
                {anchorLabel}
              </span>
              {granularity === 'year' && <span className="date-year-unit">年</span>}
            </div>
            <div className="date-sub">
              <span className="date-anchor-sub" data-testid="current-anchor-date">
                {currentDate}
              </span>
              <span
                className={`play-state ${playing ? 'is-live' : ''} ${autoFocusPaused ? 'is-auto-paused' : ''} ${userPaused ? 'is-user-paused' : ''}`}
                data-testid="playback-state"
              >
                <span className="state-dot" aria-hidden="true" />
                {PLAYBACK_MODE_TEXT[playbackMode]}
              </span>
              {userPaused && !atEnd && (
                <span className="play-state-hint" data-testid="playback-state-hint">
                  再按空格 / 播放继续
                </span>
              )}
            </div>
          </div>
          <div className="timeline-event-nav" role="group" aria-label="事件导航">
            <button
              type="button"
              className="event-nav-button"
              data-testid="prev-event"
              aria-label={previousTitle}
              title={previousTitle}
              disabled={!canPreviousEvent}
              onClick={onPreviousEvent}
            >
              <ChevronLeft size={14} strokeWidth={2} aria-hidden="true" />
              上一事件
            </button>
            <button
              type="button"
              className="event-nav-button"
              data-testid="next-event"
              aria-label={nextTitle}
              title={nextTitle}
              disabled={!canNextEvent}
              onClick={onNextEvent}
            >
              下一事件
              <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="timeline-status-meta">
          <span className="timeline-window-hint" data-testid="timeline-window-hint">
            {granularityHint}
          </span>
          {atEnd && (
            <span className="timeline-ended" data-testid="timeline-ended" role="status">
              已到 2025-12-31 · 时间轴结束（不循环）
            </span>
          )}
        </div>

        <div className="timeline-controls">
          <div className="control-cluster" role="group" aria-label="播放速度">
            <span className="control-label">速度</span>
            <div className="segmented-control">
              {SPEED_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  data-testid={`speed-${option}`}
                  className={`segment-button ${speed === option ? 'is-active' : ''}`}
                  aria-pressed={speed === option}
                  title={`${option} ${speedUnit}`}
                  onClick={() => onSpeedChange(option)}
                >
                  {option}×
                </button>
              ))}
            </div>
            <span className="control-suffix" data-testid="speed-unit">
              {speedUnit}
            </span>
          </div>
          <div className="control-cluster" role="group" aria-label="事件地点聚焦">
            <span className="control-label">聚焦</span>
            <button
              type="button"
              data-testid="event-focus-toggle"
              className={`event-focus-toggle ${eventFocusEnabled ? 'is-on' : ''}`}
              aria-pressed={eventFocusEnabled}
              aria-label={`事件地点聚焦：${eventFocusEnabled ? '已开启' : '已关闭'}`}
              title={
                eventFocusEnabled
                  ? '已开启：播放命中历史事件时自动暂停、移近并闪烁两下，随后自动继续（强调节奏随倍速缩放）。点击关闭。'
                  : '已关闭：播放经过历史事件时不自动暂停、移近或闪烁。点击开启。'
              }
              onClick={() => onEventFocusChange(!eventFocusEnabled)}
            >
              <span className="event-focus-toggle-dot" aria-hidden="true" />
              {eventFocusEnabled ? '开' : '关'}
            </button>
          </div>
          <div className="control-cluster" role="group" aria-label="时间粒度">
            <span className="control-label">粒度</span>
            <div className="segmented-control">
              {GRANULARITY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  data-testid={`granularity-${option.value}`}
                  className={`segment-button ${granularity === option.value ? 'is-active' : ''}`}
                  aria-pressed={granularity === option.value}
                  title={option.hint}
                  onClick={() => onGranularityChange(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="scrubber-row">
        <span className="scrubber-edge">1600</span>
        <div className="scrubber-track">
          <input
            ref={sliderRef}
            type="range"
            data-testid="timeline-slider"
            className="timeline-slider"
            min={0}
            max={MAX_DAY_INDEX}
            step={1}
            value={dayIndex}
            style={sliderStyle}
            tabIndex={-1}
            aria-label="时间轴日期"
            aria-valuetext={currentDate}
            onChange={(event) => onSeek(Number(event.target.value))}
            onPointerDown={handleSliderPointerDown}
            onPointerMove={handleSliderPointerMove}
            onPointerUp={finishSliderPointer}
            onPointerCancel={finishSliderPointer}
            onLostPointerCapture={handleSliderLostPointerCapture}
            onMouseDown={preventSliderMouseFocus}
            onKeyDown={handleSliderKeyDown}
          />
          <div className="scrubber-scale" aria-hidden="true">
            {[1700, 1800, 1900, 2000].map((year) => {
              const left = ((Date.UTC(year, 0, 1) - Date.UTC(1600, 0, 1)) / 86_400_000 / MAX_DAY_INDEX) * 100;
              return (
                <span key={year} className="scrubber-tick" style={{ left: `${left}%` }}>
                  <span className="scrubber-tick-mark" />
                  <span className="scrubber-tick-label">{year}</span>
                </span>
              );
            })}
          </div>
        </div>
        <span className="scrubber-edge">2025</span>
      </div>

      <div className="preset-row">
        <span className="preset-label">跳转年份</span>
        <div className="preset-list">
          {PRESET_YEARS.map((year) => (
            <button
              key={year}
              type="button"
              data-testid={`preset-${year}`}
              className={`preset-chip ${currentYear === String(year) ? 'is-active' : ''}`}
              aria-pressed={currentYear === String(year)}
              title={`跳转到 ${year}-01-01 并暂停（保持当前粒度）`}
              onClick={() => onJumpToYear(year)}
            >
              {year}
            </button>
          ))}
        </div>
        <div className="shortcut-hints" aria-label="键盘快捷键提示">
          <span data-testid="shortcut-space-hint">
            <kbd>Space</kbd> {spaceHint}
          </span>
          <span data-testid="shortcut-arrow-hint">
            <kbd>←</kbd>/<kbd>→</kbd> 前后一年
          </span>
          <span data-testid="shortcut-event-hint">
            <kbd>Shift</kbd>+<kbd>←</kbd>/<kbd>→</kbd> 上一/下一事件
          </span>
          <span data-testid="shortcut-wasd-hint">
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> 移动地图
          </span>
          <span>
            <kbd>Esc</kbd> 关闭面板
          </span>
        </div>
      </div>
    </footer>
  );
}
