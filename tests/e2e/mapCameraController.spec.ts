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

interface CameraSample {
  t: number;
  lon: number;
  lat: number;
  zoom: number;
  target: number;
  loop: string;
}

interface SamplerWindow {
  __cameraSamples?: CameraSample[];
  __cameraSampling?: boolean;
}

async function readCamera(page: Page): Promise<Camera> {
  const stage = page.locator('[data-testid="map-stage"]');
  const center = (await stage.getAttribute('data-map-center')) ?? '';
  const zoom = Number((await stage.getAttribute('data-map-zoom')) ?? '0');
  const [lon, lat] = center.split(',').map(Number);
  return { center, lon, lat, zoom };
}

async function targetZoom(page: Page): Promise<number> {
  return Number((await page.locator('[data-testid="map-stage"]').getAttribute('data-camera-target-zoom')) ?? '0');
}

async function blurToBody(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await expect.poll(async () => page.evaluate(() => document.activeElement?.tagName ?? '')).toBe('BODY');
}

async function resetHome(page: Page): Promise<void> {
  await page.locator('[data-testid="map-reset-view"]').click();
  await expect.poll(async () => (await readCamera(page)).center, { timeout: 4_000 }).toBe(HOME_CENTER);
  await expect.poll(async () => (await readCamera(page)).zoom, { timeout: 4_000 }).toBeCloseTo(HOME_ZOOM, 3);
  await expect.poll(async () => targetZoom(page), { timeout: 4_000 }).toBeCloseTo(HOME_ZOOM, 3);
  await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-wasd-loop', 'idle');
  await page.waitForTimeout(70);
  await blurToBody(page);
}

function worldPixel(lon: number, lat: number, zoom: number): [number, number] {
  const scale = 512 * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return [
    ((lon + 180) / 360) * scale,
    (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  ];
}

function screenPath(samples: CameraSample[]): number {
  let total = 0;
  for (let index = 1; index < samples.length; index += 1) {
    const previous = samples[index - 1];
    const current = samples[index];
    const a = worldPixel(previous.lon, previous.lat, previous.zoom);
    const b = worldPixel(current.lon, current.lat, previous.zoom);
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

async function startCameraSampling(page: Page): Promise<void> {
  await page.evaluate(() => {
    const state = window as unknown as SamplerWindow;
    state.__cameraSamples = [];
    state.__cameraSampling = true;
    const sample = () => {
      if (!state.__cameraSampling) return;
      const stage = document.querySelector('[data-testid="map-stage"]');
      const center = (stage?.getAttribute('data-map-center') ?? '').split(',').map(Number);
      state.__cameraSamples?.push({
        t: performance.now(),
        lon: center[0],
        lat: center[1],
        zoom: Number(stage?.getAttribute('data-map-zoom') ?? '0'),
        target: Number(stage?.getAttribute('data-camera-target-zoom') ?? '0'),
        loop: stage?.getAttribute('data-wasd-loop') ?? '',
      });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
}

async function stopCameraSampling(page: Page): Promise<CameraSample[]> {
  return page.evaluate(() => {
    const state = window as unknown as SamplerWindow;
    state.__cameraSampling = false;
    return state.__cameraSamples ?? [];
  });
}

async function mapCenterPoint(page: Page): Promise<[number, number]> {
  const box = await page.locator('[data-testid="map-canvas"]').boundingBox();
  if (!box) throw new Error('Map canvas has no bounding box');
  return [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
}

test('W plus wheel merges pan+zoom in one smooth loop, keeps converging after W release, then stops rAF', async () => {
  const context = await launchAtlas();
  const { page } = context;
  const stage = page.locator('[data-testid="map-stage"]');
  try {
    await waitForAtlasReady(context);
    await blurToBody(page);
    // Start zoomed in so long W holds stay well inside MapLibre's viewport
    // latitude constraint while wheel zooming in/out.
    await page.locator('[data-testid="map-zoom-in"]').click();
    await page.locator('[data-testid="map-zoom-in"]').click();
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(HOME_ZOOM + 2, 2);
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle', { timeout: 2_000 });
    await expect.poll(async () => (await readCamera(page)).zoom, { timeout: 2_000 }).toBeCloseTo(HOME_ZOOM + 2, 2);
    await blurToBody(page);
    const [cx, cy] = await mapCenterPoint(page);
    await page.mouse.move(cx, cy);
    await startCameraSampling(page);
    const start = await readCamera(page);
    expect(start.zoom).toBeCloseTo(HOME_ZOOM + 2, 2);
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');

    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await page.waitForTimeout(65);
    const beforeWheel = await readCamera(page);
    expect(beforeWheel.lat).toBeGreaterThan(start.lat + 0.2);

    // Wheel up while W is held: targetZoom increases, actual zoom moves smoothly
    // while the northward pan continues (center never jumps back).
    await page.mouse.wheel(0, -220);
    const zoomInTarget = start.zoom + 220 * 0.0022;
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(zoomInTarget, 2);
    await expect.poll(async () => (await readCamera(page)).zoom, { timeout: 1_500 }).toBeGreaterThan(start.zoom + 0.06);
    const duringIn = await readCamera(page);
    expect(duringIn.lat).toBeGreaterThan(beforeWheel.lat - 0.01);
    await expect
      .poll(async () => Math.abs((await readCamera(page)).zoom - (await targetZoom(page))), { timeout: 2_000 })
      .toBeLessThan(0.004);
    const convergedIn = await readCamera(page);
    expect(convergedIn.lat).toBeGreaterThan(duringIn.lat + 0.1);
    await expect(stage).toHaveAttribute('data-wasd-pressed', 'KeyW');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'running');

    // Wheel down while still holding W: zoom smoothly decreases toward the new
    // target, panning north continues and the loop never restarts/stops between.
    await page.mouse.wheel(0, 300);
    const zoomOutTarget = zoomInTarget - 300 * 0.0022;
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(zoomOutTarget, 2);
    await expect.poll(async () => (await readCamera(page)).zoom, { timeout: 1_500 }).toBeLessThan(convergedIn.zoom - 0.05);
    const duringOut = await readCamera(page);
    expect(duringOut.lat).toBeGreaterThan(convergedIn.lat - 0.01);
    await expect
      .poll(async () => Math.abs((await readCamera(page)).zoom - (await targetZoom(page))), { timeout: 2_000 })
      .toBeLessThan(0.004);
    await page.keyboard.up('KeyW');
    await expect(stage).toHaveAttribute('data-wasd-pressed', '');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle', { timeout: 1_500 });
    const stopped = await readCamera(page);
    await page.waitForTimeout(180);
    expect((await readCamera(page)).center).toBe(stopped.center);
    expect((await readCamera(page)).zoom).toBeCloseTo(zoomOutTarget, 2);

    const samples = await stopCameraSampling(page);
    const zoomInSamples = samples.filter((sample) => Math.abs(sample.target - zoomInTarget) < 0.015);
    const zoomOutSamples = samples.filter((sample) => Math.abs(sample.target - zoomOutTarget) < 0.015);
    expect(zoomInSamples.length).toBeGreaterThan(3);
    expect(zoomOutSamples.length).toBeGreaterThan(3);
    for (let index = 1; index < zoomInSamples.length; index += 1) {
      expect(zoomInSamples[index].zoom).toBeGreaterThanOrEqual(zoomInSamples[index - 1].zoom - 0.002);
      expect(zoomInSamples[index].lat).toBeGreaterThanOrEqual(zoomInSamples[index - 1].lat - 0.01);
    }
    for (let index = 1; index < zoomOutSamples.length; index += 1) {
      expect(zoomOutSamples[index].zoom).toBeLessThanOrEqual(zoomOutSamples[index - 1].zoom + 0.002);
      expect(zoomOutSamples[index].lat).toBeGreaterThanOrEqual(zoomOutSamples[index - 1].lat - 0.01);
    }

    // Release W while a new wheel zoom is still converging: zoom continues to
    // target with the center frozen, then the shared rAF loop stops.
    await resetHome(page);
    await page.mouse.move(cx, cy);
    const releaseBase = await readCamera(page);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await page.waitForTimeout(55);
    await page.mouse.wheel(0, -180);
    const releaseTarget = releaseBase.zoom + 180 * 0.0022;
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(releaseTarget, 2);
    await page.keyboard.up('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('');
    await expect.poll(async () => stage.getAttribute('data-wasd-loop')).toBe('running');
    await page.waitForTimeout(60);
    const coasting = await readCamera(page);
    expect(coasting.zoom).toBeGreaterThan(releaseBase.zoom + 0.02);
    expect(coasting.zoom).toBeLessThan(releaseTarget - 0.003);
    let previousZoom = coasting.zoom;
    let observedIncrease = false;
    for (let attempt = 0; attempt < 35; attempt += 1) {
      await page.waitForTimeout(35);
      const now = await readCamera(page);
      expect(now.center).toBe(coasting.center);
      if (now.zoom > previousZoom + 0.001) observedIncrease = true;
      expect(now.zoom).toBeGreaterThanOrEqual(previousZoom - 0.002);
      previousZoom = now.zoom;
      if ((await stage.getAttribute('data-wasd-loop')) === 'idle') break;
    }
    expect(observedIncrease).toBe(true);
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle', { timeout: 1_500 });
    const releaseDone = await readCamera(page);
    expect(releaseDone.center).toBe(coasting.center);
    expect(releaseDone.zoom).toBeCloseTo(releaseTarget, 2);
    await page.waitForTimeout(180);
    expect((await readCamera(page)).center).toBe(coasting.center);
    expect((await readCamera(page)).zoom).toBe(releaseDone.zoom);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('W+A stays normalized during button zoom; keyboard/double-click zoom share target and drag pauses WASD', async () => {
  const context = await launchAtlas();
  const { page } = context;
  const stage = page.locator('[data-testid="map-stage"]');
  try {
    await waitForAtlasReady(context);
    const [cx, cy] = await mapCenterPoint(page);

    const trial = async (keys: string[]) => {
      await resetHome(page);
      await page.mouse.move(cx, cy);
      await startCameraSampling(page);
      const before = await readCamera(page);
      for (const key of keys) await page.keyboard.down(key);
      await expect
        .poll(async () => stage.getAttribute('data-wasd-pressed'))
        .toBe(keys.length === 1 ? 'KeyW' : 'KeyW,KeyA');
      await page.waitForTimeout(90);
      const beforeZoom = await readCamera(page);
      await page.locator('[data-testid="map-zoom-in"]').click();
      await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(before.zoom + 1, 2);
      await page.waitForTimeout(125);
      const zoomedIn = await readCamera(page);
      expect(zoomedIn.zoom).toBeGreaterThan(before.zoom + 0.15);
      expect(zoomedIn.zoom).toBeGreaterThanOrEqual(beforeZoom.zoom);
      await expect(stage).toHaveAttribute('data-wasd-loop', 'running');
      expect(await stage.getAttribute('data-wasd-pressed')).toBe(keys.length === 1 ? 'KeyW' : 'KeyW,KeyA');
      await page.locator('[data-testid="map-zoom-out"]').click();
      await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(before.zoom, 2);
      await page.waitForTimeout(105);
      for (const key of [...keys].reverse()) await page.keyboard.up(key);
      await expect(stage).toHaveAttribute('data-wasd-loop', 'idle', { timeout: 2_000 });
      const after = await readCamera(page);
      const samples = await stopCameraSampling(page);
      return { before, beforeZoom, zoomedIn, after, path: screenPath(samples) };
    };

    const single = await trial(['KeyW']);
    const diagonal = await trial(['KeyW', 'KeyA']);
    expect(single.before.zoom).toBeCloseTo(HOME_ZOOM, 3);
    expect(diagonal.before.zoom).toBeCloseTo(HOME_ZOOM, 3);
    expect(single.after.zoom).toBeCloseTo(HOME_ZOOM, 2);
    expect(diagonal.after.zoom).toBeCloseTo(HOME_ZOOM, 2);
    expect(single.after.lat).toBeGreaterThan(single.before.lat + 0.4);
    expect(diagonal.after.lat).toBeGreaterThan(diagonal.before.lat + 0.2);
    expect(diagonal.after.lon).toBeLessThan(diagonal.before.lon - 0.2);
    expect(single.path).toBeGreaterThan(60);
    expect(diagonal.path).toBeGreaterThan(single.path * 0.76);
    expect(diagonal.path).toBeLessThan(single.path * 1.24);

    // Keyboard +/- uses the same target while W remains held.
    await resetHome(page);
    await page.mouse.move(cx, cy);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await page.waitForTimeout(60);
    await page.keyboard.press('Equal');
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(HOME_ZOOM + 1, 2);
    await page.waitForTimeout(100);
    expect((await readCamera(page)).zoom).toBeGreaterThan(HOME_ZOOM + 0.15);
    await expect(stage).toHaveAttribute('data-wasd-pressed', 'KeyW');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'running');
    await page.keyboard.press('Minus');
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(HOME_ZOOM, 2);
    await page.keyboard.up('KeyW');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle', { timeout: 2_000 });
    expect((await readCamera(page)).lat).toBeGreaterThan(46);

    // Double-click feeds the same targetZoom and converges/stop without WASD.
    await resetHome(page);
    await page.mouse.move(cx, cy);
    await page.mouse.dblclick(cx, cy);
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(HOME_ZOOM + 1, 2);
    await expect(stage).toHaveAttribute('data-wasd-loop', 'running');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle', { timeout: 2_000 });
    const afterDoubleClick = await readCamera(page);
    expect(afterDoubleClick.zoom).toBeCloseTo(HOME_ZOOM + 1, 2);
    expect(afterDoubleClick.center).toBe(HOME_CENTER);

    // A user drag pauses/clears WASD; after dragend the camera is stable and a
    // fresh keydown works rather than the old held W drifting the map.
    await resetHome(page);
    await page.mouse.move(cx, cy);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await page.waitForTimeout(70);
    const beforeDrag = await readCamera(page);
    await page.mouse.down();
    await page.mouse.move(cx + 80, cy + 12, { steps: 6 });
    await page.mouse.up();
    await expect(stage).toHaveAttribute('data-wasd-pressed', '');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');
    // MapLibre's native drag inertia may coast briefly (its moveend is the next
    // published data-map-center). Wait it out, then verify cleared W cannot
    // later resume drifting.
    await page.waitForTimeout(1_200);
    const dragged = await readCamera(page);
    expect(dragged.center).not.toBe(beforeDrag.center);
    await page.waitForTimeout(180);
    expect((await readCamera(page)).center).toBe(dragged.center);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyD');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyD');
    await page.waitForTimeout(80);
    await page.keyboard.up('KeyD');
    expect((await readCamera(page)).lon).toBeGreaterThan(dragged.lon + 0.05);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('auto-focus lock ignores W/wheel/keyboard zoom; unlocked dwell resumes wheel zoom and WASD', async () => {
  const context = await launchAtlas();
  const { page } = context;
  const root = page.locator('[data-testid="app-root"]');
  const stage = page.locator('[data-testid="map-stage"]');
  try {
    await waitForAtlasReady(context);
    await blurToBody(page);
    const [cx, cy] = await mapCenterPoint(page);
    await page.mouse.move(cx, cy);
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'true');
    const lockedTarget = await targetZoom(page);
    const lockedCamera = await readCamera(page);
    const dwell = page.waitForFunction(
      () => document.querySelector('[data-testid="app-root"]')?.getAttribute('data-auto-focus-phase') === 'dwelling',
      null,
      { timeout: 5_000 },
    );
    await page.keyboard.down('KeyW');
    await page.mouse.wheel(0, -300);
    await page.keyboard.press('Equal');
    await page.keyboard.press('Minus');
    await page.waitForTimeout(70);
    expect(await stage.getAttribute('data-wasd-pressed')).toBe('');
    expect(await stage.getAttribute('data-wasd-loop')).toBe('idle');
    expect(await targetZoom(page)).toBeCloseTo(lockedTarget, 3);
    expect((await readCamera(page)).center).toBe(lockedCamera.center);
    await page.keyboard.up('KeyW');

    await dwell;
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'dwelling');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect.poll(async () => (await readCamera(page)).center, { timeout: 3_000 }).toBe(LONDON_CENTER);
    const unlocked = await readCamera(page);
    expect(unlocked.zoom).toBeCloseTo(7, 1);
    expect(await targetZoom(page)).toBeCloseTo(7, 2);
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');
    // Lock the current event so the rest of the test cannot race auto-resume.
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');

    await page.mouse.move(cx, cy);
    await page.mouse.wheel(0, -180);
    await expect.poll(async () => targetZoom(page), { timeout: 1_500 }).toBeCloseTo(7.396, 2);
    await expect.poll(async () => (await readCamera(page)).zoom, { timeout: 1_500 }).toBeGreaterThan(7.05);
    await expect(stage).toHaveAttribute('data-wasd-loop', 'running');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle', { timeout: 2_000 });
    const afterWheel = await readCamera(page);
    expect(afterWheel.center).toBe(LONDON_CENTER);
    expect(afterWheel.zoom).toBeCloseTo(7.396, 2);

    await page.keyboard.down('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('KeyW');
    await page.waitForTimeout(120);
    await page.keyboard.up('KeyW');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('');
    expect((await readCamera(page)).lat).toBeGreaterThan(afterWheel.lat + 0.08);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
