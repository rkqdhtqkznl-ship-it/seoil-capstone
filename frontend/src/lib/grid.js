// FR-02 100m 격자 ID (RGN2-59)
// 위도·경도를 100m × 100m 격자로 나누고 'i_j' 형식의 격자 ID를 만든다.
//   i = 기준점에서 북쪽으로 몇 번째 칸인지, j = 동쪽으로 몇 번째 칸인지
// ⚠ 기준점·간격 값은 Supabase 뷰(frontend/supabase/risk_grid_view.sql)와 반드시 같아야 한다.
//    한쪽만 바꾸면 화면과 DB의 격자 ID가 어긋난다.

export const GRID_ORIGIN = Object.freeze({ lat: 37.5, lng: 127.0 })
export const CELL_SIZE_M = 100

// 위도 100m = 100 / 111320 도
export const D_LAT = 0.00089831117499101685
// 경도 100m = 100 / (111320 × cos 37.595°) 도 (중랑구 중심 위도 기준)
// cos 계산 결과가 JS·PostgreSQL에서 마지막 자리까지 같도록 계산값을 숫자로 고정했다.
export const D_LNG = 0.0011337404441629274

const CELL_ID_PATTERN = /^(-?\d+)_(-?\d+)$/

function toNumber(value, name) {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  if (typeof n !== 'number' || !Number.isFinite(n)) {
    throw new TypeError(`${name}는 숫자여야 합니다: ${value}`)
  }
  return n
}

// 위도·경도 → 격자 ID ('i_j'). 격자의 남쪽·서쪽 경계선 위의 점은 그 격자에 속한다.
export function toCellId(lat, lng) {
  const la = toNumber(lat, '위도')
  const ln = toNumber(lng, '경도')
  const i = Math.floor((la - GRID_ORIGIN.lat) / D_LAT)
  const j = Math.floor((ln - GRID_ORIGIN.lng) / D_LNG)
  return `${i}_${j}`
}

export function parseCellId(cellId) {
  const m = CELL_ID_PATTERN.exec(String(cellId))
  if (!m) throw new TypeError(`격자 ID 형식이 아닙니다: ${cellId}`)
  return { i: Number(m[1]), j: Number(m[2]) }
}

// 격자 ID → 경계 (카카오맵 사각형 그릴 때 사용)
export function cellBounds(cellId) {
  const { i, j } = parseCellId(cellId)
  const south = GRID_ORIGIN.lat + i * D_LAT
  const west = GRID_ORIGIN.lng + j * D_LNG
  return { south, west, north: south + D_LAT, east: west + D_LNG }
}

// 격자 ID → 중심 좌표 (CCTV 거리는 이 점에서 잰다)
export function cellCenter(cellId) {
  const { i, j } = parseCellId(cellId)
  const south = GRID_ORIGIN.lat + i * D_LAT
  const west = GRID_ORIGIN.lng + j * D_LNG
  return { lat: south + D_LAT / 2, lng: west + D_LNG / 2 }
}

// 두 지점 사이 거리(m). 100m 단위 판정용 근사식(등장방형 투영)이며 뷰와 같은 식을 쓴다.
export function distanceM(a, b) {
  const x = (b.lng - a.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180)
  const y = (b.lat - a.lat) * 111320
  return Math.sqrt(x * x + y * y)
}

