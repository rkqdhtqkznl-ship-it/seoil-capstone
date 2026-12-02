// 위치 좌표는 화면 상태로만 사용하며 DB나 브라우저 저장소에 저장하지 않습니다.
export function locationErrorMessage(error) {
  if (error?.code === 1) return '현재 위치 권한이 차단되었습니다. 브라우저의 위치 권한을 허용해 주세요.'
  if (error?.code === 3) return '현재 위치 확인 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.'
  return '현재 위치를 확인할 수 없습니다. 기기의 위치 설정을 확인해 주세요.'
}

export function watchCurrentLocation(geolocation, onLocation, onError) {
  if (!geolocation) {
    onError('이 브라우저에서는 현재 위치를 지원하지 않습니다.')
    return () => {}
  }
  let active = true
  let watchId
  try {
    watchId = geolocation.watchPosition(position => {
      if (!active) return
      const { latitude: lat, longitude: lng } = position.coords
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        onError('유효한 현재 위치를 받지 못했습니다.')
        return
      }
      onLocation({ lat, lng })
      onError('')
    }, error => {
      if (active) onError(locationErrorMessage(error))
    }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 })
  } catch (error) {
    onError(locationErrorMessage(error))
  }
  return () => {
    active = false
    if (watchId !== undefined) geolocation.clearWatch(watchId)
  }
}
