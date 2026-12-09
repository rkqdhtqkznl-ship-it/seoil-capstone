import { useState } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import useSafetyData from './hooks/useSafetyData'
import MapPage from './pages/MapPage'
import ListPage from './pages/ListPage'
import ReportPage from './pages/ReportPage'
import MyReportsPage from './pages/MyReportsPage'
import GuidePopup from './components/GuidePopup'
import './test-base.css'
import './test-ui.css'
import './integration.css'

const NAV = [
  { to: '/', label: '안전지도', icon: '⌖' },
  { to: '/list', label: '위험정보 목록', icon: '☷' },
  { to: '/report', label: '위험 제보', icon: '＋' },
  { to: '/my-reports', label: '내 제보', icon: '☺' },
]

function Shell() {
  const store = useSafetyData()
  const navigate = useNavigate()
  const [resetKey, setResetKey] = useState(0)

  const goToMap = ({ focus, selected }) => {
    const point = selected?.kind === 'grid' ? selected.grid.center : selected?.item
    navigate('/', {
      state: {
        reportId: selected?.kind === 'report' ? selected.item.id : null,
        focus: focus ? { ...focus, nonce: Date.now() } : null,
        point: point?.lat != null ? { lat: point.lat, lng: point.lng } : null,
      },
    })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="map-home-link" reloadDocument>
          <div className="brand-mark">
            <img src="/icon.jpeg" alt="로고" />
          </div>
          <div className="brand-copy">
            <div className="brand-title">현재가 미래로</div>
            <div className="brand-subtitle">중랑구 어린이 통학로 안전지도</div>
          </div>
        </Link>
        <div className="top-spacer" />
        <div className="top-message">아이들의 안전한 등굣길, 함께 만들어요</div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="nav-caption">메뉴</div>
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
          <div className="sidebar-bottom">
            <strong>안전한 통학로</strong>
            <span>우리 동네 위험정보를 함께 확인해요.</span>
          </div>
        </aside>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<MapPage store={store} resetKey={resetKey} onReset={() => setResetKey((k) => k + 1)} />} />
            <Route path="/map" element={<Navigate to="/" replace />} />
            <Route path="/list" element={<ListPage data={store.mapData} goToMap={goToMap} />} />
            <Route path="/report" element={<ReportPage store={store} />} />
            <Route path="/report/result" element={<Navigate to="/report" replace />} />
            <Route path="/my-reports" element={<MyReportsPage store={store} goToMap={goToMap} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <footer className="app-footer">
        현재가 미래로 · 중랑구 통학로 안전지도 · Kakao Maps API · Supabase
      </footer>

      <GuidePopup />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}