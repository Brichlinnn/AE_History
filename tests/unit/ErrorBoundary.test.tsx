// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../../src/components/ErrorBoundary';

function ExplodingView(): JSX.Element {
  throw new Error('ATLAS_BOUNDARY_TEST_ERROR');
}

describe('ErrorBoundary crash recovery UI', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('renders healthy children unchanged', async () => {
    await act(async () => {
      root.render(
        <ErrorBoundary>
          <div data-testid="healthy-child">地图已就绪</div>
        </ErrorBoundary>,
      );
    });
    expect(container.querySelector('[data-testid="healthy-child"]')?.textContent).toBe('地图已就绪');
    expect(container.querySelector('[data-testid="renderer-error-screen"]')).toBeNull();
  });

  it('catches a render error and shows a recovery screen with restart/reload choices', async () => {
    await act(async () => {
      root.render(
        <ErrorBoundary>
          <ExplodingView />
        </ErrorBoundary>,
      );
    });
    const fallback = container.querySelector('[data-testid="renderer-error-screen"]');
    expect(fallback).not.toBeNull();
    expect(fallback?.textContent).toContain('界面遇到意外错误');
    expect(fallback?.textContent).toContain('ATLAS_BOUNDARY_TEST_ERROR');
    expect(fallback?.textContent).toContain('%APPDATA%\\AngloAmericanHistoryAtlas\\logs\\main.log');
    expect(fallback?.querySelector('[data-testid="boundary-reload-button"]')?.textContent).toContain('重新加载界面');
    expect(fallback?.querySelector('[data-testid="boundary-restart-button"]')?.textContent).toContain('重新启动应用');
    expect(container.querySelector('[data-testid="healthy-child"]')).toBeNull();
  });
});
