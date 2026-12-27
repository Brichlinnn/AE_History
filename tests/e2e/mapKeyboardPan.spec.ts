import { expect, test, type Page } from '@playwright/test';
import { closeAtlas, launchAtlas, waitForAtlasReady } from './atlasApp';

const HOME_CENTER = '-47.5000,45.4309';
const HOME_ZOOM = 2.292;
const LONDON_CENTER = '-0.1278,51.5074';

interface Camera {
  center: string;
  lon: number;
  lat: number;
  zoom: number;
}

async function readCamera(page: Page): Promise<Camera> {
  const stage = page.locator('[data-testid="map-stage"]');
  const center = (await stage.getAttribute('data-map-center')) ?? '';
  const zoom = Number((await stage.getAttribute('data-map-zoom')) ?? '0');
  const [lon, lat] = center.split(',').map(Number);
  return { center, lon, lat, zoom };
}

async function blurToBody(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await expect.poll(async () => page.evaluate(() => document.activeElement?.tagName ?? '')).toBe('BODY');
}

async function resetHome(page: Page): Promise<void> {
  await page.locator('[data-testid="map-reset-view"]').click();
  await expect
    .poll(async () => (await readCamera(page)).center, { timeout: 4_000 })
    .toBe(HOME_CENTER);
  await expect.poll(async () => (await readCamera(page)).zoom, { timeout: 4_000 }).toBeCloseTo(HOME_ZOOM, 3);
  await page.waitForTimeout(80);
  await blurToBody(page);
}

function worldPixel(camera: Camera): [number, number] {
  const scale = 512 * 2 ** camera.zoom;
  const sin = Math.sin((camera.lat * Math.PI) / 180);
  return [
    ((camera.lon + 180) / 360) * scale,
    (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  ];
}

function screenDistancePx(first: Camera, second: Camera): number {
  const a = worldPixel(first);
  const b = worldPixel(second);
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

async function holdKeys(page: Page, codes: string[], ms: number): Promise<void> {
  for (const code of codes) await page.keyboard.down(code);
  await page.waitForTimeout(ms);
  for (const code of [...codes].reverse()) await page.keyboard.up(code);
  await page.waitForTimeout(70);
}

test('WASD pans by event.code continuously, stops on keyup, normalizes diagonals and yields to editable inputs', async () => {
  const context = await launchAtlas();
  const { page } = context;
  const stage = page.locator('[data-testid="map-stage"]');
  try {
    await waitForAtlasReady(context);
    await blurToBody(page);
    await expect(page.locator('[data-testid="app-root"]')).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(stage).toHaveAttribute('data-wasd-speed', '600');
    await expect(page.locator('[data-testid="shortcut-wasd-hint"]')).toContainText('移动地图');
    await page.locator('[data-testid="about-button"]').click();
    const about = page.locator('[data-testid="about-dialog"]');
    await expect(about).toContainText('平移地图视角');
    await expect(about).toContainText('W');
    const aboutCamera = await readCamera(page);
    await holdKeys(page, ['KeyW'], 160);
    expect((await readCamera(page)).center).toBe(aboutCamera.center);
    await page.keyboard.press('Escape');
    await expect(about).toHaveCount(0);
    await blurToBody(page);

    // Hold W once (no key repeats): the camera moves north smoothly over time.
    const start = await readCamera(page);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'running');
    await page.waitForTimeout(120);
    const early = await readCamera(page);
    expect(early.lat).toBeGreaterThan(start.lat + 0.4);
    expect(early.lon).toBeCloseTo(start.lon, 2);
    await page.waitForTimeout(170);
    const later = await readCamera(page);
    expect(later.lat).toBeGreaterThan(early.lat + 0.5);
    await page.keyboard.up('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');
    await page.waitForTimeout(70);
    const stopped = await readCamera(page);
    await page.waitForTimeout(260);
    expect((await readCamera(page)).center).toBe(stopped.center);

    // D = east, A = west, S = south.
    await resetHome(page);
    let before = await readCamera(page);
    await holdKeys(page, ['KeyD'], 150);
    let after = await readCamera(page);
    expect(after.lon).toBeGreaterThan(before.lon + 0.5);
    expect(Math.abs(after.lat - before.lat)).toBeLessThan(0.1);
    await resetHome(page);
    before = await readCamera(page);
    await holdKeys(page, ['KeyA'], 150);
    after = await readCamera(page);
    expect(after.lon).toBeLessThan(before.lon - 0.5);
    await resetHome(page);
    before = await readCamera(page);
    await holdKeys(page, ['KeyS'], 150);
    after = await readCamera(page);
    expect(after.lat).toBeLessThan(before.lat - 0.4);
    expect(Math.abs(after.lon - before.lon)).toBeLessThan(0.1);

    // Shift/CapsLock-style modifiers do not change event.code handling.
    await resetHome(page);
    before = await readCamera(page);
    await page.keyboard.down('Shift');
    await holdKeys(page, ['KeyD'], 140);
    await page.keyboard.up('Shift');
    after = await readCamera(page);
    expect(after.lon).toBeGreaterThan(before.lon + 0.4);

    // W+D is normalized: displacement magnitude is close to a single key, never sqrt(2)x.
    await resetHome(page);
    before = await readCamera(page);
    await holdKeys(page, ['KeyW'], 320);
    after = await readCamera(page);
    const singlePx = screenDistancePx(before, after);
    expect(singlePx).toBeGreaterThan(80);
    await resetHome(page);
    before = await readCamera(page);
    await holdKeys(page, ['KeyW', 'KeyD'], 320);
    const diagonal = await readCamera(page);
    const diagonalPx = screenDistancePx(before, diagonal);
    expect(diagonalPx).toBeGreaterThan(singlePx * 0.76);
    expect(diagonalPx).toBeLessThan(singlePx * 1.24);
    expect(diagonal.lon).toBeGreaterThan(before.lon + 0.4);
    expect(diagonal.lat).toBeGreaterThan(before.lat + 0.4);

    // Search box receives w/a/s/d as text; the map does not move.
    await resetHome(page);
    const search = page.locator('[data-testid="search-input"]');
    await search.click();
    await search.fill('');
    const typedBefore = await readCamera(page);
    await page.keyboard.type('wasd');
    await page.waitForTimeout(240);
    expect(await search.inputValue()).toBe('wasd');
    expect((await readCamera(page)).center).toBe(typedBefore.center);
    // Wheel over the focused search box must not zoom the map behind it.
    const zoomBeforeInputWheel = (await readCamera(page)).zoom;
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(180);
    expect((await readCamera(page)).zoom).toBeCloseTo(zoomBeforeInputWheel, 3);
    expect(await search.inputValue()).toBe('wasd');
    await search.fill('');
    await search.evaluate((element) => (element as HTMLElement).blur());
    await blurToBody(page);

    // Focused filter select is also isolated from map panning.
    const select = page.locator('[data-testid="stream-filter-country"]');
    await select.focus();
    const selectBefore = await readCamera(page);
    await holdKeys(page, ['KeyW'], 180);
    expect((await readCamera(page)).center).toBe(selectBefore.center);
    await select.evaluate((element) => (element as HTMLElement).blur());
    await blurToBody(page);

    // Window blur clears held keys; the map cannot remain stuck in motion.
    await resetHome(page);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await page.waitForTimeout(120);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(70);
    const blurred = await readCamera(page);
    await page.waitForTimeout(250);
    expect((await readCamera(page)).center).toBe(blurred.center);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('WASD stops and clears when auto-focus takes the camera, then works again once unlocked', async () => {
  const context = await launchAtlas();
  const { page } = context;
  const root = page.locator('[data-testid="app-root"]');
  const stage = page.locator('[data-testid="map-stage"]');
  try {
    await waitForAtlasReady(context);
    await blurToBody(page);

    // Begin a real W pan, then trigger playback's automatic focus while W is held.
    const initial = await readCamera(page);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await page.waitForTimeout(150);
    expect((await readCamera(page)).lat).toBeGreaterThan(initial.lat + 0.3);
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'true');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');
    // The lock remains through the flight and flash phases. Dwell starts with
    // the camera unlocked at London; the still-held physical W must not drift.
    // Poll inside the page on rAF: the dwell window is brief and a busy
    // renderer can otherwise let a coarse CDP polling round skip straight
    // from flashing to the next resume.
    await page.waitForFunction(
      () => document.querySelector('[data-testid="app-root"]')?.getAttribute('data-auto-focus-phase') === 'dwelling',
      null,
      { timeout: 4_000, polling: 'raf' },
    );
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect.poll(async () => (await readCamera(page)).center, { timeout: 3_000 }).toBe(LONDON_CENTER);
    const atFocus = await readCamera(page);
    expect(atFocus.zoom).toBeCloseTo(7, 2);
    await page.waitForTimeout(90);
    expect((await readCamera(page)).center).toBe(LONDON_CENTER);
    // OS key-repeat after clearing is ignored (no pan resumes until a fresh keydown).
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true, repeat: true }));
    });
    await page.waitForTimeout(70);
    await expect(stage).toHaveAttribute('data-wasd-pressed', '');
    expect((await readCamera(page)).center).toBe(LONDON_CENTER);
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(20);

    // A fresh keydown after unlock pans normally from the focused camera.
    await page.keyboard.down('KeyD');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyD');
    await page.waitForTimeout(120);
    await page.keyboard.up('KeyD');
    await page.waitForTimeout(60);
    const afterUnlock = await readCamera(page);
    expect(afterUnlock.lon).toBeGreaterThan(atFocus.lon + 0.2);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
