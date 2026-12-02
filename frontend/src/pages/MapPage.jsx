import { reportTypeLabel } from '../lib/schema'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import DataSourceNote from '../components/DataSourceNote'
import DetailPanel from '../components/DetailPanel'
import ErrorCard from '../components/ErrorCard'
import Legend from '../components/Legend'
import RiskMap from '../components/RiskMap'
import useOnline from '../hooks/useOnline'
import useGeolocation from '../hooks/useGeolocation'
import { INITIAL_VIEW, hasSchoolCoordinates, initialMapState, searchSchools } from '../lib/mapSearch'
import { CELL_HALF_DIAGONAL, nearSchoolZone, LEVELS, cellBounds } from '../lib/risk'

function StatIcon({ kind }) {
  if (kind === 'school') return <span aria-hidden="true">🏫</span>
  if (kind === 'cctv') return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinejoin="round">
      <rect x="3" y="6" width="12" height="12" rx="2" />
      <path d="m15 10 6-3v10l-6-3" />
    </svg>
  )
  const report = kind === 'report'
  return (
    <svg aria-hidden="true" viewBox="0 0 24 30">
      <path fill={report ? '#9ca3af' : '#3478ef'} d="M12 1a11 11 0 0 0-11 11c0 7 11 17 11 17s11-10 11-17A11 11 0 0 0 12 1Z" />
      {report ? <path stroke="white" strokeWidth="2.6" strokeLinecap="round" d="M12 8v6m0 4h.01" /> : <circle cx="12" cy="11" r="4" fill="white" />}
    </svg>
  )
}

const CENTER = INITIAL_VIEW // 중랑구 중심
const sec = ms => (ms == null ? '-' : `${(ms / 1000).toFixed(1)}초`)

// S-02 지도 화면 + S-03 위험정보 상세
export default function MapPage({ store, resetKey, onReset }) {
  const navigate = useNavigate()
  const location = useLocation()
  const online = useOnline()
  const { userLocation, gpsError } = useGeolocation()
  const params = new URLSearchParams(location.search)
  const debug = import.meta.env.DEV && params.has('debug')
  const preview = params.get('preview') // 시연·캡처용: toast(지도 로딩 실패) · detail(상세 패널) · empty(데이터 없음 안내)

  const searchInputRef = useRef(null)
  useEffect(() => { searchInputRef.current?.focus({ preventScroll: true }) }, [])
  const lastReset = useRef(resetKey)
  const [level, setLevel] = useState(5)
  const [reportId, setReportId] = useState(location.state?.reportId ?? null)
  const [selected, setSelected] = useState(location.state?.point ?? null)
  const [focus, setFocus] = useState(() => (location.state?.focus ? { ...location.state.focus, nonce: Date.now() } : null))
  const [query, setQuery] = useState('')
  const [hint, setHint] = useState('')
  const [results, setResults] = useState(null)
  const [chosenSchool, setChosenSchool] = useState(null)
  const [mapError, setMapError] = useState(false)
  const [mapKey, setMapKey] = useState(0)
  const [dataRetrying, setDataRetrying] = useState(false)
  const [layers, setLayers] = useState({grid:true,school:true,cctv:true,enforcement:true,report:true, school_name:true})
  const [riskFilter, setRiskFilter] = useState('all')
  const [schoolOnly, setSchoolOnly] = useState(false)


  const view = useMemo(() => {
    const ok = p => (riskFilter === 'all' || store.levelAt(p.lat,p.lng) === Number(riskFilter)) && (!schoolOnly || nearSchoolZone(p,store.zones))
    return {...store.mapData, grids:store.grids.filter(g => (riskFilter === 'all' || g.level === Number(riskFilter)) && (!schoolOnly || nearSchoolZone(g.center,store.zones,CELL_HALF_DIAGONAL))), enforcement:store.enforcement.filter(ok),reports:store.reports.filter(ok)}
  },[store.mapData,store.grids,store.enforcement,store.reports,store.zones,store.levelAt,riskFilter,schoolOnly])
  useEffect(() => {
    if (location.state?.focus) setFocus({...location.state.focus,nonce:Date.now()})
    setReportId(location.state?.reportId ?? null)
    setSelected(location.state?.reportId != null ? null : location.state?.point ?? null)
  },[location.key])


  const report = reportId == null ? null : store.reports.find(item => item.id === reportId)
  const grid = selected && !report ? store.gridAt(selected.lat, selected.lng) : null
  const selectedCell = useMemo(
    () => (selected ? { ...cellBounds(selected.lat, selected.lng), hasData: Boolean(grid) } : null),
    [selected, grid],
  )

  // 미리보기: 데이터가 불러와지면 위험 점수가 가장 높은 칸(detail) 또는 데이터가 없는 칸(empty)을 선택합니다.
  useEffect(() => {
    if (!preview || selected || store.loading || resetKey) return
    if (preview === 'detail' && store.grids.length) {
      const top = [...store.grids].sort((a, b) => b.risk - a.risk)[0]
      setSelected({ lat: top.center.lat, lng: top.center.lng })
      setFocus({ lat: top.center.lat, lng: top.center.lng, level: 4, nonce: Date.now() })
    } else if (preview === 'empty') {
      setSelected({ lat: store.coverage.south - 0.012, lng: CENTER.lng }) // 데이터 범위 밖
    }
  }, [preview, selected, store.loading, store.grids, store.coverage, resetKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // 사이드바의 [지도 초기화]
  useEffect(() => {
    if (lastReset.current === resetKey) return
    lastReset.current = resetKey
    const initial = initialMapState()
    setReportId(null)
    setSelected(initial.selected); setQuery(initial.query); setHint(initial.hint)
    setResults(initial.results); setChosenSchool(initial.chosenSchool); setLevel(initial.level)
    setRiskFilter('all'); setSchoolOnly(false); setLayers({grid:true,school:true,cctv:true,enforcement:true,report:true})
    setFocus({ ...INITIAL_VIEW, bounds: store.coverage, nonce: Date.now() })
  }, [resetKey])

  const select = useCallback(point => { setReportId(null); setSelected(point) }, [])
  const selectReport = useCallback(item => { setSelected(null); setReportId(item.id) }, [])
  const onMapError = useCallback(() => setMapError(true), [])

  const retryMap = () => { setMapError(false); setMapKey(k => k + 1) }
  const retryData = async () => {
    if (dataRetrying) return
    setDataRetrying(true)
    try { await store.reload() } finally { setDataRetrying(false) }
  }
  const retryConnection = () => { retryMap(); void retryData() }

  // FR-07: 검색 결과에서 학교를 선택하면 해당 위치로 이동합니다.
  const search = event => {
    event.preventDefault()
    setReportId(null); setSelected(null); setChosenSchool(null); setResults(null)
    if (!query.trim()) { setHint('학교 이름을 입력해 주세요.'); return }
    if (store.loading) { setHint('학교 데이터를 불러오는 중입니다.'); return }
    if (store.loadFailed) { setHint('데이터를 다시 불러온 후 검색해 주세요.'); return }
    const matches = searchSchools(store.zones, query)
    setResults(matches)
    setHint(matches.length ? '' : '검색한 학교를 찾지 못했어요. 학교 이름을 다시 확인해 주세요.')
  }
  const chooseSchool = zone => {
    if (!hasSchoolCoordinates(zone)) return
    setReportId(null); setSelected(null); setResults(null); setHint(''); setQuery(zone.name); setChosenSchool(zone.name)
    setLevel(3)
    setFocus({ lat: zone.lat, lng: zone.lng, level: 3, nonce: Date.now() })
  }

  const showMapError = online && (mapError || preview === 'toast')
  const showDataError = online && (store.loadFailed || preview === 'data-error')
  const showPopup = !online // E-01 인터넷 연결 끊김

  return (
    <div className="map-dashboard">
      <section className="page-heading"><div><div className="eyebrow">JUNGNANG-GU · SAFETY MAP</div><h1>우리 동네 통학로 지도</h1><p>불법 주정차 단속 현황을 100m 격자 위험도로 확인하세요. 지도를 확대하면 불법 주정차 단속 위치를 핀으로 자세히 확인할 수 있습니다.</p></div></section>
      <div className="stats-grid">{[['school','스쿨존',store.zones.length,'곳'],['enforcement','단속 기록',store.enforcement.reduce((n,p)=>n+p.count,0),'건'],['cctv','단속 CCTV',store.cctvs.length,'대'],['report','사용자 제보',store.reports.length,'건']].map(([icon,label,n,unit])=><button type="button" className="stat-card" key={label} onClick={() => navigate(`/list?tab=${icon}`)}><div className={`stat-icon stat-icon-${icon}`}><StatIcon kind={icon} /></div><div className="stat-copy"><span>{label}</span><strong>{n}<small>{unit}</small></strong></div></button>)}</div>
      <section className="map-panel"><div className="map-toolbar"><strong>안전지도</strong><button type="button" className="locate-button" disabled={!userLocation} onClick={() => setFocus({ ...userLocation, level, nonce: Date.now() })}>◎ 내 위치</button><button className="locate-button" onClick={onReset}>◎ 지도 초기화</button></div>
      {gpsError && <p className="gps-message" role="status">{gpsError}</p>}
      <div className="map-screen">
      <RiskMap
        key={mapKey}
        data={view}
        userLocation={userLocation}
        show={layers}
        selectedCell={selectedCell}
        focus={focus}
        level={level}
        onLevelChange={setLevel}
        onSelectCell={select}
        onSelectReport={selectReport}
        onError={onMapError}
      />

      <div className="school-search-panel">
      <form className="map-search" onSubmit={search}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
        <input ref={searchInputRef} lang="ko" inputMode="search" value={query} onChange={e => { setQuery(e.target.value); setHint(''); setResults(null); setChosenSchool(null) }} placeholder="초등학교 이름을 검색하세요 (예: 중랑초)" aria-label="학교 검색" />
        <button type="submit" className="btn btn-primary" disabled={store.loading || store.loadFailed}>{store.loading ? '로딩 중…' : '검색'}</button>
      </form>
      {hint && <div className="school-search-message" role="status">{hint}</div>}
      {chosenSchool && <div className="school-search-message" role="status">{chosenSchool} 위치로 이동했습니다.</div>}
      {results?.length > 0 && (
        <section className="school-results" aria-label="학교 검색 결과">
          <p role="status">검색 결과 {results.length}개 · 학교를 선택해 주세요.</p>
          <ul>{results.map((zone, index) => (
            <li key={`${zone.id}-${index}`}><button type="button" disabled={!hasSchoolCoordinates(zone)} onClick={() => chooseSchool(zone)}>
              <strong>{zone.name}</strong>
              <small>{hasSchoolCoordinates(zone) ? (zone.address || zone.type || '지도에서 위치 보기') : '위치 정보가 없어 이동할 수 없습니다.'}</small>
            </button></li>
          ))}</ul>
        </section>
      )}
      </div>

      {online && (showMapError || showDataError) && (
        <div className="map-errors" aria-label="지도 및 데이터 오류">
          {showMapError && (
            <div className="map-toast" role="alert">
              <span className="toast-icon">!</span>
              <span>지도를 불러오지 못했습니다.</span>
              <button type="button" onClick={retryMap}>지도 다시 불러오기</button>
            </div>
          )}
          {showDataError && (
            <div className="map-toast" role="alert">
              <span className="toast-icon">!</span>
              <span>안전 데이터를 불러오지 못했습니다.</span>
              <button type="button" onClick={retryData} disabled={dataRetrying}>
                {dataRetrying ? '조회 중…' : '데이터 다시 불러오기'}
              </button>
            </div>
          )}
        </div>
      )}

      {showPopup && <div className="map-popup"><ErrorCard
        title="인터넷 연결이 끊겼습니다"
        message="인터넷 연결을 확인한 후 다시 시도해 주세요."
        onRetry={retryConnection}
      /></div>}

      <details className="layer-controls"><summary>지도 표시 · 필터</summary>{Object.entries({grid:'위험도 격자',school:'스쿨존',cctv:'단속 CCTV',enforcement:'불법주정차 단속',report:'사용자 제보', school_name:'학교 이름 표시'}).map(([key,label])=><label key={key}><input type="checkbox" checked={layers[key]} onChange={e=>setLayers(v=>({...v,[key]:e.target.checked}))}/>{label}</label>)}
      <select aria-label="위험도 필터" value={riskFilter} onChange={e=>setRiskFilter(e.target.value)}><option value="all">위험도 전체</option>{LEVELS.slice(1).map(l=><option key={l.level} value={l.level}>{l.level}단계 {l.label}</option>)}</select>
      <label><input type="checkbox" checked={schoolOnly} onChange={e=>setSchoolOnly(e.target.checked)}/>스쿨존 주변만 보기</label></details>
      {!grid && !report && <Legend className="map-legend" />}
      {report && (
        <aside className="detail-panel report-detail" aria-label="사용자 제보 상세">
          <div className="detail-head">
            <h2>사용자 제보 상세</h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setReportId(null)}>✕ 닫기</button>
          </div>
          <div className="detail-body">
            <h3>{reportTypeLabel(report.type)}</h3>
            <p>{report.memo || '메모 없음'}</p>
            {report.createdAt && <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleString('ko-KR')}</time>}
          </div>
        </aside>
      )}
      {grid && (
        <DetailPanel
          grid={grid}
          baseDate={store.baseDate}
          onClose={() => setSelected(null)}
          onReport={() => navigate('/report', { state: { point: grid.center } })}
        />
      )}

      {selected && !grid && (
        <div className="empty-notice" role="status">
          <span className="info-icon">i</span>
          <div>
            <strong>해당 구간의 확인 가능한 위험 정보가 없습니다</strong>
            <p>데이터가 없는 것은 위험이 없다는 뜻이 아닙니다.</p>
            <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>지도 보기</button>
          </div>
        </div>
      )}

      {!(selected && !grid) && <DataSourceNote store={store} className="map-data-note" />}

      {!grid && (
        <button type="button" className="fab" onClick={() => navigate('/report')}>＋ 위험 제보하기</button>
      )}

      {debug && (
        <div className="debug-panel">
          <b>데이터 연결 상태</b>
          {Object.entries(store.sources).map(([k, v]) => (
            <div key={k}>{k}: {v.source} {v.count}건{v.reason ? ` (${v.reason})` : ''}</div>
          ))}
          <div>조회 {sec(store.loadMs)} · 격자 {store.grids.length}개</div>
          <div>단계별 격자 수: {LEVELS.slice(1).map(l => `${l.level}단계 ${store.grids.filter(g => g.level === l.level).length}`).join(' · ')}</div>
        </div>
      )}
      </div></section>
      <section className="info-card tip-card map-guide">
        <span className="tip-icon" aria-hidden="true">💡</span>
        <div><h2>위험도 보는 법</h2><p>격자를 누르면 위험지수, 단속 건수, 제보 건수를 볼 수 있어요.<br />필터에서 위험도 단계나 스쿨존 주변만 골라 볼 수도 있어요.</p></div>
      </section>
    </div>
  )
}


