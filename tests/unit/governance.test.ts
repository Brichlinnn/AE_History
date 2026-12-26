import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateAtlasData } from '../../scripts/lib/validateData.mjs';
import { validateGovernanceData } from '../../tooling/validate-data.mjs';

const root = path.resolve(__dirname, '..', '..');
function readJson(fileName: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(root, 'data', fileName), 'utf8'));
}

function loadBundle() {
  return {
    events: readJson('events.json') as Array<Record<string, unknown>>,
    places: readJson('places.json') as Array<Record<string, unknown>>,
    keyPlaces: readJson('key_places.json') as Array<Record<string, unknown>>,
    countries: readJson('countries.geojson'),
    territories: readJson('territories.geojson'),
  };
}

function governanceInput(bundle: ReturnType<typeof loadBundle>) {
  return { events: bundle.events, places: bundle.places, keyPlaces: bundle.keyPlaces };
}

const OPTIONAL_FIELDS = [
  'date_precision',
  'subcategory',
  'context_zh',
  'significance_zh',
  'key_people',
  'tags',
  'related_event_ids',
  'source_publisher',
  'verified_at',
  'historical_affiliation',
];

describe('data governance schema', () => {
  it('passes the local governance validator and reports optional-field coverage', () => {
    const bundle = loadBundle();
    const result = validateGovernanceData(governanceInput(bundle));
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.stats.totalEvents).toBe(390);
    expect(result.stats.totalPlaces).toBe(149);
    expect(result.stats.keyPlaces).toBe(16);
    expect(result.stats.minKeyPlaceEvents).toBe(5);
    expect(result.stats.dateRange).toEqual({ earliest: '1600-12-31', latest: '2025-11-04' });
    expect(result.stats.sourceUrlMissing).toBe(0);
    expect(result.stats.sourceUrlFormatErrors).toBe(0);
    expect(result.stats.uniqueSourceUrls).toBe(384);
    expect(result.stats.sourceHosts).toEqual({ 'en.wikipedia.org': 390 });
    expect(result.stats.sourceStatusCounts).toEqual({ seed: 390 });
    expect(result.stats.seedWithVerifiedAt).toBe(0);
    expect(result.stats.verifiedMissingVerifiedAt).toBe(0);
    expect(result.stats.optionalFieldCoverage).toEqual({
      datePrecision: 390,
      subcategory: 0,
      contextZh: 0,
      significanceZh: 0,
      keyPeopleNonEmpty: 0,
      tagsNonEmpty: 18,
      relatedEventIdsNonEmpty: 0,
      sourcePublisher: 390,
      verifiedAt: 0,
    });
    for (const event of bundle.events) {
      for (const field of OPTIONAL_FIELDS) expect(event, `${String(event.id)}.${field}`).toHaveProperty(field);
      expect(event.date_precision).toBe(
        ['kamehameha-unifies-hawaii', 'klondike-gold-rush-skagway', 'fairbanks-established'].includes(String(event.id))
          ? 'year'
          : 'day',
      );
      expect(event.source_status).toBe('seed');
      expect(event.source_publisher).toBe('Wikipedia');
      expect(event.verified_at).toBeNull();
    }
  });

  it('still accepts legacy events that omit every optional governance field', () => {
    const bundle = loadBundle();
    // Regional Alaska/Hawaii events require the new affiliation code; legacy
    // compatibility continues to cover all pre-existing event records.
    const legacyEvents = bundle.events.map((event) => {
      if (event.historical_affiliation) return event;
      const legacy = { ...event };
      for (const field of OPTIONAL_FIELDS) delete legacy[field];
      return legacy;
    });
    expect(validateAtlasData({ ...bundle, events: legacyEvents }).ok).toBe(true);
    expect(validateGovernanceData({ ...governanceInput(bundle), events: legacyEvents }).ok).toBe(true);
  });

  it('rejects pseudo-verified records, bad URLs, ranges, duplicates and dangling related ids', () => {
    const base = loadBundle();
    const events = base.events.map((event) => ({ ...event }));

    events[0].source_status = 'verified';
    events[0].verified_at = null;
    events[1].source_status = 'seed';
    events[1].verified_at = '2026-12-26';
    events[2].source_url = 'not a url';
    events[3].source_url = 'ftp://example.org/archive';
    events[4].lat = 91;
    events[5].date_start = '1599-12-31';
    events[6].date_precision = 'month';
    events[6].date_start = '1760-03-20';
    events[7].key_people = 'not-an-array';
    events[8].related_event_ids = ['no-such-event'];
    events[9].related_event_ids = [events[9].id];
    events[10].id = events[11].id;

    const result = validateGovernanceData({ events, places: base.places, keyPlaces: base.keyPlaces });
    expect(result.ok).toBe(false);
    const joined = result.errors.join('\n');
    expect(joined).toContain('verified event requires verified_at');
    expect(joined).toContain('verified event cannot rely on Wikipedia alone');
    expect(joined).toContain('seed event must not carry verified_at');
    expect(joined).toContain('source_url is not a valid https page URL');
    expect(joined).toContain('lat out of range');
    expect(joined).toContain('date_start must be a real date within');
    expect(joined).toContain('month precision must start on day 01');
    expect(joined).toContain('key_people must be an array');
    expect(joined).toContain('unknown event no-such-event');
    expect(joined).toContain('cannot reference itself');
    expect(joined).toContain('duplicate event id');
  });

  it('propagates optional-field and verified_at rules through the app data validator', () => {
    const base = loadBundle();
    const broken = {
      ...base,
      events: base.events.map((event) => ({ ...event })),
    };
    broken.events[0].date_precision = 'century';
    broken.events[1].related_event_ids = ['does-not-exist'];
    broken.events[2].source_status = 'verified';
    broken.events[2].verified_at = null;
    broken.events[3].verified_at = '2026-12-26';
    const result = validateAtlasData(broken);
    expect(result.ok).toBe(false);
    const joined = result.errors.join('\n');
    expect(joined).toContain('invalid date_precision');
    expect(joined).toContain('references unknown event does-not-exist');
    expect(joined).toContain('verified event requires verified_at');
    expect(joined).toContain('verified event cannot rely on Wikipedia alone');
    expect(joined).toContain('seed event must not carry verified_at');
  });

  it('enforces required fields and key-place coverage in the local validator', () => {
    const base = loadBundle();
    const events = base.events.filter((event) => event.place_id !== 'liverpool').map((event) => ({ ...event }));
    delete events[0].source_url;
    const result = validateGovernanceData({ events, places: base.places, keyPlaces: base.keyPlaces });
    expect(result.ok).toBe(false);
    const joined = result.errors.join('\n');
    expect(joined).toContain('missing required field source_url');
    expect(joined).toContain('key place liverpool: must have at least 5 events');
    expect(result.stats.sourceUrlMissing).toBeGreaterThanOrEqual(1);
  });
});
