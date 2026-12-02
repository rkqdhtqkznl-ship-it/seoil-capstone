// 지도용 어댑터: 확정된 FR-02 계산과 격자 함수를 재사용합니다.
import { MAX_SCORE, LEVELS as SCORE_LEVELS, countScore, riskLevel } from './riskScore.js'
import { GRID_ORIGIN, D_LAT, D_LNG, toCellId, parseCellId, cellBounds as gridBounds, cellCenter } from './grid.js'
export { distanceM } from './grid.js'
import { distanceM } from './grid.js'
export const LEVELS = [
  { level: 0, label: '위험도 표시 없음', color: '#6b7280', range: '0점' },
  ...SCORE_LEVELS.map(l => ({ ...l, range: `${l.min}~${l.max}점` })),
]
export const scoreFromCount = countScore
export const levelFromScore = riskLevel
export { MAX_SCORE }

// ── 확대·축소 표시 규칙 (정의서: 축소하면 격자, 확대하면 단속 핀) ─────────────────
export const GRID_VIEW_LEVEL = 5 // 카카오 지도 레벨이 이 값 이상이면 "축소", 미만이면 "확대"
// 정의서: "축소하면 격자, 확대하면 단속 핀". true 면 확대했을 때 격자를 숨기고 핀만 보여줍니다. (false 로 바꾸면 확대해도 격자를 함께 표시)
export const HIDE_GRID_WHEN_ZOOMED_IN = true
export function viewMode(level) {
  const zoomedOut = level >= GRID_VIEW_LEVEL
  return { zoomedOut, showGrid: zoomedOut || !HIDE_GRID_WHEN_ZOOMED_IN, showPins: !zoomedOut }
}

const ORIGIN = GRID_ORIGIN

export const SCHOOL_ZONE_RADIUS = 300 // m, 스쿨존 영역 근사 반경

export const cellOf = (lat, lng) => {
  const key = toCellId(lat, lng)
  return { ...parseCellId(key), key }
}

// 단속 데이터 또는 제보가 있는 100m×100m 격자만 만듭니다. CCTV 거리는 격자 중심 기준입니다.
export function buildGrids(enforcement, cctvs, reports) {
  const cells = new Map()
  const get = (lat, lng) => {
    const { i, j, key } = cellOf(lat, lng)
    if (!cells.has(key)) {
      const south = ORIGIN.lat + i * D_LAT
      const west = ORIGIN.lng + j * D_LNG
      cells.set(key, {
        key, south, west, north: south + D_LAT, east: west + D_LNG,
        center: { lat: south + D_LAT / 2, lng: west + D_LNG / 2 },
        count: 0, reportCount: 0, points: [],
      })
    }
    return cells.get(key)
  }

  enforcement.filter(p => p.lat != null).forEach(p => {
    const cell = get(p.lat, p.lng)
    cell.count += p.count
    cell.points.push(p)
  })
  reports.filter(r => r.lat != null).forEach(r => { get(r.lat, r.lng).reportCount += 1 })

  const cctvPoints = cctvs.filter(c => c.lat != null)
  return [...cells.values()].map(cell => {
    let nearest = null
    for (const c of cctvPoints) {
      const d = distanceM(cell.center, c)
      if (nearest === null || d < nearest) nearest = d
    }
    const risk = countScore(cell.count)
    return { ...cell, cctvDistance: nearest, countScore: risk, risk, level: riskLevel(risk) }
  })
}

// 점이 어느 스쿨존(학교 위치 기준 반경 300m) 안에 있는지 확인합니다. margin 은 격자처럼 면적이 있는 대상에 더해 줍니다.
export function nearSchoolZone(point, zones, margin = 0) {
  return zones.some(z => z.lat != null && distanceM(z, point) <= SCHOOL_ZONE_RADIUS + margin)
}
export const CELL_HALF_DIAGONAL = 71 // m, 100m 격자의 중심~꼭짓점 거리

// 좌표가 속한 100m 칸의 경계와 중심을 돌려줍니다. (데이터가 없는 칸도 계산 가능)
export function cellBounds(lat, lng) {
  const key = toCellId(lat, lng)
  return { key, ...gridBounds(key), center: cellCenter(key) }
}

// 위험지수를 계산하는 지도 범위(중랑구 일대). 데이터 위치가 있으면 그 범위를 사용하고, 없으면 이 값을 씁니다.
export const DEFAULT_COVERAGE = { south: 37.575, west: 127.065, north: 37.625, east: 127.125 }

export const inside = (b, lat, lng) => lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east

// 단속이 없는 칸은 0점·0단계이며 위험도 색상을 표시하지 않습니다.
export function emptyGrid(lat, lng, cctvs) {
  const cell = cellBounds(lat, lng)
  let nearest = null
  for (const c of cctvs) {
    if (c.lat == null) continue
    const d = distanceM(cell.center, c)
    if (nearest === null || d < nearest) nearest = d
  }
  return { ...cell, count: 0, reportCount: 0, points: [], cctvDistance: nearest, countScore: 0, risk: 0, level: 0, empty: true }
}

// 주어진 영역 안에 들어오는 100m 격자선의 위도·경도 목록
export function gridLinesIn(b) {
  const range = (from, to) => Array.from({ length: Math.max(0, Math.min(to - from + 1, 300)) }, (_, k) => from + k)
  return {
    lats: range(Math.ceil((b.south - ORIGIN.lat) / D_LAT), Math.floor((b.north - ORIGIN.lat) / D_LAT)).map(i => ORIGIN.lat + i * D_LAT),
    lngs: range(Math.ceil((b.west - ORIGIN.lng) / D_LNG), Math.floor((b.east - ORIGIN.lng) / D_LNG)).map(j => ORIGIN.lng + j * D_LNG),
  }
}

// 확정 기준: 0점 칸의 위험도 색상은 표시하지 않습니다.
export const PAINT_EMPTY_BLUE = false

// 영역 b 를 덮는 100m 칸 목록 (key 는 buildGrids 의 격자 key 와 같음). 칸이 max 개를 넘으면 null.
export function cellsIn(b, max = 2000) {
  const i0 = Math.floor((b.south - ORIGIN.lat) / D_LAT)
  const i1 = Math.floor((b.north - ORIGIN.lat) / D_LAT)
  const j0 = Math.floor((b.west - ORIGIN.lng) / D_LNG)
  const j1 = Math.floor((b.east - ORIGIN.lng) / D_LNG)
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > max) return null
  const cells = []
  for (let i = i0; i <= i1; i += 1) {
    for (let j = j0; j <= j1; j += 1) {
      const south = ORIGIN.lat + i * D_LAT
      const west = ORIGIN.lng + j * D_LNG
      cells.push({ key: `${i}_${j}`, south, west, north: south + D_LAT, east: west + D_LNG })
    }
  }
  return cells
}

