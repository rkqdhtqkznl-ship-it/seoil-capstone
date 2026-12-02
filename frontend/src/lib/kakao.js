// 카카오맵 SDK를 한 번만 불러옵니다. (services 라이브러리 포함: 주소 → 좌표 변환에 사용)
let sdkPromise = null

export function loadKakao() {
  if (sdkPromise) return sdkPromise
  const key = import.meta.env.VITE_KAKAO_MAP_KEY?.trim()
  sdkPromise = new Promise((resolve, reject) => {
    if (!key) return reject(new Error('NO_KEY'))
    if (window.kakao?.maps?.load) return window.kakao.maps.load(() => resolve(window.kakao))
    const script = document.createElement('script')
    script.async = true
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&libraries=services&autoload=false`
    script.onload = () => window.kakao.maps.load(() => resolve(window.kakao))
    script.onerror = () => reject(new Error('SDK_LOAD_FAILED'))
    document.head.appendChild(script)
  })
  sdkPromise.catch(() => { sdkPromise = null }) // 실패하면 다음에 다시 시도할 수 있게 초기화
  return sdkPromise
}

export function kakaoErrorMessage(error) {
  if (error?.message === 'NO_KEY') return 'frontend/.env 에 VITE_KAKAO_MAP_KEY=카카오_JavaScript_키 를 입력하고 개발 서버를 다시 실행해 주세요.'
  return '카카오 지도를 불러오지 못했어요. 카카오 개발자 콘솔에서 카카오맵 활성화 여부, JavaScript 키, 사이트 도메인(http://localhost:3000)을 확인해 주세요.'
}

export function geocodeAddress(kakao, address) {
  return new Promise(resolve => {
    new kakao.maps.services.Geocoder().addressSearch(address, (result, status) => {
      if (status === kakao.maps.services.Status.OK && result[0]) resolve({ lat: Number(result[0].y), lng: Number(result[0].x) })
      else resolve(null)
    })
  })
}

// 좌표를 지번 주소로 바꿉니다. (실패하면 빈 문자열)
export function reverseGeocode(kakao, lat, lng) {
  return new Promise(resolve => {
    new kakao.maps.services.Geocoder().coord2Address(lng, lat, (result, status) => {
      if (status === kakao.maps.services.Status.OK && result[0]) {
        resolve(result[0].address?.address_name || result[0].road_address?.address_name || '')
      } else resolve('')
    })
  })
}

// 주소 → 실패하면 장소(키워드) 순서로 검색해서 첫 결과의 좌표를 돌려줍니다.
export function searchPlace(kakao, query) {
  return new Promise(resolve => {
    new kakao.maps.services.Geocoder().addressSearch(query, (res, status) => {
      if (status === kakao.maps.services.Status.OK && res[0]) {
        resolve({ lat: Number(res[0].y), lng: Number(res[0].x), name: res[0].address_name })
        return
      }
      new kakao.maps.services.Places().keywordSearch(query, (list, st) => {
        if (st === kakao.maps.services.Status.OK && list[0]) resolve({ lat: Number(list[0].y), lng: Number(list[0].x), name: list[0].place_name })
        else resolve(null)
      }, { location: new kakao.maps.LatLng(37.5953, 127.0873), radius: 10000 })
    })
  })
}
