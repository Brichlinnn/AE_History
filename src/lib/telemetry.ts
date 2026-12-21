type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export function safeLog(level: LogLevel, scope: string, message: string, details?: unknown): void {
  try {
    window.historyAtlas?.log(level, scope, message, details);
  } catch {
    // Logging must never cause a secondary renderer failure.
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}
