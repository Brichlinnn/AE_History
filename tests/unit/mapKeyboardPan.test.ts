import { describe, expect, it } from 'vitest';
import {
  WASD_MAX_FRAME_DELTA_MS,
  WASD_PAN_SPEED_PX_PER_SECOND,
  clampWasdFrameDelta,
  getWasdPanDelta,
  isEditableTarget,
  normalizeWasdVector,
  pressedWasdKeysAttribute,
  resolveWasdKeyDown,
  resolveWasdKeyUp,
  wasdKeyFromCode,
  type WasdKeyCode,
} from '../../src/lib/mapKeyboardPan';

describe('WASD keyboard camera panning', () => {
  it('maps event.code values to north/south/west/east and tracks a pressed set', () => {
    expect(wasdKeyFromCode('KeyW')).toBe('KeyW');
    expect(wasdKeyFromCode('KeyA')).toBe('KeyA');
    expect(wasdKeyFromCode('KeyS')).toBe('KeyS');
    expect(wasdKeyFromCode('KeyD')).toBe('KeyD');
    expect(wasdKeyFromCode('keyw')).toBeNull();
    expect(wasdKeyFromCode('ArrowLeft')).toBeNull();
    expect(normalizeWasdVector(['KeyW'])).toEqual([0, -1]);
    expect(normalizeWasdVector(['KeyS'])).toEqual([0, 1]);
    expect(normalizeWasdVector(['KeyA'])).toEqual([-1, 0]);
    expect(normalizeWasdVector(['KeyD'])).toEqual([1, 0]);

    const w = resolveWasdKeyDown(new Set(), 'KeyW');
    expect(w.handled).toBe(true);
    expect([...w.pressed]).toEqual(['KeyW']);
    const wd = resolveWasdKeyDown(w.pressed, 'KeyD');
    expect(wd.handled).toBe(true);
    expect([...wd.pressed].sort()).toEqual(['KeyD', 'KeyW']);
    expect(pressedWasdKeysAttribute(wd.pressed)).toBe('KeyW,KeyD');
    expect(resolveWasdKeyUp(wd.pressed, 'KeyW')).toEqual(new Set<WasdKeyCode>(['KeyD']));
    expect(resolveWasdKeyUp(wd.pressed, 'Enter')).toEqual(wd.pressed);
    expect(resolveWasdKeyDown(wd.pressed, 'KeyA').pressed.size).toBe(3);
  });

  it('ignores repeats/modifier chords and locked or editable targets, clearing held state', () => {
    const held = new Set<WasdKeyCode>(['KeyW', 'KeyD']);
    const repeat = resolveWasdKeyDown(new Set(['KeyW']), 'KeyW', { repeat: true });
    expect(repeat).toEqual({ pressed: new Set(['KeyW']), handled: false });
    const ctrl = resolveWasdKeyDown(held, 'KeyA', { modified: true });
    expect(ctrl.handled).toBe(false);
    expect(ctrl.pressed).toEqual(held);
    const locked = resolveWasdKeyDown(held, 'KeyD', { locked: true });
    expect(locked).toEqual({ pressed: new Set(), handled: false });
    const editable = resolveWasdKeyDown(held, 'KeyA', { editable: true });
    expect(editable).toEqual({ pressed: new Set(), handled: false });
  });

  it('recognizes inputs, textareas, selects and contentEditable as editable targets', () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(undefined)).toBe(false);
    expect(isEditableTarget({ tagName: 'BODY' })).toBe(false);
    expect(isEditableTarget({ tagName: 'BUTTON' })).toBe(false);
    expect(isEditableTarget({ tagName: 'INPUT' })).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'INPUT',
        getAttribute: (name) => (name === 'type' ? 'search' : null),
      }),
    ).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'INPUT',
        getAttribute: (name) => (name === 'type' ? 'range' : null),
      }),
    ).toBe(false);
    expect(isEditableTarget({ tagName: 'INPUT', type: 'range' })).toBe(false);
    expect(isEditableTarget({ tagName: 'INPUT', type: 'button' })).toBe(false);
    expect(isEditableTarget({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
    expect(isEditableTarget({ tagName: 'textarea' })).toBe(true);
    expect(isEditableTarget({ tagName: 'SELECT' })).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'SPAN',
        isContentEditable: false,
        getAttribute: (name) => (name === 'contenteditable' ? 'plaintext-only' : null),
      }),
    ).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'SPAN',
        isContentEditable: false,
        getAttribute: (name) => (name === 'contenteditable' ? 'false' : null),
      }),
    ).toBe(false);
    expect(isEditableTarget({ tagName: 'DIV', closest: () => ({}) })).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', closest: () => null })).toBe(false);
  });

  it('normalizes diagonals, cancels opposites and keeps speed/zoom/frame-rate stable', () => {
    const diagonal = normalizeWasdVector(['KeyW', 'KeyD']);
    expect(diagonal[0]).toBeCloseTo(Math.SQRT1_2);
    expect(diagonal[1]).toBeCloseTo(-Math.SQRT1_2);
    expect(Math.hypot(diagonal[0], diagonal[1])).toBeCloseTo(1);
    expect(normalizeWasdVector(['KeyW', 'KeyS'])).toEqual([0, 0]);
    expect(normalizeWasdVector(['KeyA', 'KeyD'])).toEqual([0, 0]);
    expect(normalizeWasdVector([])).toEqual([0, 0]);
    expect(pressedWasdKeysAttribute(new Set(['KeyD', 'KeyA']))).toBe('KeyA,KeyD');

    expect(WASD_PAN_SPEED_PX_PER_SECOND).toBeGreaterThanOrEqual(500);
    expect(WASD_PAN_SPEED_PX_PER_SECOND).toBeLessThanOrEqual(700);
    const [northX, northY] = getWasdPanDelta(['KeyW'], 50);
    expect(northX).toBe(0);
    expect(northY).toBeLessThan(0);
    expect(Math.hypot(northX, northY)).toBeCloseTo(WASD_PAN_SPEED_PX_PER_SECOND * 0.05);
    const [eastX, eastY] = getWasdPanDelta(['KeyD'], 16);
    expect(eastX).toBeGreaterThan(0);
    expect(eastY).toBe(0);
    // Same elapsed time in two smaller frames is identical to one larger frame.
    const one = getWasdPanDelta(['KeyW', 'KeyD'], 40);
    const a = getWasdPanDelta(['KeyW', 'KeyD'], 16);
    const b = getWasdPanDelta(['KeyW', 'KeyD'], 24);
    expect(a[0] + b[0]).toBeCloseTo(one[0]);
    expect(a[1] + b[1]).toBeCloseTo(one[1]);
    expect(Math.hypot(one[0], one[1])).toBeCloseTo(Math.hypot(...getWasdPanDelta(['KeyW'], 40)));
    const faster = getWasdPanDelta(['KeyW'], 50, 700);
    expect(Math.abs(faster[1])).toBeCloseTo(35);
    expect(WASD_MAX_FRAME_DELTA_MS).toBe(50);
    expect(clampWasdFrameDelta(16)).toBe(16);
    expect(clampWasdFrameDelta(5000)).toBe(WASD_MAX_FRAME_DELTA_MS);
    expect(clampWasdFrameDelta(-1)).toBe(0);
    expect(clampWasdFrameDelta(Number.NaN)).toBe(0);
    expect(getWasdPanDelta([], 50)).toEqual([0, 0]);
    expect(Math.abs(getWasdPanDelta(['KeyS'], 5000)[1])).toBeCloseTo(
      WASD_PAN_SPEED_PX_PER_SECOND * WASD_MAX_FRAME_DELTA_MS / 1000,
    );
  });
});
