// 서비스 로고: 구름 안에 어린이가 있는 모양
export default function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size * 0.78} viewBox="0 0 48 38" fill="none" aria-hidden="true">
      <path d="M12 33h25a9 9 0 0 0 1.6-17.85A12 12 0 0 0 15.6 12.2 9.6 9.6 0 0 0 12 33z" stroke="#4466dd" strokeWidth="2.6" strokeLinejoin="round" fill="#fff" />
      <circle cx="24.5" cy="17.5" r="4" fill="#f3b985" />
      <path d="M20.3 17c.3-3.3 2.2-5 4.6-5s4 1.5 4.3 4.2c-1.6-1-3.8-1.6-5.6-1.2-1.3.3-2.3 1-3.3 2z" fill="#2b3a67" />
      <path d="M17 30c.6-4.4 3.5-6.4 7.5-6.4S31.4 25.6 32 30z" fill="#4466dd" />
    </svg>
  )
}
