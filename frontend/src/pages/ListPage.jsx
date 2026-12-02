import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CELL_HALF_DIAGONAL, LEVELS, nearSchoolZone } from '../lib/risk'
import { reportTypeLabel } from '../lib/schema'

const TABS = [['grid', '위험 격자'], ['school', '스쿨존'], ['enforcement', '단속 기록'], ['cctv', '단속 CCTV'], ['report', '제보']]
const MAX_ROWS = 200

export default function ListPage({ data, goToMap }) {
  const [params, setParams] = useSearchParams()
  const requestedTab = params.get('tab')
  const tab = TABS.some(([key]) => key === requestedTab) ? requestedTab : 'grid'
  const setTab = key => setParams(previous => {
    const next = new URLSearchParams(previous)
    next.set('tab', key)
    return next
  })
  const [query, setQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState('all')
  const [schoolOnly, setSchoolOnly] = useState(false)

  const rows = useMemo(() => {
    const word = query.trim().toLowerCase()
    let list = []
    if (tab === 'grid') {
      list = data.grids
        .filter(g => (levelFilter === 'all' || g.level === Number(levelFilter)) && (!schoolOnly || nearSchoolZone(g.center, data.zones, CELL_HALF_DIAGONAL)))
        .sort((a, b) => b.risk - a.risk || b.count - a.count).map(g => ({
        key: g.key, color: LEVELS[g.level].color, icon: '▦',
        title: `위험지수 ${g.risk}점 · ${LEVELS[g.level].label}`,
        sub: `단속 ${g.count}건 · 제보 ${g.reportCount}건`, tag: `${g.level}단계`,
        selected: { kind: 'grid', grid: g }, focus: { ...g.center, level: 3 },
      }))
    } else if (tab === 'school') {
      list = data.zones.map(z => ({
        key: z.id, color: '#c2255c', icon: '🏫', title: z.name, sub: z.address || z.type, tag: z.lat == null ? '좌표 없음' : '스쿨존',
        selected: z.lat == null ? null : { kind: 'school', item: z }, focus: z.lat == null ? null : { lat: z.lat, lng: z.lng, level: 3 },
      }))
    } else if (tab === 'enforcement') {
      list = data.enforcement.map(e => ({
        key: e.id,
        color: '#f08c00',
        icon: '🚗',
        title: `불법주정차 단속 ${e.count}건`,
        sub: e.address || '주소 없음',
        tag: '단속 기록',
        selected: { kind: 'enforcement', item: e },
        focus: e.lat == null ? null : {
          lat: e.lat, lng: e.lng, level: 3
        },
      }))
    } else if (tab === 'cctv') {
      list = data.cctvs.map(c => ({
        key: c.id,
        color: '#0891b2',
        icon: '📹',
        title: c.name || '단속 CCTV',
        sub: c.address || '주소 없음',
        tag: 'CCTV',
        selected: { kind: 'cctv', item: c },
        focus: c.lat == null ? null : {
          lat: c.lat, lng: c.lng, level: 3
        },
      }))
    } else {
      list = data.reports.map(r => ({
        key: r.id, color: '#8857e8', icon: '⚠', title: reportTypeLabel(r.type), sub: r.memo, tag: '제보',
        selected: r.lat == null ? null : { kind: 'report', item: r }, focus: r.lat == null ? null : { lat: r.lat, lng: r.lng, level: 2 },
      }))
    }
    return list.filter(row => !word || `${row.title} ${row.sub}`.toLowerCase().includes(word))
  }, [data, tab, query, levelFilter, schoolOnly])

  return (
    <section className="content-card page-card">
      <div className="eyebrow">SAFETY INFORMATION</div>
      <h1>위험정보 목록</h1>
      <p className="page-intro">항목을 누르면 지도에서 해당 위치를 볼 수 있어요.</p>
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      <div className="list-search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="학교명·내용 검색" /></div>
      {tab === 'grid' && (
        <div className="list-filters">
          <select value={levelFilter} onChange={e => setLevelFilter(e.target.value)} aria-label="위험도 단계">
            <option value="all">위험도 전체</option>
            {LEVELS.slice(1).map(l => <option key={l.level} value={l.level}>{l.level}단계 {l.label}</option>)}
          </select>
          <label><input type="checkbox" checked={schoolOnly} onChange={e => setSchoolOnly(e.target.checked)} /> 스쿨존 주변(반경 300m)만</label>
        </div>
      )}
      <div className="data-list">
        {rows.length === 0 && <div className="empty-state">표시할 항목이 없습니다.</div>}
        {rows.slice(0, MAX_ROWS).map(row => (
          <button className="data-row" key={row.key} disabled={!row.focus}
            onClick={() => row.focus && goToMap({ selected: row.selected, focus: row.focus })}>
            <span className="data-icon" style={{ background: row.color }}>{row.icon}</span>
            <span className="data-copy"><strong>{row.title}</strong><small>{row.sub}</small></span>
            <span className="type-tag">{row.tag}</span><span className="row-arrow">›</span>
          </button>
        ))}
        {rows.length > MAX_ROWS && <div className="empty-state">상위 {MAX_ROWS}개만 표시했어요. 검색으로 좁혀 보세요.</div>}
      </div>
    </section>
  )
}
