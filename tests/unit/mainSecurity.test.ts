import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ALLOWED_DATA_FILES, getDataDirectory, isAllowedDataFile, readDataFile } from '../../electron/dataStore';
import { isAllowedExternalUrl } from '../../electron/externalLinks';
import { appendLog, getLogFilePath, initLogging } from '../../electron/logger';

const tempDirectories: string[] = [];
function tempDirectory(prefix: string): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirectories.push(directory);
  return directory;
}

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

describe('bundled data store security', () => {
  it('allows only the five whitelisted data files', () => {
    expect([...ALLOWED_DATA_FILES]).toEqual(['events.json', 'places.json', 'key_places.json', 'countries.geojson', 'territories.geojson']);
    expect(isAllowedDataFile('events.json')).toBe(true);
    expect(isAllowedDataFile('../package.json')).toBe(false);
    expect(isAllowedDataFile('main.js')).toBe(false);
    expect(isAllowedDataFile(null)).toBe(false);
  });

  it('reads and parses a whitelisted file but rejects traversal, missing or invalid files', () => {
    const dataDir = tempDirectory('atlas-data-');
    fs.writeFileSync(path.join(dataDir, 'events.json'), '[{"id":"ok"}]', 'utf8');
    fs.writeFileSync(path.join(dataDir, 'places.json'), '{broken', 'utf8');
    expect(readDataFile(dataDir, 'events.json')).toEqual([{ id: 'ok' }]);
    expect(() => readDataFile(dataDir, '../secret.json')).toThrow('不支持的数据文件');
    expect(() => readDataFile(dataDir, 'key_places.json')).toThrow('数据文件不可用');
    expect(() => readDataFile(dataDir, 'places.json')).toThrow('数据文件格式错误');
  });

  it('resolves bundled resources differently in packaged and development modes', () => {
    expect(getDataDirectory({ isPackaged: true, appPath: 'C:\\app', resourcesPath: 'C:\\app\\resources' })).toBe(
      path.join('C:\\app\\resources', 'data'),
    );
    expect(getDataDirectory({ isPackaged: false, appPath: 'C:\\project', resourcesPath: 'C:\\ignored' })).toBe(
      path.join('C:\\project', 'data'),
    );
  });
});

describe('external source URL allowlist', () => {
  it('permits public reference hosts over http(s) and rejects everything else', () => {
    expect(isAllowedExternalUrl('https://en.wikipedia.org/wiki/Boston_Tea_Party')).toBe(true);
    expect(isAllowedExternalUrl('https://www.nps.gov/places/boston.htm')).toBe(true);
    expect(isAllowedExternalUrl('https://www.archives.gov/exhibits')).toBe(true);
    expect(isAllowedExternalUrl('https://github.com/Brichlinnn/AE_History')).toBe(true);
    expect(isAllowedExternalUrl('https://github.com/Brichlinnn/AE_History/issues')).toBe(true);
    expect(isAllowedExternalUrl('https://github.com/Brichlinnn/AE_History/releases')).toBe(true);
    expect(isAllowedExternalUrl('https://github.com/other/project')).toBe(false);
    expect(isAllowedExternalUrl('https://github.com/Brichlinnn/AE_History_evil')).toBe(false);
    expect(isAllowedExternalUrl('https://github.com.evil.example/Brichlinnn/AE_History')).toBe(false);
    expect(isAllowedExternalUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedExternalUrl('file:///C:/Windows/System32/calc.exe')).toBe(false);
    expect(isAllowedExternalUrl('https://en.wikipedia.org.evil.example/wiki/Test')).toBe(false);
    expect(isAllowedExternalUrl('https://evilwikipedia.org/wiki/Test')).toBe(false);
    expect(isAllowedExternalUrl('https://example.com/')).toBe(false);
    expect(isAllowedExternalUrl('https://en.wikipedia.org/wiki/Test#x'.padEnd(3000, 'a'))).toBe(false);
    expect(isAllowedExternalUrl(null)).toBe(false);
  });
});

describe('persistent main log', () => {
  it('writes timestamped, levelled lines and serializes errors/circular details', () => {
    const logsDir = tempDirectory('atlas-logs-');
    const filePath = initLogging(logsDir);
    expect(filePath).toBe(path.join(logsDir, 'main.log'));
    expect(getLogFilePath()).toBe(filePath);
    const circular: Record<string, unknown> = { name: 'loop' };
    circular.self = circular;
    appendLog('warn', 'unit-test', 'hello atlas', { error: new Error('boom'), circular });
    appendLog('error', 'unit-test', 'second line');
    const content = fs.readFileSync(filePath, 'utf8');
    expect(content).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z \[INFO\] \[logger\] Log initialized/m);
    expect(content).toMatch(/\[WARN\] \[unit-test\] hello atlas .*"message":"boom".*"circular":\{.*"\[Circular\]"/);
    expect(content).toContain('[ERROR] [unit-test] second line');
  });

  it('rotates an oversized main.log to main.log.1 before appending new lines', () => {
    const logsDir = tempDirectory('atlas-rotate-');
    const oversized = 'x'.repeat(5 * 1024 * 1024 + 50);
    fs.writeFileSync(path.join(logsDir, 'main.log'), oversized, 'utf8');
    const filePath = initLogging(logsDir);
    expect(fs.existsSync(path.join(logsDir, 'main.log.1'))).toBe(true);
    expect(fs.statSync(path.join(logsDir, 'main.log.1')).size).toBe(oversized.length);
    const fresh = fs.readFileSync(filePath, 'utf8');
    expect(fresh).toContain('Log initialized');
    expect(fresh.length).toBeLessThan(2000);
    appendLog('info', 'unit-test', 'after rotation');
    expect(fs.readFileSync(filePath, 'utf8')).toContain('after rotation');
  });
});
