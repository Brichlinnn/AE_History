/**
 * Pure helpers for WASD camera panning. All state is expressed with
 * `KeyboardEvent.code` so CapsLock, Shift and IME key legends never matter.
 */
export const WASD_KEY_CODES = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;
export type WasdKeyCode = (typeof WASD_KEY_CODES)[number];

/** Constant screen-pixel speed; camera movement is independent of zoom. */
export const WASD_PAN_SPEED_PX_PER_SECOND = 600;
/** Avoid a huge jump after a paused tab/throttled frame while keeping normal rAF dt exact. */
export const WASD_MAX_FRAME_DELTA_MS = 50;

const DIRECTIONS: Record<WasdKeyCode, readonly [number, number]> = {
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};

export function wasdKeyFromCode(code: string): WasdKeyCode | null {
  return (WASD_KEY_CODES as readonly string[]).includes(code) ? (code as WasdKeyCode) : null;
}

// Text-entry input types keep their native typing/caret/arrow behavior.
// Range, checkbox, radio, button, date/number-like widgets do not own WASD or
// timeline shortcuts; only genuinely textual controls isolate the atlas.
const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password']);

function inputTypeOf(element: { getAttribute?: (name: string) => string | null; type?: unknown }): string {
  let raw: unknown;
  if (typeof element.getAttribute === 'function') raw = element.getAttribute('type');
  if (typeof raw !== 'string' || raw.length === 0) raw = element.type;
  if (typeof raw !== 'string' || raw.length === 0) return 'text';
  return raw.toLowerCase();
}

/**
 * Only real text-entry controls own keyboard input: textual/search inputs,
 * textareas, selects and contentEditable hosts. Buttons, range sliders and
 * checkbox/radio-like inputs must NOT isolate the atlas shortcuts. Accepts
 * plain duck-typed objects so it stays unit-testable in Node.
 */
export function isEditableTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const element = target as {
    tagName?: unknown;
    isContentEditable?: unknown;
    type?: unknown;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  };
  const tagName = typeof element.tagName === 'string' ? element.tagName.toLowerCase() : '';
  if (tagName === 'input') return TEXT_INPUT_TYPES.has(inputTypeOf(element));
  if (tagName === 'textarea' || tagName === 'select') return true;
  if (element.isContentEditable === true) return true;
  if (typeof element.getAttribute === 'function') {
    const editable = element.getAttribute('contenteditable');
    if (editable !== null && editable.toLowerCase() !== 'false') return true;
  }
  if (typeof element.closest === 'function') {
    return element.closest('[contenteditable]:not([contenteditable="false"])') !== null;
  }
  return false;
}

export interface WasdKeyDownOptions {
  /** Camera is locked by automatic focus (flying/flashing). */
  locked?: boolean;
  /** document.activeElement is an editable control. */
  editable?: boolean;
  /** KeyboardEvent.repeat; auto-repeat never drives movement. */
  repeat?: boolean;
  /** Alt/Ctrl/Meta chords belong to browser/app shortcuts, never camera pan. */
  modified?: boolean;
}

export interface WasdKeyDownResult {
  pressed: Set<WasdKeyCode>;
  handled: boolean;
}

/**
 * Add a direction key. A locked camera or focused editable clears any held
 * state and ignores the event without marking it handled (so no preventDefault
 * is applied to input characters). Repeats and modifier chords are ignored.
 */
export function resolveWasdKeyDown(
  pressed: ReadonlySet<WasdKeyCode>,
  code: string,
  options: WasdKeyDownOptions = {},
): WasdKeyDownResult {
  const key = wasdKeyFromCode(code);
  if (!key) return { pressed: new Set(pressed), handled: false };
  if (options.locked || options.editable) return { pressed: new Set<WasdKeyCode>(), handled: false };
  if (options.repeat || options.modified) return { pressed: new Set(pressed), handled: false };
  const next = new Set(pressed);
  next.add(key);
  return { pressed: next, handled: true };
}

/** Release always removes the key, even if focus moved into a text field. */
export function resolveWasdKeyUp(
  pressed: ReadonlySet<WasdKeyCode>,
  code: string,
): Set<WasdKeyCode> {
  const next = new Set(pressed);
  const key = wasdKeyFromCode(code);
  if (key) next.delete(key);
  return next;
}

/**
 * Screen-space unit direction (x right, y down). Opposite keys cancel and a
 * diagonal pair is normalized so W+D is never faster than W or D alone.
 */
export function normalizeWasdVector(pressed: Iterable<WasdKeyCode>): readonly [number, number] {
  let x = 0;
  let y = 0;
  for (const key of pressed) {
    const direction = DIRECTIONS[key];
    if (!direction) continue;
    x += direction[0];
    y += direction[1];
  }
  const length = Math.hypot(x, y);
  if (length === 0) return [0, 0];
  return [x / length, y / length];
}

export function clampWasdFrameDelta(deltaMs: number): number {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return 0;
  return Math.min(deltaMs, WASD_MAX_FRAME_DELTA_MS);
}

/**
 * Per-frame panBy offset in screen pixels. Integrating by elapsed delta time
 * keeps speed stable across 30/60/120/144Hz; delta is clamped only for stalls.
 */
export function getWasdPanDelta(
  pressed: Iterable<WasdKeyCode>,
  deltaMs: number,
  speedPxPerSecond = WASD_PAN_SPEED_PX_PER_SECOND,
): readonly [number, number] {
  const [x, y] = normalizeWasdVector(pressed);
  if (x === 0 && y === 0) return [0, 0];
  const distance = (Math.max(0, speedPxPerSecond) * clampWasdFrameDelta(deltaMs)) / 1000;
  return [x * distance, y * distance];
}

export function pressedWasdKeysAttribute(pressed: ReadonlySet<WasdKeyCode>): string {
  return WASD_KEY_CODES.filter((key) => pressed.has(key)).join(',');
}
