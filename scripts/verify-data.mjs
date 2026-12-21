import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAtlasData } from './lib/validateData.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.join(root, 'data');

function readJson(fileName) {
  return JSON.parse(fs.readFileSync(path.join(dataDirectory, fileName), 'utf8'));
}

const bundle = {
  events: readJson('events.json'),
  places: readJson('places.json'),
  keyPlaces: readJson('key_places.json'),
  countries: readJson('countries.geojson'),
  territories: readJson('territories.geojson'),
};
const result = validateAtlasData(bundle);
console.log(JSON.stringify(result.stats, null, 2));
if (!result.ok) {
  for (const error of result.errors) console.error(`✗ ${error}`);
  process.exitCode = 1;
} else {
  console.log('✓ Atlas data passed all structural, coverage, and provenance-guard checks.');
}
