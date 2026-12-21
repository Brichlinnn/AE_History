import fs from 'node:fs';
import path from 'node:path';

export const ALLOWED_DATA_FILES = new Set([
  'events.json',
  'places.json',
  'key_places.json',
  'countries.geojson',
  'territories.geojson',
]);

export interface DataPathOptions {
  isPackaged: boolean;
  appPath: string;
  resourcesPath: string;
}

export function getDataDirectory(options: DataPathOptions): string {
  return options.isPackaged
    ? path.join(options.resourcesPath, 'data')
    : path.join(options.appPath, 'data');
}

export function isAllowedDataFile(fileName: unknown): fileName is string {
  return typeof fileName === 'string' && ALLOWED_DATA_FILES.has(fileName);
}

export function readDataFile(dataDirectory: string, fileName: unknown): unknown {
  if (!isAllowedDataFile(fileName)) {
    throw new Error('不支持的数据文件');
  }
  const baseDirectory = path.resolve(dataDirectory);
  const targetPath = path.resolve(baseDirectory, fileName);
  if (path.dirname(targetPath).toLowerCase() !== baseDirectory.toLowerCase()) {
    throw new Error('数据路径无效');
  }
  let raw: string;
  try {
    raw = fs.readFileSync(targetPath, 'utf8');
  } catch {
    throw new Error(`数据文件不可用：${fileName}`);
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`数据文件格式错误：${fileName}`);
  }
}
