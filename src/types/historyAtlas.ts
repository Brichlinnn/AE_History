import type { FeatureCollection, GeoJsonProperties, Geometry } from 'geojson';

export type CountryCode = 'UK' | 'US' | 'BOTH' | 'OTHER';

export type EventCategory =
  | 'politics'
  | 'war'
  | 'treaty'
  | 'economy'
  | 'society'
  | 'science'
  | 'culture'
  | 'disaster'
  | 'rights'
  | 'exploration';

export type SourceStatus = 'verified' | 'seed';

export type DatePrecision = 'day' | 'month' | 'year' | 'era';

export interface HistoryEvent {
  id: string;
  date_start: string;
  date_end: string | null;
  place_id: string;
  lat: number;
  lon: number;
  country: CountryCode;
  title_zh: string;
  title_en: string;
  summary_zh: string;
  category: EventCategory;
  importance: 1 | 2 | 3 | 4 | 5;
  source_url: string;
  source_title: string;
  source_status: SourceStatus;
  // Optional, backwards-compatible governance metadata. Legacy event files
  // without these properties remain valid and loadable.
  date_precision?: DatePrecision;
  subcategory?: string | null;
  context_zh?: string | null;
  significance_zh?: string | null;
  key_people?: string[];
  tags?: string[];
  related_event_ids?: string[];
  source_publisher?: string | null;
  verified_at?: string | null;
}

export interface Place {
  id: string;
  name_zh: string;
  name_en: string;
  lat: number;
  lon: number;
  key_place: boolean;
  aliases: string[];
}

export interface KeyPlace {
  id: string;
  active_from: string | null;
  active_to: string | null;
}

export interface AppInfo {
  version: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  packaged: boolean;
  userDataPath: string;
  logPath: string;
}

export interface AtlasData {
  events: HistoryEvent[];
  places: Place[];
  keyPlaces: KeyPlace[];
  countries: FeatureCollection<Geometry, GeoJsonProperties>;
  territories: FeatureCollection<Geometry, GeoJsonProperties>;
}

export interface HistoryAtlasBridge {
  readData: (fileName: string) => Promise<unknown>;
  log: (level: 'debug' | 'info' | 'warn' | 'error', scope: string, message: string, details?: unknown) => void;
  openExternal: (url: string) => Promise<boolean>;
  getAppInfo: () => Promise<AppInfo>;
  restartApp: () => void;
}
