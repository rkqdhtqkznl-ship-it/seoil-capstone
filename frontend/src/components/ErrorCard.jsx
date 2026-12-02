// 초기 로딩 실패·인터넷 연결 끊김 안내 (S-01, S-02 공통)
export default function ErrorCard({ onRetry, title = '일시적인 오류가 발생했습니다', message = '잠시 후 다시 시도해 주세요.' }) {
  return (
    <div className="error-card" role="alert">
      <svg width="46" height="42" viewBox="0 0 46 42" aria-hidden="true">
        <path d="M23 3 2.5 38.5h41z" fill="#c2433a" stroke="#c2433a" strokeWidth="4" strokeLinejoin="round" />
        <rect x="21" y="14" width="4" height="13" rx="2" fill="#fff" />
        <circle cx="23" cy="32" r="2.4" fill="#fff" />
      </svg>
      <h2>{title}</h2>
      <p>{message}</p>
      <button type="button" className="btn btn-primary btn-lg" onClick={onRetry}>다시 시도</button>
    </div>
  )
}

