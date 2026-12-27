import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateAtlasData } from '../../scripts/lib/validateData.mjs';
import { TOPIC_ALIASES } from '../../src/lib/topicAliases';

const root = path.resolve(__dirname, '..', '..');
function readJson(fileName: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(root, 'data', fileName), 'utf8'));
}

function loadBundle() {
  return {
    events: readJson('events.json') as Array<Record<string, unknown>>,
    places: readJson('places.json'),
    keyPlaces: readJson('key_places.json'),
    countries: readJson('countries.geojson'),
    territories: readJson('territories.geojson'),
  };
}

describe('bundled atlas dataset', () => {
  it('satisfies the event, country, category, key-place and source-bottom-line requirements', () => {
    const bundle = loadBundle();
    const result = validateAtlasData(bundle);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.stats.totalEvents).toBe(390);
    expect(result.stats.totalPlaces).toBe(149);
    expect(result.stats.keyPlaces).toBe(16);
    expect(result.stats.countryCounts.UK).toBe(163);
    expect(result.stats.countryCounts.US).toBe(203);
    expect(result.stats.countryCounts.BOTH).toBe(19);
    expect(result.stats.countryCounts.OTHER).toBe(5);
    expect(result.stats.countryCounts.UK).toBeGreaterThanOrEqual(80);
    expect(result.stats.countryCounts.US).toBeGreaterThanOrEqual(80);
    expect(result.stats.earliest).toBe('1600-12-31');
    expect(result.stats.latest).toBe('2025-11-04');
    expect(Object.keys(result.stats.categoryCounts)).toHaveLength(10);
    for (const count of Object.values(result.stats.categoryCounts) as number[]) expect(count).toBeGreaterThan(0);
    for (const required of [
      'london',
      'edinburgh',
      'manchester',
      'liverpool',
      'bristol',
      'boston',
      'new-york',
      'philadelphia',
      'washington-dc',
      'chicago',
      'los-angeles',
      'san-francisco',
    ]) {
      expect(result.stats.keyPlaceEventCounts[required]).toBeGreaterThanOrEqual(5);
    }
    for (const count of Object.values(result.stats.keyPlaceEventCounts) as number[]) expect(count).toBeGreaterThanOrEqual(5);
    expect(result.stats.seedCount).toBe(390);
    expect(result.stats.verifiedCount).toBe(0);
    expect(result.stats.countryFeatures).toBe(242);
    expect(result.stats.territoryFeatures).toBe(134);
    expect(result.stats.territorySeedCount).toBe(134);
    expect(result.stats.territoryOverviewCount).toBe(134);
    expect(result.stats.alaskaEventCount).toBe(12);
    expect(result.stats.hawaiiEventCount).toBe(6);
    expect(result.stats.duplicateEventCandidates).toBe(0);
  });

  it('keeps every topic alias pointing at a real bundled event', () => {
    const eventIds = new Set((readJson('events.json') as Array<{ id: string }>).map((event) => event.id));
    for (const alias of TOPIC_ALIASES) {
      expect(alias.phrases.length).toBeGreaterThan(0);
      expect(alias.eventIds.length).toBeGreaterThan(0);
      for (const id of alias.eventIds) expect(eventIds.has(id), id).toBe(true);
    }
  });

  it('keeps every event tied to a public Wikipedia URL, a known place and matching coordinates', () => {
    const bundle = loadBundle();
    const events = bundle.events;
    const places = new Map((bundle.places as Array<Record<string, unknown>>).map((place) => [place.id, place]));
    for (const event of events) {
      expect(String(event.source_url)).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\/.+/);
      expect(String(event.source_url)).not.toBe('https://en.wikipedia.org/wiki/');
      expect(typeof event.source_title).toBe('string');
      expect(String(event.source_title).length).toBeGreaterThan(0);
      const place = places.get(event.place_id);
      expect(place, String(event.id)).toBeTruthy();
      expect(event.lat).toBe(place?.lat);
      expect(event.lon).toBe(place?.lon);
      expect(['UK', 'US', 'BOTH', 'OTHER']).toContain(event.country);
      expect(event.date_start as string >= '1600-01-01').toBe(true);
      expect(event.date_start as string <= '2025-12-31').toBe(true);
    }
  });

  it('reports structural data defects instead of silently accepting them', () => {
    const bundle = loadBundle();
    const broken = {
      ...bundle,
      events: bundle.events.map((event) => ({ ...event })),
      keyPlaces: bundle.keyPlaces as Array<Record<string, unknown>>,
    };
    broken.events[0].source_url = '';
    broken.events[0].source_status = 'trust-me';
    broken.events[1].id = broken.events[0].id;
    broken.events[2].lat = 999;
    const result = validateAtlasData(broken);
    expect(result.ok).toBe(false);
    expect(result.errors.some((error: string) => error.includes('source_url'))).toBe(true);
    expect(result.errors.some((error: string) => error.includes('source_status'))).toBe(true);
    expect(result.errors.some((error: string) => error.includes('Duplicate event id'))).toBe(true);
    expect(result.errors.some((error: string) => error.includes('invalid lat'))).toBe(true);
  });

  it('reports a key place that has fewer than five events', () => {
    const bundle = loadBundle();
    const result = validateAtlasData({
      ...bundle,
      events: bundle.events.filter((event) => event.place_id !== 'liverpool'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.some((error: string) => error.includes('liverpool') && error.includes('at least 5 events'))).toBe(true);
  });

  it('reports a preset year with no dated events', () => {
    const bundle = loadBundle();
    const result = validateAtlasData({
      ...bundle,
      events: (bundle.events as Array<Record<string, unknown>>).filter(
        (event) => !String(event.date_start).startsWith('1600-'),
      ),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.some((error: string) => error.includes('preset year 1600'))).toBe(true);
  });

  it('validates historical place metadata and schematic territory provenance', () => {
    const bundle = loadBundle();
    const broken = {
      ...bundle,
      places: (bundle.places as Array<Record<string, unknown>>).map((place) => ({ ...place })),
      territories: structuredClone(bundle.territories) as {
        type: string;
        features: Array<{ properties: Record<string, unknown> }>;
      },
    };
    const boston = broken.places.find((place) => place.id === 'boston');
    expect(boston?.founded_year).toBe(1630);
    if (boston) boston.founded_year = 'long ago';
    broken.territories.features[0].properties.source_status = 'verified';
    broken.territories.features[0].properties.active_to = '1500-01-01';
    const result = validateAtlasData(broken);
    expect(result.ok).toBe(false);
    expect(result.errors.some((error: string) => error.includes('boston has invalid founded_year'))).toBe(true);
    expect(result.errors.some((error: string) => error.includes('source_status must be seed'))).toBe(true);
    expect(result.errors.some((error: string) => error.includes('active_to precedes active_from'))).toBe(true);
  });
});
