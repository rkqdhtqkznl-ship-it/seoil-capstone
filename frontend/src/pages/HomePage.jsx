import { useLocation, useNavigate } from 'react-router-dom'
import DataSourceNote from '../components/DataSourceNote'
import ErrorCard from '../components/ErrorCard'
import useOnline from '../hooks/useOnline'

// S-01 메인 화면
export default function HomePage({ store }) {
  const navigate = useNavigate()
  const location = useLocation()
  const online = useOnline()
  const preview = new URLSearchParams(location.search).get('preview') // 시연·캡처용: ?preview=error
  const failed = store.loadFailed || !online || preview === 'error' // 인터넷 연결 끊김 또는 서버/API 오류

  return (
    <div className="home">
      <h1>중랑구 어린이 통학로 안전 지도 서비스</h1>
      <p>통학로 주변 불법 주정차 위험도를 한눈에 확인하고 제보해 보세요.</p>
      <button type="button" className="btn btn-primary btn-xl" onClick={() => navigate('/map')}>지도 보기</button>
      <DataSourceNote store={store} />
      {failed && <ErrorCard onRetry={store.reload} />}
    </div>
  )
}
