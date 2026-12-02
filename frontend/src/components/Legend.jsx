import { useState } from 'react'
import { LEVELS } from '../lib/risk'

// 위험도 범례.
// - 기본: 지도 위 카드(이름 오른쪽에 점수 범위)  - stacked: 사이드바(이름 아래에 점수 범위)
// onToggle 을 넘기면 단계를 눌러 해당 단계의 격자·핀을 숨기거나 다시 보이게 할 수 있습니다.
export default function Legend({ hidden = {}, onToggle, className = '', stacked = false }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const isMapLegend = className.split(' ').includes('map-legend')
  return (
    <div className={`legend ${stacked ? 'stacked' : ''} ${className} ${isMapLegend && !mobileOpen ? 'mobile-collapsed' : ''}`}>
      {isMapLegend && <button type="button" className="legend-mobile-toggle" aria-expanded={mobileOpen} onClick={() => setMobileOpen(open => !open)}>
        <span>위험도 범례</span><span aria-hidden="true">{mobileOpen ? '접기 −' : '펼치기 +'}</span>
      </button>}
      <h2>위험도 범례</h2>
      <div className="legend-items">{LEVELS.slice(1).map(l => {
        const off = hidden[l.level]
        const Row = onToggle ? 'button' : 'div'
        return (
          <Row key={l.level} className={`legend-row ${off ? 'off' : ''}`} {...(onToggle ? { type: 'button', onClick: () => onToggle(l.level), title: off ? '다시 표시' : '이 단계 숨기기', 'aria-pressed': !off } : {})}>
            <span className="legend-swatch" style={{ background: l.color }} />
            <span className="legend-text">
              <span className="legend-name">{l.level}단계 {l.label}</span>
              <span className="legend-range">{l.range}</span>
            </span>
          </Row>
        )
      })}</div>
    </div>
  )
}
