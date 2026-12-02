// 데이터 기준일·출처 표시 (정의서·중간발표: 화면에 데이터 기준 시점과 출처를 표기)
export default function DataSourceNote({ store, className = '' }) {
  const text = store.demo
    ? '예시 데이터 (공식 공공데이터 아님)'
    : `${store.baseDate ? `데이터 기준일: ${store.baseDate} · ` : ''}출처: 중랑구 공공데이터포털`
  return <div className={`data-note ${className}`}>{text}</div>
}
