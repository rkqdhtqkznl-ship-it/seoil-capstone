// 위험지수 계산·표시 규칙·데이터 정규화 단위 테스트 (Node 내장 테스트 러너)
// 실행: cd frontend && npm test   (또는 node --test)
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GRID_VIEW_LEVEL, LEVELS,
  buildGrids, cellBounds, cellsIn, distanceM, emptyGrid, gridLinesIn, levelFromScore,
  nearSchoolZone, scoreFromCount, viewMode,
} from '../src/lib/risk.js'
import { REPORT_TYPES, normalizeCctv, normalizeEnforcement, reportTypeLabel } from '../src/lib/schema.js'

test('확정 점수·단계 경계값과 범례', () => {
  for (const [n, score, level] of [[0,0,0],[1,1,1],[10,10,1],[11,11,2],[20,20,2],[21,21,3],[30,30,3],[31,31,4],[40,40,4],[41,41,5],[50,50,5],[51,50,5]]) {
    assert.equal(scoreFromCount(n), score)
    assert.equal(levelFromScore(score), level)
  }
  assert.deepEqual(LEVELS.slice(1).map(l => l.range), ['1~10점','11~20점','21~30점','31~40점','41~50점'])
})

// ── 격자 계산 ──────────────────────────────────────────────────────────────
test('격자는 100m × 100m', () => {
  const [grid] = buildGrids([{ lat: 37.6, lng: 127.08, count: 60 }], [], [])
  const width = distanceM({ lat: grid.south, lng: grid.west }, { lat: grid.south, lng: grid.east })
  const height = distanceM({ lat: grid.south, lng: grid.west }, { lat: grid.north, lng: grid.west })
  assert.ok(Math.abs(width - 100) < 2 && Math.abs(height - 100) < 2, `${width} x ${height}`)
})

test('CCTV와 제보는 점수에 반영되지 않음', () => {
  const cell = cellBounds(37.6, 127.08)
  const [grid] = buildGrids(
    [{ lat: 37.6, lng: 127.08, count: 55 }],
    [{ lat: cell.center.lat, lng: cell.center.lng }],
    [{ lat: 37.6, lng: 127.08 }, { lat: 37.6, lng: 127.08 }, { lat: 37.6, lng: 127.08 }],
  )
  assert.equal(grid.countScore, 50)
  assert.equal(grid.risk, 50)
  assert.equal(grid.level, 5)
  assert.equal(grid.reportCount, 3)
})

test('같은 칸의 단속 기록은 합산된다', () => {
  const grids = buildGrids([{ lat: 37.6, lng: 127.08, count: 1 }, { lat: 37.6001, lng: 127.0801, count: 1 }], [], [])
  assert.equal(grids.length, 1)
  assert.equal(grids[0].count, 2)
  assert.equal(grids[0].risk, 2)
})

test('0점 미만은 0점으로 보정', () => {
  const cell = cellBounds(37.6, 127.08)
  const [grid] = buildGrids([{ lat: 37.6, lng: 127.08, count: 0 }], [{ lat: cell.center.lat, lng: cell.center.lng }], [])
  assert.equal(grid.risk, 0)
})

test('데이터가 없는 칸은 0점·0단계', () => {
  const grid = emptyGrid(37.6, 127.08, [])
  assert.equal(grid.risk, 0)
  assert.equal(grid.level, 0)
  assert.equal(grid.count, 0)
  assert.equal(grid.cctvDistance, null)
})

test('화면 영역을 덮는 칸 목록: 빈틈이 없고 key 가 격자 key 와 같다', () => {
  const b = { south: 37.5953, north: 37.6043, west: 127.0873, east: 127.0993 }
  const cells = cellsIn(b)
  assert.ok(cells.length > 50 && cells.length < 200)
  for (let k = 0; k < 100; k += 1) {
    const lat = b.south + Math.random() * (b.north - b.south)
    const lng = b.west + Math.random() * (b.east - b.west)
    const cell = cells.find(c => lat >= c.south && lat < c.north && lng >= c.west && lng < c.east)
    assert.ok(cell, '덮이지 않은 점')
    assert.equal(cell.key, cellBounds(lat, lng).key)
  }
  assert.equal(cellsIn(b, 10), null) // 칸이 너무 많으면 null
})

test('100m 격자선 간격', () => {
  const { lats, lngs } = gridLinesIn({ south: 37.6, north: 37.609, west: 127.08, east: 127.0912 })
  assert.ok(lats.length >= 9 && lngs.length >= 9)
  assert.ok(Math.abs(distanceM({ lat: lats[0], lng: lngs[0] }, { lat: lats[1], lng: lngs[0] }) - 100) < 1)
})

test('스쿨존 반경 300m 판정', () => {
  const zones = [{ lat: 37.6, lng: 127.08 }]
  assert.ok(nearSchoolZone({ lat: 37.6 + 250 / 111320, lng: 127.08 }, zones))
  assert.ok(!nearSchoolZone({ lat: 37.6 + 400 / 111320, lng: 127.08 }, zones))
  assert.ok(!nearSchoolZone({ lat: 37.6, lng: 127.08 }, [{ lat: null, lng: null }]))
})

// ── 확대·축소 표시 규칙 (정의서: 축소하면 격자, 확대하면 단속 핀) ──────────────────
test('정의서: 축소하면 격자만, 확대하면 단속 핀만 나온다', () => {
  // 축소 (지도 레벨 5 이상)
  for (const level of [GRID_VIEW_LEVEL, GRID_VIEW_LEVEL + 1, GRID_VIEW_LEVEL + 4]) {
    assert.equal(viewMode(level).showGrid, true, `레벨 ${level}: 격자 표시`)
    assert.equal(viewMode(level).showPins, false, `레벨 ${level}: 핀 숨김`)
  }
  // 확대 (지도 레벨 4 이하)
  for (const level of [GRID_VIEW_LEVEL - 1, 3, 1]) {
    assert.equal(viewMode(level).showPins, true, `레벨 ${level}: 핀 표시`)
    assert.equal(viewMode(level).showGrid, false, `레벨 ${level}: 격자 숨김`)
  }
})

// ── 데이터 정규화 ────────────────────────────────────────────────────────────
test('DB 행 정규화: 단속 건수 컬럼이 없으면 1건, 범위 밖 좌표는 제외', () => {
  assert.equal(normalizeEnforcement({ enforcement_id: 1, lat: '37.6', lng: '127.1' }, 0).count, 1)
  assert.equal(normalizeEnforcement({ enforcement_id: 1, lat: '37.6', lng: '127.1' }, 0).lat, 37.6)
  assert.equal(normalizeCctv({ cctv_id: 2, lat: 127.08, lng: 37.59 }, 0).lat, null) // 위도·경도가 뒤바뀐 값
})

test('제보 유형: 시안의 4가지, 예전 값도 이름 표시', () => {
  assert.deepEqual(Object.values(REPORT_TYPES), ['불법 주정차', '시야 가림', '보도 훼손', '기타'])
  assert.equal(reportTypeLabel('walking'), '보행자 통행 방해')
  assert.equal(reportTypeLabel('unknown'), 'unknown')
})


test('전용 브랜치와 지도 어댑터의 격자·점수가 일치한다', async () => {
  const { buildRiskGrid } = await import('../src/lib/riskScore.js')
  const events = [{ lat: 37.6, lng: 127.09 }, { lat: 37.6, lng: 127.09 }]
  const [expected] = buildRiskGrid(events)
  const [actual] = buildGrids(events.map(e => ({ ...e, count: 1 })), [], [])
  assert.equal(actual.key, expected.cell_id)
  assert.equal(actual.risk, expected.score)
  assert.equal(actual.level, expected.level)
  assert.equal(actual.south, expected.south)
  const [reportOnly] = buildGrids([], [], [events[0]])
  assert.equal(reportOnly.level, 0)
  assert.equal(reportOnly.reportCount, 1)
})
