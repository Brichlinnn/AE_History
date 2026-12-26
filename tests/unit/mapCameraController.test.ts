import { describe, expect, it } from 'vitest';
import {
  CAMERA_MAX_ZOOM,
  CAMERA_MIN_ZOOM,
  CAMERA_ZOOM_DAMPING_PER_SECOND,
  CAMERA_ZOOM_SETTLE_EPSILON,
  CAMERA_ZOOM_STEP,
  WHEEL_ZOOM_MAX_STEP,
  WHEEL_ZOOM_SENSITIVITY,
  advanceZoomTowards,
  clampTargetZoom,
  computeCameraFrame,
  isCameraControlAllowed,
  offsetCenterByScreenPixels,
  shouldContinueCameraLoop,
  stepTargetZoom,
  zoomDeltaFromWheel,
  type CameraState,
} from '../../src/lib/mapCameraController';
import { WASD_MAX_FRAME_DELTA_MS, type WasdKeyCode } from '../../src/lib/mapKeyboardPan';

function worldPixel(center: [number, number], zoom: number): [number, number] {
  const scale = 512 * 2 ** zoom;
  const sin = Math.sin((center[1] * Math.PI) / 180);
  return [
    ((center[0] + 180) / 360) * scale,
    (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  ];
}

function pixelDistance(a: [number, number], b: [number, number], zoom: number): number {
  const first = worldPixel(a, zoom);
  const second = worldPixel(b, zoom);
  return Math.hypot(second[0] - first[0], second[1] - first[1]);
}

function camera(overrides: Partial<CameraState> = {}): CameraState {
  return { center: [0, 0], zoom: 4, bearing: 0, pitch: 0, ...overrides };
}

describe('unified map camera controller', () => {
  it('converts screen pixel offsets to center at the current zoom and latitude', () => {
    const center: [number, number] = [-47.5, 45.4309];
    const zoom = 4;
    const pxPerDegree = 360 / (512 * 2 ** zoom);
    const east = offsetCenterByScreenPixels(center, zoom, 10, 0);
    expect(east[0]).toBeCloseTo(center[0] + 10 * pxPerDegree, 8);
    expect(east[1]).toBeCloseTo(center[1], 8);
    const west = offsetCenterByScreenPixels(center, zoom, -10, 0);
    expect(west[0]).toBeCloseTo(center[0] - 10 * pxPerDegree, 8);
    // Screen down is south; screen up is north. Latitude scale grows at high latitude.
    expect(offsetCenterByScreenPixels(center, zoom, 0, 10)[1]).toBeLessThan(center[1]);
    expect(offsetCenterByScreenPixels(center, zoom, 0, -10)[1]).toBeGreaterThan(center[1]);
    const highLatitude = offsetCenterByScreenPixels([0, 65], zoom, 0, 10);
    const equator = offsetCenterByScreenPixels([0, 0], zoom, 0, 10);
    expect(65 - highLatitude[1]).toBeLessThan(Math.abs(equator[1]));
    // A pixel delta at zoom+1 moves the center half as far in longitude.
    const zoom5 = offsetCenterByScreenPixels(center, zoom + 1, 10, 0);
    expect(zoom5[0] - center[0]).toBeCloseTo((east[0] - center[0]) / 2, 8);
    // Round-trip through the Web Mercator projection.
    const moved = offsetCenterByScreenPixels(center, zoom, 123.5, -77.25);
    const back = offsetCenterByScreenPixels(moved, zoom, -123.5, 77.25);
    expect(back[0]).toBeCloseTo(center[0], 8);
    expect(back[1]).toBeCloseTo(center[1], 8);
    // Longitude wraps at the antimeridian instead of leaving the valid range.
    expect(offsetCenterByScreenPixels([179.9, 0], 4, 100, 0)[0]).toBeGreaterThan(-180);
    expect(offsetCenterByScreenPixels([179.9, 0], 4, 100, 0)[0]).toBeLessThan(-170);
  });

  it('normalizes W+D diagonally and merges pan+zoom in one camera frame', () => {
    const start = camera({ bearing: 17, pitch: 22 });
    const single = computeCameraFrame({
      camera: start,
      pressedKeys: new Set<WasdKeyCode>(['KeyW']),
      targetZoom: 4,
      deltaMs: 50,
    });
    const diagonal = computeCameraFrame({
      camera: start,
      pressedKeys: new Set<WasdKeyCode>(['KeyW', 'KeyD']),
      targetZoom: 4.5,
      deltaMs: 50,
    });
    const zoomIn = computeCameraFrame({
      camera: start,
      pressedKeys: new Set<WasdKeyCode>(),
      targetZoom: 4.5,
      deltaMs: 50,
    });
    expect(single.panned).toBe(true);
    expect(pixelDistance(start.center, single.camera.center, start.zoom)).toBeCloseTo(30, 4);
    expect(pixelDistance(start.center, diagonal.camera.center, start.zoom)).toBeCloseTo(30, 4);
    expect(diagonal.camera.center[0]).toBeGreaterThan(0);
    expect(diagonal.camera.center[1]).toBeGreaterThan(0);
    expect(diagonal.camera.zoom).toBeGreaterThan(4);
    expect(diagonal.camera.zoom).toBeCloseTo(zoomIn.camera.zoom, 12);
    expect(diagonal.camera.bearing).toBe(17);
    expect(diagonal.camera.pitch).toBe(22);
    // Pan and zoom are both reflected in this single merged state.
    expect(diagonal.camera.center).not.toEqual(start.center);
    expect(diagonal.camera.zoom).not.toBe(start.zoom);
    // No pressed keys + converged zoom asks the shared rAF loop to stop.
    const converged = computeCameraFrame({
      camera: camera({ zoom: 4 }),
      pressedKeys: new Set<WasdKeyCode>(),
      targetZoom: 4 + CAMERA_ZOOM_SETTLE_EPSILON / 2,
      deltaMs: 16,
    });
    expect(converged.zoomConverged).toBe(true);
    expect(converged.shouldContinue).toBe(false);
    expect(converged.camera.zoom).toBe(4 + CAMERA_ZOOM_SETTLE_EPSILON / 2);
    // Holding a key keeps the loop alive even after zoom convergence.
    const stillPanning = computeCameraFrame({
      camera: camera({ zoom: 4 }),
      pressedKeys: new Set<WasdKeyCode>(['KeyA']),
      targetZoom: 4,
      deltaMs: 16,
    });
    expect(stillPanning.zoomConverged).toBe(true);
    expect(stillPanning.shouldContinue).toBe(true);
  });

  it('clamps targetZoom and converts wheel deltas with sensitivity', () => {
    expect(CAMERA_MIN_ZOOM).toBe(1.2);
    expect(CAMERA_MAX_ZOOM).toBe(12);
    expect(CAMERA_ZOOM_STEP).toBe(1);
    expect(clampTargetZoom(-100)).toBe(CAMERA_MIN_ZOOM);
    expect(clampTargetZoom(99)).toBe(CAMERA_MAX_ZOOM);
    expect(clampTargetZoom(7)).toBe(7);
    expect(clampTargetZoom(Number.NaN)).toBe(CAMERA_MIN_ZOOM);
    expect(clampTargetZoom(5, 2, 6)).toBe(5);
    expect(stepTargetZoom(11.5, 1)).toBe(CAMERA_MAX_ZOOM);
    expect(stepTargetZoom(1.4, -1)).toBe(CAMERA_MIN_ZOOM);
    expect(stepTargetZoom(4, 1)).toBe(5);
    expect(stepTargetZoom(4, -1)).toBe(3);
    expect(WHEEL_ZOOM_SENSITIVITY).toBeGreaterThan(0);
    expect(WHEEL_ZOOM_MAX_STEP).toBe(1);
    expect(zoomDeltaFromWheel(-100)).toBeCloseTo(-100 * -WHEEL_ZOOM_SENSITIVITY);
    expect(zoomDeltaFromWheel(-100)).toBeGreaterThan(0);
    expect(zoomDeltaFromWheel(100)).toBeLessThan(0);
    expect(zoomDeltaFromWheel(-100, 1)).toBeCloseTo(
      Math.min(WHEEL_ZOOM_MAX_STEP, 16 * 100 * WHEEL_ZOOM_SENSITIVITY),
    );
    expect(zoomDeltaFromWheel(-1, 2, 500)).toBeCloseTo(
      Math.min(WHEEL_ZOOM_MAX_STEP, 500 * WHEEL_ZOOM_SENSITIVITY),
    );
    expect(zoomDeltaFromWheel(100_000)).toBe(-WHEEL_ZOOM_MAX_STEP);
    expect(zoomDeltaFromWheel(-100_000)).toBe(WHEEL_ZOOM_MAX_STEP);
    expect(zoomDeltaFromWheel(0)).toBe(0);
    expect(zoomDeltaFromWheel(Number.NaN)).toBe(0);
    // Repeated wheel events alter the same target used by the buttons.
    let target = 4;
    for (let index = 0; index < 100; index += 1) {
      target = stepTargetZoom(target, zoomDeltaFromWheel(-100));
    }
    expect(target).toBe(CAMERA_MAX_ZOOM);
  });

  it('damps zoom deterministically across frame rates and stops only at convergence', () => {
    expect(CAMERA_ZOOM_DAMPING_PER_SECOND).toBeGreaterThan(0);
    const dt = 50;
    const oneFrame = advanceZoomTowards(4, 5, dt);
    expect(oneFrame.zoom).toBeGreaterThan(4);
    expect(oneFrame.zoom).toBeLessThan(5);
    expect(oneFrame.converged).toBe(false);
    const clamped = advanceZoomTowards(4, 5, 5000);
    expect(clamped.zoom).toBeCloseTo(oneFrame.zoom, 10);
    let frameAt60 = 4;
    let frameAt120 = 4;
    for (let index = 0; index < 6; index += 1) frameAt60 = advanceZoomTowards(frameAt60, 5, 16.6667).zoom;
    for (let index = 0; index < 12; index += 1) frameAt120 = advanceZoomTowards(frameAt120, 5, 8.3333).zoom;
    expect(frameAt60).toBeCloseTo(frameAt120, 5);
    expect(advanceZoomTowards(4, 5, 0)).toEqual({ zoom: 4, converged: false });
    expect(advanceZoomTowards(4, 4 + CAMERA_ZOOM_SETTLE_EPSILON / 2, 16)).toEqual({
      zoom: 4 + CAMERA_ZOOM_SETTLE_EPSILON / 2,
      converged: true,
    });
    // Zooming out is damped the same way and eventually snaps to target.
    let zoom = 4;
    let converged = false;
    for (let index = 0; index < 160; index += 1) {
      const step = advanceZoomTowards(zoom, 2.5, dt);
      zoom = step.zoom;
      converged = step.converged;
      if (converged) break;
    }
    expect(converged).toBe(true);
    expect(zoom).toBe(2.5);
    expect(Math.abs(zoom - 2.5)).toBeLessThanOrEqual(CAMERA_ZOOM_SETTLE_EPSILON);
    expect(shouldContinueCameraLoop(0, true)).toBe(false);
    expect(shouldContinueCameraLoop(0, false)).toBe(true);
    expect(shouldContinueCameraLoop(1, true)).toBe(true);
    expect(shouldContinueCameraLoop(1, false)).toBe(true);
    expect(WASD_MAX_FRAME_DELTA_MS).toBe(50);
  });

  it('disables all camera control during auto-focus lock, editing, About and dragging', () => {
    expect(isCameraControlAllowed({})).toBe(true);
    expect(isCameraControlAllowed({ locked: true })).toBe(false);
    expect(isCameraControlAllowed({ editable: true })).toBe(false);
    expect(isCameraControlAllowed({ enabled: false })).toBe(false);
    expect(isCameraControlAllowed({ dragging: true })).toBe(false);
    expect(isCameraControlAllowed({ locked: false, editable: false, enabled: true, dragging: false })).toBe(true);
  });
});
