import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { insertReport, loadTable } from '../lib/api'
import { geocodeAddress, loadKakao } from '../lib/kakao'
import { DEFAULT_COVERAGE, PAINT_EMPTY_BLUE, buildGrids, cellOf, emptyGrid, inside } from '../lib/risk'
import {
  ORDER_BY, TABLES, normalizeCctv, normalizeEnforcement, normalizeReport, normalizeZone,
} from '../lib/schema'
import { EXAMPLE_CCTVS, EXAMPLE_ENFORCEMENT, EXAMPLE_ZONES } from '../lib/exampleData'

const LOCAL_KEY = 'school-safety-local-reports'
const MY_IDS_KEY = 'school-safety-my-report-ids'
const GEO_KEY = 'school-safety-geocode-cache'

const readJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key) || '') ?? fallback } catch { return fallback }
}
const writeJson = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* 저장 공간 부족 등은 무시 */ }
}

const info = result => (result.error
  ? { source: 'error', count: 0, reason: result.error }
  : { source: 'db', count: result.rows.length })

// 화면에 필요한 모든 데이터를 불러오고 위험 격자를 계산합니다.
// - Supabase 가 연결돼 있으면 DB 데이터만 사용합니다. (실패하면 loadFailed 로 알려 화면에서 오류 안내)
// - Supabase 환경변수가 없으면 기능 확인용 예시 데이터를 사용합니다. (데모 모드)
export default function useSafetyData() {
  const demo = !supabase
  const [zones, setZones] = useState([])
  const [cctvs, setCctvs] = useState([])
  const [enforcement, setEnforcement] = useState([])
  const [dbReports, setDbReports] = useState([])
  const [localReports, setLocalReports] = useState(() => readJson(LOCAL_KEY, []))
  const [myIds, setMyIds] = useState(() => readJson(MY_IDS_KEY, []).map(String))
  const [sources, setSources] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [loadMs, setLoadMs] = useState(null)
  const [zonesLoadId, setZonesLoadId] = useState(0)
  const zonesRef = useRef([])
  zonesRef.current = zones
  const runId = useRef(0)

  const refreshReports = useCallback(async () => {
    if (!supabase) return
    const result = await loadTable(TABLES.report, normalizeReport, ORDER_BY.report)
    setDbReports(result.rows)
    setSources(prev => ({ ...prev, report: info(result) }))
  }, [])

  const loadAll = useCallback(async () => {
    const id = ++runId.current
    const startedAt = performance.now()
    setLoading(true)

    if (!supabase) {
      setZones(EXAMPLE_ZONES)
      setCctvs(EXAMPLE_CCTVS)
      setEnforcement(EXAMPLE_ENFORCEMENT)
      setSources({
        zone: { source: 'demo', count: EXAMPLE_ZONES.length },
        cctv: { source: 'demo', count: EXAMPLE_CCTVS.length },
        enforcement: { source: 'demo', count: EXAMPLE_ENFORCEMENT.length },
        report: { source: 'demo', count: 0 },
      })
      setLoadFailed(false)
      setLoading(false)
      return
    }

    const [z, c, e] = await Promise.all([
      loadTable(TABLES.schoolZone, normalizeZone, ORDER_BY.schoolZone),
      loadTable(TABLES.cctv, normalizeCctv, ORDER_BY.cctv),
      loadTable(TABLES.enforcement, normalizeEnforcement, ORDER_BY.enforcement),
    ])
    if (id !== runId.current) return
    setZones(z.rows)
    setCctvs(c.rows)
    setEnforcement(e.rows)
    setSources(prev => ({ ...prev, zone: info(z), cctv: info(c), enforcement: info(e) }))
    setLoadFailed(Boolean(z.error || c.error || e.error))
    setZonesLoadId(n => n + 1)
    await refreshReports()
    if (id !== runId.current) return
    setLoadMs(Math.round(performance.now() - startedAt))
    setLoading(false)
  }, [refreshReports])

  useEffect(() => { loadAll() }, [loadAll])

  // 제보는 1분마다 다시 불러와 다른 사람이 올린 제보도 반영합니다.
  useEffect(() => {
    if (!supabase) return undefined
    const timer = setInterval(refreshReports, 60000)
    return () => clearInterval(timer)
  }, [refreshReports])

  // 좌표가 없는 스쿨존은 주소를 카카오 로컬(지오코딩)로 좌표로 바꿔서 지도에 표시합니다.
  useEffect(() => {
    if (zonesLoadId === 0) return undefined
    if (!zonesRef.current.some(z => z.lat == null && z.address)) return undefined
    let active = true
    ;(async () => {
      try {
        const kakao = await loadKakao()
        const cache = readJson(GEO_KEY, {})
        const next = [...zonesRef.current]
        let changed = false
        for (let i = 0; i < next.length; i += 1) {
          const zone = next[i]
          if (zone.lat != null || !zone.address) continue
          let hit = cache[zone.address]
          if (!hit) {
            hit = await geocodeAddress(kakao, zone.address)
            if (hit) cache[zone.address] = hit
          }
          if (hit) { next[i] = { ...zone, ...hit, geocoded: true }; changed = true }
        }
        writeJson(GEO_KEY, cache)
        if (active && changed) setZones(next)
      } catch { /* 카카오 키가 없거나 SDK를 못 불러오면 좌표 변환을 건너뜁니다 */ }
    })()
    return () => { active = false }
  }, [zonesLoadId])

  // 데모 모드에서 등록한 제보만 브라우저에 있고, DB 연결 시에는 DB 제보만 사용합니다.
  const reports = useMemo(() => (demo ? localReports : dbReports), [demo, localReports, dbReports])
  const myReports = useMemo(() => demo ? localReports : dbReports.filter(r => myIds.includes(String(r.id))), [demo,localReports,dbReports,myIds])
  const grids = useMemo(() => buildGrids(enforcement, cctvs, reports), [enforcement, cctvs, reports])
  const gridMap = useMemo(() => new Map(grids.map(g => [g.key, g])), [grids])
  const levelAt = useCallback((lat, lng) => gridMap.get(cellOf(lat, lng).key)?.level ?? 0, [gridMap])
  // 데이터가 있는 위치를 모두 포함하는 범위(+여유). 이 범위 안은 데이터가 없어도 0점(파랑)으로 칠합니다.
  const coverage = useMemo(() => {
    let south = 90, north = -90, west = 180, east = -180
    const add = p => {
      if (p.lat == null) return
      south = Math.min(south, p.lat); north = Math.max(north, p.lat)
      west = Math.min(west, p.lng); east = Math.max(east, p.lng)
    }
    zones.forEach(add); cctvs.forEach(add); enforcement.forEach(add)
    if (south > north) return DEFAULT_COVERAGE
    return { south: south - 0.004, north: north + 0.004, west: west - 0.005, east: east + 0.005 }
  }, [zones, cctvs, enforcement])
  // 범위 안의 칸은 데이터가 없어도 0점 칸으로, 범위 밖은 null(확인 가능한 정보 없음)로 돌려줍니다.
  const gridAt = useCallback((lat, lng) => {
    const hit = gridMap.get(cellOf(lat, lng).key)
    if (hit) return hit
    return PAINT_EMPTY_BLUE && inside(coverage, lat, lng) ? emptyGrid(lat, lng, cctvs) : null
  }, [gridMap, coverage, cctvs])
  const mapData = useMemo(
    () => ({ zones, cctvs, enforcement, reports, grids, levelAt, coverage }),
    [zones, cctvs, enforcement, reports, grids, levelAt, coverage],
  )

  // 단속 데이터 중 가장 최근 일자를 "데이터 기준일"로 표시합니다.
  const baseDate = useMemo(() => {
    let latest = 0
    enforcement.forEach(p => {
      const t = p.enforcedAt ? Date.parse(p.enforcedAt) : NaN
      if (Number.isFinite(t) && t > latest) latest = t
    })
    if (!latest) return ''
    const d = new Date(latest)
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  }, [enforcement])

  // 제보 등록: { ok, mode, createdAt } 또는 { ok: false, reason } 을 돌려줍니다.
  const submitReport = useCallback(async ({ type, memo, lat, lng }) => {
    const createdAt = new Date().toISOString()
    if (!navigator.onLine) return { ok: false, reason: '인터넷 연결이 끊겨 있어요.' }

    if (!supabase) { // 데모 모드: 이 브라우저에만 저장
      const local = { id: `local-${Date.now()}`, type, memo, lat, lng, createdAt, local: true }
      setLocalReports(prev => {
        const next = [local, ...prev]
        writeJson(LOCAL_KEY, next)
        return next
      })
      return { ok: true, mode: 'demo', createdAt }
    }

    const saved = await insertReport(TABLES.report[0], { type, memo, lat, lng })
    if (saved.error) return { ok: false, reason: saved.error }
    setMyIds(prev => { const next = [...new Set([...prev,String(saved.row.report_id)])]; writeJson(MY_IDS_KEY,next); return next })
    await refreshReports()
    return { ok: true, mode: 'db', createdAt }
  }, [refreshReports])

  return {
    demo, zones, cctvs, enforcement, reports, myReports, grids, mapData, coverage, levelAt, gridAt, baseDate,
    sources, loading, loadFailed, loadMs, reload: loadAll, submitReport,
  }
}

