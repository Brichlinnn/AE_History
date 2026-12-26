import {
  WASD_MAX_FRAME_DELTA_MS,
  getWasdPanDelta,
  normalizeWasdVector,
  type WasdKeyCode,
} from './mapKeyboardPan';

/** Fixed camera limits mirroring maplibregl.Map({minZoom,maxZoom}). */
export const CAMERA_MIN_ZOOM = 1.2;
export const CAMERA_MAX_ZOOM = 12;
export const CAMERA_ZOOM_STEP = 1;
export const CAMERA_ZOOM_DAMPING_PER_SECOND = 16;
export const CAMERA_ZOOM_SETTLE_EPSILON = 0.0025;
/** Zoom levels per CSS pixel of normalized wheel deltaY (MapLibre-like feel). */
export const WHEEL_ZOOM_SENSITIVITY = 0.0022;
export const WHEEL_ZOOM_MAX_STEP = 1;

export interface CameraState {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
}

export interface CameraControlGate {
  locked?: boolean;
  editable?: boolean;
  enabled?: boolean;
  dragging?: boolean;
}

/** Automatic-focus lock, editable fields, About and active dragging exclude all camera input. */
export function isCameraControlAllowed(gate: CameraControlGate): boolean {
  return !gate.locked && !gate.editable && gate.enabled !== false && !gate.dragging;
}

export function clampTargetZoom(
  value: number,
  minZoom = CAMERA_MIN_ZOOM,
  maxZoom = CAMERA_MAX_ZOOM,
): number {
  if (!Number.isFinite(value)) return minZoom;
  return Math.min(maxZoom, Math.max(minZoom, value));
}

/** Apply a relative zoom step (buttons/keyboard/double-click) to the target. */
export function stepTargetZoom(
  targetZoom: number,
  delta: number,
  minZoom = CAMERA_MIN_ZOOM,
  maxZoom = CAMERA_MAX_ZOOM,
): number {
  const base = Number.isFinite(targetZoom) ? targetZoom : minZoom;
  return clampTargetZoom(base + (Number.isFinite(delta) ? delta : 0), minZoom, maxZoom);
}

/**
 * Wheel-up (negative deltaY) zooms in, wheel-down zooms out. deltaMode is
 * normalized to CSS pixels (line=16px, page=given page height) so mouse wheels
 * and trackpads produce comparable steps. A single event is capped so a large
 * flick cannot jump several zoom levels in one frame.
 */
export function zoomDeltaFromWheel(deltaY: number, deltaMode = 0, pageHeight = 800): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) return 0;
  let pixels = deltaY;
  if (deltaMode === 1) pixels = deltaY * 16;
  else if (deltaMode === 2) pixels = deltaY * Math.max(1, pageHeight);
  const delta = -pixels * WHEEL_ZOOM_SENSITIVITY;
  return Math.max(-WHEEL_ZOOM_MAX_STEP, Math.min(WHEEL_ZOOM_MAX_STEP, delta));
}

export interface ZoomAdvance {
  zoom: number;
  converged: boolean;
}

/**
 * Exponential damping towards the target zoom: continuous when wheel events
 * arrive mid-animation, deterministic across refresh rates, and guaranteed to
 * snap/finish near the target so the shared rAF loop can stop.
 */
export function advanceZoomTowards(
  currentZoom: number,
  targetZoom: number,
  deltaMs: number,
  dampingPerSecond = CAMERA_ZOOM_DAMPING_PER_SECOND,
  settleEpsilon = CAMERA_ZOOM_SETTLE_EPSILON,
): ZoomAdvance {
  const target = Number.isFinite(targetZoom) ? targetZoom : currentZoom;
  if (Math.abs(target - currentZoom) <= settleEpsilon) return { zoom: target, converged: true };
  const dt = Math.min(Math.max(Number.isFinite(deltaMs) ? deltaMs : 0, 0), WASD_MAX_FRAME_DELTA_MS);
  if (dt === 0) return { zoom: currentZoom, converged: false };
  const alpha = 1 - Math.exp(-dampingPerSecond * (dt / 1000));
  const next = currentZoom + (target - currentZoom) * alpha;
  if (Math.abs(target - next) <= settleEpsilon) return { zoom: target, converged: true };
  return { zoom: next, converged: false };
}

/** rAF never idles: it runs only while a direction is held or zoom still needs to converge. */
export function shouldContinueCameraLoop(pressedCount: number, zoomConverged: boolean): boolean {
  return pressedCount > 0 || !zoomConverged;
}

/**
 * Pure Web Mercator counterpart of map.project/unproject for a north-up,
 * zero-pitch map. Used by tests to validate the screen-pixel → center maths;
 * the live map uses its own projection so bearing/pitch are always preserved.
 */
export function offsetCenterByScreenPixels(
  center: [number, number],
  zoom: number,
  dx: number,
  dy: number,
): [number, number] {
  const scale = 512 * 2 ** zoom;
  let worldX = ((center[0] + 180) / 360) * scale;
  const sinLat = Math.sin((center[1] * Math.PI) / 180);
  let worldY = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  worldX += dx;
  worldY += dy;
  let lng = (worldX / scale) * 360 - 180;
  lng = ((((lng + 180) % 360) + 360) % 360) - 180;
  const n = Math.PI - (2 * Math.PI * worldY) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return [lng, Math.max(-85.051129, Math.min(85.051129, lat))];
}

export interface CameraFrameInput {
  camera: CameraState;
  pressedKeys: ReadonlySet<WasdKeyCode>;
  targetZoom: number;
  deltaMs: number;
  panSpeedPxPerSecond?: number;
}

export interface CameraFrameResult {
  camera: CameraState;
  zoomConverged: boolean;
  panned: boolean;
  zoomChanged: boolean;
  shouldContinue: boolean;
}

/**
 * Pure per-frame merge of pan + zoom. The live controller applies exactly one
 * map.jumpTo with this merged center+zoom each frame (bearing/pitch preserved).
 */
export function computeCameraFrame(input: CameraFrameInput): CameraFrameResult {
  const dt = Math.min(Math.max(input.deltaMs, 0), WASD_MAX_FRAME_DELTA_MS);
  const advance = advanceZoomTowards(input.camera.zoom, input.targetZoom, dt);
  let center = input.camera.center;
  let panned = false;
  const direction = normalizeWasdVector(input.pressedKeys);
  if (dt > 0 && (direction[0] !== 0 || direction[1] !== 0)) {
    const [dx, dy] = getWasdPanDelta(input.pressedKeys, dt, input.panSpeedPxPerSecond);
    center = offsetCenterByScreenPixels(center, input.camera.zoom, dx, dy);
    panned = dx !== 0 || dy !== 0;
  }
  const zoomChanged = advance.zoom !== input.camera.zoom;
  return {
    camera: { ...input.camera, center, zoom: advance.zoom },
    zoomConverged: advance.converged,
    panned,
    zoomChanged,
    shouldContinue: shouldContinueCameraLoop(input.pressedKeys.size, advance.converged),
  };
}
