import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { reportTypeLabel } from '../lib/schema'

const fmtTime = iso => new Date(iso).toLocaleString('ko-KR')

// S-05 제보 결과: 성공·실패 상태와 입력한 제보 정보를 요약합니다. 실패하면 입력값을 유지한 채 다시 제출할 수 있어요.
export default function ReportResultPage({ store }) {
  const navigate = useNavigate()
  const location = useLocation()
  const initial = location.state
  const [result, setResult] = useState(initial?.result)
  const [busy, setBusy] = useState(false)
  if (!initial) return <Navigate to="/report" replace />

  const { payload } = initial
  const ok = result?.ok

  const retry = async () => {
    setBusy(true)
    const res = await store.submitReport({ type: payload.type, memo: payload.memo, lat: payload.point.lat, lng: payload.point.lng })
    setResult(res)
    setBusy(false)
  }
  const toMap = () => navigate('/map', { state: ok ? { focus: { ...payload.point, level: 3 } } : undefined })

  return (
    <div className="page">
      <div className="result-card">
        <div className={`result-icon ${ok ? 'ok' : 'fail'}`}>{ok ? '✓' : '!'}</div>
        <h1>{ok ? '제보가 접수되었어요' : '제보를 저장하지 못했어요'}</h1>
        <p className="page-lead">
          {ok
            ? (result.mode === 'demo' ? '데모 모드라서 이 브라우저에만 저장됐어요.' : '소중한 제보 고마워요. 지도에서 제보 위치를 확인할 수 있어요.')
            : '입력한 내용은 그대로 남아 있어요. 잠시 후 다시 제출해 주세요.'}
        </p>

        <dl className="result-summary">
          <div><dt>위험 유형</dt><dd>{reportTypeLabel(payload.type)}</dd></div>
          <div><dt>위치</dt><dd>위도 {payload.point.lat.toFixed(5)}, 경도 {payload.point.lng.toFixed(5)}</dd></div>
          <div><dt>메모</dt><dd>{payload.memo || '입력하지 않음'}</dd></div>
          {ok && <div><dt>접수 시각</dt><dd>{fmtTime(result.createdAt)}</dd></div>}
        </dl>

        {!ok && result?.reason && (
          <details className="fail-reason"><summary>자세한 사유 보기</summary><p>{result.reason}</p></details>
        )}

        <div className="form-actions center">
          {ok ? (
            <>
              <button type="button" className="btn btn-outline btn-lg" onClick={() => navigate('/report', { replace: true })}>새 제보 작성</button>
              <button type="button" className="btn btn-primary btn-lg" onClick={toMap}>지도 보기</button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-outline btn-lg" onClick={toMap}>지도 보기</button>
              <button type="button" className="btn btn-primary btn-lg" onClick={retry} disabled={busy}>{busy ? '제출 중…' : '다시 제출'}</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
