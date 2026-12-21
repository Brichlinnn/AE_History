import { errorMessage, safeLog } from './telemetry';

function stackOf(error: unknown): string | null {
  if (error instanceof Error) return error.stack ?? null;
  if (typeof error === 'object' && error !== null && 'stack' in error) {
    const stack = (error as { stack?: unknown }).stack;
    return typeof stack === 'string' ? stack : null;
  }
  return null;
}

/**
 * Installs the two global renderer handlers required by the crash-protection
 * specification. Logging goes through the narrow preload bridge to main.log.
 */
export function installGlobalErrorReporting(): void {
  window.onerror = (message, source, lineno, colno, error) => {
    try {
      safeLog('error', 'window.onerror', String(message), {
        source: source ?? null,
        lineno: lineno ?? null,
        colno: colno ?? null,
        stack: stackOf(error),
      });
    } catch {
      // Never let diagnostics throw inside the error path.
    }
    return false;
  };

  window.onunhandledrejection = (event) => {
    try {
      const reason = event.reason;
      safeLog(
        'error',
        'window.onunhandledrejection',
        reason instanceof Error ? reason.message : errorMessage(reason),
        {
          stack: stackOf(reason),
          type: typeof reason,
        },
      );
    } catch {
      // Never let diagnostics throw inside the error path.
    }
  };
}
