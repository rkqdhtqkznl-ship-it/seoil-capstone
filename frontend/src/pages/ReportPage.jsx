import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import LocationPicker from '../components/LocationPicker'
import useGeolocation from '../hooks/useGeolocation'
import { loadKakao, reverseGeocode } from '../lib/kakao'
import { REPORT_TYPES, REPORT_USE_MEMO } from '../lib/schema'

const MEMO_MAX = 100
const coordText = p => `위도 ${p.lat.toFixed(5)}, 경도 ${p.lng.toFixed(5)}`

// S-04 익명 제보 작성 (좌: 위치 선택 지도 / 우: 제보 입력 카드)
export default function ReportPage({ store }) {
  const navigate = useNavigate()
  const { userLocation, gpsError } = useGeolocation()
  const location = useLocation()
  const [point, setPoint] = useState(location.state?.point ?? null)
  const [address, setAddress] = useState('')
  const [type, setType] = useState('')
  const [memo, setMemo] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)



  // 지도 페이지에서 전달받은 위치가 있으면 새 위치로 갱신합니다.
  useEffect(() => {
   const incomingPoint = location.state?.point

    if (
      incomingPoint &&
      Number.isFinite(Number(incomingPoint.lat)) &&
      Number.isFinite(Number(incomingPoint.lng))
    ) {
      setPoint({
        lat: Number(incomingPoint.lat),
        lng: Number(incomingPoint.lng),
      })
      setErrors({})
      setResult(null)
    }
  }, [location.key])

  // 선택한 위치의 주소를 읽기 전용 입력창에 표시합니다.
  useEffect(() => {
    if (!point) { setAddress(''); return undefined }
    let active = true
    setAddress('주소를 확인하는 중…')
    loadKakao()
      .then(kakao => reverseGeocode(kakao, point.lat, point.lng))
      .then(text => { if (active) setAddress(text || coordText(point)) })
      .catch(() => { if (active) setAddress(coordText(point)) })
    return () => { active = false }
  }, [point])

  const pick = p => { setPoint(p); setErrors(e => ({ ...e, point: '' })) }

  const submit = async event => {
    event.preventDefault()
    if (busy) return // 중복 클릭 방지
    const next = {}
    if (!point) next.point = '지도에서 위치를 선택해 주세요.' // 제보 위치 미선택
    if (!type) next.type = '위험 유형을 선택해 주세요.' // 필수값 누락
    setResult(null)
    setErrors(next)
    if (Object.keys(next).length) return

    setBusy(true) // 처리 중에는 버튼을 비활성화하고 로딩을 표시
    const payload = { type, memo: memo.trim(), point }
    const result = await store.submitReport({ type, memo: payload.memo, lat: point.lat, lng: point.lng })
    setBusy(false)
    setResult(result)
  }

  return (
    <section className="content-card report-card integrated-report"><div className="eyebrow">COMMUNITY REPORT</div><h1>위험 지점 제보하기</h1><p className="page-intro">지도에서 위치를 고르고 위험 유형과 메모를 입력하세요.</p><div className="report-layout">
      {result && <div className={`notice ${result.ok ? '' : 'error-notice'}`} role="status">
        {result.ok ? (result.mode === 'demo' ? '데모 모드: 이 브라우저에 저장했습니다.' : '제보가 접수되었습니다.') : `제보 저장 실패: ${result.reason} 입력 내용을 유지했습니다. 다시 제출해 주세요.`}
        {result.ok && <><button type="button" className="text-button" onClick={()=>navigate('/',{state:{focus:{...point,level:3},point}})}>지도에서 보기</button><button type="button" className="text-button" onClick={()=>{setPoint(null);setMemo('');setType('');setResult(null)}}>새 제보 작성</button></>}
      </div>}
      <section className="report-map" aria-label="제보 위치 선택 지도">
        <LocationPicker value={point} onChange={pick} data={store.mapData} userLocation={userLocation} />
        {gpsError && <p className="gps-message" role="status">{gpsError}</p>}
      </section>

      <form className="report-input-card" onSubmit={submit} noValidate>
        <h1>익명 제보 작성</h1>
        <p className="report-sub">중랑구 어린이 통학로의 위험 상황을 익명으로 제보해 주세요.</p>

        <div className="field-label">선택 위치</div>
        <div className={`field readonly ${errors.point ? 'error' : ''}`}>
          <svg width="18" height="22" viewBox="0 0 28 36" aria-hidden="true"><path d="M14 1C6.6 1 .8 6.9.8 14.1.8 24 14 35 14 35s13.2-11 13.2-20.9C27.2 6.9 21.4 1 14 1z" fill="#e5484d" /><circle cx="14" cy="14" r="5" fill="#fff" /></svg>
          <span className={point ? '' : 'placeholder'}>{point ? `${address} (수정 불가)` : '지도에서 위치를 선택해 주세요.'}</span>
        </div>
        {errors.point && <p className="field-error">⚠ {errors.point}</p>}

        <label className="field-label" htmlFor="report-type">위험 유형 *</label>
        <div className="select-wrap">
          <select id="report-type" className={`field ${errors.type ? 'error' : ''}`} value={type}
            onChange={e => { setType(e.target.value); setErrors(er => ({ ...er, type: '' })) }}>
            <option value="">선택해 주세요.</option>
            {Object.entries(REPORT_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        {errors.type && <p className="field-error">⚠ {errors.type}</p>}

        {REPORT_USE_MEMO && (
          <>
            <label className="field-label" htmlFor="report-memo">메모 (선택)</label>
            <div className="memo-box">
              <textarea id="report-memo" value={memo} maxLength={MEMO_MAX} rows={3} onChange={e => setMemo(e.target.value)}
                placeholder="위험 상황을 간단히 적어주세요. (100자 이내)" />
              <span className="memo-count">{memo.length}/{MEMO_MAX}</span>
            </div>
          </>
        )}

        <div className="privacy-note">
          <svg width="16" height="18" viewBox="0 0 24 26" fill="none" stroke="#3b6fe8" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 2 4 5v7c0 5 3.4 9 8 12 4.6-3 8-7 8-12V5z" /></svg>
          회원가입 없이 익명으로 등록되며 개인정보는 수집되지 않습니다.
        </div>

        <div className="report-actions">
          <button type="button" className="btn-cancel" onClick={() => navigate('/')}>취소</button>
          <button type="submit" className="btn-submit" disabled={busy || result?.ok}>{busy ? '등록 중…' : '제보 등록'}</button>
        </div>
      </form>
    </div></section>
  )
}
