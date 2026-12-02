// 테이블·컬럼 이름 설정입니다. DB의 실제 이름이 다르면 이 파일만 고치면 됩니다.
export const TABLES = {
  schoolZone: ['school_zone'],
  cctv: ['cctv'],
  enforcement: ['enforcement', 'enforcement_point'], // 앞에서부터 순서대로 시도
  report: ['report'],
}

// 여러 요청으로 나눠 가져올 때 순서가 섞이지 않도록 기본키 컬럼으로 정렬합니다.
export const ORDER_BY = { schoolZone: 'zone_id', cctv: 'cctv_id', enforcement: 'enforcement_id', report: 'report_id' }

// 제보에 메모 입력칸을 둘지 여부입니다. (최종 UI 기준: 메모는 선택 입력, 최대 100자)
// false 로 바꾸면 메모 입력칸이 사라집니다. true 여도 메모를 비워 두면 memo 컬럼 없이 저장됩니다.
export const REPORT_USE_MEMO = true

// 제보를 저장할 때 사용하는 report 테이블 컬럼명
export const REPORT_COLUMNS = { type: 'type', memo: 'memo', lat: 'lat', lng: 'lng' }

// S-04 시안의 드롭다운: 불법 주정차 / 시야 가림 / 보도 훼손 / 기타
export const REPORT_TYPES = { parking: '불법 주정차', sight: '시야 가림', sidewalk: '보도 훼손', other: '기타' }
// 예전 버전에서 저장된 제보도 이름이 보이도록 남겨 둔 값 (선택지에는 나오지 않음)
const LEGACY_TYPES = { walking: '보행자 통행 방해' }
export const reportTypeLabel = type => REPORT_TYPES[type] || LEGACY_TYPES[type] || type

const LAT_KEYS = ['latitude', 'lat', 'y', '위도']
const LNG_KEYS = ['longitude', 'lng', 'lon', 'x', '경도']

function pick(row, keys) {
  for (const key of keys) {
    const value = row[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return undefined
}

function toCoord(row) {
  const lat = Number(pick(row, LAT_KEYS))
  const lng = Number(pick(row, LNG_KEYS))
  const ok = Number.isFinite(lat) && Number.isFinite(lng) && lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132
  return ok ? { lat, lng } : { lat: null, lng: null }
}

export const normalizeZone = (row, i) => ({
  id: pick(row, ['zone_id', 'id']) ?? `zone-${i}`,
  name: pick(row, ['school_name', 'name']) ?? '이름 없음',
  type: pick(row, ['facility_type']) ?? '',
  address: pick(row, ['address']) ?? '',
  ...toCoord(row),
})

export const normalizeCctv = (row, i) => ({
  id: pick(row, ['cctv_id', 'id']) ?? `cctv-${i}`,
  name: pick(row, ['spot_name', 'name']) ?? '',
  address: pick(row, ['address', 'location']) ?? '',
  ...toCoord(row),
})

export const normalizeEnforcement = (row, i) => {
  const count = Number(pick(row, ['count', 'enforcement_count', 'cnt', 'case_count', '건수', '단속건수']))
  return {
    id: pick(row, ['enforcement_id', 'id']) ?? `enf-${i}`,
    address: pick(row, ['address', 'location']) ?? '',
    count: Number.isFinite(count) && count >= 0 ? count : 1,
    enforcedAt: pick(row, ['enforced_at', 'enforcedAt']) ?? null,
    ...toCoord(row),
  }
}

export const normalizeReport = (row, i) => ({
  id: pick(row, ['report_id', 'id']) ?? `report-${i}`,
  type: pick(row, [REPORT_COLUMNS.type, 'type', 'risk_type']) ?? 'other',
  memo: pick(row, [REPORT_COLUMNS.memo, 'memo', 'description', 'content']) ?? '',
  createdAt: pick(row, ['created_at', 'createdAt']) ?? null,
  ...toCoord(row),
})
