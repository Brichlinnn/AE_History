/**
 * Shared editorial quality signals used by both the app-side validator
 * (scripts/lib/validateData.mjs) and the governance CLI
 * (tooling/validate-data.mjs). Pure, offline and deterministic.
 */

export const REGIONAL_AFFILIATION_CODES = [
  'alaska-indigenous',
  'russian-america',
  'alaska-us-district',
  'alaska-territory',
  'alaska-state',
  'hawaii-indigenous',
  'hawaii-kingdom',
  'hawaii-republic',
  'hawaii-us-territory',
  'hawaii-us-state',
];

export const REQUIRED_REGIONAL_EVENT_IDS = [
  'pearl-harbor',
  'alaska-purchase-treaty',
  'alaska-statehood',
  'hawaii-annexation',
  'hawaii-statehood',
];

const ALASKA_GEO_EVENT_IDS = new Set(['alaska-purchase-treaty']);

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

function isAlaskaLocation(lat, lon) {
  return lat >= 51 && lat <= 72.6 && lon >= -180 && lon <= -129;
}

function isHawaiiLocation(lat, lon) {
  return lat >= 18 && lat <= 29 && lon >= -179 && lon <= -154;
}

export function getEventRegion(event) {
  const tags = Array.isArray(event?.tags) ? event.tags : [];
  if (tags.includes('alaska') || ALASKA_GEO_EVENT_IDS.has(event?.id)) return 'alaska';
  if (tags.includes('hawaii')) return 'hawaii';
  const code = event?.historical_affiliation;
  if (typeof code === 'string') {
    if (code.startsWith('alaska-') || code === 'russian-america') return 'alaska';
    if (code.startsWith('hawaii-')) return 'hawaii';
  }
  if (isAlaskaLocation(event?.lat, event?.lon)) return 'alaska';
  if (isHawaiiLocation(event?.lat, event?.lon)) return 'hawaii';
  return null;
}

export function expectedRegionalAffiliation(date, region) {
  if (region === 'alaska') {
    if (date < '1741-01-01') return 'alaska-indigenous';
    if (date < '1867-01-01') return 'russian-america';
    if (date < '1912-01-01') return 'alaska-us-district';
    if (date < '1959-01-01') return 'alaska-territory';
    return 'alaska-state';
  }
  if (region === 'hawaii') {
    if (date < '1795-01-01') return 'hawaii-indigenous';
    if (date < '1893-01-01') return 'hawaii-kingdom';
    if (date < '1898-01-01') return 'hawaii-republic';
    if (date < '1959-01-01') return 'hawaii-us-territory';
    return 'hawaii-us-state';
  }
  return null;
}

function regionalDateOK(date, region) {
  if (region === 'alaska') return date >= '1741-01-01' && date <= '2025-12-31';
  return date >= '1778-01-01' && date <= '2025-12-31';
}

/**
 * Alaska/Hawaii events must carry an explicit era/region code matching the
 * date, and pre-sovereignty events must never be internally grouped as US.
 */
export function validateRegionalAffiliations(events) {
  const errors = [];
  let alaskaEvents = 0;
  let hawaiiEvents = 0;
  const ids = new Set(Array.isArray(events) ? events.map((event) => event?.id) : []);
  for (const requiredId of REQUIRED_REGIONAL_EVENT_IDS) {
    if (!ids.has(requiredId)) errors.push(`required Alaska/Hawaii event missing: ${requiredId}`);
  }
  for (const event of Array.isArray(events) ? events : []) {
    if (!event || typeof event !== 'object') continue;
    const label = `event ${String(event.id)}`;
    const region = getEventRegion(event);
    const code = event.historical_affiliation;
    if (code !== undefined && code !== null) {
      if (!isNonEmptyString(code) || !REGIONAL_AFFILIATION_CODES.includes(code)) {
        errors.push(`${label}: invalid historical_affiliation ${String(code)}`);
      }
    }
    if (!region) {
      if (code) errors.push(`${label}: historical_affiliation is set but event is not identifiable as Alaska/Hawaii`);
      continue;
    }
    if (region === 'alaska') alaskaEvents += 1;
    else hawaiiEvents += 1;
    if (!isNonEmptyString(event.date_start)) continue;
    if (!regionalDateOK(event.date_start, region)) {
      errors.push(`${label}: ${region} event date outside regional timeline: ${event.date_start}`);
    }
    const expected = expectedRegionalAffiliation(event.date_start, region);
    if (!isNonEmptyString(code)) {
      errors.push(`${label}: ${region} event requires historical_affiliation (${expected})`);
    } else if (code !== expected) {
      errors.push(`${label}: historical_affiliation ${code} does not match ${region} date (expected ${expected})`);
    }
    if (region === 'alaska' && event.date_start < '1867-01-01' && ['US', 'BOTH'].includes(event.country)) {
      errors.push(`${label}: pre-1867 Alaska event must not be grouped as ${event.country}`);
    }
    if (region === 'hawaii' && event.date_start < '1898-01-01' && ['US', 'BOTH'].includes(event.country)) {
      errors.push(`${label}: pre-1898 Hawaii event must not be grouped as ${event.country}`);
    }
  }
  return { errors, alaskaEvents, hawaiiEvents };
}

// ── Duplicate / near-duplicate editorial signals ───────────────────────────

const EN_STOP = new Set([
  'a', 'an', 'the', 'of', 'on', 'in', 'at', 'to', 'and', 'for', 'by', 'from', 'is', 'are',
  'was', 'were', 'be', 'been', 'its', 'it', 'as', 'with', 'during', 'into', 'after', 'before',
]);

const normalizeText = (value) =>
  String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');

const inflection = (token) => {
  if (token.length > 5 && token.endsWith('ing')) return token.slice(0, -3);
  if (token.length > 4 && token.endsWith('ed')) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith('es')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1);
  return token;
};

function englishTokens(value) {
  return normalizeText(value)
    .split(' ')
    .filter((token) => token.length > 0 && !EN_STOP.has(token))
    .map(inflection);
}

function jaccard(left, right) {
  const a = new Set(left);
  const b = new Set(right);
  if (a.size === 0 || b.size === 0) return 0;
  let overlap = 0;
  for (const token of a) if (b.has(token)) overlap += 1;
  return overlap / (a.size + b.size - overlap);
}

function bigrams(value) {
  const compact = normalizeText(value).replace(/\s+/g, '');
  if (compact.length <= 1) return compact ? [compact] : [];
  const result = [];
  for (let index = 0; index < compact.length - 1; index += 1) result.push(compact.slice(index, index + 2));
  return result;
}

function dice(left, right) {
  const a = bigrams(left);
  const b = bigrams(right);
  if (a.length === 0 || b.length === 0) return 0;
  const counts = new Map();
  for (const gram of a) counts.set(gram, (counts.get(gram) ?? 0) + 1);
  let overlap = 0;
  for (const gram of b) {
    const count = counts.get(gram) ?? 0;
    if (count > 0) {
      overlap += 1;
      counts.set(gram, count - 1);
    }
  }
  return (2 * overlap) / (a.length + b.length);
}

function dateDayIndex(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [year, month, day] = date.split('-').map(Number);
  const ms = Date.UTC(year, month - 1, day);
  return Number.isFinite(ms) ? Math.round(ms / 86400000) : null;
}

function distanceKm(left, right) {
  if (![left.lat, left.lon, right.lat, right.lon].every(Number.isFinite)) return Infinity;
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(right.lat - left.lat);
  const dLon = toRad(right.lon - left.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(left.lat)) * Math.cos(toRad(right.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function similarityDetail(left, right) {
  const enA = englishTokens(left.title_en);
  const enB = englishTokens(right.title_en);
  const sourceA = englishTokens(left.source_title);
  const sourceB = englishTokens(right.source_title);
  return {
    titleEn: jaccard(enA, enB),
    titleZh: dice(left.title_zh, right.title_zh),
    summaryZh: dice(left.summary_zh, right.summary_zh),
    sourceTitle: jaccard(sourceA, sourceB),
    exactTitleEn: normalizeText(left.title_en) === normalizeText(right.title_en),
    exactTitleZh: normalizeText(left.title_zh) === normalizeText(right.title_zh),
  };
}

/**
 * Returns human-readable duplicate reasons for same-event candidates:
 *  - same day + equivalent/high-similarity English or Chinese title/summary;
 *  - within 3 days + <=15 km + same theme (source/title/category) + high similarity.
 * Shared source URLs or same-place/same-day distinct milestones are NOT duplicates.
 */
export function findDuplicateEventPairs(events) {
  const pairs = [];
  const valid = (Array.isArray(events) ? events : []).filter(
    (event) => event && typeof event === 'object' && isNonEmptyString(event.id) && isNonEmptyString(event.date_start),
  );
  for (let i = 0; i < valid.length; i += 1) {
    for (let j = i + 1; j < valid.length; j += 1) {
      const left = valid[i];
      const right = valid[j];
      const dayA = dateDayIndex(left.date_start);
      const dayB = dateDayIndex(right.date_start);
      if (dayA === null || dayB === null) continue;
      const dayGap = Math.abs(dayA - dayB);
      const km = distanceKm(left, right);
      if (dayGap > 3) continue;
      const sim = similarityDetail(left, right);
      const reasons = [];
      if (dayGap === 0) {
        if (sim.exactTitleEn || sim.titleEn >= 0.72) reasons.push(`same-day English title similarity ${sim.titleEn.toFixed(2)}`);
        if (sim.exactTitleZh || sim.titleZh >= 0.78) reasons.push(`same-day Chinese title similarity ${sim.titleZh.toFixed(2)}`);
        if (sim.summaryZh >= 0.86 && (km <= 15 || sim.sourceTitle >= 0.5)) reasons.push(`same-day summary similarity ${sim.summaryZh.toFixed(2)}`);
        if (km <= 15 && sim.sourceTitle >= 0.85 && (sim.titleEn >= 0.3 || sim.titleZh >= 0.5)) {
          reasons.push(`same-day same-source/place theme similarity (title ${sim.titleEn.toFixed(2)})`);
        }
      } else if (km <= 15) {
        if (sim.titleEn >= 0.72 || sim.titleZh >= 0.78) reasons.push(`within-${dayGap}d same-theme title similarity ${sim.titleEn.toFixed(2)}/${sim.titleZh.toFixed(2)}`);
        if (sim.sourceTitle >= 0.85 && sim.summaryZh >= 0.75 && (sim.titleEn >= 0.35 || sim.titleZh >= 0.5)) {
          reasons.push(`within-${dayGap}d same-source nearby high-similarity event`);
        }
      }
      if (reasons.length > 0) pairs.push({ ids: [left.id, right.id], date: left.date_start, days: dayGap, km: Number(km.toFixed(2)), reasons });
    }
  }
  return pairs;
}
