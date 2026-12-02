// FR-02 위험지수 계산 (RGN2-59)
// 기준 (Jira RGN2-59, 2026-11-04 변경 기준)
//   위험지수 = 단속 건수 점수만 사용 (CCTV 제외), 최대 50점
//   단계(10점 단위): 1~10 낮음(1) · 11~20 보통(2) · 21~30 주의(3) · 31~40 경계(4) · 41~50 위험(5)
//   단속 0건 = 0점, 단계 0(표시 안 함)
// 단속 건수 → 점수 환산: 1건 = 1점, 50건 이상은 50점 (임시)
//   ⚠ 환산 구간은 RGN2-64(4.19)에서 실데이터 분포를 보고 팀 합의로 다시 정한다. 그때 countScore 만 바꾸면 된다.
// 제보 건수는 위험지수에 넣지 않는다 (상세 정보에만 표시).
// ⚠ 같은 규칙이 Supabase 뷰(frontend/supabase/risk_grid_view.sql)에도 있다. 기준을 바꾸면 둘 다 고칠 것.

import { toCellId, cellCenter, cellBounds } from './grid.js'

export const MAX_SCORE = 50

export const LEVELS = Object.freeze([
  { level: 1, label: '낮음', color: '#2f6fed', min: 1, max: 10 },
  { level: 2, label: '보통', color: '#2eaa5b', min: 11, max: 20 },
  { level: 3, label: '주의', color: '#f2c230', min: 21, max: 30 },
  { level: 4, label: '경계', color: '#f28b30', min: 31, max: 40 },
  { level: 5, label: '위험', color: '#e5484d', min: 41, max: 50 },
])

// 격자 안 단속 건수 → 점수(0~50)
export function countScore(count) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`단속 건수는 0 이상의 정수여야 합니다: ${count}`)
  }
  return Math.min(count, MAX_SCORE)
}

// 점수(0~50) → 단계(1~5). 0점(단속 없음)은 0
export function riskLevel(score) {
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
    throw new RangeError(`위험지수는 0~${MAX_SCORE} 사이 정수여야 합니다: ${score}`)
  }
  if (score === 0) return 0
  if (score <= 10) return 1
  if (score <= 20) return 2
  if (score <= 30) return 3
  if (score <= 40) return 4
  return 5
}

export const levelInfo = level => LEVELS[level - 1] ?? { level: 0, label: '없음', color: null }

// 격자 1개의 결과 행. 컬럼 이름은 Supabase 뷰 risk_grid 와 같다.
export function evaluateCell(cellId, enforcementCount) {
  const score = countScore(enforcementCount)
  const level = riskLevel(score)
  const center = cellCenter(cellId)
  return {
    cell_id: cellId,
    enforcement_count: enforcementCount,
    score,
    level,
    level_label: levelInfo(level).label,
    center_lat: center.lat,
    center_lng: center.lng,
    ...cellBounds(cellId),
  }
}

// 단속 목록 → 단속이 1건 이상 있는 격자의 위험지수 목록 (뷰 risk_grid 와 같은 결과)
// enforcements: [{ lat, lng }] (단속 1건 = 1개)
export function buildRiskGrid(enforcements) {
  const counts = new Map()
  for (const e of enforcements) {
    if (e.lat == null || e.lng == null) continue
    const id = toCellId(e.lat, e.lng)
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return [...counts].map(([cellId, count]) => evaluateCell(cellId, count))
}

