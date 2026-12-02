import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import useKakaoMap from '../hooks/useKakaoMap'
import { GRID_VIEW_LEVEL, LEVELS, viewMode } from '../lib/risk'

const MAX_CELLS = 2000 // 화면 안 칸이 이보다 많으면(많이 축소) 칸마다 그리지 않고 점수가 있는 칸만 그립니다.
const MAX_PINS = 400 // 화면 안 핀이 이보다 많으면 핀은 숨기고 격자만 보여줍니다. (확대하면 표시)

const CAMERA = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5 22 7v10l-6.5-3.5z"/></svg>'
const CAR = '<svg viewBox="0 0 24 24" width="19" height="19" fill="#fff"><path d="M5.2 11 6.6 6.9A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.4L18.8 11h.2a1.7 1.7 0 0 1 1.7 1.7V17a1 1 0 0 1-1 1h-1.2a2.2 2.2 0 0 1-4.4 0H9.9a2.2 2.2 0 0 1-4.4 0H4.3a1 1 0 0 1-1-1v-4.3A1.7 1.7 0 0 1 5 11zm2.3 0h9L15.4 8H8.6z"/></svg>'
export const DOT = '<circle cx="14" cy="13.5" r="4.6" fill="#fff"/>'
export const BANG = '<rect x="12.5" y="6.5" width="3" height="8.5" rx="1.4" fill="#fff"/><circle cx="14" cy="19" r="1.8" fill="#fff"/>'
const PIN_PATH = 'M14 1C6.6 1 .8 6.9.8 14.1.8 24 14 35 14 35s13.2-11 13.2-20.9C27.2 6.9 21.4 1 14 1z'

function makeEl(html, css, title, onClick) {
  const el = document.createElement('div')
  el.style.cssText = css
  el.innerHTML = html
  if (title) el.title = title
  if (onClick) el.addEventListener('click', onClick)
  return el
}

// 위험도 색의 물방울 핀 (아래 뾰족한 끝이 실제 위치)
export const pinEl = (color, glyph, title, onClick) => makeEl(
  `<svg width="34" height="44" viewBox="0 0 28 36"><path d="${PIN_PATH}" fill="${color}" stroke="#fff" stroke-width="1.6"/>${glyph}</svg>`,
  'width:34px;height:44px;cursor:pointer;filter:drop-shadow(0 2px 3px rgba(20,30,60,.35));', title, onClick)

export const cctvEl = (title, onClick) => makeEl(CAMERA,
  'width:30px;height:30px;border-radius:7px;background:#080580;border:2px solid #fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 6px rgba(20,30,60,.35);', title, onClick)

// 이름은 textContent 로 넣어서 HTML 이 섞여도 실행되지 않게 합니다.
export function labelEl(name, onClick) {
  const el = makeEl('', 'background:#fff;color:#1f2a44;font-weight:800;font-size:14px;padding:7px 16px;border-radius:999px;box-shadow:0 2px 8px rgba(20,30,60,.25);cursor:pointer;white-space:nowrap;', name, onClick)
  el.textContent = name
  return el
}

// S-04 위치 선택 지도: 학교 아이콘 + 아래 학교 이름
export function schoolBadgeEl(name, onClick, offsetY = 0, showName = true) {
  const el = makeEl(
    '<div style="width:40px;height:40px;border-radius:50%;background:#ff007a;border:2px solid #fff;display:grid;place-items:center;font-size:20px;box-shadow:0 2px 8px rgba(20,30,60,.35)">🏫</div>',
    `display:flex;flex-direction:column;align-items:center;cursor:pointer;transform:translateY(${offsetY}px);`,
    name,
    onClick
  )

  if (showName) {
    const label = document.createElement('div')
    label.textContent = name
    label.style.cssText = 'margin-top:4px;font-size:13px;font-weight:500;color:#1f2937;white-space:nowrap;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 4px #fff,0 0 4px #fff;'
    el.appendChild(label)
  }

  return el
}
// 겹치는 초등학교와 병설유치원만 화면상 위치 분리
const SEPARATE_SCHOOLS = ['중곡', '동원', '묵현']

function facilityMarkerOffsetY(z) {
  const name = String(z.name || '')
  const type = String(z.type || '').trim()

  const target = SEPARATE_SCHOOLS.some(keyword => name.includes(keyword))

  if (!target) return 0

  if (type === '초등학교') return -32
  if (type === '유치원') return 32

  return 0
}
// S-04 위치 선택 지도: 불법주정차 단속 지점 (어두운 원 + 자동차)
export const carBadgeEl = (title, onClick) => makeEl(CAR,
  'width:36px;height:36px;border-radius:50%;background:#3d424f;border:2px solid #fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 8px rgba(20,30,60,.35);', title, onClick)

// 선택한 위치: 파란 핀 + 위의 "이 위치로 제보하시겠습니까?" 말풍선
export const pickedEl = () => makeEl(
  `<div style="background:#2563eb;color:#fff;font-weight:600;font-size:14px;padding:11px 20px;border-radius:8px;white-space:nowrap;box-shadow:0 6px 16px rgba(37,99,235,.35);margin-bottom:8px">이 위치로 제보하시겠습니까?</div><svg width="40" height="50" viewBox="0 0 28 36"><path d="${PIN_PATH}" fill="#2563eb" stroke="#fff" stroke-width="1.4"/></svg>`,
  'display:flex;flex-direction:column;align-items:center;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(20,30,60,.3));')

// 지도 화면(S-02)과 제보 위치 선택 화면(S-04)에서 함께 쓰는 지도입니다.
// - variant "map"   : 위험도 격자(데이터가 없는 곳도 0점 파랑) + 스쿨존·CCTV·핀. onSelectCell 로 선택한 100m 칸을 알려줍니다.
// - variant "picker": 학교·단속 지점 아이콘만 보이는 위치 선택 지도. onMapClick 으로 눌린 위치를 알려줍니다.
export default function RiskMap({
  data, show = {grid:true,school:true,cctv:true,enforcement:true,report:true}, selectedCell = null, focus, level, initialLevel = 5, picked = null, userLocation = null, variant = 'map', zoomUi = false,
  onMapClick, onSelectCell, onSelectReport, onLevelChange, onReady, onError,
}) {
  const containerRef = useRef(null)
  const locatedInitially = useRef(false)
  const [bounds, setBounds] = useState(null)
  const [capped, setCapped] = useState(false)
  const isPicker = variant === 'picker'

  const choose = useCallback((lat, lng) => {
    if (onMapClick) onMapClick({ lat, lng })
    else onSelectCell?.({ lat, lng })
  }, [onMapClick, onSelectCell])

  // 이동·확대가 끝나면 현재 화면 영역(+여유 25%)을 저장해서, 화면 안의 격자·핀만 그립니다.
  const { mapRef, ready, error } = useKakaoMap(containerRef, {
    level: initialLevel,
    zoomControl: !zoomUi,
    onLevelChange,
    onClick: latLng => choose(latLng.getLat(), latLng.getLng()),
    onIdle: map => {
      const b = map.getBounds()
      const sw = b.getSouthWest()
      const ne = b.getNorthEast()
      const padLat = (ne.getLat() - sw.getLat()) * 0.25
      const padLng = (ne.getLng() - sw.getLng()) * 0.25
      setBounds({ south: sw.getLat() - padLat, west: sw.getLng() - padLng, north: ne.getLat() + padLat, east: ne.getLng() + padLng })
    },
  })
  const inView = (lat, lng) => !bounds || (lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east)

  useEffect(() => { if (ready) onReady?.() }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (error) onError?.(error) }, [error]) // eslint-disable-line react-hooks/exhaustive-deps

  // 검색·초기화 요청이 오면 해당 위치로 이동합니다.
  useEffect(() => {
    if (!ready || !focus) return
    const map = mapRef.current
    if (focus.bounds) {
      const b = focus.bounds
      map.setBounds(new window.kakao.maps.LatLngBounds(
        new window.kakao.maps.LatLng(b.south, b.west),
        new window.kakao.maps.LatLng(b.north, b.east),
      ), 80, 60, 60, 60)
    } else {
      map.setLevel(focus.level ?? 3)
      map.panTo(new window.kakao.maps.LatLng(focus.lat, focus.lng))
    }
  }, [ready, focus, mapRef])

  // GPS 표시를 하나만 만들고 좌표가 바뀌거나 화면을 떠나면 이전 표시를 제거합니다.
  useEffect(() => {
    if (!ready || !userLocation) return undefined
    const kakao = window.kakao
    const map = mapRef.current
    const marker = new kakao.maps.CustomOverlay({
      map,
      position: new kakao.maps.LatLng(userLocation.lat, userLocation.lng),
      content: makeEl('', 'width:18px;height:18px;background:#2563eb;border:4px solid white;border-radius:50%;box-shadow:0 0 0 8px rgba(37,99,235,.2);pointer-events:none;', '현재 위치'),
      xAnchor: 0.5, yAnchor: 0.5, zIndex: 100,
    })
    return () => marker.setMap(null)
  }, [ready, userLocation, mapRef])

  // 최초 위치만 자동 이동합니다. 검색·초기화·제보 위치가 있으면 그 위치를 우선합니다.
  useEffect(() => {
    if (!ready || locatedInitially.current) return
    if (focus || picked) { locatedInitially.current = true; return }
    if (!userLocation) return
    locatedInitially.current = true
    mapRef.current.panTo(new window.kakao.maps.LatLng(userLocation.lat, userLocation.lng))
  }, [ready, userLocation, focus, picked, mapRef])

  // 같은 좌표의 단속 기록은 핀 하나로 묶습니다. (단속 기록은 한 건이 한 행)
  const enforcementPins = useMemo(() => {
    const pins = new Map()
    data.enforcement.forEach(p => {
      if (p.lat == null) return
      const key = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`
      const hit = pins.get(key)
      if (hit) hit.count += p.count
      else pins.set(key, { lat: p.lat, lng: p.lng, count: p.count })
    })
    return [...pins.values()]
  }, [data.enforcement])

  const gridByKey = useMemo(() => new Map(data.grids.map(g => [g.key, g])), [data.grids])

  // 선택한 위치(위치 선택 화면): 주변 반투명 원 + 파란 핀 + 말풍선
  useEffect(() => {
    if (!ready || !picked) return undefined
    const kakao = window.kakao
    const map = mapRef.current
    const position = new kakao.maps.LatLng(picked.lat, picked.lng)
    const circle = new kakao.maps.Circle({
      map, center: position, radius: 55, zIndex: 40,
      strokeWeight: 1, strokeColor: '#3b82f6', strokeOpacity: 0.35, fillColor: '#3b82f6', fillOpacity: 0.2,
    })
    const pin = new kakao.maps.CustomOverlay({ map, position, content: pickedEl(), yAnchor: 1, zIndex: 50 })
    return () => { circle.setMap(null); pin.setMap(null) }
  }, [ready, picked, mapRef])

  useEffect(() => {
    if (!ready) return undefined
    const kakao = window.kakao
    const map = mapRef.current
    const shapes = []
    const ll = (lat, lng) => new kakao.maps.LatLng(lat, lng)
    const overlay = (lat, lng, content, zIndex, yAnchor = 0.5) =>
      shapes.push(new kakao.maps.CustomOverlay({ map, position: ll(lat, lng), content, zIndex, yAnchor, clickable: true }))
    // 도형은 지도 클릭을 가로채므로, 도형을 눌러도 그 위치가 선택되게 합니다.
    const onShapeClick = (shape, fallback) => kakao.maps.event.addListener(shape, 'click', e => {
      if (e?.latLng) choose(e.latLng.getLat(), e.latLng.getLng())
      else choose(fallback.lat, fallback.lng)
    })
    const gridView = level >= GRID_VIEW_LEVEL
    const { showGrid, showPins } = viewMode(level) // 축소: 격자 / 확대: 단속 지점·제보 핀 (정의서)

    // 단속 지점·제보 핀 (지도 화면: 위험도 색 핀 / 위치 선택 화면: 자동차 아이콘)
    const enfPins = enforcementPins.filter(p => inView(p.lat, p.lng))
    const repPins = isPicker ? [] : data.reports.filter(r => r.lat != null && inView(r.lat, r.lng))
    const tooMany = enfPins.length + repPins.length > MAX_PINS
    const showPinsNow = isPicker || showPins
    // 확대했는데 화면 안 핀이 너무 많아 핀을 못 그릴 때는, 지도가 비지 않도록 격자를 대신 보여줍니다.
    const gridNow = showGrid || (showPinsNow && tooMany)

    if (!isPicker && gridNow && show.grid) {
      const cellRect = (c, lv) => {
        const rect = new kakao.maps.Rectangle({
          map, zIndex: 2,
          bounds: new kakao.maps.LatLngBounds(ll(c.south, c.west), ll(c.north, c.east)),
          strokeWeight: 1, strokeColor: '#ffffff', strokeOpacity: 0.9,
          fillColor: LEVELS[lv].color, fillOpacity: (lv === 5 ? 0.68 : 0.55) - (gridView ? 0 : 0.12),
        })
        onShapeClick(rect, { lat: (c.south + c.north) / 2, lng: (c.west + c.east) / 2 })
        shapes.push(rect)
      }

      // 0점(0단계)은 색칠하지 않습니다.
      data.grids.filter(g => g.level > 0 && inView(g.center.lat, g.center.lng)).forEach(g => cellRect(g, g.level))
    }

    // 선택한 칸 강조 (격자를 숨긴 확대 상태에서도 표시)
    if (!isPicker && selectedCell) {
      shapes.push(new kakao.maps.Rectangle({
        map, zIndex: 4,
        bounds: new kakao.maps.LatLngBounds(ll(selectedCell.south, selectedCell.west), ll(selectedCell.north, selectedCell.east)),
        strokeWeight: selectedCell.hasData ? 3 : 2, strokeColor: selectedCell.hasData ? '#1d2740' : '#6b7690',
        strokeOpacity: 1, strokeStyle: selectedCell.hasData ? 'solid' : 'dash',
        fillColor: '#ffffff', fillOpacity: selectedCell.hasData ? 0 : 0.25,
      }))
    }

    // 스쿨존
    // 스쿨존 및 학교·유치원 마커
data.zones.filter(z => z.lat != null && (isPicker || show.school)).forEach(z => {

  const offsetY = facilityMarkerOffsetY(z)

  if (isPicker) {
    overlay(
      z.lat,
      z.lng,
      schoolBadgeEl(z.name, () => choose(z.lat, z.lng), offsetY),
      20,
      0.4
    )
    return
  }

  const circle = new kakao.maps.Circle({
    map, center: ll(z.lat, z.lng), radius: 300, zIndex: 1,
    strokeWeight: 2, strokeColor: '#ea609d', strokeOpacity: 0.45, strokeStyle: 'dash',
    fillColor: '#ff79b7', fillOpacity: 0.10,
  })

  onShapeClick(circle, z)
  shapes.push(circle)

  if (level <= 6) {
    overlay(
      z.lat,
      z.lng,
      schoolBadgeEl(
      z.name,
      () => choose(z.lat, z.lng),
      offsetY,
      show.school_name !== false
    ),
    20
  )
  }
})

    // 단속 CCTV (지도 화면)
    if (!isPicker && show.cctv) {
      data.cctvs.filter(c => c.lat != null && inView(c.lat, c.lng)).forEach(c => {
        overlay(c.lat, c.lng, cctvEl('불법주정차 단속 CCTV', () => choose(c.lat, c.lng)), 15)
      })
    }

    // 단속 지점·제보 핀 (지도 화면: 위험도 색 핀 / 위치 선택 화면: 자동차 아이콘)
    if (!tooMany && showPinsNow) {
      if (isPicker || show.enforcement) enfPins.forEach(p => overlay(p.lat, p.lng,
        isPicker
          ? carBadgeEl(`불법주정차 단속 ${p.count}건`, () => choose(p.lat, p.lng))
          : pinEl(LEVELS[data.levelAt(p.lat, p.lng)].color, DOT, `불법주정차 단속 ${p.count}건`, () => choose(p.lat, p.lng)),
        12, isPicker ? 0.5 : 1))
      if (show.report) repPins.forEach(r => overlay(r.lat, r.lng,
        pinEl(LEVELS[data.levelAt(r.lat, r.lng)].color, BANG, '사용자 위험 제보', () => onSelectReport ? onSelectReport(r) : choose(r.lat, r.lng)), 14, 1))
    }
    const capNow = tooMany && showPinsNow
    setCapped(prev => (prev === capNow ? prev : capNow))

    return () => shapes.forEach(s => s.setMap(null))
  }, [ready, data, level, selectedCell, onMapClick, onSelectReport, mapRef, enforcementPins, gridByKey, bounds, choose, isPicker, show]) // eslint-disable-line react-hooks/exhaustive-deps

  const zoom = delta => {
    const map = mapRef.current
    if (map) map.setLevel(map.getLevel() + delta, { animate: true })
  }

  return (
    <div className="map-wrap">
      <div className="map-canvas" ref={containerRef} />
      {capped && <div className="map-hint">지도를 확대하면 단속 지점과 제보 핀이 표시돼요</div>}
      {zoomUi && (
        <div className="zoom-box">
          <button type="button" onClick={() => zoom(-1)} aria-label="확대">+</button>
          <button type="button" onClick={() => zoom(1)} aria-label="축소">−</button>
        </div>
      )}
    </div>
  )
}



