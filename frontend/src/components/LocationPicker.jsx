import { useEffect, useMemo, useState } from 'react'
import RiskMap from './RiskMap'
import { loadKakao, searchPlace } from '../lib/kakao'
import { LEVELS } from '../lib/risk'

// S-04 시안의 범례(동그란 점 + "1단계 낮음 (0~20)")
const DOT_COLORS = ['#3b82f6', '#16a34a', '#eab308', '#f97316', '#dc2626']
const DOTS = LEVELS.slice(1).map((l, i) => [DOT_COLORS[i], `${l.level}단계 ${l.label} (${l.range.replace('점', '')})`])

// S-04 제보 화면의 위치 선택 지도: 주소·장소 검색, 학교·단속 지점 아이콘, 위험도 범례, 확대/축소 버튼.
// 지도나 아이콘을 누르면 그 위치가 선택되고, 파란 핀과 "이 위치로 제보하시겠습니까?" 말풍선이 표시됩니다.
export default function LocationPicker({ value, onChange, data, onError, userLocation }) {
  const [focus, setFocus] = useState(() => value ? {lat: value.lat,lng: value.lng,level: 3,nonce: Date.now(),} : null)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const mapData = useMemo(() => data, [data])

  const search = async event => {
    event.preventDefault()
    const word = query.trim()
    if (!word) return
    try {
      const kakao = await loadKakao()
      const hit = await searchPlace(kakao, word)
      if (!hit) { setMessage('검색 결과가 없어요.'); return }
      setMessage('')
      setFocus({ lat: hit.lat, lng: hit.lng, level: 3, nonce: Date.now() })
      onChange({ lat: hit.lat, lng: hit.lng })
    } catch {
      setMessage('검색하지 못했어요. 잠시 후 다시 시도해 주세요.')
    }
  }
  // 지도 페이지에서 전달된 위치가 바뀌면 해당 위치로 지도 이동
  useEffect(() => {
    if (!value) return

    setFocus({
      lat: value.lat,
      lng: value.lng,
      level: 3,
      nonce: Date.now(),
    })
  }, [value?.lat, value?.lng])
  return (
    <div className="picker">
      <RiskMap data={mapData} variant="picker" zoomUi level={4} initialLevel={4} focus={focus}
        picked={value} userLocation={userLocation} onMapClick={onChange} onError={onError} />

      <form className="picker-search" onSubmit={search}>
        <input value={query} onChange={e => { setQuery(e.target.value); setMessage('') }} placeholder="주소 또는 장소를 검색하세요." aria-label="주소 또는 장소 검색" />
        <button type="submit" aria-label="검색">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4b5563" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
        </button>
      </form>
      {message && <div className="picker-message">{message}</div>}

      <div className="picker-legend">
        <h2>위험도 범례</h2>
        {DOTS.map(([color, text]) => <div key={text}><i style={{ background: color }} />{text}</div>)}
      </div>
    </div>
  )
}
