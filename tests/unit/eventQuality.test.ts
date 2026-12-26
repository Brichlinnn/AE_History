import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findDuplicateEventPairs,
  getEventRegion,
  validateRegionalAffiliations,
} from '../../scripts/lib/eventQuality.mjs';
import { validateGovernanceData } from '../../tooling/validate-data.mjs';

const root = path.resolve(__dirname, '..', '..');
const readEvents = () => JSON.parse(fs.readFileSync(path.join(root, 'data', 'events.json'), 'utf8')) as Array<Record<string, unknown>>;

function event(overrides: Record<string, unknown>) {
  return {
    id: 'sample-event',
    date_start: '1900-01-01',
    date_end: null,
    date_precision: 'day',
    place_id: 'boston',
    lat: 42.3601,
    lon: -71.0589,
    country: 'US',
    category: 'society',
    importance: 3,
    title_en: 'Sample event',
    title_zh: '示例事件',
    summary_zh: '这是一个用于测试的独立示例摘要。',
    source_title: 'Sample event',
    source_url: 'https://en.wikipedia.org/wiki/Sample_event',
    source_publisher: 'Wikipedia',
    source_status: 'seed',
    verified_at: null,
    ...overrides,
  };
}

describe('event duplicate audit', () => {
  it('flags same-day Pegasus / translation synonyms such as Attack on Pearl Harbor and Pearl Harbor attack', () => {
    const pairs = findDuplicateEventPairs([
      event({
        id: 'pearl-a',
        date_start: '1941-12-07',
        lat: 21.367,
        lon: -157.95,
        title_en: 'Attack on Pearl Harbor',
        title_zh: '偷袭珍珠港',
        summary_zh: '日本海军航母舰载机偷袭美国夏威夷珍珠港海军基地，重创太平洋舰队，美国次日对日宣战。',
        source_title: 'Attack on Pearl Harbor',
      }),
      event({
        id: 'pearl-b',
        date_start: '1941-12-07',
        lat: 21.367,
        lon: -157.95,
        title_en: 'Pearl Harbor attack',
        title_zh: '日本偷袭珍珠港',
        summary_zh: '日军航母舰载机偷袭美国夏威夷珍珠港海军基地，重创太平洋舰队，次日美国对日宣战。',
        source_title: 'Attack on Pearl Harbor',
      }),
    ]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].ids).toEqual(['pearl-a', 'pearl-b']);
    expect(pairs[0].reasons.join(' ')).toMatch(/title|summary/);
  });

  it('flags nearby same-theme title variants but not distinct same-day milestones at one place', () => {
    const sameTheme = findDuplicateEventPairs([
      event({ id: 'boston-a', date_start: '1630-09-07', title_en: 'Boston is founded', title_zh: '波士顿建立', source_title: 'Boston' }),
      event({ id: 'boston-b', date_start: '1630-09-09', title_en: 'Founding of Boston', title_zh: '波士顿的建立', source_title: 'History of Boston' }),
    ]);
    expect(sameTheme.map((pair) => pair.ids)).toEqual([['boston-a', 'boston-b']]);

    const distinct = findDuplicateEventPairs([
      event({
        id: 'gettysburg-address',
        date_start: '1863-11-19',
        title_en: 'Gettysburg Address',
        title_zh: '葛底斯堡演说',
        summary_zh: '林肯在葛底斯堡国家公墓落成典礼上发表简短演说，重申人人生而平等的原则。',
        source_title: 'Gettysburg Address',
        lat: 39.8309,
        lon: -77.2311,
      }),
      event({
        id: 'gettysburg-cemetery-dedicated',
        date_start: '1863-11-19',
        title_en: 'Gettysburg National Cemetery is dedicated',
        title_zh: '葛底斯堡国家公墓落成',
        summary_zh: '安葬联邦军阵亡者的葛底斯堡国家公墓举行落成典礼，两天后林肯发表葛底斯堡演说。',
        source_title: 'Gettysburg National Cemetery',
        lat: 39.8309,
        lon: -77.2311,
      }),
    ]);
    expect(distinct).toEqual([]);
  });

  it('checks explicit Alaska/Hawaii historical affiliation, date and pre-sovereignty country', () => {
    const events = readEvents();
    const result = validateRegionalAffiliations(events);
    expect(result.errors).toEqual([]);
    expect(result.alaskaEvents).toBe(12);
    expect(result.hawaiiEvents).toBe(6);
    expect(getEventRegion(events.find((item) => item.id === 'alaska-purchase-treaty'))).toBe('alaska');
    expect(getEventRegion(events.find((item) => item.id === 'pearl-harbor'))).toBe('hawaii');
    expect(events.filter((item) => item.id === 'pearl-harbor')).toHaveLength(1);

    const bad = validateRegionalAffiliations([
      ...events,
      event({
        id: 'bad-russian-alaska',
        date_start: '1800-01-01',
        lat: 64.2,
        lon: -149.9,
        country: 'US',
        tags: ['alaska'],
        historical_affiliation: 'alaska-us-district',
      }),
      event({
        id: 'bad-kingdom-hawaii',
        date_start: '1850-01-01',
        lat: 21.3,
        lon: -157.86,
        country: 'OTHER',
        tags: ['hawaii'],
        historical_affiliation: 'hawaii-us-state',
      }),
    ]);
    expect(bad.errors.join('\n')).toContain('bad-russian-alaska');
    expect(bad.errors.join('\n')).toContain('pre-1867 Alaska');
    expect(bad.errors.join('\n')).toContain('bad-kingdom-hawaii');
    expect(bad.errors.join('\n')).toContain('expected hawaii-kingdom');
  });

  it('makes the existing governance validator fail and list ids for a duplicate event', () => {
    const events = readEvents();
    const original = events.find((item) => item.id === 'pearl-harbor')!;
    const duplicate = event({
      ...original,
      id: 'pearl-harbor-synonym-duplicate',
      title_en: 'Pearl Harbor attack',
      title_zh: '偷袭珍珠港',
      tags: [...(Array.isArray(original.tags) ? original.tags : [])],
    });
    const places = JSON.parse(fs.readFileSync(path.join(root, 'data', 'places.json'), 'utf8'));
    const keyPlaces = JSON.parse(fs.readFileSync(path.join(root, 'data', 'key_places.json'), 'utf8'));
    const result = validateGovernanceData({ events: [...events, duplicate], places, keyPlaces });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/Duplicate event candidates pearl-harbor \/ pearl-harbor-synonym-duplicate|pearl-harbor-synonym-duplicate \/ pearl-harbor/);
  });
});
