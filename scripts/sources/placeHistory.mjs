/**
 * Optional historical metadata for key places. Years are approximate founding
 * or first-charter markers for map label visibility, not a statement about the
 * earliest human settlement. Historical names are illustrative era labels.
 */
export const placeHistory = {
  london: { founded_year: 43, active_from: '1600-01-01', active_to: null, historical_names: [] },
  edinburgh: { founded_year: 1124, active_from: '1600-01-01', active_to: null, historical_names: [] },
  manchester: { founded_year: 1301, active_from: '1600-01-01', active_to: null, historical_names: [] },
  liverpool: { founded_year: 1207, active_from: '1600-01-01', active_to: null, historical_names: [] },
  bristol: { founded_year: 1155, active_from: '1600-01-01', active_to: null, historical_names: [] },
  oxford: { founded_year: 912, active_from: '1600-01-01', active_to: null, historical_names: [] },
  cambridge: { founded_year: 1209, active_from: '1600-01-01', active_to: null, historical_names: [] },
  boston: {
    founded_year: 1630,
    active_from: '1630-01-01',
    active_to: null,
    historical_names: [{ name_zh: '波士顿', name_en: 'Boston', from_year: 1630, to_year: null }],
  },
  'new-york': {
    founded_year: 1624,
    active_from: '1624-01-01',
    active_to: null,
    historical_names: [
      { name_zh: '新阿姆斯特丹', name_en: 'New Amsterdam', from_year: 1624, to_year: 1664 },
    ],
  },
  philadelphia: { founded_year: 1682, active_from: '1682-01-01', active_to: null, historical_names: [] },
  'washington-dc': { founded_year: 1790, active_from: '1790-01-01', active_to: null, historical_names: [] },
  chicago: { founded_year: 1833, active_from: '1833-01-01', active_to: null, historical_names: [] },
  'los-angeles': { founded_year: 1781, active_from: '1781-01-01', active_to: null, historical_names: [] },
  'san-francisco': { founded_year: 1776, active_from: '1776-01-01', active_to: null, historical_names: [] },
  jamestown: { founded_year: 1607, active_from: '1607-01-01', active_to: null, historical_names: [] },
  gettysburg: { founded_year: 1786, active_from: '1786-01-01', active_to: null, historical_names: [] },
  // Alaska: Russian-era and later American settlements carry only the names
  // that existed in their own era (e.g. Sitka was New Archangel until 1867).
  'kayak-island': { founded_year: 1741, active_from: '1741-01-01', active_to: null, historical_names: [] },
  kodiak: {
    founded_year: 1784,
    active_from: '1784-01-01',
    active_to: null,
    historical_names: [{ name_zh: '科迪亚克（俄属定居点）', name_en: 'Kodiak (Russian settlement)', from_year: 1784, to_year: 1867 }],
  },
  sitka: {
    founded_year: 1799,
    active_from: '1799-01-01',
    active_to: null,
    historical_names: [{ name_zh: '新阿尔汉格尔斯克', name_en: 'New Archangel', from_year: 1799, to_year: 1867 }],
  },
  juneau: { founded_year: 1880, active_from: '1880-01-01', active_to: null, historical_names: [] },
  skagway: { founded_year: 1897, active_from: '1897-01-01', active_to: null, historical_names: [] },
  fairbanks: { founded_year: 1903, active_from: '1903-01-01', active_to: null, historical_names: [] },
  anchorage: { founded_year: 1914, active_from: '1914-01-01', active_to: null, historical_names: [] },
  'dutch-harbor': { founded_year: 1941, active_from: '1941-01-01', active_to: null, historical_names: [] },
  valdez: { founded_year: 1898, active_from: '1898-01-01', active_to: null, historical_names: [] },
  'prudhoe-bay': { founded_year: 1968, active_from: '1968-01-01', active_to: null, historical_names: [] },
  // Hawaii: no American city label before the period in which these places
  // became capitals/ports; Honolulu's court moved there in 1804.
  'waimea-kauai': { founded_year: 1778, active_from: '1778-01-01', active_to: null, historical_names: [] },
  honolulu: {
    founded_year: 1804,
    active_from: '1804-01-01',
    active_to: null,
    historical_names: [{ name_zh: '火奴鲁鲁', name_en: 'Honolulu', from_year: 1804, to_year: null }],
  },
  'pearl-harbor': { founded_year: 1908, active_from: '1908-01-01', active_to: null, historical_names: [] },
};
