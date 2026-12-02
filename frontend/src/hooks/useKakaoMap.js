import { useEffect, useRef, useState } from 'react'
import { kakaoErrorMessage, loadKakao } from '../lib/kakao'

const DEFAULT_CENTER = { lat: 37.5953, lng: 127.0873 } // 중랑구 중심

// 지도를 만들고 클릭·확대 이벤트를 연결합니다. (React StrictMode 의 이중 실행에도 안전)
export default function useKakaoMap(containerRef, { level = 5, zoomControl = true, onClick, onLevelChange, onIdle } = {}) {
  const mapRef = useRef(null)
  const handlers = useRef({})
  handlers.current = { onClick, onLevelChange, onIdle }
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const container = containerRef.current
    loadKakao()
      .then(kakao => {
        if (cancelled || !container) return
        const map = new kakao.maps.Map(container, {
          center: new kakao.maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng),
          level,
        })
        if (zoomControl) map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT)
        kakao.maps.event.addListener(map, 'click', e => handlers.current.onClick?.(e.latLng))
        kakao.maps.event.addListener(map, 'zoom_changed', () => handlers.current.onLevelChange?.(map.getLevel()))
        kakao.maps.event.addListener(map, 'idle', () => handlers.current.onIdle?.(map))
        mapRef.current = map
        setError('')
        setReady(true)
        handlers.current.onLevelChange?.(map.getLevel())
        handlers.current.onIdle?.(map)
      })
      .catch(err => { if (!cancelled) setError(kakaoErrorMessage(err)) })

    return () => {
      cancelled = true
      mapRef.current = null
      setReady(false)
      if (container) container.innerHTML = ''
    }
  }, [])

  return { mapRef, ready, error }
}
