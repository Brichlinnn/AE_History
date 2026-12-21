import fs from 'node:fs';
import path from 'node:path';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const MAX_LOG_BYTES = 5 * 1024 * 1024;
let logFilePath: string | null = null;

function rotateIfNeeded(filePath: string): void {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size < MAX_LOG_BYTES) return;
    const rotated = `${filePath}.1`;
    try {
      fs.rmSync(rotated, { force: true });
    } catch {
      // A locked old rotation must not stop fresh logging.
    }
    fs.renameSync(filePath, rotated);
  } catch {
    // The file does not exist yet (or cannot be stat'ed): appendFileSync will handle errors.
  }
}

export function initLogging(logsDirectory: string): string {
  fs.mkdirSync(logsDirectory, { recursive: true });
  logFilePath = path.join(logsDirectory, 'main.log');
  rotateIfNeeded(logFilePath);
  appendLog('info', 'logger', 'Log initialized', { file: logFilePath });
  return logFilePath;
}

export function getLogFilePath(): string {
  return logFilePath ?? path.join(process.cwd(), 'main.log');
}

function normalizeDetails(details: unknown): string {
  if (details === undefined) return '';
  try {
    const seen = new WeakSet<object>();
    const json = JSON.stringify(details, (_key, value: unknown) => {
      if (value instanceof Error) {
        return { name: value.name, message: value.message, stack: value.stack };
      }
      if (typeof value === 'bigint') return value.toString();
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) return '[Circular]';
        seen.add(value);
      }
      return value;
    });
    return (json ?? String(details)).slice(0, 12000);
  } catch {
    return String(details).slice(0, 12000);
  }
}

export function appendLog(
  level: LogLevel,
  scope: string,
  message: string,
  details?: unknown,
): void {
  const filePath = logFilePath;
  if (!filePath) return;
  const safeMessage = String(message).replace(/[\r\n]+/g, ' ').slice(0, 4000);
  const detailText = normalizeDetails(details);
  const line = `${new Date().toISOString()} [${level.toUpperCase()}] [${scope}] ${safeMessage}${
    detailText ? ` ${detailText}` : ''
  }\n`;
  try {
    rotateIfNeeded(filePath);
    fs.appendFileSync(filePath, line, 'utf8');
  } catch (error) {
    console.error('Failed to write application log', error);
  }
}
