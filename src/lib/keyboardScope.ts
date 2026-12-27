/**
 * Explicit ownership boundary for atlas keyboard shortcuts. Native/editable
 * controls keep their existing behavior; the left panel, its menus/dock and
 * search field (including its clear button) own their keys first so Space,
 * arrows and WASD cannot also drive playback, year stepping or the camera.
 */
export const ATLAS_CONTROL_SCOPE_SELECTOR = '[data-atlas-keyboard-scope="control"]';

export function isAtlasControlTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const element = target as { closest?: (selector: string) => unknown };
  if (typeof element.closest !== 'function') return false;
  return Boolean(element.closest(ATLAS_CONTROL_SCOPE_SELECTOR));
}
