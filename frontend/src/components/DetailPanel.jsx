import { LEVELS, MAX_SCORE } from '../lib/risk'

// S-03 위험정보 상세: 선택한 100m 격자의 위험 점수와 상세 내역
export default function DetailPanel({ grid, baseDate, onClose, onReport }) {
  const level = LEVELS[grid.level]
  return (
    <aside className="detail-panel" aria-label="선택 구역 상세 정보">
      <div className="detail-head">
        <h2>선택 구역 상세 정보</h2>
        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>✕ 닫기</button>
      </div>
      <div className="detail-body">
        <div className="score-card" style={{ '--lv': level.color }}>
          <span className="score-label">위험 점수</span>
          <div className="score-row">
            <strong>{grid.risk}<small>점</small></strong>
            <span className="level-badge">{grid.level === 0 ? '위험도 표시 없음' : `${grid.level}단계 ${level.label}`}</span>
          </div>
          <div className="score-bar"><i style={{ width: `${grid.risk / MAX_SCORE * 100}%` }} /></div>
        </div>

        <h3>상세 내역</h3>
        <div className="detail-box">
          <dl className="detail-list">
            <div><dt>불법 주정차 단속 건수</dt><dd><b>{grid.count}건</b> <small>(단속 점수 {grid.countScore}점)</small></dd></div>
            <div><dt>주변 CCTV 설치 참고</dt><dd><b>{grid.cctvDistance == null ? '정보 없음' : `가장 가까운 CCTV ${Math.round(grid.cctvDistance)}m`}</b> <small>(점수 미반영)</small></dd></div>
            <div><dt>사용자 위험 제보</dt><dd><b>{grid.reportCount}건</b> <small>(점수 미반영)</small></dd></div>
          </dl>
          <div className="source-note">
            {baseDate && <div>데이터 기준일: {baseDate}</div>}
            <div>출처: 중랑구 공공데이터포털</div>
            {grid.count === 0 && <div className="source-extra">단속 기록이 없는 구역이에요. 기록이 없다는 것이 위험이 없다는 뜻은 아닙니다.</div>}
          </div>
        </div>

        <button type="button" className="btn btn-primary btn-block" onClick={onReport}>이 위치 위험 제보하기</button>
      </div>
    </aside>
  )
}

