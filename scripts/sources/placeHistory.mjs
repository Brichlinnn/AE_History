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
};
