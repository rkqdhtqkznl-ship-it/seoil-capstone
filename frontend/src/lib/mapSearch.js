export const INITIAL_VIEW = Object.freeze({ lat: 37.5953, lng: 127.0873, level: 5 })
export const normalizeSchoolQuery = value => value.trim().replace(/\s+/g, '').toLocaleLowerCase('ko-KR')
export function searchSchools(zones, query) {
  const word = normalizeSchoolQuery(query)
  if (!word) return []
  return zones.filter(z => normalizeSchoolQuery(z.name).includes(word))
    .sort((a, b) => Number(normalizeSchoolQuery(b.name) === word) - Number(normalizeSchoolQuery(a.name) === word) || a.name.localeCompare(b.name, 'ko'))
}
export const hasSchoolCoordinates = zone => Number.isFinite(zone.lat) && Number.isFinite(zone.lng)
export const initialMapState = () => ({ selected: null, query: '', hint: '', results: null, chosenSchool: null, level: INITIAL_VIEW.level })
