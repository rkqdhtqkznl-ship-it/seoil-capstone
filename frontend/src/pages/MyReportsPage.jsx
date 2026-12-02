import { reportTypeLabel } from '../lib/schema'
export default function MyReportsPage({store,goToMap}) {
 return <section className="content-card page-card my-reports-page"><div className="eyebrow">MY REPORTS</div><h1>내 제보</h1><p className="page-intro">이 브라우저에서 등록한 제보입니다. 브라우저 데이터를 지우거나 다른 기기로 접속하면 구분 기록이 유지되지 않습니다.</p>
 {store.sources.report?.source === 'error' && <div className="notice error-notice">제보를 불러오지 못했습니다. <button onClick={store.reload}>다시 조회</button></div>}
 {store.loading && <p role="status">불러오는 중…</p>}
 <div className="data-list">{!store.loading && !store.myReports.length && <div className="empty-state">아직 등록한 제보가 없습니다.</div>}{store.myReports.map(r=><button className="data-row" key={r.id} onClick={()=>goToMap({selected:{kind:'report',item:r},focus:{lat:r.lat,lng:r.lng,level:3}})}><span className="data-icon">⚠</span><span className="data-copy"><strong>{reportTypeLabel(r.type)}</strong><small>{r.memo || '메모 없음'} · {new Date(r.createdAt).toLocaleString('ko-KR')}</small></span><span className="type-tag">{r.local ? '데모 저장' : 'DB 저장'}</span></button>)}</div></section>
}

