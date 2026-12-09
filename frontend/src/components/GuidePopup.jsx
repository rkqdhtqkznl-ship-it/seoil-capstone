import { useEffect, useRef, useState } from 'react';

const GUIDE_ITEMS = [
  {
    num: 1,
    title: '학교 검색 및 지도 이동',
    bullets: [
      '좌측 상단 검색창에 초등학교 이름(예: 중화초)을 입력하고 검색하면 해당 학교 주변으로 지도가 자동 이동합니다.',
      '이동한 구역 주변에서 필터로 선택한 정보(위험도 격자, 스쿨존, 단속 CCTV, 불법주정차 단속 위치, 사용자 제보 위치)를 확인할 수 있습니다.',
    ],
  },
  {
    num: 2,
    title: '위험도 격자 보기',
    bullets: [
      '불법주정차 단속 기록 좌표를 기준으로 100m × 100m 격자별 단속 건수를 집계해 0~50점 위험지수를 산출합니다.',
      {
        levels: [
          { dot: '#2563eb', label: '1단계 낮음', score: '1~10점' },
          { dot: '#16a34a', label: '2단계 보통', score: '11~20점' },
          { dot: '#eab308', label: '3단계 주의', score: '21~30점' },
          { dot: '#f97316', label: '4단계 경계', score: '31~40점' },
          { dot: '#ef4444', label: '5단계 위험', score: '41~50점' },
        ],
      },
      '지도를 넓게 볼 때는 100m 격자 단위 위험도 색상의 반투명 영역으로 표시하고, 확대할 때는 단속 지점을 격자 대표 위험도 색상의 개별 핀으로 보여줍니다.',
    ],
  },
  {
    num: 3,
    title: '지도 표시 필터',
    bullets: [
      {
        text: '우측 하단 지도 표시 필터에서 다음 항목을 켜고 끌 수 있습니다.',
        subBullets: [
          '위험도 격자 / 스쿨존 / 단속 CCTV',
          '불법주정차 단속 (대표 위험도 색상 핀)',
          '사용자 제보',
        ],
      },
      '원하는 항목만 체크하거나 해제해 필요한 정보만 골라 보세요.',
    ],
  },
  {
    num: 4,
    title: '상세 정보 확인',
    bullets: [
      '위험도 격자 클릭: 선택 구역 상세 정보 창에서 위험 점수 및 단계, 불법주정차 단속 건수, 가장 가까운 단속 CCTV 거리, 사용자 위험 제보 건수를 보여주며 ‘이 위치 위험 제보하기’ 버튼을 누르면 제보 화면으로 이동합니다.',
      '사용자 제보 핀 클릭: 사용자가 제보한 내용이 표시됩니다.(핀 색상은 위험격자 단계와 동일하며, 5단계 미해당 구역(무기록)은 회색입니다)',
      '반영 기준: 사용자 제보는 1분마다 자동 갱신되며, 제보 건수는 상세 정보에 표시되지만 위험지수 점수 산출에는 포함되지 않습니다.',
    ],
  },
  {
    num: 5,
    title: '상단 요약 카드로 목록 보기',
    bullets: [
      '메인 지도 상단의 그림이 그려진 스쿨존, 단속 기록, 단속 CCTV, 사용자 제보 건수 카드를 누르면 위험정보 목록 화면으로 넘어가 선택한 항목별 목록을 한눈에 볼 수 있습니다.',
    ],
  },
  {
    num: 6,
    title: '위험 제보하기 (회원가입 불필요)',
    bullets: [
      '우측 하단 지도 표시 필터 아래 위험 제보하기 버튼을 누르면 위험 지점 제보하기 화면으로 이동합니다.',
      '회원가입 없이 익명으로 등록할 수 있으며, 위치 선택과 위험 유형 선택은 필수이고 메모는 선택(100자 이내)입니다.',
      '등록한 내역은 좌측 메뉴 내 제보에서 확인할 수 있습니다. (브라우저 데이터 삭제 또는 다른 기기 접속 시 기록이 유지되지 않을 수 있음)',
    ],
  },
];

export default function GuidePopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [atBottom, setAtBottom] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleOpen = () => {
    setAtBottom(false);
    setIsOpen(true);
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
    });
  };

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    setAtBottom(scrollTop + clientHeight >= scrollHeight - 24);
  };

  const handleToggleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (atBottom) {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* 구석 플로팅 아이콘 (images_icon.jpg) */}
      <button
        type="button"
        className="guide-fab-btn"
        onClick={handleOpen}
        aria-label="통학로 안전지도 사용법 가이드 열기"
        title="사용 가이드 보기"
      >
        <img
          src="/images_icon.jpg"
          alt="지도 사용이 어려우신가요? 사용 가이드를 확인해보세요!"
          className="guide-fab-img"
        />
      </button>

      {/* 가이드 팝업 모달 */}
      {isOpen && (
        <div
          className="guide-modal-backdrop"
          onClick={() => setIsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
        >
          <div
            className="guide-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {}
            <div className="guide-header">
              <div className="guide-header-icon-box">
                <img
                  src="icon.jpeg"
                  alt="학교 지도 아이콘"
                  className="guide-title-icon-img"
                />
              </div>
              <h2 id="guide-modal-title" className="guide-header-title">
                통학로 안전지도
                <br />
                사용법 가이드
              </h2>
              <button
                type="button"
                className="guide-close-btn"
                onClick={() => setIsOpen(false)}
                aria-label="가이드 닫기"
              >
                ✕
              </button>
            </div>

            {/* 본문 스크롤 영역 (1~6번 카드) */}
            <div
              ref={scrollRef}
              className="guide-scroll-body"
              onScroll={handleScroll}
            >
              {GUIDE_ITEMS.map((item) => (
                <section key={item.num} className="guide-section-card">
                  <div className="guide-section-head">
                    <span className="guide-num-badge">{item.num}</span>
                    <h3 className="guide-section-title">{item.title}</h3>
                  </div>

                  <ul className="guide-bullet-list">
                    {item.bullets.map((b, idx) => {
                      if (typeof b === 'string') {
                        return <li key={idx}>{b}</li>;
                      }
                      if (b.levels) {
                        return (
                          <li key={idx} className="guide-levels-wrap">
                            {b.levels.map((lv) => (
                              <div key={lv.label} className="guide-level-row">
                                <span
                                  className="guide-level-dot"
                                  style={{ backgroundColor: lv.dot }}
                                />
                                <span className="guide-level-name">{lv.label}</span>
                                <span className="guide-level-score">{lv.score}</span>
                              </div>
                            ))}
                          </li>
                        );
                      }
                      if (b.subBullets) {
                        return (
                          <li key={idx}>
                            {b.text}
                            <ul className="guide-sub-list">
                              {b.subBullets.map((sub, sIdx) => (
                                <li key={sIdx}>{sub}</li>
                              ))}
                            </ul>
                          </li>
                        );
                      }
                      return null;
                    })}
                  </ul>
                </section>
              ))}
            </div>

           {/* 하단 더보기 / 맨 위로 버튼 */}
            <div className="guide-footer">
              <button
                type="button"
                className="guide-footer-btn"
                onClick={handleToggleScroll}
              >
                {atBottom ? '∧ 맨 위로' : '∨ 더보기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}